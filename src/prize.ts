import {
  curve,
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
  jp,
  layer,
  reduce,
  star,
  text,
  vertical,
} from "./paint.ts";
import { canvas, game } from "./dom.ts";
import { type Flight, distance, int, prize } from "./rules.ts";

// 数字は白と金の2組を起動時に用意し、金額が止まった瞬間に切り替える。
function makeNumerals(gold: boolean) {
  const glyphs: Numerals = {};
  for (const ch of "0123456789万億兆円") {
    const yen = ch === "円",
      unit = "万億兆".includes(ch);
    const glyph = buffer(
      120,
      136,
      () => {
        const fill = gold
          ? vertical(26, 96, "#fffdea", "#fff193", "#ffca2b", "#ffea74")
          : "#fff9e7";
        const size = yen ? 54 : 90,
          y = yen ? 80 : 62,
          font = yen || unit ? jp : heavy;
        text(ch, 60, y + 4, size, "#90132a", 110, "#90132a", 7, font);
        text(ch, 60, y, size, fill, 110, "#ae1126", 4, font);
      },
      1.6,
    );
    glyphs[ch] = {
      glyph,
      advance: unit ? 98 : yen ? 62 : 84,
    };
  }
  return glyphs;
}

const navy = "#16172e";
function moneyPanel(w: number, h: number, density: number) {
  return buffer(
    w,
    h,
    () => {
      // かすれを両端に寄せ、落下を隠す中央は朱で塗り切る。
      c.save();
      c.scale(w / 390, h / 140);
      curve(
        "M10 42L42 31 17 30 329 10 308 18 389 15 367 28 382 32 358 40 385 41 367 52 375 91 340 96 364 101 47 119 16 117 32 109 4 110 20 98 8 87 19 76Z",
        "#80152c",
      );
      curve(
        "M3 44L88 25 59 32 378 10 351 22 387 19 357 35 376 43 365 86 382 88 271 103 308 95 11 113 29 102 1 105 24 88 10 79 20 60Z",
        "#d92235",
      );
      curve(
        "M2 38L164 16 39 36ZM256 108L389 90 357 101ZM0 120L157 107 42 119Z",
        "#ffda71",
      );
      c.restore();
      const unit = Math.min(w / 390, h / 108);
      box(
        w / 2 - 39 * unit,
        h * 0.12 - 11 * unit,
        78 * unit,
        22 * unit,
        11 * unit,
        navy,
      );
      text(
        "お年玉",
        w / 2,
        h * 0.12,
        14 * unit,
        "#fff9e7",
        66 * unit,
        null,
        0,
        heavy,
      );
      box(w * 0.16, h * 0.79, w * 0.68, h * 0.21, h * 0.105, navy);
      text(
        "飛距離",
        w * 0.3,
        h * 0.89,
        Math.min(h * 0.145, w * 0.044),
        "#fff9e7",
        w * 0.2,
        null,
        0,
        heavy,
      );
    },
    density,
  );
}
function prepareHud() {
  const style = getComputedStyle(game);
  const safe =
    ((parseFloat(style.getPropertyValue("--safe-bottom")) || 0) * H) /
    game.clientHeight;
  const w = Math.min(W * (P ? 0.96 : 0.62), P ? 610 : 755),
    h = H * 0.173,
    y = H - h - Math.max(0.036 * H, safe + 9);
  if (!art.numerals)
    art.numerals = { white: makeNumerals(false), gold: makeNumerals(true) };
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
    stopped = t >= g.stop;
  const { w, h, y, plate } = art.hud;
  const amount = prize(m, "hud");
  const digits = stopped ? art.numerals.gold : art.numerals.white;
  const at = g.anchors.findLast(([when]) => when <= t)?.[0] ?? -1;
  const bump = reduce ? 0 : Math.max(0, 1 - (t - at) / (stopped ? 0.32 : 0.2));
  const cx = W / 2;
  c.drawImage(plate, cx - w / 2, y, w, h);

  // 桁が増えた直後だけ筆先を右に払う。画面回転後も飛行時刻から復元する。
  if (!reduce && !stopped && m > 0) {
    const threshold = 10 ** Math.floor(Math.log10(m));
    if (distance(g, t - 0.18) < threshold) {
      const reach = distance(g, t - 0.09) < threshold ? 1 : 0.84;
      layer(cx + w * 0.36, y + h * 0.34, 1, 0, () => {
        c.scale((w * reach) / 390, h / 140);
        curve("M0 0L61 -19 40 -7 58 -10 4 14Z", "#d92235");
      });
    }
  }

  let len = 0;
  for (const ch of amount) len += digits[ch].advance;
  const sy = Math.min(h / 172, w / 480);
  const sx = Math.min(sy, (w * 0.83) / len);
  const height = Math.min(sy, Math.max(h / 320, sx * 1.58));
  layer(cx, y + h * 0.465, 1, -Math.atan((0.145 * h) / w), () => {
    c.scale(sx, height);
    let left = -len * 0.5;
    for (const ch of amount) {
      const { glyph, advance } = digits[ch];
      // 数字だけを中心から弾ませ、単位の位置と大きさは変えない。
      const pulse = !stopped && ch >= "0" && ch <= "9" ? 1 + 0.08 * bump : 1;
      c.drawImage(
        glyph,
        left + advance / 2 - 60,
        -68 * pulse,
        120,
        136 * pulse,
      );
      left += advance;
    }
  });
  const km = m >= 100000;
  const range = int(km ? Math.floor(m / 1000) : m);
  const size = Math.min(h * 0.145, w * 0.044);
  const baseline = y + h * 0.89;
  c.save();
  c.font = "400 " + size + "px " + heavy;
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.fillStyle = "#fff9e7";
  // 最大11桁と半幅のカンマ3個が収まる幅で、常に一の位から配置する。
  const digitWidth = Math.min(size * 0.8, (w * 0.31) / 12.5);
  let right = cx + w * 0.22;
  for (let i = range.length - 1; i >= 0; i--) {
    const ch = range[i];
    const width = ch === "," ? digitWidth / 2 : digitWidth;
    c.fillText(ch, right - width / 2, baseline, width * 0.94);
    right -= width;
  }
  c.textAlign = "right";
  c.fillText(km ? "km" : "m", cx + w * 0.3, baseline, w * 0.07);
  c.restore();
  if (stopped && bump > 0)
    fade(bump, () => {
      for (const side of [-1, 1]) {
        star(
          cx + side * w * 0.447,
          y + h * (side === 1 ? 0.25 : 0.68),
          h * 0.093,
          "#fff2a2",
        );
      }
    });
}
export { countHUD, prepareHud };
