import {
  H,
  W,
  type Stamp,
  art,
  box,
  buffer,
  c,
  display,
  dot,
  fade,
  layer,
  reduce,
  shine,
  star,
} from "./paint.ts";
import { ease } from "./physics.ts";
import { canvas } from "./dom.ts";
import { logoText } from "./poster.ts";
import { levels, moonIndex, planetBeats, tools } from "./rules.ts";
// 遠景・飛来物・人物を別々の座標で動かす。高速の粒子は中心部を避ける。
const splinters = Array.from({ length: 114 }, (_, i) => {
  const a = i * 2.3999632297;
  return {
    dx: Math.cos(a),
    dy: Math.sin(a),
    z: (i * 0.71481331) % 1,
    speed: 1.1 + (i % 5) * 0.35,
    th: 1 + (i % 4),
    k: i % 7,
  };
});
// 三角形の先端と底辺が同じ側の画面外にあれば、パスを作らない。
function streak(
  x: number,
  y: number,
  endX: number,
  endY: number,
  dx: number,
  dy: number,
  color: string,
) {
  if (
    (x < 0 && endX + Math.abs(dx) < 0) ||
    (x > W && endX - Math.abs(dx) > W) ||
    (y < 0 && endY + Math.abs(dy) < 0) ||
    (y > H && endY - Math.abs(dy) > H)
  )
    return;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(endX - dx, endY + dy);
  c.lineTo(endX + dx, endY - dy);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function tunnel(x: number, y: number, t: number, v: number, sky = false) {
  if (reduce || v <= 0) return;
  fade(v, () => {
    for (const p of splinters) {
      const q = (p.z + t * p.speed) % 1,
        a = 0.15 + 0.83 * q * q,
        d = 1 + q * (0.16 + p.k * 0.07);
      const u = p.dx * W * a,
        b = p.dy * H * a,
        w = p.th * q;
      if (p.k === 0) {
        const r = w * 4 + 2;
        if (x + u >= -r && x + u <= W + r && y + b >= -r && y + b <= H + r)
          star(x + u, y + b, r, "#fffbc6", q);
      } else
        streak(
          x + u,
          y + b,
          x + u * d,
          y + b * d,
          w * p.dy,
          w * p.dx,
          p.k <= 1 ? "#ffdc7699" : sky ? "#e3f8ff9e" : "#fff7eb94",
        );
    }
  });
}
function rain(t: number, gain: number, phase: number, cruise: number) {
  if (reduce || gain <= 0) return;
  fade(gain, () => {
    const spread = Math.sin(phase * 3) * 0.11;
    for (let i = 0; i < 88; i++) {
      const p = splinters[i],
        a = (p.z + t * (1.55 + p.speed)) % 1;
      let x = W * (0.5 + p.dx * (0.21 + 0.052 * p.k) + a * spread),
        y = (a * 1.62 - 0.44) * H;
      const l = H * (0.052 + 0.028 * p.k) * (1 + 0.68 * (cruise - 1)),
        w = 0.7 + p.th * 0.41;
      streak(
        x,
        y,
        x + l * spread,
        y + l,
        w,
        0,
        i % 9 === 0 ? "#ffdf87ba" : "#f2ffff8c",
      );
    }
  });
}
function flare(x: number, y: number, r: number, dt: number, color = "#ffeb75") {
  if (dt < 0 || dt > 0.48 || reduce) return;
  const a = ease(dt / 0.48);
  fade(1 - dt / 0.48, () => {
    shine(x, y, r * (1.6 - a), color);
    dot(x, y, r * (0.17 + a * 1.27), null, "#fffceb", r * 0.11 * (1 - a) + 1);
    dot(x, y, r * (0.09 + a * 1.05), null, color, r * 0.043 * (1 - a) + 1);
  });
}
// 5層の縁取りを等倍で一度だけ合成し、貫通時は文字の絵を拡大する。
function prepareBursts() {
  const density = canvas.width / W;
  const limit = Math.min(870, W * 0.91);
  const base = Math.min(102, W * 0.165);
  function make(str: string, scale = 1) {
    const size = base * scale;
    c.save();
    c.font = "800 " + size + "px " + display;
    const width = Math.min(limit, c.measureText(str).width);
    c.restore();
    const w = Math.ceil(width + size * 0.59),
      h = Math.ceil(size * 1.55);
    const img = buffer(
      w,
      h,
      () => logoText(str, w / 2, h / 2, size, limit, "gold"),
      density,
    );
    return { img, w, h };
  }
  art.bursts = {
    frozen: make("カチコチ！", 0.77),
    thaw: make("パリィン！！", 0.76),
    blaze: make("燃えてるぅぅ！！", 0.76),
    tools: tools.map(([, label]) => make(label)),
    walls: [make("バキッ！", 0.84), make("ドドドドッ！！", 0.76)],
    roof: make("バリィッ！", 0.92),
    clouds: make("雲を突破！", 0.79),
    orbit: make("大気圏突破！！！", 1.04),
    planets: planetBeats.map((_, i) =>
      make(levels[moonIndex + i][0] + " 貫通！", 0.89),
    ),
  };
}
function burstLabel({ img, w, h }: Stamp, dt: number) {
  if (dt < 0) return;
  const k = reduce ? 1 : 0.61 + 0.39 * ease(dt / 0.11);
  const fit = Math.min(1, (H * 0.177) / (h * 0.79 + w * 0.065));
  layer(W * 0.5, art.hud.labelY, k * fit, -0.065, () =>
    c.drawImage(img, -w / 2, -h / 2, w, h),
  );
}
function flash(t: number, k = 0.14) {
  if (!reduce)
    fade(0.86 * (1 - Math.abs(t) / k), () => box(0, 0, W, H, 0, "#fffbe8"));
}

export { burstLabel, flare, flash, prepareBursts, splinters, tunnel, rain };
