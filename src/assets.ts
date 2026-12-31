import { P, type Picture, W, art, c, dot, layer } from "./paint.ts";
import { canvas, game } from "./dom.ts";
// 立ち絵と飛行時のポーズ、リザルトはそれぞれ独立した原画。
function portrait(a: Picture, x: number, y: number, h: number, ang = 0) {
  const w = (h * a.width) / a.height;
  layer(x, y, 1, ang, () => c.drawImage(a, -w / 2, -h / 2, w, h));
}
function mel(x: number, y: number, h: number, pose = -1, tilt = 0) {
  const a = pose === -1 ? art.greeting : art["air" + pose];
  portrait(a, x, y, Math.min(h, (W * 0.91 * a.height) / a.width), tilt);
}
function dizzyMel(x: number, y: number, h: number) {
  const m = art.dizzy;
  h = Math.min(h, ((P ? W * 0.9 : W * 0.418) * m.height) / m.width);
  dot(x, y + h * 0.442, h * 0.39, "#8219233a", null, 0, h * 0.062);
  portrait(m, x, y, h);
}

// 全画面で移動する背景は拡大時だけ補間を軽くする。人物・数字・保存画像は高品質のまま。
function backdrop(img: Picture, x: number, y: number, w: number, h: number) {
  if (game.dataset.mode === "run" && w * canvas.width > img.width * W) {
    c.imageSmoothingQuality = "medium";
    c.drawImage(img, x, y, w, h);
    c.imageSmoothingQuality = "high";
  } else c.drawImage(img, x, y, w, h);
}

export { backdrop, dizzyMel, mel, portrait };
