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
  gradient,
  layer,
  line,
  paint,
  reduce,
  shine,
  star,
  text,
} from "./paint.ts";
import { cut, ease } from "./physics.ts";
import { canvas } from "./dom.ts";
import { tools } from "./rules.ts";
import { logoText } from "./poster.ts";
// カットインのポリゴンを描画とタッチ領域で共有する。
interface Panel {
  btn: HTMLButtonElement;
  picture: HTMLCanvasElement;
  points: number[];
  left: number;
  top: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  size: number;
}
let panels: Panel[] = [],
  banner: HTMLCanvasElement;
const palettes = [
  ["#9d083a", "#f71d41", "#ff853b", "#ffedaf"],
  ["#1a268d", "#0966f8", "#18cfff", "#abfeff"],
  ["#ca3f08", "#ffa30a", "#ffd713", "#ffffd3"],
];
function brush(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  rot = -0.07,
) {
  layer(x, y, 1, rot, () => {
    c.scale(w / 200, h / 50);
    line(
      [
        -100, -12, -85, -16, -93, -20, -62, -19, -76, -22, 53, -22, 100, -25,
        84, -20, 102, -19, 92, -11, 97, -9, 92, -4, 100, -2, 89, 2, 95, 7, 85,
        10, 95, 14, 80, 16, 94, 19, 60, 20, 79, 22, -72, 22, -99, 25, -87, 18,
        -95, 16, -90, 10, -99, 8, -92, 3, -96, -1, -89, -5,
      ],
      color,
    );
    line([-91, -22, -57, -25, 16, -24, -39, -23], color);
    line([96, 21, 41, 23, 8, 25, 85, 24], color);
  });
}

