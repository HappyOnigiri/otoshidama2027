import { $, art } from "./paint.ts";
import { demos, drawWeapons, levels, spaceIndex, tools } from "./rules.ts";
interface DebugControls {
  draw: (now: number, force: boolean) => void;
  requestDraw: () => void;
  pick: () => void;
  state: () => { forced: number | null; mode: string; from: number };
}
type DebugConfig = { slots: (number | null)[]; tier: number | null };
let debugConfig: DebugConfig | null = null;
const dialog = () => $("debug-dialog");

// 指定枠の武器は抽選前に除外し、残りの枠だけを重複なしで埋める。
function debugWeapons(slots: (number | null)[], previous: number[]) {
  if (slots.every((w) => w === null)) return drawWeapons(previous);
  const free = tools.map((_, i) => i).filter((i) => !slots.includes(i));
  return slots.map(
    (w) => w ?? free.splice(Math.floor(Math.random() * free.length), 1)[0],
  );
}
function updateDebugButton(mode: string) {
  const debugOpen = $("debug-open");
  debugOpen.hidden = !debugConfig || mode === "run";
  debugOpen.textContent =
    mode === "idle" && debugConfig
      ? "設定変更　" +
        (debugConfig.tier === null ? "ランダム" : levels[debugConfig.tier][0])
      : "デバッグ設定";
}
function initDebug({ draw, pick, requestDraw, state }: DebugControls) {
  const debugDialog = dialog(),
    debugOpen = $("debug-open");
  const dialogForm = $("debug-form");
  const selects: HTMLSelectElement[] = [];
  let draft: DebugConfig;
  const url = new URLSearchParams(location.search);
  const findTier = demos.get(url.get("demo") ?? "") ?? null;
  const randomConfig = () => ({
    slots: [null, null, null],
    tier: null,
  });
  const render = () => {
    selects.forEach((select, i) => {
      const w = draft.slots[i];
      select.value = String(w ?? "");
      select.parentElement!.dataset.selected = select.selectedOptions[0].text;
      const img = select.previousElementSibling!;
      const thumb = img.firstElementChild as HTMLCanvasElement;
      thumb.hidden = w === null;
      img.lastChild!.textContent = w === null ? "？" : "";
      if (w !== null) {
        const icon = art["tool" + w];
        const ctx = thumb.getContext("2d")!;
        thumb.width = Math.round((thumb.height * icon.width) / icon.height);
        ctx.drawImage(icon, 0, 0, thumb.width, thumb.height);
      }
    });
    dialogForm.querySelector<HTMLInputElement>(
      'input[value="' + (draft.tier ?? "") + '"]',
    )!.checked = true;
  };
  const open = () => {
    const { mode, forced, from } = state();
    if (mode === "run" || debugDialog.open) return;
    const saved = debugConfig || {
      slots: [null, null, null],
      tier: mode === "title" ? findTier : forced,
    };
    draft = { slots: [...saved.slots], tier: saved.tier };
    render();
    draw(Math.max(performance.now(), from + 500), true);
    debugDialog.showModal();
    debugDialog.scrollTop = 0;
  };
  for (let i = 0; i < 3; i++) {
    const label = document.createElement("label");
    const img = document.createElement("span");
    img.setAttribute("aria-hidden", "true");
    const thumb = document.createElement("canvas");
    thumb.height = 168;
    img.append(thumb, document.createTextNode("？"));
    const select = document.createElement("select");
    select.setAttribute("aria-label", "武器 " + (i + 1));
    select.add(new Option("ランダム", ""));
    tools.forEach(([name], j) => select.add(new Option(name, String(j))));
    select.onchange = () => {
      const w = select.value === "" ? null : Number(select.value);
      const other = draft.slots.indexOf(w);
      if (w !== null && other >= 0) draft.slots[other] = draft.slots[i];
      draft.slots[i] = w;
      render();
    };
    selects.push(select);
    label.append(img, select);
    $("debug-tools").append(label);
  }
  [
    "ランダム",
    ...levels.map(([name], i) =>
      i === spaceIndex ? "大気圏突破" : i === 2 ? "雲の上・失速" : name,
    ),
  ].forEach((name, n) => {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "destination";
    radio.value = n ? String(n - 1) : "";
    radio.onchange = () => {
      draft.tier = n ? n - 1 : null;
      render();
    };
    const tag = document.createElement("span");
    tag.textContent = name;
    label.append(radio, tag);
    $("debug-sites").append(label);
  });
  dialogForm.onsubmit = (e) => {
    e.preventDefault();
    debugConfig = draft;
    debugDialog.close();
    pick();
  };
  $("debug-close").onclick = () => debugDialog.close();
  $("debug-reset").onclick = () => {
    draft = randomConfig();
    render();
  };
  $("debug-exit").onclick = () => location.replace("index.html");
  debugDialog.addEventListener("close", () => {
    draw(performance.now(), true);
    requestDraw();
  });
  debugOpen.onclick = open;
  document.addEventListener("keydown", (e) => {
    if (
      e.code === "KeyD" &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.repeat &&
      !e.isComposing
    )
      open();
  });
  if (url.get("debug") === "1") {
    debugConfig = { slots: [null, null, null], tier: findTier };
    updateDebugButton(state().mode);
    open();
  }
}

export { debugConfig, debugWeapons, dialog, initDebug, updateDebugButton };
