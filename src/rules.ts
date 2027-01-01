import type { sounds } from "./media.ts";

// くじは武器を決めた瞬間に一度だけ。提示する確率は共通、到達率は武器別。
const tools: [
  name: keyof typeof profiles,
  soundText: string,
  effect: keyof typeof sounds,
  speed: number,
  spin: number,
  kick?: number,
][] = [
  ["ちくわ", "ぺちっ！", "chikuwa", 1, 1, 0],
  ["けん玉", "カポン！", "skyTomMid", 1.24, -1],
  ["ハリセン", "スパァン！", "skyClap", 1.12, 1],
  ["除夜の鐘", "ゴォーン！", "templeBell", 1, -1, 0],
  ["聖剣・初日の出", "キィン！", "laserBurst", 1, 1, 0.26],
  ["フライパン", "ゴイーン！", "fryingPan", 1, -1, 0.26],
  ["長ねぎ", "ペシッ！", "skyClap", 1.64, -1],
  ["マグロ", "ビターン！", "tuna", 1, 1, 0.6],
  ["羽子板", "パコーン！", "paddleHit", 1, -1, 0.26],
  ["ばねパンチ", "ボヨーン！", "springPunch", 1, 1, 0.26],
];

// 先頭だけは屋根での終了率、残りは各地点以遠への到達率（％）。
type Rates = [
  roof: number,
  cloud: number,
  space: number,
  moon: number,
  jupiter: number,
  neptune: number,
  beyond: number,
];
const profiles = {
  ちくわ: [0, [55, 20, 7, 7, 7, 5, 3]],
  長ねぎ: [0, [0, 86, 18, 16, 6, 0.5, 0.2]],
  ハリセン: [0, [1, 98, 12, 10, 4, 0.5, 0.1]],
  けん玉: [0, [10, 60, 55, 55, 9, 0.5, 0.3]],
  羽子板: [0, [3, 82, 68, 26, 6, 0.5, 0.1]],
  フライパン: [0, [14, 62, 30, 24, 13, 3, 1]],
  ばねパンチ: [0, [12, 55, 46, 45, 43, 1, 0.3]],
  マグロ: [1, [18, 39, 19, 18, 18, 10, 0.6]],
  除夜の鐘: [2, [1, 80, 75, 40, 10, 5, 0.4]],
  "聖剣・初日の出": [3, [0, 100, 100, 80, 40, 6, 4]],
} satisfies Record<string, [number, Rates]>;
const rarity = tools.map(([name]) => profiles[name][0]);
// 月・火星を6:5、木星・土星・天王星を4:3:3に分けても整数になる単位で累積。
const tickets = 110000;
const limits = tools.map(([name]) => {
  const [roof, cloud, space, moon, jupiter, neptune, beyond] = profiles[
    name
  ][1].map((v) => Math.round((v * tickets) / 100));
  const inner = (moon - jupiter) / 11,
    outer = (jupiter - neptune) / 10;
  return [
    roof,
    tickets - cloud,
    tickets - space,
    tickets - moon,
    tickets - moon + 6 * inner,
    tickets - jupiter,
    tickets - jupiter + 4 * outer,
    tickets - jupiter + 7 * outer,
    tickets - neptune,
    tickets - beyond,
    tickets,
  ];
});
// 飛距離はゲーム上のコース。単位は m。行は、到達先・区間の下限・上限・丸め幅。
const levels: [name: string, min: number, max: number, step: number][] = [
  ["屋根", 100, 134, 1],
  ["町の上空", 135, 3775, 1],
  ["雲の上", 3776, 99999, 1],
  ["宇宙", 100000, 384399000, 1000],
  ["月", 384400000, 564400000, 100000],
  ["火星", 78000000000, 99000000000, 100000],
  ["木星", 620000000000, 680000000000, 100000],
  ["土星", 1280000000000, 1590000000000, 100000],
  ["天王星", 2720000000000, 3065000000000, 100000],
  ["海王星", 4350000000000, 4850000000000, 100000],
  ["宇宙の彼方", 50000000000000, 50000000000000, 100000],
];
const spaceIndex = 3,
  moonIndex = 4,
  beyondIndex = 10;
const beyond = (g: Flight): g is Vanished => g.tier === beyondIndex;

const demos = new Map([
  ["short", 0],
  ["town", 1],
  ["cloud", 2],
  ["space", 3],
  ["moon", 4],
  ["mars", 5],
  ["jupiter", 6],
  ["saturn", 7],
  ["uranus", 8],
  ["neptune", 9],
  ["beyond", 10],
]);
const last = <T>(ls: T[]) => ls.at(-1),
  between = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const int = new Intl.NumberFormat("ja-JP").format;
