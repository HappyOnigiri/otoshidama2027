import { test } from "node:test";
import assert from "node:assert/strict";
import {
  tools,
  levels,
  drawWeapons,
  lottery,
  distance,
  level,
  postText,
  prize,
  metreBeats,
  demos,
  wallBeats,
  roofStart,
  roofTime,
  fallDuration,
  cloudTime,
  blazeTime,
  orbitTime,
  planetBeats,
  maxDuration,
} from "../src/rules.ts";
import { motion } from "../src/physics.ts";
test("カウント中は下位の4桁がゼロでも単位の位置を保つ", () => {
  assert.equal(prize(0, "counting"), "0円");
  assert.equal(prize(100, "counting"), "1万0000円");
  assert.equal(prize(1_000_001, "counting"), "1億0000万0100円");
  for (const m of [10_000_000_000, 10_000_000_101, 19_999_999_999]) {
    assert.equal(
      prize(m, "counting").replace(/\d/g, "#"),
      "#兆####億####万####円",
    );
  }
  assert.equal(prize(10_000_000_000), "1兆円");
});
test("すべての到達点で最短・最長の演出が30秒以内に終わる", () => {
  let low = 0;
  for (const [tier, [, , weight]] of levels.entries()) {
    for (const p of [0, 0.999999999]) {
      const values = [(low + weight / 2) / 100, p];
      const g = lottery(0, null, () => values.shift()!);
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
  assert.equal(
    levels.reduce((p, l) => p + l[2], 0),
    100,
  );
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
    assert(g.m <= levels[g.tier][3] && Number.isSafeInteger(g.m * 100));
    assert(g.finish <= 30);

    let prev = 0;
    for (let t = 0; t < g.finish; t += 0.05) {
      const m = distance(g, t);
      assert(m >= prev && m <= g.m);
      prev = m;
    }
    assert.equal(distance(g, g.finish), g.m);
    for (const [t, m] of g.anchors) assert.equal(distance(g, t), m);
    for (let t = 0; t < metreBeats.length; t++)
      assert.equal(distance(g, metreBeats[t] + 0.04), t + 1);
    assert.equal(g.hits.length, Math.min(6, Math.max(0, g.tier - 3)));
  }
  for (let w = 0; w < 10; w++) {
    for (let p of [
      0, 0.1899999, 0.19, 0.31, 0.45, 0.69, 0.92, 0.96, 0.99999999,
    ]) {
      assert.equal(lottery(w, null, () => p).m, lottery(0, null, () => p).m);
    }
    for (const [key, tier] of demos) {
      const g = lottery(w, tier);
      assert(postText(g).includes("お試し"));
      assert.equal(g.m, levels[tier][tier === 2 ? 3 : 1]);
      if (key === "jupiter") assert.equal(g.m * 100, 62e12);
    }
  }
});
test("壁の間隔と破壊音の高さは5枚目と9枚目だけで切り替わる", () => {
  assert.equal(wallBeats.length, 16);
  assert.equal(wallBeats[0].at, 0.8);
  for (const [i, { at, pitchStep }] of wallBeats.entries()) {
    assert.equal(pitchStep, i < 4 ? 0 : i < 8 ? 4 : 7);
    if (i === 0) continue;
    const gap = at - wallBeats[i - 1].at;
    assert(Math.abs(gap - (i < 4 ? 0.315 : i < 8 ? 0.21 : 0.075)) < 1e-9);
  }
  assert(Math.abs(roofStart - wallBeats[15].at - 0.075) < 1e-9);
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
    const g = lottery(0, null, () => seq.shift()!);
    assert(g.stop >= blazeTime && g.stop < orbitTime);
    assert.equal(distance(g, g.stop), g.m);
  }
});
test("大気圏30%、海王星3%、宇宙の彼方1%と5000兆円", () => {
  const outcomes = Array.from({ length: 10000 }, (_, i) =>
    lottery(0, null, () => (i + 0.5) / 10000),
  );
  assert.equal(outcomes.filter((g) => g.tier >= 3).length, 3000);
  assert.equal(outcomes.filter((g) => g.tier >= 9).length, 300);
  assert.equal(outcomes.filter((g) => g.tier === 10).length, 100);
  assert(postText(outcomes.at(-1)!).includes("5000兆円"));
});
