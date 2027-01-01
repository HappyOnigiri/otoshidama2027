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
  display,
  vertical,
  reduce,
  shine,
  star,
  text,
} from "./paint.ts";
import { cut, ease } from "./physics.ts";
import { canvas } from "./dom.ts";
import { tools, rarity } from "./rules.ts";

// カットインのポリゴンを描画とタッチ領域で共有する。
interface Slot {
  btn: HTMLButtonElement;

  points: number[];
  left: number;
  top: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  size: number;
}
interface Panel extends Slot {
  picture: HTMLCanvasElement;
  weapon: number;
}
let panels: Panel[] = [],
  slots: Slot[] = [];
const palettes: Record<(typeof tools)[number][0], string[]> = {
  ちくわ: ["#0063bd", "#00bde9", "#42f7ff", "#0094e1"],
  長ねぎ: ["#112590", "#134dff", "#449bff", "#133adc"],
  ハリセン: ["#00603c", "#00b750", "#64ee55", "#00a547"],
  けん玉: ["#00706d", "#00c6a5", "#59ffd2", "#00ac96"],
  羽子板: ["#142277", "#3142ce", "#7386ff", "#1e36c9"],
  フライパン: ["#ac7800", "#f8c900", "#fff65b", "#edb600"],
  ばねパンチ: ["#388300", "#91cf00", "#e6fe3a", "#70be00"],
  マグロ: ["#300578", "#7424dc", "#ce5aff", "#5514ca"],
  除夜の鐘: ["#8a3b02", "#ee9200", "#ffda37", "#fff6af", "#ffb400", "#9c4300"],
  "聖剣・初日の出": [
    "#fa0756",
    "#ff6920",
    "#ffea17",
    "#13eb68",
    "#00c9ff",
    "#3439ff",
    "#ad19ff",
    "#ff1281",
  ],
};

function panelImage(
  id: number,
  w: number,
  h: number,
  x: number,
  y: number,
  size: number,
) {
  const name = tools[id][0],
    r = Math.hypot(w, h);
  box(0, 0, w, h, 0, gradient(0, 0, w, h * (P ? 0.6 : 1), palettes[name]));
  layer(x, y, 1, 0, () => {
    for (let k = 0; k < 47; k++) {
      const dy = r * (0.008 + (k % 4) * 0.013);
      line(
        [size * (0.32 + 0.06 * (k % 6)), 0, r, -dy, r, r * 0.015],
        k % 2 ? "#ffffff30" : "#ffffff52",
      );
      c.rotate(TAU / 47);
    }
  });
  if (name === "除夜の鐘") {
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      c.arc(x, y, size * (0.54 + k * 0.14), 0, TAU);
      paint(null, "#fff683aa", size * (k % 2 ? 0.012 : 0.031));
    }
  }
  if (name === "マグロ") {
    const step = size * 0.46;
    for (let k = 0; k < 8; k++) {
      const base = y + size * (0.21 + 0.066 * k);
      c.beginPath();
      c.moveTo(-step, base);
      for (let j = 0; j < w / step + 1; j++)
        c.quadraticCurveTo(
          (j - 0.5) * step,
          base + (j % 2 ? 1 : -1) * size * 0.24,
          j * step,
          base,
        );
      paint(null, "#ccffff99", size * 0.022);
    }
  }
  for (let k = 0; k < [4, 14, 14, 31][rarity[id]]; k++) {
    star(
      w * ((k * 0.618 + 0.08) % 1),
      h * ((k * 0.397 + 0.19) % 1),
      size * (0.025 + 0.01 * (k % 5)),
      "#fffde0",
    );
  }
}