function drawWeapons(previous: number[] = [], rnd = Math.random) {
  const pool = tools.map((_, i) => i);
  for (let j = 0; j < 3; j++) {
    const k = j + Math.floor(rnd() * (pool.length - j));
    [pool[j], pool[k]] = [pool[k], pool[j]];
  }
  if (pool.slice(0, 3).every((k) => previous.includes(k)))
    pool[Math.floor(rnd() * 3)] = pool[3];
  return pool.slice(0, 3).sort((a, b) => rarity[a] - rarity[b]);
}
const money = (n: number) => int(n * 100) + "円";
function prize(n: number, mode: "compact" | "hud" = "compact") {
  const num = n * 100;
  let result = "";
  for (const [u, suffix] of [
    [1e12, "兆"],
    [1e8, "億"],
    [1e4, "万"],
    [1, ""],
  ] as const) {
    const value = Math.floor(num / u) % 10000;
    if (mode === "hud" && result)
      result += String(value).padStart(4, "0") + suffix;
    else if (value) result += value + suffix;
  }
  return (result || "0") + "円";
}
const lengthText = (n: number) =>
  n >= 100000 && n % 1000 === 0 ? int(n / 1000) + " km" : int(n) + " m";

function arrival(g: Flight) {
  const site = levels[g.tier][0];
  if (beyond(g)) return "宇宙の彼方へ！";
  return g.tier >= moonIndex || !g.tier ? site + "を貫通！" : site + "に到達！";
}
function postText(g: Flight) {
  const description = beyond(g)
    ? "宇宙の彼方に消えていった…！"
    : g.tier === 0
      ? "屋根を突き破った！"
      : levels[g.tier][0] +
        (g.tier >= moonIndex ? "まで突き破った！" : "まで飛んでいった！");
  return (
    (g.demo ? "【お試し】" : "") +
    tools[g.w][0] +
    "でめるちゃもの厄をふっ飛ばしたら、本人が" +
    description +
    (beyond(g) ? "\nいいやつだった・・・" : "") +
    "\n\n飛距離 " +
    lengthText(g.m) +
    "\nお年玉 " +
    prize(g.m) +
    " ゲット！\n#めるちゃもお年玉"
  );
}
const beat = 60 / 181;
const hitTime = 0.46,
  cloudTime = 8.11,
  planeTime = 9.25,
  frostTime = 9.87,
  freezeTime = 10.8,
  thawTime = 35 * beat,
  heatTime = 37 * beat,
  blazeTime = 39.5 * beat,
  orbitTime = 43 * beat;
// 5枚目と9枚目に入る間隔から、テンポと破壊音の高さを同時に切り替える。
const wallBeats: { at: number; pitchStep: number }[] = [];
for (const [count, gap, pitchStep] of [
  [4, 0.315, 0],
  [4, 0.21, 4],
  [12, 0.075, 7],
]) {
  for (let i = 0; i < count; i++) {
    const previous = last(wallBeats);
    wallBeats.push({
      at: previous ? previous.at + gap : 0.8,
      pitchStep,
    });
  }
}
const roofStart = last(wallBeats)!.at + 0.075,
  roofTime = roofStart + 0.1,
  townStart = roofTime + 0.59,
  townCaptionEnd = townStart + 1.32;
const fallDuration = 0.88,
  emptyBeat = 0.17;
// 8.5拍、7.5拍、6.5拍、6拍、5.5拍、5拍。海王星の時刻は維持する。
const planetBeats = [51.5, 59, 65.5, 71.5, 77, 82].map((b) => b * beat);
const milestones: [number, number][] = [
  [hitTime, 0],
  ...wallBeats.flatMap(({ at }, i) => {
    // 壁を破った瞬間から次の壁（最後は屋根）までに1mずつ4回加算する。
    const interval = ((wallBeats[i + 1]?.at ?? roofStart) - at) / 4;
    return [0, 1, 2, 3].map<[number, number]>((step) => [
      at + step * interval,
      i * 4 + step + 1,
    ]);
  }),
  // 最後の壁の4m/75msを下回らず、雲まで区間ごとの対数増加率を上げる。
  [3.87, levels[0][1]],
  [townStart, levels[1][1]],
  [4.46, 160],
  [5.79, 500],
  [cloudTime, 3776],
  [orbitTime, 100000],
  [45 * beat, 1000000],
  [48 * beat, 10000000],
  [50 * beat, 100000000],
  ...planetBeats.map<[number, number]>((t, i) => [t, levels[moonIndex + i][1]]),
  [29.24, levels[beyondIndex][1]],
];
interface Trip {
  w: number;
  tier: number;
  m: number;
  demo: boolean;
  hits: number[];
  anchors: [number, number][];
  finish: number;
  stop: number;
  spin: number;
  impacts: Impact[];
  record?: boolean;
}
type Vanished = Trip & { hang: null; drop: null };
type Falling = Trip & { hang: number; drop: number };
type Flight = Falling | Vanished;
const maxDuration = 30;

