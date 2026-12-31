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
  cream,
  dot,
  fade,
  heavy,
  layer,
  line,
  navy,
  reduce,
  shine,
  star,
  text,
  vertical,
} from "./paint.ts";
import { type Motion, PI, cut, ease, mix, motion } from "./physics.ts";
import {
  burstLabel,
  flare,
  flash,
  splinters,
  tunnel,
  rain,
} from "./effects.ts";
import { bubble } from "./poster.ts";
import {
  type Falling,
  type Flight,
  beyond,
  cloudTime,
  fallDuration,
  frostTime,
  heatTime,
  levels,
  moonIndex,
  orbitTime,
  roofStart,
  roofTime,
  spaceIndex,
  thawTime,
} from "./rules.ts";
import { cover, debris, rip, tone } from "./scenes.ts";
import { backdrop, mel, portrait } from "./assets.ts";
import { galaxy, nearPass, rushMel } from "./motion.ts";
import {
  burningMel,
  frozenMel,
  highSkyCaption,
  overtake,
  scatterIce,
} from "./stratosphere.ts";
import { opening, roofBurst } from "./house.ts";
import { countHUD } from "./prize.ts";
const townStart = roofTime + 0.59;
function townscape(t: number) {
  const start = townStart - 0.07,
    q = cut((t - start) / (7.66 - start)),
    cx = W / 2,
    cy = H / 2;
  // 視点はめるちゃもと一緒に上昇。眼下の家が急速に遠ざかる。
  layer(cx, cy, 1, reduce ? 0 : 0.19 - 0.34 * q, () => {
    c.translate(-cx, -cy);
    cover(art.bgtown, reduce ? 1 : 1.24 + 4.62 * (1 - q) ** 4.16, 0.48);
  });
  fade(0.29 * q, () => box(0, 0, W, H, 0, "#ade7ff"));
}
function prepareCloud(img: Picture) {
  art.wisp = buffer(424, 249, () => {
    c.drawImage(
      img,
      0,
      img.height * 0.22,
      img.width,
      img.width * 0.59,
      0,
      0,
      424,
      249,
    );
    const g = c.createRadialGradient(212, 124, 15, 212, 124, 211);
    g.addColorStop(0, "white");
    g.addColorStop(0.58, "#ffffffdb");
    g.addColorStop(1, "#ffffff00");
    c.globalCompositeOperation = "destination-in";
    c.translate(0, 51);
    c.scale(1, 0.59);
    box(0, -93, 424, 438, 0, g);
  });
}
function cloudPass(t: number, amount: number, close = false) {
  if (reduce || !amount) return;
  // 縁から流れる雲を左右で異なる速度で重ねる。
  for (let i = 0; i < (close ? 4 : 8); i++) {
    const a = (t * ((close ? 1.37 : 0.37) + 0.081 * (i % 4)) + 0.377 * i) % 1;
    const w = (P ? W : H) * (close ? 0.54 + 0.76 * a : 0.3 + 0.68 * a),
      h = w * 0.64;
    const x =
      W / 2 +
      Math.sign((i % 2) - 0.5) *
        W *
        (close ? 0.42 + 0.39 * a : 0.16 + 0.48 * a);
    const y = -h / 2 + a * (H + h);
    fade(0.88 * amount * Math.sin(a * PI), () =>
      backdrop(art.wisp, x - w * 0.5, y - h * 0.5, w, h),
    );
  }
}
// 透明な空気の層を斜めに切り、雲と大気圏の衝撃波の縁にだけ色をつける。
function makeWave(orbit: boolean) {
  return buffer(512, 512, () => {
    const rim = c.createRadialGradient(256, 256, 0, 256, 256, 256);
    const stops: [number, string][] = orbit
      ? [
          [0, "#7ecbff00"],
          [0.65, "#84dbff00"],
          [0.79, "#64ceff30"],
          [0.865, "#77e9ff62"],
          [0.9, "#d9ffffe0"],
          [0.909, "#fff"],
          [0.918, "#62e9ffbd"],
          [0.934, "#a98aff69"],
          [0.952, "#ff7bc564"],
          [1, "#ff90d200"],
        ]
      : [
          [0, "#bcf6ff00"],
          [0.71, "#b4e4ff00"],
          [0.81, "#c1f4ff61"],
          [0.89, "#ffffffdd"],
          [0.91, "#fff"],
          [0.93, "#9fddff77"],
          [1, "#d6ffff00"],
        ];
    for (const [at, color] of stops) rim.addColorStop(at, color);
    box(0, 0, 512, 512, 0, rim);
  });
}
function pressureWave(
  x: number,
  y: number,
  span: number,
  dt: number,
  orbit: boolean,
) {
  if (reduce || dt < 0 || dt > 0.92) return;
  const k = orbit ? 1 : 0.8;
  for (let i = 0; i < (orbit ? 2 : 1); i++) {
    const u = cut((dt - i * 0.131) / (0.71 * k));
    if (u <= 0 || u >= 1) continue;
    const d = span * (0.58 + 6.6 * (1 - (1 - u) ** 1.72));
    const thick = d * (0.29 + 0.13 * u);
    fade((1 - u * u) * (i ? 0.67 : 1), () =>
      layer(x, y + H * (0.05 + 0.32 * u), 1, -0.1, () => {
        backdrop(orbit ? art.aurora : art.vapor, -d / 2, -thick / 2, d, thick);
      }),
    );
  }
  if (!orbit) return;
  // 火球から放たれた粒が後方へ散る。
  const v = cut(dt / 0.92);
  fade(1 - v * v, () => {
    for (let j = 0; j < 49; j++) {
      const p = splinters[j],
        k = ease(v) * (0.26 + 0.48 * p.z);
      const px = x + p.dx * k * W,
        py = y + H * (p.dy * k * 0.48 + 0.47 * v * v);
      const s =
        (1.8 + p.th * 1.55) * (0.47 + 0.6 * Math.abs(Math.sin(23 * v + j)));
      if (j % 4 === 0) star(px, py, s * 1.48, "#fff4bb", p.z + v);
      else dot(px, py, s * 0.56, j % 2 ? "#d8fcff" : "#fff8dd");
    }
  });
}
function heavens(g: Flight, t: number, path: number) {
  if (t < cloudTime) {
    if (t < 7.71 || g.tier < 2) townscape(t);
    const cloudDensity =
      g.tier >= 2 ? cut((t - 6.7) / 0.94) : cut((t - 6.8) * 0.49);
    fade(cloudDensity, () =>
      cover(art["climb-cloud"], 1.31, 1 - cut((t - 6.61) / 1.71)),
    );
    cloudPass(path, cut((t - 4.12) / 2.47));
  }
  if (g.tier >= 2 && t > cloudTime - 0.094 && t < thawTime + 0.88) {
    fade((t - cloudTime + 0.094) / 0.094, () => {
      cover(art["sky-sea"], 1.12, 0.82 - cut((t - cloudTime) / 1.97) * 0.77);
      fade(0.49 * cut(t - 8.04), () =>
        cover(art["climb-blue"], 1.1, 0.9 - 0.32 * cut(t - 8.13)),
      );
      cloudPass(path, cut(9.34 - t));
    });
  }
  if (g.tier >= 2 && t >= thawTime + 0.12) {
    // 氷が砕けると地球の縁が見え、火をまといながら大気圏を駆け上がる。
    const rise = cut((t - thawTime - 0.12) / (orbitTime - thawTime - 0.12));
    const open = cut((t - orbitTime) / 2.78);
    const stars = cut((t - orbitTime - 1.52) / 1.04);
    if (stars < 1)
      fade(cut((t - thawTime - 0.12) / 0.72), () => {
        // 画面比率にかかわらず地球の縁をカウンターより上に置く。
        const earth = art["climb-earth"];
        const base = Math.max(1, (W * earth.height) / (H * earth.width)),
          height = Math.max(1.96, 1.1 * base);
        const horizon = 0.455 + 0.154 * rise + 0.56 * open;
        cover(
          earth,
          height / base,
          cut((0.782 * height - horizon) / (height - 1)),
        );
        fade(0.68 * (1 - ease((t - orbitTime + 0.08) / 0.24)), () =>
          box(
            0,
            0,
            W,
            H,
            0,
            vertical(0, H, "#094ec4", "#279fffeb", "#6ac7ff3d", "#cbfdff16"),
          ),
        );
      });
    if (stars > 0) fade(stars, () => galaxy(path));
  }
}
function planet(i: number, dt: number) {
  if (dt < -1.14 || dt > 1.06) return;
  const x = W * 0.5;
  // 小さな点を一拍見せ、最後の数フレームで大きく迫る。衝突と同時に足元へ抜ける。
  const r = Math.min(W, H) * (i === 3 ? 0.5 : i === 0 ? 0.589 : 0.677);
  const approach = cut((dt + 1.14) / 1.005);
  const z = reduce
    ? 0.34 + 0.66 * approach
    : 0.016 + 0.936 * approach ** 4.9 + 0.048 * ease((dt + 0.135) / 0.135);
  const y =
    H *
    (0.41 +
      (dt < 0 ? -0.273 * (1 - approach ** 2.23) : 0.96 * dt + 0.99 * dt * dt));
  const height = 2 * r * z * (i === 3 ? 1.32 : 1);
  shine(x, y, r * z * 1.36, tone[i][0] + "98");
  portrait(art["planet" + i], x, y, height);
  if (dt > 0) {
    rip(x, y, r * 0.55 * ease(dt / 0.11), "#101540");
    debris(x, y, r, dt, tone[i][1]);
    flare(x, y, r, dt, tone[i][0]);
  }
}
function comet(x: number, y: number, h: number, t: number, power: boolean) {
  if (reduce) return;
  fade(0.46, () => {
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(t * 6) * 0.085);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 11; i++) {
      const u = i / 11,
        r = h * (0.44 - u * 0.32);
      shine(
        Math.sin(t * 16 + i * 0.3) * u * h * 0.054,
        h * u * (power ? 1.83 : 1.01),
        r,
        power ? ["#7b5dff7f", "#1bacff7a", "#ffd9416e"][i % 3] : "#ffaf265c",
      );
    }
    c.restore();
  });
}
// カメラ、距離、金額を止めたまま、放心してひと言。遅れて本人だけが落ちる。
function fallingMel(g: Falling, t: number, h: number) {
  const cx = W * 0.5,
    dt = t - g.drop,
    u = cut(dt / fallDuration);
  const y = H * (0.37 + 1.04 * u * u),
    x = cx + g.spin * h * 0.08 * u;
  const balloon = cut((t - g.hang) / 0.093) * cut((0.066 - dt) / 0.123);
  fade(balloon, () =>
    bubble(
      cx,
      art.hud.labelY,
      Math.min(W * 0.85, 457),
      P ? 62 : 76,
      ["厄、落ちたのだ…？"],
      "u",
      -0.021,
    ),
  );
  if (u >= 1) return;
  if (reduce) {
    fade(1 - u, () => mel(cx, H * 0.37 + 0.07 * H * u, h, dt < 0 ? 5 : 2));
    return;
  }
  // 金額パネルを通り抜けて画面下の余白に再び現れないよう、パネル裏で隠す。
  c.save();
  c.beginPath();
  c.rect(0, 0, W, art.hud.y + art.hud.h * 0.5);
  c.clip();
  if (dt > 0) {
    const pop = ease(dt / 0.085);
    fade(pop * cut((0.38 - dt) / 0.17), () => {
      layer(
        cx + h * 0.363,
        H * 0.37 - h * 0.39,
        0.65 + 0.35 * pop,
        0.19,
        () => {
          text(
            "！？",
            0,
            0,
            h * 0.191,
            "#ffde36",
            h * 0.365,
            "#692533",
            h * 0.036,
            heavy,
          );
        },
      );
    });
    // 細く流れる空気の跡も人物と一緒に画面外へ落とす。
    fade(cut((u - 0.14) * 3.1) * cut((0.91 - u) * 7.5), () => {
      for (let i = 0; i < 15; i++) {
        const p = splinters[i],
          x1 = x + h * p.dx * 0.45,
          y1 = y - h * (0.22 + 0.35 * p.z);
        const length = h * u * (0.21 + 0.6 * p.z);
        const r = 0.45 + 0.19 * p.th;
        line(
          [x1 - r, y1, x1, y1 - length, x1 + r, y1],
          i % 4 ? "#fffcea" : "#95e6ff",
        );
      }
    });
  }
  mel(
    x,
    y,
    h,
    dt < 0 ? 5 : 2,
    g.spin * (0.25 * u + 0.085 * Math.sin(PI * u * 3)),
  );
  c.restore();
}

