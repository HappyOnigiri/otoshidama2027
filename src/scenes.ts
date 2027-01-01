import {
  type Color,
  H,
  P,
  type Picture,
  TAU,
  W,
  art,
  box,
  buffer,
  c,
  dot,
  fade,
  jp,
  layer,
  line,
  navy,
  plum,
  reduce,
  shine,
  star,
  text,
  vertical,
  viewport,
} from "./paint.ts";
import { backdrop, dizzyMel } from "./assets.ts";
import { PI, cut } from "./physics.ts";
import {
  type Flight,
  arrival,
  beyond,
  lengthText,
  levels,
  money,
  prize,
  tools,
} from "./rules.ts";
import { branch, glitter, logoText, rays } from "./poster.ts";
function cover(a: Picture, s = 1, v = 0.5) {
  const k = Math.max(W / a.width, H / a.height) * s;
  backdrop(
    a,
    (W - a.width * k) / 2,
    (H - a.height * k) * v,
    a.width * k,
    a.height * k,
  );
}
const tone = [
  ["#fffce1", "#d9cab5", "#8c7c71"],
  ["#ffca89", "#e75935", "#863544"],
  ["#fff4d2", "#d99863", "#aa5644"],
  ["#fff4ae", "#d1a158", "#b66734"],
  ["#bbffff", "#5cccdc", "#257794"],
  ["#8ce5ff", "#4379ee", "#1735ac"],
];
function rip(x: number, y: number, r: number, f: Color) {
  layer(x, y, r, 0, () => {
    const p = [];
    for (let k = 0; k < 36; k++) {
      const a = (TAU * k) / 36,
        q = k % 2 ? 0.84 : 1.16 + 0.15 * Math.sin(k * 45);
      p.push(Math.sin(a) * q, Math.cos(a) * q);
      if (k % 6 === 0)
        layer(0, 0, 1, a, () =>
          line(
            [
              0, -0.75, 0.1, -1.21, -0.04, -1.16, 0.14, -1.69, -0.1, -1.17,
              -0.02, -1.04, -0.09, -0.66,
            ],
            "#472842",
          ),
        );
    }
    line(p, f, "#fff4b5", 0.087);
    line(p, f, "#783c44", 0.024);
    for (let k = 0; k < 7; k++)
      star(
        0.63 * Math.sin(k * 17),
        0.54 * Math.cos(k * 1.2),
        k % 3 ? 0.036 : 0.06,
        "#e2efff",
      );
  });
}
function debris(
  x: number,
  y: number,
  r: number,
  dt: number,
  col: string,
  roof = false,
) {
  if (dt <= 0 || dt > 0.95 || reduce) return;
  fade(1 - cut((dt - 0.41) * 2), () => {
    for (let k = 0; k < 29; k++) {
      let a = k * 2.4,
        d = r * (0.35 + (1.2 + (k % 7) * 0.35) * dt),
        s = r * (0.032 + (k % 5) * 0.014);
      const px = x + Math.cos(a) * d,
        py = y + Math.sin(a) * d + dt * dt * r * 1.42;
      // 回転した瓦の角と縁取りまで含む半径で判定する。
      const margin = s * 2.4;
      if (px < -margin || px > W + margin || py < -margin || py > H + margin)
        continue;
      layer(px, py, s, dt * (k % 2 ? -1 : 1) * 10 + k, () => {
        if (roof)
          box(
            -0.8,
            -1.7,
            1.7,
            3.6,
            0.12,
            k % 2 ? "#404f76" : "#d49558",
            "#442c30",
            0.21,
          );
        else
          line(
            [-0.7, -0.2, -0.6, -1.4, 0.5, -1, 0.9, 0.8, -0.3, 0.68],
            col,
            "#764538",
            0.19,
          );
      });
    }
  });
}
function boom(x: number, y: number, r: number, k: number) {
  if (k <= 0 || k > 1) return;
  fade(
    Math.sin(Math.PI * cut(2 * k)) * 0.2 + (1 - cut((k - 0.57) * 2.4)),
    () => {
      for (let i = 0; i < 16; i++) {
        let a = i * 2.399;
        dot(
          x + Math.sin(a) * r * k * 0.95,
          y + Math.cos(a) * r * k * 0.86,
          r * (0.22 + (i % 3) * 0.06),
          "#fffff2",
          "#ffbe61",
          2,
        );
      }
      shine(x, y, r * 1.22, "#ffed6b");
    },
  );
}
function drawEndRibbon(y: number) {
  c.drawImage(art.endRibbon, 0, y, W, H - y);
}
function prizeCard(m: number) {
  const paper = "#fffbea",
    vermilion = "#ed3816";
  box(-289, -106, 578, 213, 18, "#ba4b12");
  box(-289, -112, 578, 212, 18, paper, "#ffce32", 5);
  box(-279, -102, 558, 192, 12, null, "#e5b149", 2);
  for (const side of [-1, 1]) {
    plum(side * 265, -87, 16, vermilion);
    plum(side * 265, 76, 13, vermilion);
    line([side * 215, 56, side * 139, 56], null, "#dfac47", 2);
  }

  // 数字と単位を同じベースラインに置き、長い金額は全体を縮める。
  const amount = m < 100 ? money(m) : prize(m);
  const size = 98;
  const parts = amount.match(/[0-9,]+|./g)!.map((part) => {
    const fontSize = /[0-9]/.test(part) ? size : size * 0.68;
    const font = "900 " + fontSize + "px " + jp;
    c.font = font;
    return { part, font, width: c.measureText(part).width };
  });
  const width = parts.reduce((sum, part) => sum + part.width, 0);
  const fit = Math.min(1, 515 / width);
  layer(0, -40, 1, 0, () => {
    c.scale(fit, Math.min(1, fit * 1.36));
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillStyle = vermilion;
    let left = -width / 2;
    for (const part of parts) {
      c.font = part.font;
      c.fillText(part.part, left, size * 0.36);
      left += part.width;
    }
  });

  const distance = "飛距離　" + lengthText(m);
  c.font = "800 27px " + jp;
  const band = c.measureText(distance).width > 224 ? 387 : 254;
  box(-band / 2, 29, band, 48, 24, "#102953");
  text(distance, 0, 51, 27, paper, band - 30);
}
function result(g: Flight, t: number, share = false) {
  if (beyond(g)) return epilogue(g, share);
  const cx = W / 2,
    roomH = H - (share ? 0 : P ? 150 : 120),
    s = P ? Math.min(W / 448, H / 750) : Math.min(W / 1110, H / 760);
  const ch = P ? Math.min(roomH * 0.508, W * 0.965) : roomH * 0.864;
  const x = P ? cx : cx - 284 * s,
    y = P ? roomH * 0.431 : roomH * 0.544;
  const tx = P ? cx : cx + 217 * s,
    ty = P ? roomH * 0.798 : roomH * 0.472;
  box(
    0,
    0,
    W,
    H,
    0,
    vertical(0, H, "#ffec9b", "#fff4ba", "#ffad27", "#ee5a27"),
  );
  rays(x, y * 0.75, W + H, "#fffbb67d", 29);
  dot(
    x,
    y - ch * 0.09,
    ch * 0.414,
    vertical(y - ch * 0.5, ch, "#fe6a32", "#d62237"),
  );
  glitter(t, H, 83);
  if (!P) {
    branch(0, 52, 1.35, -0.18);
    branch(W, 32, 1.45, PI - 0.1);
  }

  const headline =
    (g.demo ? "お試し  " : g.record ? "新記録  " : "") +
    tools[g.w][0] +
    "で" +
    arrival(g);
  dizzyMel(x, y, ch);
  if (P) {
    box(
      cx - W * 0.455,
      roomH * (share ? 0.099 : 0.125),
      W * 0.91,
      roomH * 0.064,
      24,
      navy,
      "#ffdc66",
      3,
    );
    text(
      headline,
      cx,
      roomH * (share ? 0.131 : 0.157),
      roomH * 0.033,
      "#fffbe7",
      W * 0.85,
    );
  } else {
    box(
      tx - 257 * s,
      ty - 180 * s,
      514 * s,
      55 * s,
      29 * s,
      navy,
      "#fff1a4",
      4,
    );
    text(headline, tx, ty - 152 * s, 25 * s, "#fffbea", 478 * s);
  }
  const labelW = P ? W * 0.904 : 552 * s;
  logoText(
    "お年玉ゲット！",
    tx,
    P ? roomH * 0.68 : ty - 50 * s,
    P ? roomH * 0.077 : 80 * s,
    labelW,
    "red",
    P ? -0.054 : -0.07,
  );
  layer(
    tx,
    P ? roomH * 0.86 : ty + 140 * s,
    P ? Math.min(W / 600, roomH * 0.00102) : 1.06 * s,
    0,
    () => prizeCard(g.m),
  );
  if (!share) drawEndRibbon(roomH);
  else {
    text("#めるちゃもお年玉", cx, H * 0.045, 24, navy, W - 50);
  }
}
function saveCard(g: Flight) {
  const original = [W, H, P] as const;
  viewport(600, 755, true);
  let img;
  try {
    img = buffer(W, H, () => result(g, 1, true), 2);
  } finally {
    viewport(...original);
  }
  const a = document.createElement("a");
  a.download = "めるちゃも-" + levels[g.tier][0] + "-" + g.m * 100 + "円.png";
  a.href = img.toDataURL("image/png");
  a.click();
}
function prepareGhost(photo: Picture) {
  art.ghost = buffer(1780, 1000, () => {
    c.drawImage(photo, 0, 0, 1780, 1000);
    const fog = c.createLinearGradient(0, 0, 1780, 0);
    for (let [u, a] of [
      [0, 0],
      [0.18, 0.79],
      [0.27, 0.91],
      [0.76, 0.91],
      [0.83, 0.79],
      [1, 0],
    ])
      fog.addColorStop(u, "rgba(0,0,0," + a + ")");
    c.globalCompositeOperation = "destination-in";
    box(0, 0, 1780, 1000, 0, fog);
    box(
      0,
      0,
      1780,
      1000,
      0,
      vertical(
        0,
        1000,
        "#ffffff00",
        "#fff",
        "#fff",
        "#fff",
        "#fff",
        "#fff",
        "#fff",
        "#fff",
        "#ffffff00",
      ),
    );
  });
}
// ごくまれに星になる。表情と親指が横画面でも縦長の保存カードでも見える画角。
function epilogue(g: Flight, share: boolean) {
  const h = H - (share ? 0 : P ? 150 : 120),
    cx = W / 2;
  cover(art["climb-stars"], 1.12, 0.18);
  const w = P
    ? Math.min(W * 2.16, h * (share ? 0.948 : 1.085))
    : Math.min(W * 1.035, h * 1.7);
  const x = P ? cx : W * 0.262,
    y = P ? (share ? h * 0.051 : (h * 0.56 - w / 1.78) * 0.59) : h * 0.018;
  c.drawImage(art.ghost, x - w / 2, y, w, w / 1.78);
  const tx = P ? cx : W * 0.732,
    lim = P ? W * 0.924 : Math.min(W * 0.475, 665);
  const sm = Math.min(lim * 0.061, h * 0.036),
    sy = P ? h * 0.558 : h * 0.202;
  c.save();
  c.shadowColor = "#83dfff";
  c.shadowBlur = 15;
  text(
    "いいやつだった・・・",
    tx,
    sy,
    sm * 1.43,
    "#ffffed",
    lim * 0.922,
    null,
    0,
    "OttobiSerif",
  );
  c.restore();
  for (let j = 0; j < 2; j++) {
    const sign = 2 * j - 1,
      dy = sy + (P ? 0.056 : 0.112) * h;
    line(
      [tx + sign * lim * 0.115, dy, tx + sign * lim * 0.424, dy],
      null,
      "#ffdfa4aa",
      1.5,
    );
    star(tx + sign * lim * 0.082, dy, sm * 0.347, "#ffefa0");
  }
  star(tx, sy + (P ? 0.056 : 0.112) * h, sm * 0.61, "#ffe284");
  const ty = P ? h * 0.763 : h * 0.568,
    ss = Math.min(h * (P ? 0.108 : 0.151), lim * 0.208);
  text(
    "お年玉ゲット！",
    tx,
    ty - ss * 1.026,
    sm * 1.2,
    "#fff3c1",
    lim * 0.89,
    navy,
    3,
  );
  c.save();
  c.shadowColor = "#f8961980";
  c.shadowBlur = 23;
  text(
    prize(g.m),
    tx,
    ty,
    ss,
    vertical(
      ty - ss * 0.48,
      ss,
      "#fffde9",
      "#fff5a6",
      "#ffcd36",
      "#efa134",
      "#fff7bd",
    ),
    lim,
    "#4d2644",
    ss * 0.078,
  );
  c.restore();
  text(
    (g.demo ? "お試し　" : g.record ? "新記録　" : "") +
      tools[g.w][0] +
      "で宇宙の彼方へ！",
    tx,
    ty + ss * 0.97,
    sm,
    "#fff",
    lim,
    navy,
    3,
  );
  text(
    "飛距離　" + lengthText(g.m),
    tx,
    ty + ss * 1.442,
    sm * 0.87,
    "#c0eaff",
    lim * 0.89,
    navy,
    3,
  );
  if (share)
    text(
      "#めるちゃもお年玉",
      cx,
      h * 0.045,
      sm * 0.96,
      "#fffad4",
      W * 0.77,
      navy,
      3,
    );
  else drawEndRibbon(h);
}

export { boom, cover, debris, prepareGhost, result, rip, saveCard, tone };