function lottery(
  w: number,
  preview: number | null = null,
  rnd = Math.random,
): Flight {
  const demo = preview != null;
  const roll = rnd() * tickets;
  const tier = demo ? preview : limits[w].findIndex((limit) => roll < limit);
  const [, base, limit, step] = levels[tier];
  const m = demo
    ? tier === 2
      ? limit
      : base
    : base + Math.floor(rnd() * (Math.floor((limit - base) / step) + 1)) * step;
  const hits = planetBeats.slice(0, Math.max(0, tier - moonIndex + 1));
  const anchors = milestones.filter(([, v]) => v <= m);
  const nextMilestone = milestones[anchors.length];
  if (tier === 2) {
    // 雲の上で止まる回も、氷が砕けてから摩擦熱でひと燃えする。
    const progress = Math.log(m / base) / Math.log(limit / base);
    anchors.push([blazeTime + 0.78 * progress, m]);
  }
  const [t, a] = last(anchors)!;
  if (a < m) {
    const [next, b] = nextMilestone || [29.3, 4850000000000];
    const dt =
      tier >= moonIndex
        ? (0.68 * Math.log(m / a)) / Math.log(limit / base)
        : ((next - t) * Math.log(m / a)) / Math.log(b / a);
    anchors.push([t + dt, m]);
  }
  const stop = last(anchors)![0];
  // 突破の瞬間に抽選が止まるときも、最後の貫通が見えてから落ちる。
  const lastBreak = last(hits) ?? (tier >= spaceIndex ? orbitTime : roofTime);
  const trip = {
    w,
    tier,
    m,
    demo,
    hits,
    anchors,
    stop,
    spin: tools[w][4],
    impacts: impacts(hits, stop),
  };
  if (tier === beyondIndex)
    return { ...trip, drop: null, hang: null, finish: maxDuration };
  const hang = Math.max(stop + 0.33, lastBreak + 0.83);
  const drop = hang + 0.61;
  return { ...trip, hang, drop, finish: drop + fallDuration + emptyBeat };
}
function distance(g: Flight, t: number) {
  if (t < hitTime) return 0;
  if (t >= g.stop) return g.m;
  for (let i = 1; i < g.anchors.length; i++) {
    const [s, m] = g.anchors[i - 1],
      [u, n] = g.anchors[i];
    if (t >= u) continue;
    // 壁の区間は次の加算まで表示を保ち、雲までは停止直前も加速を続ける。
    if (u <= roofTime || m === n) return m;
    const p = between((t - s) / (u - s));
    const k =
      i === g.anchors.length - 1 && u > cloudTime && u !== orbitTime
        ? 1 - (1 - p) ** 2
        : p;
    return Math.min(n - 1, Math.floor(m * (n / m) ** k));
  }
  return g.m;
}
function level(m: number) {
  return levels.findLastIndex((l) => l[1] <= m);
}
// ケースごとの終点を変えず、絵の進行と風を同じ時刻に合わせる。
type Impact = { at: number; hold: number; force: number; span: number };
function impacts(hits: number[], stop: number): Impact[] {
  return [
    ...wallBeats.slice(0, 3).map(({ at }, i) => ({
      at,
      hold: 0.085,
      force: 0.51 + i * 0.105,
      span: i === 2 ? 0.51 : 0.58 - i * 0.31,
    })),
    { at: roofTime, hold: 0.115, force: 1, span: 0.7 },
    ...[4.46, 5.79, 6.86].map((at) => ({
      at,
      hold: 0,
      force: 0.46,
      span: 0.55,
    })),
    { at: cloudTime, hold: 0.12, force: 1, span: 0.76 },
    { at: planeTime, hold: 0, force: 0.71, span: 0.55 },
    { at: thawTime, hold: 0.107, force: 0.96, span: 0.76 },
    { at: orbitTime, hold: 0.15, force: 1.13, span: 0.92 },
    ...hits.map((at, i) => ({
      at,
      hold: 0.135,
      force: 0.97 + i * 0.032,
      span: 0.83,
    })),
    { at: 28.26, hold: 0.11, force: 0.87, span: 0.77 },
  ].filter((e) => e.at <= stop);
}

export {
  type Falling,
  type Flight,
  arrival,
  between,
  beyond,
  beyondIndex,
  blazeTime,
  cloudTime,
  demos,
  distance,
  drawWeapons,
  rarity,
  fallDuration,
  freezeTime,
  frostTime,
  heatTime,
  hitTime,
  int,
  lengthText,
  level,
  levels,
  lottery,
  maxDuration,
  money,
  moonIndex,
  orbitTime,
  planeTime,
  planetBeats,
  postText,
  prize,
  roofStart,
  roofTime,
  spaceIndex,
  thawTime,
  tools,
  townStart,
  townCaptionEnd,
  wallBeats,
};
