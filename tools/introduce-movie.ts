import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium, type Page } from "@playwright/test";
import { build, preview } from "vite";
import { tools, townCaptionEnd } from "../src/rules.ts";

const fps = 30,
  rate = 48000,
  titleFrames = fps,
  pickFrame = 48;
const frames = pickFrame + Math.ceil(townCaptionEnd * fps);
const names = ["マグロ", "除夜の鐘", "聖剣・初日の出"];
const output = resolve("tmp/introduce.mp4");

declare global {
  interface Window {
    movieAudio: OfflineAudioContext;
    captionSeen: boolean;
  }
}

async function record(page: Page, url: string, work: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Audio unavailable")) errors.push(m.text());
  });
  await page.addInitScript(
    ({ ids, samples, rate }) => {
      localStorage.setItem(
        "mel-ottobi-27.1.weapons",
        JSON.stringify({ ids, completed: false }),
      );
      // ゲームの音声グラフをそのまま使い、選択時の音の切り替えまで手動で進める。
      class MovieAudio extends OfflineAudioContext {
        constructor() {
          super(1, samples, rate);
          window.movieAudio = this;
        }
        override async resume() {} // ゲーム操作で実時間再生を始めない
      }
      Object.assign(window, { AudioContext: MovieAudio });
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
        if (this.canvas.id === "field" && value === "家がちっちゃいのだ！")
          window.captionSeen = true;
        original.call(this, value, ...args);
      };
    },
    {
      ids: names.map((name) => tools.findIndex((t) => t[0] === name)),
      samples: (frames * rate) / fps,
      rate,
    },
  );
  await page.clock.install({ time: new Date(0) });
  await page.clock.pauseAt(new Date(10000));
  await page.goto(url);
  await page.locator('[data-mode="title"]').waitFor({ state: "attached" });
  // タイトルのフェードが終わってから、Canvas 外のスタートボタンも含めて撮る。
  await page.locator("#start").waitFor({ state: "visible" });
  await page.clock.fastForward(500);
  for (let i = 0; i < titleFrames; i++) {
    await page.screenshot({
      path: join(work, i + ".jpg"),
      quality: 97,
    });
    await page.clock.fastForward(
      Math.round(((i + 1) * 1000) / fps) - Math.round((i * 1000) / fps),
    );
  }
  await page.evaluate(() => document.getElementById("start")!.click());
  assert.deepEqual(
    await page
      .locator(".choice")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("aria-label"))),
    names,
  );
  for (let i = 0; i < frames; i++) {
    if (i === frames - 1)
      await page.evaluate(() => {
        window.captionSeen = false;
      });
    if (i)
      await page.clock.fastForward(
        Math.round((i * 1000) / fps) - Math.round(((i - 1) * 1000) / fps),
      );
    if (i === pickFrame) {
      const audio = page.evaluate(async (pickTime) => {
        const ctx = window.movieAudio;
        const paused = ctx.suspend(pickTime);
        const result = ctx.startRendering();
        await paused;
        Math.random = () => 0.5;
        document
          .querySelector<HTMLButtonElement>('.choice[aria-label="除夜の鐘"]')!
          .click();
        await OfflineAudioContext.prototype.resume.call(ctx);
        const pcm = (await result).getChannelData(0);
        if (!pcm.some((value) => Math.abs(value) > 0.01))
          throw Error("ゲーム音が無音です");
        let data = "";
        const bytes = new Uint8Array(pcm.buffer);
        for (let i = 0; i < bytes.length; i += 16384)
          data += String.fromCharCode(...bytes.subarray(i, i + 16384));
        return btoa(data);
      }, pickFrame / fps);
      await writeFile(
        join(work, "audio.raw"),
        Buffer.from(await audio, "base64"),
      );
    }
    const data = await page.evaluate(
      () =>
        document
          .querySelector<HTMLCanvasElement>("#field")!
          .toDataURL("image/jpeg", 0.97)
          .split(",")[1],
    );
    await writeFile(
      join(work, i + titleFrames + ".jpg"),
      Buffer.from(data, "base64"),
    );
  }
  assert.deepEqual(errors, []);
  assert(
    await page.evaluate(() => window.captionSeen),
    "最終フレームにセリフが表示されませんでした",
  );
}

async function shoot(work: string) {
  const outDir = join(work, "build");
  await build({ build: { outDir }, logLevel: "warn" });
  const server = await preview({
    build: { outDir },
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  try {
    const browser = await chromium.launch({ channel: "chrome" });
    try {
      const page = await browser.newPage({
        viewport: { width: 540, height: 960 },
        deviceScaleFactor: 2,
        reducedMotion: "no-preference",
      });
      await record(page, server.resolvedUrls!.local[0], work);
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
}

for (const cmd of ["ffmpeg", "ffprobe"]) execFileSync(cmd, ["-version"]);
await mkdir("tmp", { recursive: true });
const work = await mkdtemp(resolve("tmp/introduce-"));
try {
  await shoot(work);
  const movie = join(work, "movie.mp4");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-framerate",
    String(fps),
    "-i",
    join(work, "%d.jpg"),
    "-f",
    "f32le",
    "-ar",
    String(rate),
    "-ac",
    "1",
    "-i",
    join(work, "audio.raw"),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "16",
    "-af",
    `afade=t=out:st=${frames / fps - 0.2}:d=0.2,adelay=${(titleFrames * rate) / fps}S`,
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-movflags",
    "+faststart",
    movie,
  ]);
  const { streams } = JSON.parse(
    execFileSync(
      "ffprobe",
      ["-v", "error", "-show_streams", "-of", "json", movie],
      { encoding: "utf8" },
    ),
  );
  assert.equal(Number(streams[0].nb_frames), titleFrames + frames);
  assert(
    Math.abs(Number(streams[1].duration) - (titleFrames + frames) / fps) <
      1 / fps,
  );
  assert.equal(streams[1].codec_name, "aac");
  await rename(movie, output);
  console.log(output);
} finally {
  await rm(work, { recursive: true, force: true });
}
