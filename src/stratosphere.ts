import {
  H,
  W,
  art,
  box,
  buffer,
  c,
  cream,
  curve,
  dot,
  fade,
  heavy,
  horizontal,
  layer,
  line,
  navy,
  plum,
  reduce,
  shine,
  star,
  text,
  vertical,
} from "./paint.ts";
import { PI, cut, ease } from "./physics.ts";
import { mel, portrait } from "./assets.ts";
import {
  blazeTime,
  cloudTime,
  freezeTime,
  frostTime,
  heatTime,
  planeTime,
  thawTime,
} from "./rules.ts";
import { burstLabel, splinters } from "./effects.ts";

// 追い越す機体、霜、氷の表裏、火球と火の粉は飛行中の描き込みを避けるため起動時に用意する。
function prepareStratosphere() {
  art.plane = buffer(1024, 430, airliner);
  art.snow = buffer(80, 80, () => {
    c.translate(40, 40);
    for (let k = 0; k < 6; k++) {
      line([0, 0, 0, 37], null, "#c7fcff", 5);
      line([-10, 15, 0, 25, 10, 15], null, "#fff", 4);
      c.rotate(PI / 3);
    }
  });
  art.shell = buffer(560, 606, () => crystal(false));
  art.iceFace = buffer(560, 606, () => crystal(true));
  art.rime = buffer(330, 330, () => {
    const a = art.air4;
    portrait(a, 165, 165, 330);
    c.globalCompositeOperation = "source-in";
    box(
      0,
      0,
      330,
      330,
      0,
      vertical(0, 330, "#fdfeff", "#affcff33", "#a3fcff55", "#fff"),
    );
  });
  prepareFire();
  art.iceShard = buffer(110, 158, () => {
    line([6, 33, 92, 4, 105, 62, 50, 152], "#91ebffcb", "#edffff", 5);
    line([9, 34, 91, 6, 59, 56], "#ebffff");
    line([59, 56, 91, 6, 103, 62, 50, 149], "#2d80d8a2");
    line([9, 34, 59, 56, 50, 149], "#e5ffff9c");
  });
}
function airliner() {
  const edge = "#1a3862",
    blue = "#2450a0";
  // 遠い翼と水平尾翼、垂直尾翼の順に重ねる。
  line([310, 167, 605, 18, 695, 20, 560, 167], "#afcce2", edge, 6);
  line([584, 32, 605, 18, 696, 18, 678, 35], "#ee3249");
  line([767, 153, 932, 15, 992, 15, 955, 163], "#ec2841", edge, 7);
  curve("M840 103Q922 96 980 39L976 62Q906 128 850 134Z", "#fff5d0");
  const shell =
    "M29 202Q47 181 113 155Q144 116 224 115L731 116Q859 117 984 151L999 168Q933 198 735 227Q509 253 186 241Q82 238 37 222Q19 215 29 202Z";
  curve(
    shell,
    vertical(114, 132, "#fff", "#fbffff", "#edf9ff", "#a8cbe5", "#749bc8"),
    edge,
    6,
  );
  curve("M42 216Q560 210 957 168Q607 238 143 232Q74 229 42 216", blue);
  curve("M35 209Q426 209 830 174L929 162Q560 214 37 216Z", "#f63544");
  curve("M107 162L147 135L205 133L197 161L143 169Z", "#123455", edge, 4);
  line([163, 134, 155, 168], null, "white", 6);
  line([126, 155, 149, 139, 163, 138], "#8feaff");
  for (let i = 0; i < 18; i++) {
    const x = 267 + i * 30;
    box(x - 2, 143, 19, 23, 8, "#a2b5c8");
    box(x, 145, 16, 18, 6, "#234a7c");
    box(x + 1, 145, 11, 6, 3, "#74ceff");
  }
  for (const x of [226, 816]) {
    box(x, 134, 23, 53, 7, null, "#8da8c8", 3);
    box(x + 4, 143, 14, 15, 4, blue);
  }
  line([832, 167, 985, 163, 1010, 173, 902, 196], "#b8d6ee", edge, 4);
  // 近い主翼とナセル。手前を通過するときに翼端の赤が見える。
  curve(
    "M322 188L541 183L758 365L802 363L791 388L675 404L345 222Z",
    vertical(185, 209, "#e8f7ff", "#fff", "#bbe1fa", "#608ac2"),
    edge,
    6,
  );
  line([555, 235, 680, 363, 770, 367, 680, 380], "#6f98c3");
  line([674, 403, 754, 368, 805, 355, 791, 389], "#eb3544", edge, 4);
  curve(
    "M469 252Q531 236 592 278L587 318Q491 333 462 320Z",
    vertical(243, 88, "#fff", "#9fcbfa", "#21477d"),
    edge,
    5,
  );
  dot(467, 286, 32, "#284980", "#fff", 7, 39);
  dot(467, 286, 21, "#192549", "#79a5c9", 3, 27);
  dot(467, 286, 7, "#bdefff");
  plum(878, 141, 19, "#ed2947", "#ffe57c");
}
function overtake(t: number) {
  const u = cut((t - planeTime + 0.73) / 1.34);
  if (u <= 0 || u >= 1) return;
  const v = reduce ? 0.5 : u;
  const w = Math.min(W * 1.32, H * 1.3) * (0.13 + 1.1 * v ** 1.28);
  const x = W * (1.12 - 0.89 * v - 0.78 * v ** 3),
    y = H * (0.115 + 0.136 * v + 0.86 * v ** 3.55);
  fade(cut(u * 6) * cut((1 - u) * 6), () => {
    layer(x, y, w / 1024, 0.14 - 0.3 * v, () => {
      for (const side of [-1, 1]) {
        const dy = side * 78;
        line(
          [425, dy, 2080, dy - 33, 2130, dy + 73, 425, dy + 13],
          horizontal(425, 1500, "#ffffffd9", "#fff5fd00"),
        );
      }
      c.drawImage(art.plane, -512, -215);
      if (u > 0.38 && u < 0.8) {
        const k = ease((u - 0.38) / 0.072);
        layer(-352, -154, k, -0.23, () => {
          text("！？", 0, 0, 104, "#ffde41", 255, "#162f5b", 19, heavy);
        });
      }
    });
  });
}
function crystal(front: boolean) {
  const rim = [
    [-247, -194],
    [-145, -281],
    [101, -290],
    [228, -228],
    [270, -36],
    [231, 193],
    [105, 286],
    [-106, 295],
    [-233, 230],
    [-271, 41],
  ];
  c.translate(280, 303);
  if (!front) {
    line(
      rim.flat(),
      vertical(-290, 580, "#edfaff", "#8beaff", "#62bfff", "#175092"),
      "#dbfaff",
      12,
    );
    shine(0, -15, 263, "#f5fffff7");
    return;
  }
  line(
    rim.flat(),
    vertical(-290, 580, "#c8ffffa8", "#91faff21", "#71dcff45", "#79b5ffd9"),
    "#edffff",
    6,
  );
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i],
      b = rim[(i + 1) % rim.length];
    const inside = (p: number[]) => p.map((k) => k * 0.78);
    const u = inside(a),
      v = inside(b);
    line(
      [...a, ...b, ...v, ...u],
      ["#faffffb8", "#00afff5a", "#8bffff94", "#4e77e794"][i % 4],
      "#ddffffb7",
      2,
    );
    line([...a, ...u, ...b], i % 2 ? "#30bdea69" : "#ffffff66");
    line([...a, ...b], null, i % 3 ? "#e4ffff" : "#78dcff", 8);
    if (i % 2 === 0) line([...b, ...v, v[0] * 0.79, v[1] * 0.73], "#ffffff97");
  }
  line([-253, 74, -251, 10, 49, -286, 116, -281], "#f3ffff68");
  line([-234, 128, -241, 103, 148, -264, 172, -251], "#f5ffff9c");
  line([235, -150, 246, -91, -102, 290, -153, 270], "#eeffff55");
  for (const [x, y, k] of [
    [-195, -156, 45],
    [162, 162, 42],
    [-140, 228, 26],
    [183, -201, 32],
  ]) {
    c.drawImage(art.snow, x - k / 2, y - k / 2, k, k);
  }
}
// 霜が髪と裾から伸び、厚い氷の向こうにぐるぐる目だけが残る。
function frozenMel(x: number, y: number, h: number, spin: number, t: number) {
  const f = cut((t - frostTime) / (freezeTime - frostTime)),
    solid = ease((f - 0.48) / 0.52);
  const tilt = reduce
    ? 0
    : Math.atan2(Math.sin(spin), Math.cos(spin)) * (1 - solid) -
      0.075 * solid +
      0.045 * Math.sin(9 * t) * solid;
  layer(x, y, h / 330, tilt, () => {
    fade(solid, () => c.drawImage(art.shell, -226, -244, 452, 488));
    mel(0, 0, 330, 4);
    fade(f * 0.61, () => c.drawImage(art.rime, -165, -165));
    for (let i = 0; i < 13; i++) {
      const p = splinters[i],
        u = cut((f - 0.043 * i) * 4);
      if (u === 0) continue;
      const xx = p.dx * (138 + 23 * p.z),
        yy = p.dy * 151,
        r = u * (11 + 12 * p.z);
      fade(u, () => c.drawImage(art.snow, xx - r, yy - r, r * 2, r * 2));
    }
    fade(solid, () => c.drawImage(art.iceFace, -226, -244, 452, 488));
    if (!reduce) {
      for (let i = 0; i < 6; i++) {
        const p = splinters[3 + i];
        const r = f * (9 + 14 * (0.5 + 0.5 * Math.sin(t * 14 + 2 * i)));
        star(p.dx * 188, p.dy * 218, r, "#fff");
      }
    }
  });
}
function scatterIce(x: number, y: number, h: number, dt: number) {
  if (dt < 0 || dt > 0.82 || reduce) return;
  const v = dt / 0.82;
  fade(1 - cut((v - 0.42) / 0.58), () => {
    for (let i = 0; i < 39; i++) {
      const p = splinters[i],
        s = h * (0.052 + 0.03 * p.th) * (0.61 + 0.72 * v);
      const d = 0.46 + v * (1.3 + p.speed);
      const xx = x + p.dx * d * h,
        yy = y + h * (p.dy * d + 1.93 * v * v);
      layer(xx, yy, s, (i % 2 ? -1 : 1) * (p.z + v * (4 + p.th)), () => {
        c.scale(0.3 + 0.7 * Math.abs(Math.cos(i + v * 11)), 1);
        c.drawImage(art.iceShard, -0.35, -0.5, 0.7, 1);
      });
    }
  });
}

