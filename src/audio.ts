import { sounds } from "./media.ts";
import { pref } from "./dom.ts";
import {
  type Flight,
  beyond,
  beyondIndex,
  blazeTime,
  cloudTime,
  fallDuration,
  freezeTime,
  frostTime,
  heatTime,
  hitTime,
  metreBeats,
  moonIndex,
  orbitTime,
  planeTime,
  roofTime,
  spaceIndex,
  thawTime,
  tools,
  wallBeats,
} from "./rules.ts";
let ac: AudioContext | undefined,
  master: GainNode | undefined,
  bus: GainNode | null = null;
const bank: Record<string, { a: AudioBuffer; gain: number; offset: number }> =
  {};
const activeSounds = new Set<AudioBufferSourceNode>();
const decoded = (async () => {
  if (!window.OfflineAudioContext) return;
  const off = new OfflineAudioContext(2, 441, 44100);
  await Promise.all(
    Object.entries(sounds).map(async ([k, [gain, str]]) => {
      try {
        const response = await fetch(str);
        if (!response.ok) throw Error(String(response.status));
        const a = await off.decodeAudioData(await response.arrayBuffer());
        const pcm = a.getChannelData(0);
        const at = pcm.findIndex((v) => Math.abs(v) > 0.004);
        bank[k] = {
          a,
          gain,
          offset: Math.max(0, Math.min(0.09, (at - 40) / a.sampleRate)),
        };
      } catch (error) {
        console.warn("Audio unavailable", k, error);
      }
    }),
  );
})();
function prepareAudio() {
  if (!window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext({ latencyHint: "interactive" });
    master = ac.createGain();
    master.gain.value = pref.mute ? 0 : 0.6;
    let comp = ac.createDynamicsCompressor();
    comp.threshold.value = -11;
    comp.ratio.value = 6;
    master.connect(comp).connect(ac.destination);
  }
}
function audioStart() {
  prepareAudio();
  if (ac?.state === "suspended") ac.resume().catch(() => {});
}
function quiet() {
  // 場面が変わったら前の音源の再生と発音予約を終了する。
  for (const src of activeSounds) {
    src.onended = null;
    src.stop();
    src.disconnect();
  }
  activeSounds.clear();
  if (bus) bus.disconnect();
  bus = null;
}
function audioScene() {
  audioStart();
  quiet();
  if (!ac || !master) return;
  bus = ac.createGain();
  bus.connect(master);
}
function sample(
  id: string,
  delta = 0,
  mul = 1,
  rate = 1,
  duration = 0,
  endRate = rate,
) {
  const b = bank[id];
  if (!ac || !bus || !b) return;
  const src = ac.createBufferSource(),
    g = ac.createGain(),
    when = ac.currentTime + delta;
  activeSounds.add(src);
  src.onended = () => activeSounds.delete(src);
  src.buffer = b.a;
  src.playbackRate.setValueAtTime(rate, when);
  if (endRate !== rate)
    src.playbackRate.exponentialRampToValueAtTime(endRate, when + duration);
  g.gain.value = b.gain * mul;
  src.connect(g).connect(bus);
  if (id === "rush") {
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = b.a.duration;
    src.start(when);
    const level = b.gain * mul;
    // 炎の立ち上がりでは曲を保ち、突破直前の0.15秒だけ風と一緒に引く。
    if (duration > orbitTime) {
      g.gain.setValueAtTime(level, when + orbitTime - 0.215);
      g.gain.linearRampToValueAtTime(0.012, when + orbitTime - 0.15);
      g.gain.setValueAtTime(0.012, when + orbitTime - 0.01);
      g.gain.linearRampToValueAtTime(level, when + orbitTime + 0.06);
    }
    g.gain.setValueAtTime(level, when + duration - 0.21);
    g.gain.linearRampToValueAtTime(0, when + duration);
    src.stop(when + duration + 0.02);
    return;
  }
  src.start(when, b.offset);
  if (duration) {
    g.gain.setValueAtTime(b.gain * mul, when + duration * 0.86);
    g.gain.linearRampToValueAtTime(0, when + duration);
    src.stop(when + duration + 0.01);
  }
}
function payoff(q: number) {
  if (q === beyondIndex) {
    sample("skyChime", 0, 1, 0.76);
    sample("confirmation", 0.44, 1.1);
    return;
  }
  const rank = q < 2 ? "Small" : q < 4 ? "Medium" : q < 7 ? "Large" : "Rainbow";
  sample("overlayResult" + rank + "A", 0, 1.25);
  sample("skyKick", 0, 0.9);
  if (q >= moonIndex) sample("payGainRich", 0.24, 0.48);
}
function playFX(g: Flight) {
  audioScene();
  windFx(g);
  const tool = tools[g.w];
  sample("pageTurn", 0, 0.92, 1.38);
  sample("rush", 0, 1, 1, beyond(g) ? 29.3 : g.hang + 0.02);
  sample(tool[2], hitTime, 1.14, tool[3]);
  sample("skyKick", hitTime, 0.93);
  sample("skySoar", hitTime + 0.11, 0.54, 1.12);
  wallBeats.forEach((at, i) => {
    const rapid = i >= 2;
    // 連打が増えても音程の上限は従来の8枚目に合わせる。
    const pitchStep = i < 4 ? i : 3 + (4 * (i - 3)) / (wallBeats.length - 4);
    const gap = (wallBeats[i + 1] ?? roofTime) - at;
    const length = Math.min(0.365, gap * 1.62);
    if (!rapid) sample("pageTurn", at - 0.114, 0.86, 1.72 + i * 0.08, 0.33);
    sample(
      i % 2 ? "skyCrash" : "skyClap",
      at,
      rapid ? 0.47 : 0.67,
      1 + pitchStep * 0.113,
      length,
    );
    sample(
      "skyTomMid",
      at,
      rapid ? 0.63 : 0.82,
      0.86 + pitchStep * 0.127,
      Math.min(length, 0.22),
    );
  });
  metreBeats.forEach((t, i) => {
    sample("payGain", t, 0.48 - i * 0.022, 0.92 + i * 0.067, 0.193);
  });
  sample("skyBoom", roofTime, 1);
  sample("skyCrash", roofTime, 0.8);
  sample("skyShot", roofTime + 0.23, 0.55);
  for (const [t, s] of [
    [3.88, "skyChime"],
    [4.46, "skyShot"],
    [5.79, "skySoar"],
    [6.86, "skyShot"],
    [7.35, "skySoar"],
    [cloudTime, "skyBurst"],
    [cloudTime + 0.11, "skyChime"],
  ] as const) {
    if (t <= g.stop) sample(s, t, 0.63);
  }
  if (g.tier >= 2) {
    sample("skyKick", cloudTime, 0.84, 0.91, 0.37);
    sample("wind", planeTime - 0.44, 0.76, 1.64, 0.92, 0.45);
    sample("crossWind", planeTime - 0.21, 0.76, 1.37, 0.47, 0.74);
    sample("skyKick", planeTime, 0.74, 0.85, 0.29);
    // 凍り付く高い粒の音と、低い芯のある粉砕音。
    for (let i = 0; i < 5; i++)
      sample("skyChime", frostTime + i * 0.178, 0.39, 1.54 + i * 0.17, 0.19);
    sample("czStop3", freezeTime - 0.072, 0.64, 1.26, 0.32);
    sample("skyCrash", thawTime, 0.85, 1.73, 0.59);
    sample("skyBurst", thawTime, 0.77, 1.33, 0.48);
    sample("skyKick", thawTime, 0.89, 0.96);
    // 薄い風切り音に低い轟音が重なる。燃え尽きた回は風も音程も一気に抜ける。
    const burn = g.tier === 2 ? g.stop : orbitTime - 0.15;
    sample("crossWind", heatTime, 0.61, 0.63, burn - heatTime, 1.83);
    sample("driveIgnite", heatTime + 0.16, 0.57, 0.79, 0.62, 1.34);
    sample("skyBurst", blazeTime, 0.68, 0.76, 0.41);
    if (g.tier === 2) sample("pageTurn", g.stop, 0.64, 1.24, 0.31, 0.45);
  }
  if (g.tier >= spaceIndex) {
    sample("driveRise", orbitTime - 1.0, 0.67, 1.43, 0.85);
    sample("skyKick", orbitTime - 0.31, 0.71, 0.79, 0.16);
    sample("skyKick", orbitTime, 0.94, 0.73, 0.49);
    sample("driveRed", orbitTime, 0.97);
    sample("driveSpace", orbitTime, 0.65);
    sample("skyBoom", orbitTime, 0.96);
    sample("skySoar", orbitTime + 0.21, 0.72);
  }
  for (let i = 0; i < g.hits.length; i++) {
    const t = g.hits[i];
    sample("skySoar", t - 0.72, 0.61, 1 + i * 0.08, 0.72);
    sample(
      i < 1 ? "driveGreen" : i < 3 ? "driveRed" : "driveRainbow",
      t,
      0.85,
      1 + i * 0.06,
      1.16,
    );
    sample("skyBurst", t, 0.8, 1 + i * 0.1);
    sample("skyKick", t, 0.9);
    if (i < g.hits.length - 1 || beyond(g))
      sample("skyShot", t + 0.35, 0.64, 1.1 + i * 0.07, 0.55);
  }
  if (beyond(g)) {
    sample("driveRise", 27.78, 0.62, 1.28, 1.37);
    sample("driveRainbow", 29.24, 0.94);
    sample("skyChime", 29.3, 1.1, 1.48);
  } else {
    // BGM が切れて一拍とまり、落ちる本人に合わせて笛の音程を下げる。
    sample("skyTomMid", g.hang, 0.57, 0.72, 0.18);
    sample("skySoar", g.drop, 0.72, 1.5, fallDuration, 0.29);
    sample("wind", g.drop + 0.27, 0.55, 1.41, 0.51, 0.55);
    sample("stampCard", g.drop + 0.78, 0.69, 0.76, 0.23);
  }
  for (let t = 4.09, i = 0; t < g.stop - 0.08; t += t < 6 ? 0.29 : 0.2, i++)
    if (t < orbitTime - 0.31 || t > orbitTime + 0.26)
      sample("payGain", t, 0.15, 1 + 0.09 * (i % 6), 0.146);
}