function fly(g: Flight, t: number, m: Motion) {
  const cx = W * 0.5,
    cy = H * 0.41;
  const span = Math.min(H * 0.325, W * 0.406);
  const orbit = g.tier >= spaceIndex;
  const far = beyond(g),
    final = far ? cut((t - 28.16) / 1.08) : 0;
  const settle = far ? 0 : ease((t - Math.max(g.stop, g.hang - 0.37)) / 0.33);
  const restH = span * (P ? 1.36 : 1.11);
  const cloud = g.tier >= 2;
  const burning = cloud && t >= heatTime && t < orbitTime;
  const heat = burning ? cut((t - heatTime) / 0.73) * (1 - settle) : 0;
  const ice = cloud && t >= frostTime && t < thawTime;
  const chill = ice ? cut((t - frostTime) / 0.91) : 0;
  heavens(g, m.camera, m.path);
  if (!far && t >= g.hang) {
    fallingMel(g, t, restH);
    return;
  }
  let nearest = 8,
    idx = -1;
  for (let i = 0; i < g.hits.length; i++) {
    const dt = t - g.hits[i];
    if (Math.abs(dt) < Math.abs(nearest)) {
      nearest = dt;
      idx = i;
    }
    planet(i, dt);
  }
  const struck = g.hits.findLastIndex((ht) => ht <= t);
  const past = struck < 0 ? 12 : t - g.hits[struck];
  const turn = reduce ? 0 : g.spin;
  const running = 1 - settle;
  const air = cut((t - townStart - 0.03) * 1.4);
  const boost = orbit && t >= orbitTime;
  const pulse = 1 - cut(Math.abs(nearest) / 0.69);
  const accel = running * (1 - 0.59 * chill) * (1 - m.brake * 0.86);
  const travelClock = m.path;
  const drift = Math.sin(t * 3.88) * 0.155 + Math.cos(t * 5) * 0.09;
  const weave = (1 - pulse) * (1 - final) * air * (1 - m.lift * 0.69);
  const x =
    cx +
    (span * turn * drift * weave + Math.min(H, W) * m.side * 0.064) * running;
  const h = mix(span * ((P ? 1.28 : 1.04) + 0.044 * m.power), restH, settle);
  // カメラが遅れて追い付く。頭が見える余白を残す。
  const top = 0.081 * H + 0.52 * h;
  const y = mix(
    Math.max(
      top * (1 - final),
      cy +
        H *
          (turn * 0.036 * Math.sin(t * 3.67) * weave +
            0.033 * m.brake -
            0.053 * chill -
            0.196 * m.lift * (1 - final) -
            0.21 * ease(final)),
    ),
    0.37 * H,
    settle,
  );
  const fog = cloud
    ? cut((t - cloudTime + 0.61) / 0.53) * cut((cloudTime + 0.155 - t) / 0.188)
    : 0;
  if (fog) fade(0.79 * fog, () => box(0, 0, W, H, 0, "#f6fdff"));
  rain(
    travelClock,
    accel *
      ((boost ? 0.67 + 0.272 * (m.cruise - 1) : 0.52) + 0.29 * m.power) *
      air,
    t,
    m.cruise,
  );
  tunnel(
    cx + (x - cx) * 0.83,
    cy + (y - cy) * 0.59,
    travelClock,
    accel * (0.51 + 0.23 * pulse + 0.26 * final + 0.32 * m.power),
    boost,
  );
  nearPass(m, t, accel * air, boost);
  if (t > 4.73 && t < 9.68)
    cloudPass(
      travelClock,
      accel * cut((t - 4.73) * 0.62) * cut((9.68 - t) * 1.7),
      true,
    );
  if (cloud) overtake(t);
  const flip = (at: number, duration: number) =>
    at > g.stop ? 0 : mix(ease((t - at) / duration), 1, settle);
  const spin =
    turn *
    (0.22 * Math.sin(t * 5.3) * running +
      TAU *
        (flip(4.2, 0.72) +
          flip(6.17, 0.81) +
          flip(cloudTime, 0.55) +
          flip(thawTime, 0.72) +
          (struck >= 0 ? mix(ease((past - 0.024) / 0.65), 1, settle) : 0) +
          (orbit ? flip(orbitTime, 0.68) : 0)));
  let pose = t < 4.24 ? 2 : t < 5.58 ? 4 : t < 7.43 ? 0 : t < 8.15 ? 1 : 2;
  // 大気圏は溜めから突破後まで目を回したまま。
  if (cloud && t >= frostTime) {
    pose = t < orbitTime + 1.15 ? 4 : 5;
  }
  if (idx >= 0 && nearest > -0.82)
    pose = nearest < 0 ? 2 : [4, 2, 1, 0, 4, 5][idx];
  if (settle > 0.66) pose = 5;
  if (final > 0) pose = 0;

  if (cloud) pressureWave(cx, cy, span, t - cloudTime, false);
  if (orbit) pressureWave(cx, cy, span, t - orbitTime, true);
  // 穴が空く直前だけ星の裏に隠し、貫通後に飛び出す。
  if (burning && pose === 4) burningMel(x, y, h, spin, t, heat);
  else if (ice) frozenMel(x, y, h, spin, t);
  else if (nearest < -0.008 && nearest > -0.118)
    shine(cx, cy, span * 0.79, "#fff09a");
  else if (final < 1) {
    const radius = h * Math.max(0.008, 1 - final ** 1.33);
    if (!burning) fade(running, () => comet(x, y, radius, travelClock, boost));
    // 雲と大気圏では専用の衝撃波だけを見せる。
    const wave =
      (cloud && t >= cloudTime && t < cloudTime + 0.76) ||
      (boost && t < orbitTime + 0.92);
    if (settle) m.power *= running;
    rushMel(x, y, radius, pose, spin, m, boost, !wave);
  }
  if (cloud) {
    scatterIce(cx, H * 0.36, restH, t - thawTime);
    flash(t - thawTime, 0.111);
  }
  if (final > 0) {
    const s = cut((final - 0.63) / 0.37);
    shine(x, y, span * (0.47 + s * 0.71), "#9bfbff");
    star(
      x,
      y,
      span * (0.13 + 0.44 * s) * (0.87 + 0.125 * Math.cos(t * 13)),
      "white",
      0.15,
    );
    flare(x, y, span * 1.15, t - 29.24, "#dcfeff");
  }
  if (t < cloudTime + 0.53 && g.tier >= 2) {
    flash(t - cloudTime, 0.119);
  }
  if (orbit) {
    flash(t - orbitTime, 0.106);
  }
  flash(nearest, 0.116);
  // セリフと突破表示は金額と独立して進める。
  fade(1 - settle, () => {
    if (far && t > 28.37) {
      fade((t - 28.37) / 0.3, () =>
        text(
          "宇宙の彼方へ・・・",
          cx,
          art.hud.labelY,
          Math.min(52, W * 0.08),
          "#fffcef",
          W * 0.86,
          navy,
          6,
        ),
      );
    } else if (past < (struck >= 3 ? 0.79 : 1.02)) {
      burstLabel(art.bursts.planets[struck], past);
    } else if (idx >= 0 && nearest < 0 && nearest > -1.17) {
      fade((-nearest - 0.1) * 6, () =>
        text(
          levels[idx + moonIndex][0] + "が目の前に…！",
          cx,
          art.hud.labelY,
          Math.min(47, W * 0.08),
          cream,
          W * 0.85,
          navy,
          9,
        ),
      );
    } else if (boost && t < orbitTime + 1.15) {
      burstLabel(art.bursts.orbit, t - orbitTime);
    } else if (cloud && t >= cloudTime && t < orbitTime) {
      highSkyCaption(t);
    } else if (t > townStart + 0.18 && t < townStart + 1.32) {
      text(
        "家がちっちゃいのだ！",
        cx,
        art.hud.labelY,
        Math.min(44, W * 0.07),
        cream,
        W * 0.87,
        navy,
        8,
      );
    } else if (t > 5.73 && t < 7.15) {
      text(
        "ひええええ〜っ！",
        cx,
        art.hud.labelY,
        Math.min(49, W * 0.083),
        cream,
        W * 0.88,
        navy,
        8,
      );
    }
  });
}
function flight(g: Flight, t: number) {
  const m = motion(g, t, reduce);
  if (t < roofStart + 0.078) opening(g, t, m);
  if (t >= roofStart && t < townStart + 0.25)
    fade((t - roofStart) / 0.078, () => roofBurst(g, t, m));
  if (t >= townStart) fade((t - townStart) / 0.25, () => fly(g, t, m));
  countHUD(g, t);
}

export { flight, makeWave, prepareCloud };