// 先頭に丸みのある火球を作り、尾は左右や芯で伸びる周期を変える。
// 原点は頭上。抜ける方向と逆に炎を流すので回転する本人とは別に動かす。
function prepareFire() {
  art.heat = buffer(380, 380, () => {
    portrait(art.air4, 190, 190, 380);
    c.globalCompositeOperation = "source-in";
    box(
      0,
      0,
      380,
      380,
      0,
      vertical(0, 380, "#fff5a3", "#ff6c2512", "#ff341528", "#ff951baf"),
    );
  });
  art.fireHalo = buffer(372, 372, () => {
    shine(186, 186, 186, "#ff5514fb");
    shine(186, 186, 146, "#ff9f20ed");
  });
  art.fireTail = buffer(384, 640, () => {
    curve(
      "M190 6C62 6 20 110 38 212C62 339 122 352 111 469Q144 445 139 389C157 489 210 509 165 632C282 522 220 415 271 369Q258 438 308 474C275 346 373 233 350 131C332 49 278 6 190 6Z",
      vertical(
        0,
        640,
        "#ff282f",
        "#ff3814",
        "#ff6103",
        "#ff2200ca",
        "#fe361300",
      ),
    );
    curve(
      "M190 18C48 27 17 183 93 302Q83 256 97 233C92 303 167 345 155 433Q178 419 172 377C197 434 231 505 195 562C269 508 207 349 286 275Q279 293 292 323C355 163 340 22 190 18Z",
      vertical(
        20,
        545,
        "#ffe978",
        "#ffb908",
        "#ffda23",
        "#ff6d08b2",
        "#ff621700",
      ),
    );
    curve(
      "M190 22C66 22 35 162 123 269Q109 213 129 206C125 280 210 318 197 424C256 359 191 274 264 222L263 260C345 135 295 30 190 22Z",
      vertical(0, 414, "#fff", "#fffee0", "#fffbc2", "#ffcc1926"),
    );
  });
  art.fireWing = buffer(172, 512, () => {
    curve(
      "M26 12C110 44 147 113 132 192Q144 183 156 153C166 235 88 282 139 372Q100 354 94 312C84 379 39 434 70 506C-8 431 42 331 21 274C-14 193 92 122 26 12Z",
      vertical(
        0,
        506,
        "#fc2f2800",
        "#ff2816",
        "#ff3b00",
        "#f43505ec",
        "#ff300632",
      ),
    );
    curve(
      "M44 55C94 89 135 141 106 234Q122 225 137 202C130 234 94 253 105 315Q87 302 88 277C94 325 47 361 58 429C-2 320 73 290 28 229C39 154 81 163 44 55Z",
      vertical(40, 385, "#ff961805", "#ffb40b", "#ffed44", "#ff870600"),
    );
    curve(
      "M49 69C116 127 78 181 94 218Q103 185 112 183C101 211 111 230 82 271Q92 218 65 194L57 206Q77 150 49 69Z",
      "#fffccd",
    );
  });
  art.ember = buffer(36, 60, () => {
    curve("M18 2Q44 47 20 58Q-8 52 18 2Z", "#ff4b09");
    curve("M18 9Q32 47 21 53Q7 51 18 9Z", "#fffaa9");
  });
}
function burningMel(
  x: number,
  y: number,
  h: number,
  spin: number,
  t: number,
  heat: number,
) {
  const time = reduce ? 0 : t - heatTime;
  const swell = cut((t - heatTime) / 0.86);
  const plume = reduce
    ? 1
    : 1 + 0.059 * Math.sin(27 * time) + 0.032 * Math.sin(41 * time);
  // 前縁は髪に寄せ、尾だけを風に押し流す。
  const size = h * (0.79 + 0.39 * heat);
  const head = y - size * 0.53;
  const w = size * (1.08 + 0.06 * Math.sin(19 * time));
  fade(heat, () => {
    c.drawImage(art.fireHalo, x - size, y - size * 0.98, size * 2, size * 2);
    const tail = size * (1.21 + 1.01 * swell) * plume;
    c.drawImage(art.fireTail, x - w * 0.5, head, w, tail);
    for (const sign of [-1, 1]) {
      const phase = sign * 2 + time * 22;
      const width = size * (0.348 + 0.041 * Math.sin(phase));
      c.save();
      c.translate(
        x + sign * size * (0.241 + 0.029 * Math.sin(phase * 0.68)),
        head + size * 0.063,
      );
      c.scale(sign, 1);
      c.drawImage(
        art.fireWing,
        0,
        0,
        width,
        size * (1.05 + 0.57 * swell + 0.121 * Math.sin(phase)),
      );
      c.restore();
    }
  });
  mel(x, y, h, 4, spin);
  fade(heat * 0.65, () => portrait(art.heat, x, y, h, spin));
  // 火の粉は視線と数字を避けて外側へ飛ばす。
  if (reduce) return;
  fade(heat, () => {
    for (let i = 0; i < 38; i++) {
      const p = splinters[i],
        side = i % 2 ? -1 : 1;
      const u = (p.z + time * (0.91 + p.speed * 0.49)) % 1;
      const v = 1 - Math.abs(2 * u - 1) ** 3;
      const xx =
        x +
        side *
          size *
          (0.285 + 0.086 * p.th + 0.34 * u + 0.054 * Math.sin(u * 9 + i));
      const yy = head + size * (u * 1.49 - 0.24 + 0.08 * p.dx);
      const r = size * (0.01 + 0.007 * p.th) * v;
      if (yy > art.hud.labelY - h * 0.23 || r < 0.5) continue;
      c.drawImage(art.ember, xx - r * 0.5, yy - r, r, r * (2.6 + p.th * 0.29));
    }
  });
}
function highSkyCaption(t: number) {
  const label = (msg: string, scale = 0.082) =>
    text(
      msg,
      W * 0.5,
      art.hud.labelY,
      Math.min(49, W * scale),
      cream,
      W * 0.86,
      navy,
      8,
    );
  if (t < planeTime - 0.31) burstLabel(art.bursts.clouds, t - cloudTime);
  else if (t < planeTime + 0.53) label("飛行機より速いのだ！？", 0.072);
  else if (t < frostTime + 0.8) label("さ、寒いのだ…！");
  else if (t < thawTime) burstLabel(art.bursts.frozen, t - freezeTime + 0.13);
  else if (t < thawTime + 0.55) burstLabel(art.bursts.thaw, t - thawTime);
  else if (t < blazeTime) label("今度は熱いのだ！？");
  else burstLabel(art.bursts.blaze, t - blazeTime);
}

export {
  burningMel,
  frozenMel,
  highSkyCaption,
  overtake,
  prepareStratosphere,
  scatterIce,
};
