import { PI, cut } from "./physics.ts";
interface Controls {
  field: HTMLCanvasElement;
  post: HTMLAnchorElement;
  "debug-dialog": HTMLDialogElement;
  "debug-form": HTMLFormElement;
}
function $<K extends string>(id: K) {
  const el = document.getElementById(id);
  if (!el) throw Error("Missing element " + id);
  return el as K extends keyof Controls ? Controls[K] : HTMLElement;
}
const TAU = 2 * PI,
  ink = "#36243a",
  navy = "#152345",
  red = "#ed2939",
  cream = "#fff7de",
  heavy = "OttobiDela",
  display = "OttobiSans",
  jp = "OttobiSans";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
type Color = string | CanvasGradient | null;
type Picture = HTMLCanvasElement | ImageBitmap;
type Stamp = { img: HTMLCanvasElement; w: number; h: number };
type Numerals = Record<string, { glyph: HTMLCanvasElement; advance: number }>;
type Art = Record<string, Picture> & {
  walls: Picture[];
  torn: Picture[];
  decals: Picture[];
  echo: Record<number, Picture[]>;
  hud: {
    w: number;
    h: number;
    y: number;
    labelY: number;
    badgeY: number;
    plate: Picture;
  };
  numerals: { white: Numerals; gold: Numerals };
  bursts: Record<
    "frozen" | "thaw" | "blaze" | "roof" | "clouds" | "orbit",
    Stamp
  > &
    Record<"tools" | "walls" | "planets", Stamp[]>;
};
const art = {} as Art;
let c: CanvasRenderingContext2D, W: number, H: number, P: boolean;
function viewport(width: number, height: number, portrait: boolean) {
  W = width;
  H = height;
  P = portrait;
}
function layer(x: number, y: number, s: number, a: number, fn: () => void) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  fn();
  c.restore();
}
function fade(k: number, fn: () => void) {
  if (k <= 0) return;
  c.save();
  c.globalAlpha *= cut(k);
  fn();
  c.restore();
}
function paint(f: Color, b?: Color, w = 1) {
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (b) {
    c.lineWidth = w ?? 1;
    c.strokeStyle = b;
    c.stroke();
  }
}
function box(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  f: Color,
  b?: Color,
  l?: number,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(f, b, l);
}
function dot(
  x: number,
  y: number,
  r: number,
  f: Color,
  b?: Color,
  l?: number,
  h = r,
) {
  c.beginPath();
  c.ellipse(x, y, r, h, 0, 0, TAU);
  paint(f, b, l);
}
function line(p: number[], f: Color, b?: Color, l?: number) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  if (f) c.closePath();
  paint(f, b, l);
}
function curve(str: string, fill: Color, b?: Color, w?: number) {
  const path = new Path2D(str);
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (b) {
    c.strokeStyle = b;
    c.lineWidth = w ?? 1;
    c.stroke(path);
  }
}
function gradient(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  colors: string[],
) {
  let g = c.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a));
  return g;
}
const vertical = (y: number, h: number, ...colors: string[]) =>
  gradient(0, y, 0, y + h, colors);
const horizontal = (x: number, w: number, ...colors: string[]) =>
  gradient(x, 0, x + w, 0, colors);
function text(
  str: string,
  x: number,
  y: number,
  size: number,
  col: Color,
  maxW = 10000,
  edge: Color = null,
  sw = 0,
  font = jp,
) {
  c.save();
  c.font = (font === heavy ? "400 " : "800 ") + size + "px " + font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = sw;
    c.strokeText(str, x, y, maxW);
  }
  c.fillStyle = col ?? ink;
  c.fillText(str, x, y, maxW);
  c.restore();
}
// 星は同じ輪郭を回転・拡縮して使う。
const sparkle = new Path2D(
  "M0 -1 Q.065 -.065 1 0 Q.065 .065 0 1 Q-.065 .065 -1 0 Q-.065 -.065 0 -1Z",
);
function star(x: number, y: number, r: number, f: string, tilt = 0) {
  layer(x, y, r, tilt, () => {
    c.fillStyle = f;
    c.fill(sparkle);
  });
}
function plum(
  x: number,
  y: number,
  r: number,
  col: string,
  h = "#ffc649",
  angle = 0,
) {
  layer(x, y, r / 10, angle, () => {
    for (let i = 0; i < 5; i++) {
      dot(0, -5, 4.6, col);
      c.rotate(TAU / 5);
    }
    for (let i = 0; i < 5; i++) {
      line([0, 0, 0, -4.6], null, h, 0.52);
      dot(0, -4.6, 0.75, h);
      c.rotate(TAU / 5);
    }
    dot(0, 0, 1.44, h);
  });
}
function shine(x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  dot(x, y, r, g);
}
function setup(ctx: CanvasRenderingContext2D | null) {
  if (!ctx) throw Error("Canvas unavailable");
  c = ctx;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.imageSmoothingQuality = "high";
}
function buffer(w: number, h: number, draw: () => void, s = 1) {
  const prev = c,
    el = document.createElement("canvas");
  el.width = Math.ceil(w * s);
  el.height = Math.ceil(h * s);
  setup(el.getContext("2d"));
  c.scale(s, s);
  draw();
  c = prev;
  return el;
}

export {
  $,
  type Color,
  H,
  type Numerals,
  P,
  type Picture,
  type Stamp,
  TAU,
  W,
  art,
  box,
  buffer,
  c,
  cream,
  curve,
  display,
  dot,
  fade,
  gradient,
  heavy,
  horizontal,
  ink,
  jp,
  layer,
  line,
  navy,
  paint,
  plum,
  red,
  reduce,
  setup,
  shine,
  star,
  text,
  vertical,
  viewport,
};
