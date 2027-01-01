import { canvas, game, pref, storage } from "./dom.ts";
import {
  type Flight,
  demos,
  drawWeapons,
  levels,
  lottery,
  postText,
  prize,
  tools,
} from "./rules.ts";
import {
  $,
  H,
  P,
  W,
  art,
  box,
  buffer,
  c,
  fade,
  reduce,
  setup,
  text,
  viewport,
} from "./paint.ts";
import {
  ac,
  audioScene,
  audioStart,
  bus,
  decoded,
  master,
  payoff,
  playFX,
  prepareAudio,
  sample,
} from "./audio.ts";
import { border, layout, poster, room, startY, titleInk } from "./poster.ts";
import {
  drawCutIn,
  makeDecal,
  panels,
  prepareCutins,
  preparePicker,
} from "./cutin.ts";
import {
  debugConfig,
  debugWeapons,
  dialog,
  initDebug,
  updateDebugButton,
} from "./debug.ts";
import { prepareBursts } from "./effects.ts";
import { flight } from "./rush.ts";
import { result, saveCard } from "./scenes.ts";
import { prepareHud } from "./prize.ts";
import { preparePictures, releasePicture } from "./load.ts";
import { prepareMotion } from "./motion.ts";
import { prepareStratosphere } from "./stratosphere.ts";
type Mode = "load" | "title" | "idle" | "run" | "result";
try {
  Object.assign(pref, JSON.parse(localStorage.getItem(storage) || "{}"));
} catch {}
let ready = false,
  mode: Mode = "load",
  g: Flight,
  choices: number[] = [],
  forced: number | null = null,
  raf = 0,
  clock = 0,
  from = 0,
  elapsed = 0;
