import {
  type Color,
  H,
  type Numerals,
  P,
  W,
  art,
  box,
  buffer,
  c,
  fade,
  heavy,
  horizontal,
  jp,
  layer,
  line,
  reduce,
  star,
  text,
  vertical,
} from "./paint.ts";
import { canvas, game } from "./dom.ts";
import { type Flight, beyond, distance, int } from "./rules.ts";

// 季節の飾りと金文字は起動時に描く。飛行中は枠を固定し、数字だけを中央から弾ませる。
function makeNumerals() {
  const size = 90,
    glyphs: Numerals = {};
  for (const ch of "0123456789,兆円") {
    const unit = ch === "円" || ch === "兆";
    const glyph = buffer(
      120,
      136,
      () => {
        const baseline = unit ? (ch === "円" ? 70 : 65) : 63;
        const fs = unit ? (ch === "円" ? 66 : 86) : size;
        const font = unit ? jp : heavy;
        const grad = vertical(
          28,
          75,
          "#fffdeb",
          "#fff9ab",
          "#ffed58",
          "#ffba17",
          "#ffdc52",
        );
        text(ch, 60, baseline + 4, fs, "#ac3911", 110, "#721319", 7, font);
        text(ch, 60, baseline, fs, grad, 110, "#ffeca2", 2, font);
      },
      1.6,
    );
    glyphs[ch] = {
      glyph,
      advance: ch === "," ? 32 : ch === "兆" ? 98 : ch === "円" ? 76 : 84,
    };
  }
  return glyphs;
}
function moneyPanel(w: number, h: number, density: number) {
  const pad = 12,
    cx = w / 2;
  return buffer(
    w + 2 * pad,
    h + 50,
    () => {
      c.translate(pad, 34);
      // 金の二重縁と切り落としの隅、紅白の結び飾り。
      function bevel(
        inset: number,
        dy: number,
        fill: Color,
        edge: Color,
        sw: number,
      ) {
        const i = inset,
          j = w - i,
          b = h - i,
          k = h * 0.139;
        line(
          [
            i + k,
            i + dy,
            j - k,
            i + dy,
            j,
            i + k + dy,
            j,
            b - k + dy,
            j - k,
            b + dy,
            i + k,
            b + dy,
            i,
            b - k + dy,
            i,
            i + k + dy,
          ],
          fill,
          edge,
          sw,
        );
      }
      bevel(0, 6, "#341132e0", "#33152bd9", 4);
      bevel(
        0,
        0,
        vertical(0, h, "#fffadd", "#ffcf50", "#a94008", "#ffab24", "#fff1a2"),
        "#6e2412",
        3.5,
      );
      bevel(
        6,
        0,
        vertical(6, h - 12, "#5f1e47", "#351638", "#240e2f", "#51142e"),
        "#fff9bb",
        1.7,
      );
      bevel(10, 0, null, "#f7b8448a", 1);
      for (const sign of [-1, 1]) {
        layer(cx, 0, 1, 0, () => {
          c.scale(sign, 1);
          const end = cx - 15;
          for (let i = 0; i < 3; i++) {
            const k = i * 12;
            line(
              [end - k, 15, end - k - 9, 15, end - k - 18, 29],
              null,
              "#ffc85b58",
              2,
            );
            line(
              [end - k, h - 15, end - k - 9, h - 15, end - k - 18, h - 29],
              null,
              "#ffc85b58",
              2,
            );
          }
          star(cx - 6, h * 0.39, 11, "#fff5b2");
          const r = Math.min(w * 0.145, 85);
          line(
            [r - 5, -10, r + 36, -14, r + 27, 0, r + 36, 14, r - 5, 12],
            "#b6142c",
            "#ffc34e",
            2.7,
          );
          line([r + 1, 13, r + 9, 21, r - 8, 21], "#781229");
          star(r + 17, 0, 7, "#ffef91");
        });
      }
      // 同じ枠の下段に距離。桁が増えても数字と上下の位置を変えない。
      const split = h * 0.66;
      const gold = horizontal(
        12,
        w - 24,
        "#f3bd4400",
        "#ffce65af",
        "#fff1b5",
        "#ffce65af",
        "#f3bd4400",
      );
      box(12, split, w - 24, 1.6, 0, gold);
      const r = Math.min(w * 0.145, 85);
      box(
        cx - r,
        -22,
        r * 2,
        44,
        12,
        vertical(-22, 44, "#ff5234", "#d50b25", "#990f2b"),
        "#610e26",
        6,
      );
      box(cx - r, -22, r * 2, 44, 12, null, "#ffd76a", 3);
      text("お年玉", cx, -1, 26, "#fffadb", r * 1.63, "#a9191e", 3, heavy);
    },
    density,
  );
}
function prepareHud() {
  const style = getComputedStyle(game);
  const safe =
    ((parseFloat(style.getPropertyValue("--safe-bottom")) || 0) * H) /
    game.clientHeight;
  const w = Math.min(W * (P ? 0.927 : 0.715), P ? 610 : 755),
    h = H * 0.173,
    y = H - h - Math.max(0.036 * H, safe + 9);
  if (!art.numerals) art.numerals = makeNumerals();
  art.hud = {
    w,
    h,
    y,
    labelY: Math.min(0.665 * H, y - 0.122 * H),
    badgeY:
      (document.querySelector("header")!.offsetTop * H) / game.clientHeight +
      19,
    plate: moneyPanel(w, h, Math.min(2.4, canvas.width / W)),
  };
}
function countHUD(g: Flight, t: number) {
  const m = distance(g, t),
    { w, h, y, plate } = art.hud;
  const amount = beyond(g) && t >= g.stop ? "5000兆円" : int(m * 100) + "円";
  const range = m >= 100000 ? int(Math.floor(m / 1000)) + " km" : int(m) + " m";
  const at = g.anchors.findLast(([when]) => when <= t)?.[0] ?? -1;
  const bump = reduce
    ? 0
    : Math.max(0, 1 - (t - at) / 0.255, 1 - Math.abs(t - g.stop) / 0.32);
  const cx = W / 2;
  c.drawImage(plate, cx - w / 2 - 12, y - 34, w + 24, h + 50);
  let len = 0;
  for (const ch of amount) len += art.numerals[ch].advance;
  const sy = Math.min(h / 172, (w - 44) / 316);
  const sx = Math.min(sy * (1 + 0.1 * bump), (w - 40) / len);
  const height =
    Math.min(sy, Math.max(h / 333, sx * 1.58)) * (1 + 0.085 * bump);
  c.save();
  c.translate(cx, y + h * 0.379);
  c.scale(sx, height);
  let left = -len * 0.5;
  for (const ch of amount) {
    const { glyph, advance } = art.numerals[ch];
    c.drawImage(glyph, left + advance / 2 - 60, -68, 120, 136);
    left += advance;
  }
  c.restore();
  const rY = y + h * 0.797,
    fs = Math.min(27, h * 0.165);
  c.save();
  c.font = "400 " + fs + "px " + heavy;
  const labelW = fs * 2.55;
  const rw = Math.min(w - 52 - labelW, c.measureText(range).width),
    x = cx - (labelW + rw) * 0.5;
  text(
    "飛距離",
    x + labelW * 0.41,
    rY,
    fs * 0.775,
    "#ffd779",
    labelW * 0.91,
    null,
    0,
    jp,
  );
  text(range, x + labelW + rw * 0.5, rY, fs, "#fffaf4", rw, null, 0, heavy);
  c.restore();
  if (bump > 0)
    fade(bump, () => {
      for (const side of [-1, 1]) {
        const edge = cx + side * (w * 0.5 - 14);
        star(
          edge,
          y + h * (side === 1 ? 0.17 : 0.83),
          h * (0.08 + bump * 0.115),
          "#fffbc7",
          0.27,
        );
        star(
          edge - 20 * side,
          y + h * (side === 1 ? 0.09 : 0.91),
          h * 0.068,
          "#fff",
        );
      }
    });
}

export { countHUD, prepareHud };
