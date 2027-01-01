import { test } from "node:test";
import assert from "node:assert/strict";
import {
  tools,
  levels,
  drawWeapons,
  rarity,
  lottery,
  distance,
  level,
  postText,
  prize,
  hitTime,
  demos,
  wallBeats,
  roofStart,
  roofTime,
  townStart,
  fallDuration,
  cloudTime,
  blazeTime,
  orbitTime,
  planetBeats,
  maxDuration,
} from "../src/rules.ts";
import { motion } from "../src/physics.ts";
test("飛行画面では下位の4桁を保ち、リザルトでゼロを省く", () => {
  assert.equal(prize(0, "hud"), "0円");
  assert.equal(prize(100, "hud"), "1万0000円");
  assert.equal(prize(100), "1万円");
  assert.equal(prize(101, "hud"), "1万0100円");
  assert.equal(prize(101), "1万100円");
  assert.equal(prize(1_000_001, "hud"), "1億0000万0100円");
  for (const m of [10_000_000_000, 10_000_000_101, 19_999_999_999]) {
    assert.equal(prize(m, "hud").replace(/\d/g, "#"), "#兆####億####万####円");
  }
  assert.equal(prize(10_000_000_000), "1兆円");
});
test("すべての到達点で最短・最長の演出が30秒以内に終わる", () => {
  let low = 0;
  const weights = [14, 24, 32, 6, 6, 5, 4, 3, 3, 2, 1];
  for (const [tier, weight] of weights.entries()) {
    for (const p of [0, 0.999999999]) {
      const values = [(low + weight / 2) / 100, p];
      const g = lottery(5, null, () => values.shift()!);
      assert.equal(g.tier, tier);
      assert(g.finish > 0 && g.finish <= 30);
      assert(g.stop < g.finish);
    }
    low += weight;
  }
  assert.equal(maxDuration, 30);
});
test("武器と配当、経過時間ごとの距離", () => {
  // 失敗した組み合わせを再現できる固定シード
  let seed = 2027;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  let prior: number[] = [];
  for (let k = 0; k < 25000; k++) {
    const set = drawWeapons(prior, rnd);
    assert(set.some((w) => !prior.includes(w)));
    assert(new Set(set).size === 3);
    for (let w of set) {
      assert(tools[w]);
    }
    prior = set;
    const g = lottery(set[0], null, rnd);
    assert.equal(level(g.m), g.tier);
    assert(g.m <= levels[g.tier][2] && Number.isSafeInteger(g.m * 100));
    assert(g.finish <= 30);

    let prev = 0;
    for (let t = 0; t < g.finish; t += 0.05) {
      const m = distance(g, t);
      assert(m >= prev && m <= g.m);
      prev = m;
    }
    assert.equal(distance(g, g.finish), g.m);
    for (const [t, m] of g.anchors) assert.equal(distance(g, t), m);
    assert.equal(g.hits.length, Math.min(6, Math.max(0, g.tier - 3)));
  }
  for (let w = 0; w < 10; w++) {
    for (const [key, tier] of demos) {
      const g = lottery(w, tier);
      assert(postText(g).includes("お試し"));
      assert.equal(g.m, levels[tier][tier === 2 ? 2 : 1]);
      if (key === "jupiter") assert.equal(g.m * 100, 62e12);
    }
  }
});
test("壁1枚につき1mずつ4回進む", () => {
  for (const tier of demos.values()) {
    const g = lottery(0, tier);
    for (const [i, { at }] of wallBeats.entries()) {
      assert.equal(distance(g, at - 0.001), i * 4);
      const next = wallBeats[i + 1]?.at ?? roofStart;
      assert.equal(distance(g, at), i * 4 + 1);
      for (let step = 0; step < 4; step++) {
        const t = at + ((step + 0.5) * (next - at)) / 4;
        assert.equal(distance(g, t), i * 4 + step + 1);
      }
    }
    assert.equal(distance(g, roofStart - 0.001), 80);
  }
});
test("屋根から雲まで最後の壁の速度を保ち、途中で止まる回も同じペースで進む", () => {
  const flight = lottery(0, 3);
  assert.equal(distance(flight, townStart), 135);
  assert.equal(distance(flight, cloudTime), 3776);
  let previous = 4;
  for (let t = roofStart; t <= cloudTime; t += 0.075) {
    const gain = distance(flight, t) - distance(flight, t - 0.075);
    // 整数表示の切り捨てによる1mの差だけ許す。
    assert(gain >= 4 && gain >= previous - 1);
    previous = gain;
  }
  for (const tier of [0, 1]) {
    const g = lottery(0, tier);
    assert.equal(g.stop, tier === 0 ? 3.87 : townStart);
    assert.equal(g.m, tier === 0 ? 100 : 135);
    assert.equal(distance(g, g.stop - 0.075), distance(flight, g.stop - 0.075));
  }
});
test("壁の間隔と破壊音の高さは5枚目と9枚目だけで切り替わる", () => {
  assert.equal(wallBeats.length, 20);
  assert.equal(wallBeats[0].at, 0.8);
  assert(Math.abs(wallBeats[0].at - hitTime - 0.34) < 1e-9);
  for (const [i, { at, pitchStep }] of wallBeats.entries()) {
    assert.equal(pitchStep, i < 4 ? 0 : i < 8 ? 4 : 7);
    if (i === 0) continue;
    const gap = at - wallBeats[i - 1].at;
    assert(Math.abs(gap - (i < 4 ? 0.315 : i < 8 ? 0.21 : 0.075)) < 1e-9);
  }
  assert(Math.abs(roofStart - wallBeats[19].at - 0.075) < 1e-9);
  assert(roofStart < roofTime);
  assert(roofTime < lottery(0, 0).stop);
});
test("貫通ごとの加速・落下時の固定カメラ", () => {
  // どの到達点でも溜めの途中に背景が逆走せず、突き抜けた直後に追従遅れが生じる。
  for (const tier of demos.values()) {
    const g = lottery(0, tier);

    assert(g.impacts.every((e) => e.at <= g.stop));
    assert(g.hits.every((t) => g.impacts.some((e) => e.at === t)));
    for (const { at, hold, span, force } of g.impacts) {
      if (hold) assert(motion(g, at - 0.001).brake > 0.9);
      const accelerated = motion(g, at + 0.18 * span);
      assert(accelerated.lift > 0.95 * force && accelerated.lift <= force);
      if (at + 0.01 < g.stop)
        assert(motion(g, at + 0.01).path - motion(g, at).path > 0.017);
    }
    if (tier === 10) {
      assert.equal(g.drop, null);
      assert.equal(g.finish, 30);
      let prior = 1;
      for (const hit of g.hits) {
        const speed = motion(g, hit + 0.32).cruise;
        assert(speed > prior);
        prior = speed;
      }
    } else {
      assert(g.drop !== null && g.hang !== null);
      assert(
        g.stop < g.hang && g.hang < g.drop && g.drop + fallDuration < g.finish,
      );
      for (const t of [g.hang, g.drop, g.drop + 0.53, g.finish]) {
        assert.equal(motion(g, t).camera, g.stop);
        assert.equal(motion(g, t).path, motion(g, g.stop).path);
        assert.equal(distance(g, t), g.m);
      }
    }
    let previous = 0;
    for (let i = 0; i < g.finish * 120; i++) {
      const { path } = motion(g, i / 120);
      assert(path >= previous);
      previous = path;
    }
  }
  // 雲を抜けてから、炎がしっかり見えて、宇宙に出るまでは6秒強。
  assert(orbitTime - cloudTime >= 6 && orbitTime - cloudTime < 6.5);
  let priorGap = Infinity,
    prevAt = orbitTime;
  for (const t of planetBeats) {
    assert(t - prevAt < priorGap);
    priorGap = t - prevAt;
    prevAt = t;
  }
  for (const tier of demos.values()) {
    const g = lottery(0, tier);
    if (tier < 2) assert(g.stop < cloudTime);
    else if (tier === 2) assert(g.stop >= blazeTime && g.stop < orbitTime);
    else {
      assert.equal(distance(g, orbitTime), 100000);
      for (let t = cloudTime; t < orbitTime - 0.06; t += 0.05)
        assert(distance(g, t + 0.05) > distance(g, t));
    }
  }
  for (const roll of [0, 0.00001, 0.5, 0.9999999]) {
    const seq = [0.42, roll];
    const g = lottery(5, null, () => seq.shift()!);
    assert(g.stop >= blazeTime && g.stop < orbitTime);
    assert.equal(distance(g, g.stop), g.m);
  }
});
test("フライパンは大気圏30%、海王星3%、宇宙の彼方1%と5000兆円", () => {
  const outcomes = Array.from({ length: 10000 }, (_, i) =>
    lottery(5, null, () => (i + 0.5) / 10000),
  );
  assert.equal(outcomes.filter((g) => g.tier >= 3).length, 3000);
  assert.equal(outcomes.filter((g) => g.tier >= 9).length, 300);
  assert.equal(outcomes.filter((g) => g.tier === 10).length, 100);
  assert(postText(outcomes.at(-1)!).includes("5000兆円"));
});