// 文字ごとの縁と間隔を含めて確保し、末尾の３文字を一緒に着地させる。
const title = "武器を選べ！";
function drawHeading(t: number) {
  const pitch = Math.min(W * (P ? 0.132 : 0.083), H * (P ? 0.077 : 0.15));
  const cx = W * (P ? 0.45 : 0.5);
  const y = H * (P ? 0.054 : 0.087);
  for (const [i, ch] of [...title].entries()) {
    const dt = t - 0.095 * Math.min(3, i);
    if (!reduce && dt < 0) continue;
    const f = reduce ? 1 : cut(dt / 0.24);
    const offset = 1 - ease(f);
    const size = pitch * (ch === "を" ? 0.65 : 0.79);
    const x = cx + (i - 2.5) * pitch;
    layer(x, y - pitch * 1.8 * offset, 1, -0.025, () => {
      c.transform(1, 0, -0.08, 1, 0, 0);
      const glyph = (
        dy: number,
        fill: string | CanvasGradient,
        edge: string | CanvasGradient,
        width: number,
      ) =>
        text(
          ch,
          0,
          size * dy,
          size,
          fill,
          pitch * 0.77,
          edge,
          width * size,
          display,
        );
      glyph(0.065, "#320313", "#130e20", 0.21);
      glyph(
        0.02,
        "#692001",
        vertical(-size / 2, size, "#bc5700", "#fffde2", "#ffc32b"),
        0.15,
      );
      glyph(
        0,
        vertical(
          -size / 2,
          size,
          "#ffc338",
          "#fff6cf",
          "#fff485",
          "#ffca3a",
          "#c55c09",
          "#ffae14",
          "#fff296",
          "#ee9114",
        ),
        "#670a10",
        0.09,
      );
      if (!reduce && t > 0.52 && t < 1.15) {
        const dx = (t - 0.52) * 12 - 1 - i;
        if (Math.abs(dx) < 1)
          glyph(
            0,
            gradient((dx - 0.38) * pitch, 0, (dx + 0.38) * pitch, 0, [
              "#fff0",
              "#fffe",
              "#fff0",
            ]),
            "transparent",
            0,
          );
      }
    });
  }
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
  const a = palettes[tools[weaponIndex][0]][0];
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
  const cx = P ? W * 0.709 : W * [0.16, 0.48, 0.8][i],
    cy = P ? y + size * 0.04 : H * 0.8;
  const width = W * (P ? 0.466 : 0.243);
  const label = tools[weaponIndex][0];
  const font = Math.min(
    width / Math.min(label.length, 6),
    H * (P ? 0.057 : 0.09),
  );
  layer(cx, cy, 1, -0.07, () =>
    text(
      label,
      0,
      0,
      font,
      rarity[weaponIndex] === 3 ? "#fff8ac" : "white",
      width,
      "#10142e",
      font * 0.16,
    ),
  );
}
function prepareCutins() {
  const btns = document.querySelectorAll<HTMLButtonElement>(".choice");
  const sl = P ? 0.025 * H : 0.061 * W;
  const edge = (i: number, front: boolean) =>
    P
      ? [0, 0.39 * H, 0.695 * H, H][i] +
        (i === 1 || i === 2 ? (front ? sl : -sl) : 0)
      : (i / 3) * W + (i === 1 || i === 2 ? (front ? sl : -sl) : 0);
  slots = Array.from(btns, (btn, i) => {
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
    return {
      btn,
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
        panelImage(id, p.w, p.h, p.cx - p.left, p.cy - p.top, p.size);
        // 武器と名前は画面全体の座標で配置する。
        c.translate(-p.left, -p.top);
        panelFront(i, p.cx, p.cy, p.size, id);
      },
      density,
    );
    return { ...p, picture, weapon: id };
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
      const punch = focus && !hit && !reduce ? 0.018 : 0;
      c.translate(p.cx, p.cy);
      c.scale(1 + punch, 1 + punch);
      c.translate(-p.cx, -p.cy);
      c.drawImage(p.picture, p.left, p.top, p.w, p.h);
      if (!reduce && rarity[p.weapon] === 3) {
        const pos = ((t % 3) - 2) * 1.6;
        if (pos > -0.4 && pos < 1.3) {
          const x = p.left + p.w * pos;
          box(
            p.left,
            p.top,
            p.w,
            p.h,
            0,
            gradient(x, p.top, x + p.w * 0.24, p.top + p.h * 0.08, [
              "#fff0",
              "#ffffff80",
              "#fff0",
            ]),
          );
        }
      }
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
        focus
          ? "#ffec50"
          : ["#fff8d4", "#a8fbff", "#ffe05c", "#ffc32b"][rarity[p.weapon]],
        focus || rarity[p.weapon] === 3 ? (P ? 6 : 10) : P ? 2 : 4,
      );
    });
  }
  if (!hit) drawHeading(t);
  if (hit) fade(cut((t - 0.095) / 0.165), () => box(0, 0, W, H, 0, "#fff8ce"));
}

export { drawCutIn, makeDecal, panels, prepareCutins, preparePicker };