function writePrefs() {
  try {
    localStorage.setItem(storage, JSON.stringify(pref));
  } catch {}
  $("sound").setAttribute("aria-pressed", String(!pref.mute));
  $("sound").title = pref.mute ? "音を出す" : "音を消す";
  $("sound").setAttribute("aria-label", $("sound").title);
  if (master && ac)
    master.gain.setTargetAtTime(pref.mute ? 0 : 0.6, ac.currentTime, 0.013);
  $("best").hidden = !pref.best;
  $("best").querySelector("span")!.textContent = "最高 " + prize(pref.best);
}
function move(id: string, x: number, y: number, w: number, h: number) {
  Object.assign($(id).style, {
    top: (y / H) * 100 + "%",
    left: (x / W) * 100 + "%",
    width: (w / W) * 100 + "%",
    height: (h / H) * 100 + "%",
  });
}
function size() {
  const w = game.clientWidth,
    h = game.clientHeight,
    a = w / h;
  const height = a < 1.1 ? Math.max(740, Math.min(960, 448 / a)) : 760;
  viewport(height * a, height, a < 1.1);
  const dpr = Math.min(2, Math.max(1.4, devicePixelRatio), 2900 / w);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  setup(canvas.getContext("2d"));
  c.scale(canvas.width / W, canvas.height / H);

  const { base, u } = layout(),
    cx = W / 2;
  game.style.setProperty("--u", (u * w) / W + "px");
  game.style.setProperty(
    "--z",
    Math.max(0.86, Math.min(w / W, P ? 1.32 : 1.6)) + "px",
  );
  game.classList.toggle("portrait", P);

  if (ready) prepareLayout();
  const sw = P ? 281 : 342,
    sh = P ? 73 : 82;
  move(
    "title",
    cx - (u * sw) / 2,
    startY(base, u) - (sh * u) / 2,
    sw * u,
    sh * u,
  );
  if (mode === "idle" || (mode === "run" && elapsed < 0.26))
    preparePicker(choices, fire);
  else panels.length = 0;
  const ww = P ? Math.min(W * 0.93, 465) : Math.min(W * 0.85, 744);
  move("end", cx - ww / 2, H - (P ? 133 : 104), ww, P ? 113 : 90);
  if (ready) draw(performance.now(), true);
}
function setMode(m: Mode) {
  mode = game.dataset.mode = m;
  if (m === "title" && !art.titleInk) prepareTitle();
  if (__DEBUG__) updateDebugButton(mode);
  from = performance.now();

  if (m === "run") {
    clock = from;
    elapsed = 0;
  }
  draw(from, true);
  requestDraw();
}
const weaponKey = storage + ".weapons";
function saveWeapons(ids: number[], completed: boolean) {
  try {
    localStorage.setItem(weaponKey, JSON.stringify({ ids, completed }));
  } catch {}
}
function pickWeapons() {
  let previous = choices;
  try {
    const saved = JSON.parse(localStorage.getItem(weaponKey) || "null");
    const ids = saved?.ids;
    if (
      Array.isArray(ids) &&
      ids.length === 3 &&
      new Set(ids).size === 3 &&
      ids.every((id) => Number.isInteger(id) && id >= 0 && id < tools.length)
    ) {
      if (saved.completed === false) return ids;
      previous = ids;
    }
  } catch {}
  const next = drawWeapons(previous);
  saveWeapons(next, false);
  return next;
}
function pick(demo: number | null = null) {
  if (mode === "run" || !ready) return;
  forced = __DEBUG__ && debugConfig ? debugConfig.tier : demo;
  choices =
    __DEBUG__ && debugConfig
      ? debugWeapons(debugConfig.slots, choices)
      : forced !== null
        ? drawWeapons(choices)
        : pickWeapons();
  delete art.room;
  delete art.titleInk;
  preparePicker(choices, fire);

  $("status").textContent = "武器を選べ！";
  $("post").removeAttribute("href");
  audioScene();
  sample("pageTurn", 0, 0.81);
  sample("driveIgnite", 0, 0.8);
  for (let i = 1; i <= 3; i++) sample("czStop" + i, 0.08 * i, 0.68);
  setMode("idle");
}
function fire(w: number) {
  if (mode !== "idle") return;
  g = lottery(w, forced);
  if (__DEBUG__ && debugConfig) g.demo = true;

  playFX(g);
  setMode("run");
}
function finish() {
  if (mode !== "run") return;
  if (!g.demo && g.m > pref.best) {
    g.record = true;
    pref.best = g.m;
    writePrefs();
  }
  $("status").textContent = postText(g);
  $("post").href =
    "https://twitter.com/intent/tweet?text=" +
    encodeURIComponent(postText(g)) +
    "&url=" +
    encodeURIComponent(location.origin + "/");
  audioScene();
  payoff(g.tier);
  setMode("result");
  if (!g.demo) saveWeapons(choices, true);
}
let drawnAt = -1000;
function draw(now: number, force = false) {
  if (!ready) return;
  // 発射はタップの瞬間に描画する。直後の最初の画面更新を間引かない。
  const firstFrame = mode === "run" && drawnAt === clock && now > clock;
  if (
    !force &&
    !firstFrame &&
    now - drawnAt <
      (mode === "run" || (mode === "idle" && now - from < 500)
        ? 12
        : reduce
          ? 250
          : 39)
  )
    return;
  drawnAt = now;
  const t = Math.max(0, (now - from) / 1000);
  if (mode === "run") {
    elapsed = Math.max(0, (now - clock) / 1000);
    if (elapsed >= g.finish) {
      finish();
      return;
    }
    if (!reduce && elapsed < 0.26 && panels.length) {
      drawCutIn(elapsed, choices.indexOf(g.w));
      return;
    }
    if (panels.length) panels.length = 0;
    flight(g, elapsed);
  } else if (mode === "result") {
    // 光のフェードは CSS に任せ、全画面の転写を繰り返さない。
    c.save();
    result(g, 1);
    c.restore();
    return;
  } else if (mode === "idle") drawCutIn(reduce ? 1 : t);
  else poster(reduce ? 0 : t);
  if (
    (mode === "idle" && forced !== null && !debugConfig) ||
    (mode === "run" && g.demo)
  ) {
    const x = mode === "run" ? W - (P ? 99 : 109) : W / 2;
    const yy = mode === "run" ? art.hud.badgeY : H - 26;
    box(x - 85, yy - 18, 170, 36, 18, "#762044");
    text(
      "お試し・" + (forced === null ? "ランダム" : levels[forced][0]),
      x,
      yy,
      16,
      "#fffac9",
      157,
    );
  }
  const k = 0.21;
  if (!reduce && t < k && mode !== "run")
    fade((1 - t / k) * 0.83, () => box(0, 0, W, H, 0, "#fff7c8"));
}
function requestDraw() {
  if (
    mode !== "result" &&
    !raf &&
    ready &&
    !document.hidden &&
    (!__DEBUG__ || !dialog().open)
  )
    raf = requestAnimationFrame(tick);
}
function tick(now: number) {
  raf = 0;
  if (document.hidden || (__DEBUG__ && dialog().open)) return;
  draw(now);
  requestDraw();
}
game.onclick = ({ target }) => {
  if (mode !== "title" || !(target instanceof Element)) return;
  if (target.closest("button:not(#start), dialog")) return;
  // テスト用の固定到達点はURLから初回だけ指定可能。通常のプレイは常にランダム。
  const key = new URLSearchParams(location.search).get("demo");
  pick(__DEBUG__ ? demos.get(key ?? "") : null);
};
$("again").onclick = () => pick();
$("save").onclick = () => saveCard(g);
$("sound").onclick = () => {
  pref.mute = !pref.mute;
  audioStart();
  writePrefs();
  if (!pref.mute && mode !== "run") {
    audioScene();
    sample("skyChime", 0, 0.75);
  }
};
// タブを戻したら飛行と音を同じ瞬間から再開する。
let hiddenAt: number | null = null;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    hiddenAt = performance.now();
    if (ac?.state === "running") ac.suspend().catch(() => {});
  } else if (hiddenAt !== null) {
    const paused = performance.now() - hiddenAt;
    if (mode === "run") clock += paused;
    from += paused;
    hiddenAt = null;
    requestDraw();
    if (bus && ac?.state === "suspended") ac.resume().catch(() => {});
  }
});
window.addEventListener("resize", size);
// 画面サイズに依存する絵だけを、起動時とサイズ変更時に作る。
function prepareTitle() {
  const { base, u } = layout();
  const roomH = base + 16 * u;
  art.room = buffer(W, roomH, () => room(roomH), 1.65);
  art.titleInk = buffer(W, H, titleInk, canvas.width / W);
}
function prepareLayout() {
  const scale = canvas.width / W;
  const endH = P ? 150 : 120;
  art.aim = buffer(W, H, () => room(H), 1.23);
  if (mode === "title" || mode === "load") prepareTitle();
  art.endRibbon = buffer(
    W,
    endH,
    () => {
      c.translate(0, endH - H);
      border(H - endH);
    },
    Math.min(2, scale),
  );
  prepareCutins();
  prepareBursts();
  prepareHud();
}
async function init() {
  writePrefs();
  // 起動時の準備中に全素材の展開を済ませ、プレイ中は圧縮データを参照しない。
  await Promise.all([
    ...[
      "400 35px OttobiDela",
      "800 35px OttobiSans",
      "800 35px OttobiSerif",
    ].map(async (spec) => {
      const loaded = await document.fonts.load(
        spec,
        "お年玉の準備中…0123456789",
      );
      if (!loaded.length) throw new Error("Missing font " + spec);
    }),
    decoded,
    preparePictures(),
  ]);
  prepareMotion();
  prepareStratosphere();
  art.decals = tools.map((_, i) => {
    const key = "tool" + i;
    const decal = makeDecal(art[key]);
    // 元画像はデバッグの武器指定欄でのみ再利用する。
    if (!__DEBUG__) releasePicture(key);
    return decal;
  });
  try {
    prepareAudio();
    if (ac?.state === "running") ac.suspend().catch(() => {});
  } catch {
    /* 操作をしないと音声出力を作れない環境はタップ時に再試行 */
  }
  size();
  prepareLayout();
  ready = true;
  setMode("title");
  if (__DEBUG__)
    initDebug({
      pick,
      requestDraw,
      draw,
      state: () => ({ forced, mode, from }),
    });
}
init().catch((e) => {
  $("loading").textContent = "準備に失敗しました。もう一度開いてください。";
  console.error(e);
});