test("初回の全720通りで各武器を均等に引いてからレア順に並べる", () => {
  const counts = tools.map(() => 0);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < 8; k++) {
        const seq = [(i + 0.5) / 10, (j + 0.5) / 9, (k + 0.5) / 8];
        const picks = drawWeapons([], () => seq.shift()!);
        assert.deepEqual(
          picks.map((w) => rarity[w]),
          picks.map((w) => rarity[w]).sort(),
        );
        for (const w of picks) counts[w]++;
      }
  assert.deepEqual(counts, Array(10).fill(216));
  assert.deepEqual(
    [1, 2, 3].map((r) => tools[rarity.indexOf(r)][0]),
    ["マグロ", "除夜の鐘", "聖剣・初日の出"],
  );
});
test("各武器の屋根終了率と雲・宇宙・月・木星・海王星・彼方への到達率", () => {
  const expected: Record<string, number[]> = {
    ちくわ: [55, 20, 7, 7, 7, 5, 3],
    長ねぎ: [0, 86, 18, 16, 6, 0.5, 0.2],
    ハリセン: [1, 98, 12, 10, 4, 0.5, 0.1],
    けん玉: [10, 60, 55, 55, 9, 0.5, 0.3],
    羽子板: [3, 82, 68, 26, 6, 0.5, 0.1],
    フライパン: [14, 62, 30, 24, 13, 3, 1],
    ばねパンチ: [12, 55, 46, 45, 43, 1, 0.3],
    マグロ: [18, 39, 19, 18, 18, 10, 0.6],
    除夜の鐘: [1, 80, 75, 40, 10, 5, 0.4],
    "聖剣・初日の出": [0, 100, 100, 80, 40, 6, 4],
  };
  for (const [w, [name]] of tools.entries()) {
    const counts = [0, 2, 3, 4, 6, 9, 10].map(() => 0);
    for (let i = 0; i < 1000; i++) {
      const { tier } = lottery(w, null, () => (i + 0.5) / 1000);
      [0, 2, 3, 4, 6, 9, 10].forEach((target, k) => {
        if (target === 0 ? tier === 0 : tier >= target) counts[k]++;
      });
    }
    assert.deepEqual(
      counts.map((v) => v / 10),
      expected[name],
      name,
    );
  }
});