let slots: Panel[] = [];
function panelImage(
  i: number,
  w: number,
  h: number,
  x: number,
  y: number,
  size: number,
) {
  const [a, b, d, e] = palettes[i],
    unit = Math.min(w, h);
  const r = Math.hypot(w, h);
  // 放射状のトーンと漫画の網点
  box(0, 0, w, h, 0, gradient(0, h, w * 0.75, 0, [a, b, d]));
  const burst = c.createRadialGradient(x, y, size * 0.05, x, y, unit * 0.85);
  burst.addColorStop(0, "#fff9d6");
  burst.addColorStop(0.45, d);
  burst.addColorStop(1, b + "00");
  box(0, 0, w, h, 0, burst);
  layer(x, y, 1, i * 0.241, () => {
    for (let n = 0; n < 35; n++) {
      const len = size * (0.21 + (n % 5) * 0.04),
        dy = r * (0.013 + (0.5 + 0.5 * Math.sin(3.7 * n)) * 0.063);
      line([len, 0, r, -dy, r, dy * 0.6], n % 3 === 0 ? a + "45" : e + "4a");
      if (n % 2) line([len * 1.27, 6, r, dy * 0.9, r, dy * 1.1], "#fff8c084");
      c.rotate(TAU / 35);
    }
  });
  // 網点の塗りは1枚のパスにまとめる。
  c.beginPath();
  const spacing = unit / 39;
  for (let row = 0; row < h / spacing; row++)
    for (let col = 0; col < w / spacing; col++) {
      const tx = (col + (row % 2) / 2) * spacing,
        ty = row * spacing,
        v = cut(Math.hypot(tx - x, ty - y) / unit - 0.3);
      if (v > 0.06) {
        const r = spacing * 0.4 * v;
        c.moveTo(tx + r, ty);
        c.arc(tx, ty, r, 0, TAU);
      }
    }
  paint(a + "68");
}
function makeDecal(img: Picture) {
  const size = Math.max(img.width, img.height),
    pad = size * 0.055;

  return buffer(size + pad * 2, size + pad * 2, () => {
    const wx = size / 2 + pad - img.width / 2,
      wy = size / 2 + pad - img.height / 2;
    for (let j = 0; j < 16; j++) {
      const t = (TAU * j) / 16;
      c.drawImage(
        img,
        wx + Math.cos(t) * size * 0.014,
        wy + Math.sin(t) * size * 0.014,
        img.width,
        img.height,
      );
    }
    c.globalCompositeOperation = "source-in";
    box(0, 0, size + 2 * pad, size + 2 * pad, 0, "#fffbe7");
    c.globalCompositeOperation = "source-over";
    c.drawImage(img, wx, wy, img.width, img.height);
  });
}
function panelFront(
  i: number,
  x: number,
  y: number,
  size: number,
  weaponIndex: number,
) {
  const [a, , d, e] = palettes[i];
  const scale = canvas.width / W,
    pad = size * 0.055;
  const decal = art.decals[weaponIndex];
  c.save();
  c.shadowColor = "#220e43aa";
  c.shadowOffsetY = scale * size * 0.031;
  c.shadowOffsetX = scale * size * 0.012;
  c.drawImage(
    decal,
    x - size / 2 - pad,
    y - size / 2 - pad,
    size + pad * 2,
    size + pad * 2,
  );
  c.restore();
  for (let [tx, ty, r] of [
    [-0.38, -0.27, 0.052],
    [0.4, 0.12, 0.072],
    [-0.27, -0.4, 0.026],
    [0.25, 0.24, 0.031],
  ]) {
    star(x + tx * size, y + ty * size, r * size * 1.26, a + "5c");
    star(x + tx * size, y + ty * size, r * size, "#fffef7");
  }
  const cx = P ? W * 0.735 : x - (i === 2 ? 0 : W * 0.02),
    cy = P ? y : H * 0.795;
  const sw = P ? W * 0.49 : W * (i === 0 ? 0.284 : 0.308),
    sh = Math.min(P ? H * 0.12 : H * 0.172, sw * 0.39);
  brush(cx + 3, cy + 7, sw, sh, e);
  brush(cx, cy, sw, sh, "#111829");
  layer(cx, cy, 1, -0.07, () => {
    c.transform(1, 0, -0.125, 1, 0, 0);
    const label = tools[weaponIndex][0];
    text(
      label,
      -sw * 0.024,
      1,
      sh * 0.57,
      "white",
      sw * 0.754,
      "#050e25",
      sh * 0.043,
    );
    for (const o of [0, 0.026])
      line(
        [
          sw * (0.375 + o),
          -sh * 0.119,
          sw * (0.402 + o),
          0,
          sw * (0.375 + o),
          sh * 0.119,
        ],
        null,
        d,
        sh * 0.044,
      );
  });
}
function prepareCutins() {
  const btns = document.querySelectorAll<HTMLButtonElement>(".choice");
  const sl = P ? 0.025 * H : 0.061 * W;
  const edge = (i: number, front: boolean) =>
    P
      ? [0, 0.39 * H, 0.695 * H, H][i] +
        (i === 1 || i === 2 ? (front ? sl : -sl) : 0)
      : (i / 3) * W + (i === 1 || i === 2 ? (front ? sl : -sl) : 0);
  const density = Math.min(canvas.width / W, 1.65);
  slots = palettes.map((_, i) => {
    const a = edge(i, true),
      b = edge(i + 1, true),
      d = edge(i, false),
      e = edge(i + 1, false);
    const points = P
      ? [
          [0, a],
          [W, d],
          [W, e],
          [0, b],
        ]
      : [
          [a, 0],
          [b, 0],
          [e, H],
          [d, H],
        ];
    const left = P ? 0 : d,
      top = P ? d : 0,
      w = P ? W : b - d,
      h = P ? b - d : H;
    const btn = btns[i];
    Object.assign(btn.style, {
      left: (left / W) * 100 + "%",
      top: (top / H) * 100 + "%",
      width: (w / W) * 100 + "%",
      height: (h / H) * 100 + "%",
      clipPath:
        "polygon(" +
        points
          .map(
            ([x, y]) =>
              ((x - left) / w) * 100 + "% " + ((y - top) / h) * 100 + "%",
          )
          .join(",") +
        ")",
    });
    const cx = P ? W * 0.245 : W * [0.185, 0.5, 0.815][i],
      cy = H * (P ? [0.237, 0.545, 0.85][i] : 0.472);
    const size = P
      ? Math.min(W * 0.427, H * 0.253)
      : Math.min(W * 0.26, H * 0.468);
    const picture = buffer(
      w,
      h,
      () => panelImage(i, w, h, cx - left, cy - top, size),
      density,
    );
    return {
      btn,
      picture,
      points: points.flat(),
      left,
      top,
      w,
      h,
      cx,
      cy,
      size,
    };
  });
  banner = buffer(
    W,
    H * 0.26,
    () => {
      const f = Math.min(W * (P ? 0.076 : 0.07), P ? H * 0.068 : 82),
        x = W * (P ? 0.441 : 0.5),
        y = P ? H * 0.061 : H * 0.112;
      brush(x, y, f * 11.6, f * 1.45, "#15142c", -0.036);
      logoText("武器を選べぇぇぇぇ！", x, y, f, f * 10.15, "gold", -0.036);
      for (const side of [-1, 1])
        star(x + side * f * 5.16, y - side * f * 0.2, f * 0.272, "white");
    },
    density,
  );
}
function preparePicker(choices: number[], fire: (w: number) => void) {
  panels = slots.map((p, i) => {
    const id = choices[i];
    p.btn.onclick = () => fire(id);
    p.btn.setAttribute("aria-label", tools[id][0]);
    const density = Math.min(canvas.width / W, 1.65);
    // 当選した3つだけを合成し、動く間は1枚の絵として扱う。
    const picture = buffer(
      p.w,
      p.h,
      () => {
        c.drawImage(
          p.picture,
          0,
          0,
          p.picture.width / density,
          p.picture.height / density,
        );
        panelFront(i, p.cx - p.left, p.cy - p.top, p.size, id);
      },
      density,
    );
    return { ...p, picture };
  });
}
function drawCutIn(t: number, sel = -1) {
  const hit = sel >= 0;
  box(0, 0, W, H, 0, "#ffec9a");
  const order = hit
    ? [...panels.filter((_, i) => sel !== i), panels[sel]]
    : panels;
  for (const p of order) {
    const i = panels.indexOf(p);
    const f = hit || reduce ? 1 : ease((t - 0.08 * i) / 0.29),
      focus = hit ? i === sel : p.btn.matches(":hover,:focus-visible");
    const s = hit && focus ? 1 + ease(t / 0.25) * 0.38 : 1;
    const dx = P ? (i === 1 ? W : -W) * (1 - f) : 0,
      dy = P ? 0 : (i === 1 ? H : -H) * (1 - f);
    layer(p.cx + dx, p.cy + dy, s, 0, () => {
      c.translate(-p.cx, -p.cy);
      c.save();
      line(p.points, "#fff");
      c.clip();
      const punch = focus && !hit && !reduce ? 0.038 : 0;
      c.translate(p.cx, p.cy);
      c.scale(1 + punch, 1 + punch);
      c.translate(-p.cx, -p.cy);
      c.drawImage(p.picture, p.left, p.top, p.w, p.h);
      if (!reduce) {
        const rx = p.cx + p.size * 0.235,
          ry = p.cy - p.size * 0.264;
        const a = cut(Math.cos(4.3 * t + i * 2.1));
        shine(rx, ry, p.size * 0.165, "#fff3a3a0");
        star(rx, ry, p.size * (0.036 + 0.098 * a), "#fff", 0.12);
      }
      c.restore();
      const pts = p.points.concat(p.points.slice(0, 2));
      line(pts, null, "#101626", P ? 10 : 17);
      line(
        pts,
        null,
        focus ? "#ffec50" : "#fff8d4",
        focus ? (P ? 6 : 10) : P ? 2 : 4,
      );
    });
  }
  if (!hit) c.drawImage(banner, 0, 0, W, H * 0.26);
  if (hit) fade(cut((t - 0.095) / 0.165), () => box(0, 0, W, H, 0, "#fff8ce"));
}

export { drawCutIn, makeDecal, panels, prepareCutins, preparePicker };
