import {
  H,
  P,
  type Picture,
  TAU,
  W,
  art,
  box,
  buffer,
  c,
  fade,
  horizontal,
  layer,
  line,
  reduce,
  vertical,
} from "./paint.ts";
import {
  type Flight,
  hitTime,
  roofStart,
  roofTime,
  wallBeats,
} from "./rules.ts";
import { type Motion, cut, ease } from "./physics.ts";
import { backdrop, mel } from "./assets.ts";
import { boom, cover, debris, rip } from "./scenes.ts";
import { burstLabel, flare, flash, tunnel } from "./effects.ts";
import { nearPass, rushMel } from "./motion.ts";
function makeWall(i: number) {
  if (i === 1) return art.bgwall;
  return buffer(1440, 810, () => {
    if (i === 0) {
      c.drawImage(art.bgroom, 0, 0, 1440, 810);
      box(
        0,
        0,
        1440,
        810,
        0,
        vertical(0, 810, "#fdd794e8", "#fff7e5e2", "#ffe8becb"),
      );
      for (let j = 0; j < 15; j++)
        box(
          j * 104 - 13,
          0,
          j % 7 ? 10 : 26,
          810,
          0,
          horizontal(j * 104 - 13, 10, "#9c542a", "#b67a3c", "#754322"),
        );
      for (let j = 0; j < 11; j++)
        box(
          0,
          j * 82 - 6,
          1440,
          10,
          0,
          vertical(j * 82 - 6, 10, "#865131", "#c58a54", "#774324"),
        );
      for (let x of [360, 1080])
        box(
          x - 19,
          0,
          38,
          810,
          0,
          horizontal(x - 19, 38, "#673618", "#ac784b", "#774125"),
        );
    } else {
      const b = art.bgwall;
      for (let j = 0; j < 8; j++) {
        c.drawImage(b, 0, 1, b.width, b.height * 0.039, 0, j * 103, 1440, 104);
        box(0, j * 103, 1440, 4, 0, "#643018");
      }
      for (let k = 0; k < 4; k++)
        box(
          44 + k * 438,
          0,
          55,
          810,
          0,
          horizontal(44 + k * 438, 55, "#572515", "#ac6845", "#743219"),
        );
      box(
        0,
        0,
        1440,
        810,
        0,
        vertical(0, 810, "#ffd3793e", "#ffee9b6a", "#ffb04c4c"),
      );
    }
  });
}
// 破れた壁の向こうに次の壁が見えるよう、穴とささくれを起動時に抜いておく。
function splinteredWall(source: Picture, i: number) {
  return buffer(1280, 720, () => {
    c.drawImage(source, 0, 0, 1280, 720);
    c.translate(640, 360);
    // 縦長の画面でも障子の裂け目が両端に残るサイズから始める。
    c.scale(0.58, 0.58);
    const path = [];
    for (let n = 0; n < 56; n++) {
      const a = (TAU * n) / 56 + i * 0.63;
      const r =
        146 + (n % 2 ? 8 : 39) + Math.sin(5 * a) * 13 + Math.cos(17 * a) * 14;
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      path.push(x, y);
      if (n % 4 === 0) {
        const d = 1.28 + 0.12 * Math.cos(n);
        line(
          [
            x * 0.91,
            y * 0.91,
            x * 1.12 + 8,
            y * 1.12 - 4,
            x * d,
            y * d,
            x * 1.11,
            y * 1.11,
          ],
          "#58371f",
        );
      }
    }
    line(path, "#fff8c1", "#683827", 12);
    line(path, "#fff8c1", "#ffdfa3", 6);
    c.globalCompositeOperation = "destination-out";
    line(path, "#fff");
  });
}
function opening(g: Flight, t: number, m: Motion) {
  const cx = W * 0.5,
    cy = 0.42 * H,
    h = Math.min(W * 0.608, H * 0.466),
    u = t - hitTime;
  if (t < wallBeats[0].at) {
    c.drawImage(art.aim, 0, 0, W, H);
    const z = cut((t - 0.26) / (hitTime - 0.26 - 0.03));
    mel(
      cx,
      cy + h * (0.14 - 0.13 * z * z),
      h * (0.99 + 0.08 * z),
      u < 0 ? 0 : 1,
      g.spin * (0.082 + z * 0.047),
    );
    if (u > 0) boom(cx, cy, h * 0.93, u / 0.5);
    if (t < hitTime) flash(t - 0.26, 0.1);
  }
  if (t > 0.65) {
    const i = wallBeats.findLastIndex(({ at }) => t >= at);
    const dt = i < 0 ? 0 : t - wallBeats[i].at;
    const interval =
      i < 0 ? 0.15 : (wallBeats[i + 1]?.at ?? roofStart) - wallBeats[i].at;
    const p = cut(dt / interval),
      rapid = i >= 4;
    const impact = reduce ? 0 : Math.sin(dt * 91) * (1 - ease(dt / 0.175));
    const px = cx + impact * 7,
      py = cy + impact * 11;
    function plane(b: Picture, scale: number, angle: number) {
      const z = Math.max(W / b.width, H / b.height) * 1.27 * scale;
      layer(px, py, 1, reduce ? 0 : angle, () =>
        backdrop(
          b,
          -b.width * z * 0.5,
          -b.height * z * 0.5,
          b.width * z,
          b.height * z,
        ),
      );
    }
    fade((t - 0.65) / 0.132, () => {
      plane(
        art.walls[(i + 1) % 3],
        reduce ? 1 : 0.99 + 0.09 * p * p,
        0.031 * Math.sin(i + 1),
      );
      if (i < 0) return;
      // 連打では前の穴が手前に抜け切るまで、次の壁を奥から見せておく。
      if (!reduce || !rapid)
        fade(1 - cut((p - 0.69) / 0.31), () => {
          plane(
            art.torn[i % 3],
            reduce
              ? 1
              : 1 +
                  (P ? 0.145 : 0.55) * ease(p / 0.36) +
                  (P ? 3.08 : 4.08) * p * p,
            0.031 * Math.sin(i) + g.spin * p * 0.04,
          );
        });
      if (!rapid || reduce) {
        boom(px, py, h * 0.63, dt / Math.min(0.39, interval));
        flare(px, py, h * 0.62, dt);
      }
      debris(px, py, h * 0.69, rapid ? 0.05 + p * 0.55 : dt * 1.86, "", true);
      tunnel(px, py, m.path, 0.9 * (1 - m.brake));
      // 壁ごとの回転量を揃え、破壊のテンポに合わせて回転も速める。
      const turns = 2.5 * (Math.max(0, i + p) / wallBeats.length);
      const theta = g.spin * TAU * turns;
      rushMel(
        cx + (reduce ? 0 : Math.sin(t * 15) * h * 0.08 + m.side * W * 0.039),
        cy - H * 0.139 * m.lift,
        h * (0.67 + 0.28 * ease((t - wallBeats[0].at) / 0.16)),
        i === 0 ? 0 : i === 1 ? 4 : 1,
        reduce ? 0 : theta,
        m,
      );
      if (i >= 1)
        burstLabel(
          art.bursts.walls[rapid ? 1 : 0],
          t - wallBeats[rapid ? 4 : 1].at,
        );
    });
  }
  if (t < wallBeats[1].at) burstLabel(art.bursts.tools[g.w], u);
  flash(u, 0.106);
}
function prepareRoof(a: Picture) {
  art.roof = buffer(a.width, a.height, () => {
    c.drawImage(a, 0, 0);
    c.globalCompositeOperation = "destination-in";
    box(
      0,
      0,
      a.width,
      a.height,
      0,
      vertical(0, a.height * 0.41, "#ffffff00", "#ffffff22", "#fff", "#fff"),
    );
  });
}
function roofBurst(g: Flight, t: number, m: Motion) {
  const d = t - roofTime,
    cx = W / 2,
    cy = H * 0.54,
    span = Math.min(W * 0.288, H * 0.278);
  const a = art.roof,
    z = Math.max(W / a.width, H / a.height) * 1.08;
  const y = cy + H * (reduce ? 0 : Math.max(0, d) ** 1.7 * 1.85);
  cover(art["sky-sea"], 1.2, 0.22);
  backdrop(
    art.roof,
    cx - z * a.width * 0.5,
    y - z * a.height * 0.543,
    z * a.width,
    z * a.height,
  );
  if (d >= 0) {
    const p = ease(d / 0.22);
    rip(cx, y, span * 0.72 * p, "#362039");
    boom(cx, y, span * 1.27, d / 0.38);
    tunnel(cx, y, m.path, 0.66);
    flare(cx, y, span, d);
    debris(cx, y, span * 1.03, d, "", true);
    nearPass(m, t, 0.7, false);
    rushMel(
      cx + W * 0.046 * m.side,
      cy - H * (0.129 * ease(d / 0.175) + (P ? 0.339 : 0.296) * m.lift),
      span * (0.42 + 1.11 * p),
      2,
      reduce ? 0 : g.spin * Math.sin(d * 4) * 0.25,
      m,
    );
    burstLabel(art.bursts.roof, d);
  }
  flash(d);
}

export { makeWall, opening, prepareRoof, roofBurst, splinteredWall };
