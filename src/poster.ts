import {
  H,
  P,
  TAU,
  W,
  art,
  box,
  c,
  curve,
  display,
  dot,
  heavy,
  ink,
  jp,
  layer,
  line,
  navy,
  paint,
  plum,
  red,
  reduce,
  star,
  text,
  vertical,
} from "./paint.ts";
import { PI } from "./physics.ts";
import { mel } from "./assets.ts";
const wine = "#771e28";
function rays(cx: number, cy: number, r: number, col: string, count = 24) {
  layer(cx, cy, 1, 0, () => {
    for (let i = 0; i < count; i++) {
      line([0, 0, r, -r * 0.058, r, r * 0.058], col);
      c.rotate(TAU / count);
    }
  });
}
function border(y: number, rows = 10) {
  box(0, y, W, H - y, 0, vertical(y, H - y, "#203966", "#0c1b3b"));
  for (let row = 0; row < rows; row++) {
    for (let i = -1; i < W / 60 + 1; i++) {
      const x = (i + (row % 2) * 0.5) * 60;
      let y0 = y + 33 + 21 * row;
      c.beginPath();
      c.arc(x, y0, 30, PI, TAU);
      paint("#1a2e54");
      for (let k = 6; k <= 30; k += 6) {
        c.beginPath();
        c.arc(x, y0, k, PI, TAU);
        paint(null, "#29456b", 1.4);
      }
    }
  }
  box(0, y, W, 7, 0, "#ffcf68");
  box(0, y + 9, W, 2, 0, "#bf8e48");
}
function branch(x: number, y: number, s: number, rot: number) {
  layer(x, y, s, rot, () => {
    curve("M-20 25 Q36 31 118 -2 L144 0 117 4 Q25 51 -20 45Z", "#703330");
    line([54, 24, 72, -12, 118, -22], null, "#702e2f", 5);
    for (let [a, b, r, i] of [
      [3, 48, 28, 0],
      [26, 12, 32, 0],
      [74, 8, 22, 1],
      [43, 44, 20, 1],
      [105, 4, 12, 0],
      [94, -21, 16, 0],
      [132, 3, 16, 1],
      [73, -13, 7, 0],
    ])
      plum(
        a,
        b,
        r,
        i ? "#fff9de" : "#e63744",
        i ? "#ef7151" : "#ffd56a",
        a / 21,
      );
  });
}
function room(h: number) {
  const a = art.bgroom;
  const z = Math.max(W / a.width, h / a.height);
  const w = z * a.width,
    j = z * a.height;
  c.drawImage(a, (W - w) / 2, (h - j) * 0.72, w, j);
}
function glitter(t: number, h: number, n = 55) {
  for (let i = 0; i < n; i++) {
    const u = (i * 173.7 + 32 + Math.sin(t + i) * 7) % W,
      v = (i * 37.13 + t * (11 + (i % 7) * 3)) % h;
    if (i % 3 === 0) star(u, v, 4 + 3 * Math.cos(i + t * 3), "#fffdec");
    else
      layer(u, v, 0.6 + 0.36 * Math.sin(t + i), i + t, () =>
        box(-4, -8, 9, 17, 1, i % 4 ? "#eca01cce" : "#e947379c"),
      );
  }
}
function bubble(
  x: number,
  y: number,
  w: number,
  h: number,
  lines: string[],
  tail = "r",
  angle = 0,
) {
  layer(x, y, 1, angle, () => {
    const k =
      tail === "r"
        ? [w * 0.49, -9, w * 0.6, -h * 0.37, w * 0.49, 15]
        : tail === "d"
          ? [14, h * 0.46, -8, h * 0.74, -23, h * 0.45]
          : [-12, -h * 0.4, 16, -h * 0.78, 30, -h * 0.4];
    box(-w / 2, -h / 2 + 6, w, h, h * 0.28, "#9d37373f");
    box(-w / 2, -h / 2, w, h, h * 0.28, "#fffff9", ink, 3.4);
    line(k, "#fffff9", ink, 3.4);
    line(k, "#fffff9");
    const a = k.slice();
    a[0] += tail === "r" ? -8 : 0;
    a[4] += tail === "r" ? -13 : 0;
    line(a, "#fffff9", "#fffff9", 1.2);
    if (tail === "u") box(-12, -h * 0.45, 43, 9, 1, "#fffff9");
    else if (tail === "r") box(w * 0.49 - 8, -10, 14, 21, 1, "#fffff9");
    lines.forEach((txt, i) =>
      text(
        txt,
        0,
        (i - (lines.length - 1) / 2) * h * 0.385,
        h * (lines.length === 1 ? 0.41 : 0.308),
        ink,
        w * 0.9,
        null,
        0,
        jp,
      ),
    );
  });
}
function logoText(
  label: string,
  x: number,
  y: number,
  size: number,
  width: number,
  style = "red",
  rot = 0,
) {
  layer(x, y, 1, rot, () => {
    const g =
      style === "red"
        ? vertical(
            -size * 0.47,
            size,
            "#ff6831",
            "#ff3624",
            "#ee1827",
            "#c6022b",
          )
        : vertical(
            -size * 0.48,
            size,
            "#fff72b",
            "#fff999",
            "#ffc819",
            "#ff9f05",
            "#ffdf46",
          );
    c.transform(1, 0, -0.085, 1, 0, 0);
    const draw = (
      dy: number,
      sw: number,
      col: string | CanvasGradient,
      e = col,
    ) => text(label, 0, dy, size, col, width, e, size * sw, display);
    draw(size * 0.052, 0.233, "#842029");
    draw(0, 0.173, "#fffef1");
    draw(size * 0.024, 0.085, "#882017");
    draw(0, 0.065, "#a4201c");
    draw(0, 0.002, g, g);
  });
}
function logo(x: number, y: number, s: number) {
  layer(x, y, s, -0.085, () => {
    layer(-6, -135, 1, 0, () => {
      line([-158, -12, -105, -12, -105, 25, -165, 25, -150, 5], red);
      line([158, -12, 105, -12, 105, 25, 165, 25, 150, 5], red);
      box(-122, -24, 244, 49, 10, wine, "#fff8da", 4);
      text("めるちゃもの", 0, -1, 28, "#fff8e7", 211, null, 0, heavy);
      plum(-130, -9, 16, "#ff5940");
      plum(130, -9, 16, "#ff5940");
    });
    logoText("ぶっ飛び", 0, -48, 99, 457);
    logoText("お年玉", 0, 65, 117, 434, "gold");
    for (let [a, b, s] of [
      [-222, -107, 17],
      [233, -7, 21],
      [-216, 62, 14],
      [161, 26, 12],
    ]) {
      star(a, b, s * 1.32, "#b74810");
      star(a, b, s, "#fff49a");
    }
    star(-194, -4, 9, "white");
    star(111, 75, 9, "white");
  });
}
function catchCopy(x: number, y: number, s: number) {
  layer(x, y, s, -0.027, () => {
    line(
      [-253, -24, 253, -24, 240, 0, 253, 24, -253, 24, -240, 0],
      navy,
      "#f9c864",
      3,
    );
    text(
      "飛ばした距離に応じてお年玉をゲット！？",
      0,
      0,
      23,
      "#fff9d1",
      466,
      null,
      0,
      jp,
    );
  });
}
function layout() {
  const scale = P ? Math.min(W / 448, H / 765, 1.22) : Math.min(W / 1010, 1.15);
  const u = P ? Math.min(W / 448, H / 730, 1.23) : Math.min(W / 1110, 1.1);
  const base = P ? H - 188 * u : H - 212 * u;
  const hero = P
    ? Math.min(H * 0.383, W * 0.82)
    : Math.min(441 * scale, H * 0.61);
  return {
    s: scale,
    u,
    base,
    hero,
    mx: W / 2 + (P ? 0 : 252 * scale),
    my: P ? base - hero * 0.535 - 6 : base - hero * 0.53 - 2,
  };
}
function startY(base: number, u: number) {
  return (H + base + (P ? 35 * u : 24)) / 2 - (P ? 15 : 18) * u;
}
function poster(t: number) {
  const { u, base, hero, mx, my } = layout();
  const h = base + 16 * u;
  c.drawImage(art.room!, 0, 0, W, h);
  glitter(t, h);
  const hop = reduce ? 0 : Math.sin(t * 3) * 2;
  dot(mx, my + hero * 0.48, hero * 0.38, "#9548273d", null, 0, hero * 0.049);
  mel(mx, my + hop, hero, -1, 0);
  c.drawImage(art.titleInk, 0, 0, W, H);
}
function titleInk() {
  const { s, u, base, hero, my } = layout(),
    cx = W / 2;
  if (P) {
    const areaTop = 55,
      areaBottom = my - hero * 0.47;
    const z = Math.min((areaBottom - areaTop) / 368, W / 536);
    logo(cx, areaTop + z * 170, z * 0.9);
    catchCopy(cx, areaTop + z * 325, z * 0.98);
  } else {
    let lx = cx - 225 * s;
    logo(lx, base * 0.405, Math.min(s, 1.02) * 0.98);
    catchCopy(lx, base * 0.727, s * 0.98);
    bubble(
      lx + 39 * s,
      base * 0.895,
      417 * s,
      86 * s,
      ["ボクの厄を", "ふっ飛ばしてほしいのだ！"],
      "r",
      -0.014,
    );
  }
  const edge = base + (P ? 35 * u : 24);

  border(edge);
  if (P) {
    const r = hero / 310;
    bubble(
      cx,
      base - 9 * u,
      Math.min(W * 0.88, 372 * r),
      75 * r,
      ["ボクの厄を", "ふっ飛ばしてほしいのだ！"],
      "u",
      -0.012,
    );
  }
  const center = startY(base, u);
  for (let side of [-1, 1])
    layer(cx + side * (P ? 171 : 233) * u, center, u, 0, () => {
      c.scale(side, 1);
      plum(0, 0, P ? 13 : 21, "#e3444d");
      star(27, -15, 7, "#ffda66");
      if (!P) {
        line([31, 0, 122, 0], null, "#e9bd6999", 2);
        plum(142, 0, 11, "#fbe5b0", "#e23f30");
      }
    });
}

export {
  border,
  branch,
  bubble,
  glitter,
  layout,
  logoText,
  poster,
  rays,
  room,
  startY,
  titleInk,
};
