import {
  H,
  W,
  art,
  box,
  buffer,
  c,
  dot,
  fade,
  layer,
  reduce,
  shine,
  star,
  vertical,
} from "./paint.ts";
import { cover } from "./scenes.ts";
import { backdrop, mel, portrait } from "./assets.ts";
import { type Motion, cut, ease } from "./physics.ts";
import { splinters } from "./effects.ts";
function prepareMotion() {
  // 上昇用原画の下端は透過している。静止中に前のフレームが透けないよう、
  // 地球と星空は起動時に空の色を合成して全面を不透明にする。
  for (const [name, color] of [
    ["climb-earth", "#92cbeb"],
    ["climb-stars", "#544d8c"],
  ]) {
    const img = art[name];
    art[name] = buffer(img.width, img.height, () => {
      box(0, 0, img.width, img.height, 0, color);
      c.drawImage(img, 0, 0);
    });
    if ("close" in img) img.close();
  }
  if (reduce) return;
  // 星雲の端を互いに重ねる。地球の輪郭と地表の雲は一度だけ通過させる。
  const nebula = buffer(1080, 1080, () => {
    c.drawImage(art["climb-earth"], 0, 0, 1080, 1080, 0, 0, 1080, 1080);
    c.globalCompositeOperation = "destination-in";
    box(
      0,
      0,
      1080,
      1080,
      0,
      vertical(0, 1080, "#ffffff00", "#fff", "#fff", "#fff", "#ffffff00"),
    );
  });
  art.galaxy = buffer(1080, 1910, () => {
    c.drawImage(art["climb-stars"], 0, 0);
    c.drawImage(nebula, 0, 1130);
    c.drawImage(nebula, 0, -780);
  });
  art.echo = {};
  for (const pose of [0, 1, 2, 4, 5]) {
    const face = art["air" + pose],
      w = Math.round((face.width * 220) / face.height);
    art.echo[pose] = ["#ffe657", "#62ffb5", "#4faaff", "#fd51bb"].map((color) =>
      buffer(w, 220, () => {
        c.drawImage(face, 0, 0, w, 220);
        c.globalCompositeOperation = "source-in";
        box(0, 0, w, 220, 0, color);
      }),
    );
  }
  art.haze = buffer(56, 224, () => {
    c.translate(28, 112);
    c.scale(1, 4);
    shine(0, 0, 28, "#edfcffbb");
  });
}
function galaxy(path: number) {
  if (reduce) return cover(art["climb-stars"], 1.12, 0.54);
  const tile = art.galaxy,
    w = Math.max(W * 1.085, H * 0.665),
    h = (w * tile.height) / tile.width;
  const x = (W - w) / 2 + Math.sin(path * 0.48) * W * 0.033,
    y = (path * H * 0.247) % h;
  backdrop(tile, x, y - h, w, h + 0.65);
  if (y < H) backdrop(tile, x, y, w, h + 0.65);
}
// 速度差のある星屑と、レンズのすぐ前をよぎる雲・瓦・星。
function nearPass(m: Motion, t: number, v: number, space: boolean) {
  if (reduce || v <= 0) return;
  const k = H * (1 + 0.7 * m.power + 0.37 * (m.cruise - 1)),
    beforeCloud = t < 5.53;
  fade(v, () => {
    const phase = m.path;
    for (let i = 0; i < 44; i++) {
      const p = splinters[i],
        sign = i % 2 === 0 ? -1 : 1;
      const u =
        (p.z +
          phase * (i < 26 ? 0.47 + 0.14 * p.speed : 1.35 + 0.39 * p.speed)) %
        1;
      const y = H * (-0.21 + u * 1.49),
        x =
          W *
            (0.5 +
              sign *
                ((i < 26 ? 0.08 : 0.266) +
                  (0.21 * ((i * 13) % 17)) / 17 +
                  0.145 * u)) +
          0.032 * W * m.side;
      if (i < 26) {
        if (space) {
          const r = (0.0012 + 0.0009 * p.th) * H;
          dot(
            x,
            y,
            r,
            "#e1faffc7",
            null,
            0,
            r * (1.18 + m.power * 2.5 + 2.8 * (m.cruise - 1)),
          );
        }
        continue;
      }
      const a = H * (0.014 + 0.006 * p.th) * (1 + u * 0.65),
        length = k * (0.115 + 0.052 * p.th);
      c.drawImage(art.haze, x - a * 0.85, y - length, a * 1.7, length * 1.57);
      if (beforeCloud && p.k < 6) {
        fade(cut(5.53 - t), () =>
          layer(x, y, a * 0.66, sign * (phase * 6 + i), () => {
            box(
              -0.48,
              -1,
              0.96,
              2,
              0.12,
              p.k % 2 ? "#805237" : "#394975",
              "#412d39",
              0.1,
            );
            box(-0.3, -0.92, 0.19, 1.76, 0.06, "#ffe0ab8c");
          }),
        );
      } else if (space && p.k < 4)
        star(x, y, a * 0.32, p.k % 2 ? "#bdfbff" : "#fff4b2", 0.09);
    }
  });
}
function rushMel(
  x: number,
  y: number,
  h: number,
  pose: number,
  spin: number,
  m: Motion,
  space = false,
  ring = true,
) {
  if (!reduce && m.power > 0.035) {
    const echo = art.echo[pose],
      vel = m.power * ease(m.age / 0.12);
    for (let i = 3; i >= 0; i--) {
      const r = (i + 1) / 4,
        dist = r * vel * h;
      fade((space ? 0.7 - 0.24 * r : 0.48 - 0.23 * r) * vel, () => {
        portrait(
          echo[space ? i : i % 2],
          x - dist * 0.18 * m.side,
          y + dist * (space ? 1.21 : 0.89),
          h * (1 - 0.24 * r),
          spin - r * 0.51 * m.side,
        );
      });
    }
    // 破った空気の輪が下に置き去りになる。
    if (ring && m.age < 0.43) {
      const u = cut(m.age / 0.43);
      fade(vel * (1 - u), () => {
        const r = h * (0.32 + 1.27 * u);
        dot(
          x,
          y + h * (0.19 + 1.27 * u),
          r,
          null,
          space ? "#b3fcff" : "#fff7cf",
          h * 0.036,
          r * 0.217,
        );
        dot(
          x,
          y + h * (0.13 + 1.17 * u),
          r * 0.92,
          null,
          "#fff",
          h * 0.009,
          r * 0.211,
        );
      });
    }
  }
  mel(x, y, h, pose, spin);
}

export { galaxy, nearPass, prepareMotion, rushMel };