// 風を強める位置はカメラと共通。溜めで音を引き、突き抜けた直後に風が追い付く。
function windFx(g: Flight) {
  if (!ac || !bus || !bank.wind) return;
  const src = ac.createBufferSource(),
    volume = ac.createGain();
  src.buffer = bank.wind.a;
  src.loop = true;
  src.connect(volume).connect(bus);
  activeSounds.add(src);
  src.onended = () => activeSounds.delete(src);
  const start = ac.currentTime;
  function set(t: number, level: number, pitch: number) {
    volume.gain.linearRampToValueAtTime(level * bank.wind.gain, start + t);
    src.playbackRate.linearRampToValueAtTime(pitch, start + t);
  }
  volume.gain.setValueAtTime(0, start);
  src.playbackRate.setValueAtTime(0.61, start);
  set(hitTime, 0, 0.61);
  for (const { at, span, hold, force } of g.impacts) {
    const pitch = 0.64 + at * 0.019,
      level = 0.26 + at * 0.011;
    if (at === orbitTime) {
      set(blazeTime, 0.8, 1.6);
      set(at - hold - 0.044, 1.04, 1.98);
      set(at - hold, 0.035, 0.63);
      set(at - 0.007, 0.035, 0.63);
    } else if (hold) {
      set(at - hold, level, pitch);
      set(at - 0.014, 0.06, pitch * 0.74);
    } else set(at, level, pitch);
    set(at + span * 0.2, level + 0.68 * force, pitch + 0.61 * force);
    set(Math.min(at + span * 0.74, g.stop + 0.3), level, pitch + 0.024);
    if (at === thawTime) {
      set(heatTime, 0.49, 1.02);
      if (g.tier === 2) {
        set(g.stop - 0.09, 0.89, 1.69);
        set(g.stop + 0.084, 0.028, 0.6);
      }
    }
    if (hold && at >= roofTime)
      sample("crossWind", at + 0.042, 0.84 * force, 1.02 + at * 0.022, 0.81);
  }
  set(g.stop + 0.53, 0, 0.69);
  src.start(start + hitTime);
  src.stop(start + g.stop + 0.54);
}

export {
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
};
