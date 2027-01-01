import { test as base, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { preview } from "vite";
const test = base.extend<{}, { origin: string }>({
  origin: [
    async ({}, use, worker) => {
      const debug = worker.project.name === "debug";
      execFileSync("npm", ["run", debug ? "build:debug" : "build"], {
        stdio: "pipe",
      });
      const server = await preview({
        build: { outDir: debug ? "dist-debug" : "dist" },
        preview: { host: "127.0.0.1", port: 0 },
      });
      try {
        const a = server.httpServer.address();
        if (!a || typeof a === "string") throw Error("Missing preview port");
        await use("http://127.0.0.1:" + a.port);
      } finally {
        await server.close();
      }
    },
    { scope: "worker" },
  ],
});
test.describe("タイトル画面のタップ", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("音の切り替えでは開始せず、背景をタップすると武器選択に進む", async ({
    page,
    origin,
  }) => {
    await page.goto(origin);
    const screen = page.locator("#screen");
    await expect(screen).toHaveAttribute("data-mode", "title");
    await page.locator("#sound").tap();
    await expect(screen).toHaveAttribute("data-mode", "title");
    await screen.tap({ position: { x: 195, y: 200 } });
    await expect(screen).toHaveAttribute("data-mode", "idle");
    await expect(page.locator(".choice")).toHaveCount(3);
  });
});

test("PC表示で3枠とも武器名が描画される", async ({ page, origin }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(origin);
  await page.locator("#start").click();
  await expect(page.locator("#screen")).toHaveAttribute("data-mode", "idle");

  // ボタンの読み上げ名だけでは、画面外に描いた文字を検出できない。
  const outlines = await page
    .locator("canvas#field")
    .evaluate((field: HTMLCanvasElement) => {
      const { width, height } = field;
      const ctx = field.getContext("2d")!;
      return [0.16, 0.48, 0.8].map((cx) => {
        const { data } = ctx.getImageData(
          (cx - 0.1) * width,
          0.75 * height,
          0.2 * width,
          0.1 * height,
        );
        // 武器名の縁取り色 #10142e
        let count = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i] === 16 && data[i + 1] === 20 && data[i + 2] === 46)
            count++;
        return count;
      });
    });
  for (const count of outlines) expect(count).toBeGreaterThan(100);
});

test("武器選択からリザルト、保存、リプレイまで", async ({
  page,
  origin,
}, info) => {
  const debug = info.project.name === "debug";
  const failures: string[] = [];
  let started = false;
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("console", (msg) => {
    if (msg.text().includes("Audio unavailable")) failures.push(msg.text());
  });
  page.on("request", (r) => {
    if (started && r.url().startsWith(origin))
      failures.push("飛行中の読み込み " + r.url());
  });
  page.on("response", (r) => {
    // 再読み込みとデバッグ入口からの遷移時には、キャッシュ検証の304が返ることがある。
    if (r.url().includes("/assets/") && !r.ok() && r.status() !== 304)
      failures.push(r.status() + " " + r.url());
  });
  await page.setViewportSize(
    debug ? { width: 1440, height: 900 } : { width: 390, height: 844 },
  );
  await page.clock.install();
  await page.goto(origin + (debug ? "/debug.html" : "/?demo=beyond&debug=1"));
  const screen = page.locator("#screen");
  const mode = (name: string) =>
    expect(screen).toHaveAttribute("data-mode", name);
  await mode("title");
  expect(
    await page.evaluate(() =>
      Array.from(document.fonts)
        .filter((f) => f.status === "loaded")
        .map((f) => f.family)
        .sort(),
    ),
  ).toEqual(["OttobiDela", "OttobiSans", "OttobiSerif"]);
  if (debug) {
    await expect(page.locator("#debug-dialog")).toBeVisible();
    await page.locator("#debug-tools select").first().selectOption("7");
    await page.getByRole("radio", { name: "宇宙の彼方" }).check();
    await page.locator("#debug-play").click();
  } else {
    await page.keyboard.press("d");
    await expect(page.locator("#debug-dialog")).toHaveCount(0);
    await page.locator("#sound").click();
    await expect(page.locator("#sound")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await page.evaluate(() => {
      Math.random = () => 0.06;
    });
    await page.locator("#start").click();
    await expect(page.locator(".choice").first()).toHaveAccessibleName(
      "ちくわ",
    );
  }
  await mode("idle");
  await expect(page.locator(".choice")).toHaveCount(3);
  if (debug)
    await expect(page.locator(".choice").first()).toHaveAccessibleName(
      "マグロ",
    );
  started = true;
  await page.locator(".choice").first().click();
  await mode("run");
  for (const gap of debug
    ? [
        830, 1110, 760, 1500, 4150, 860, 1720, 1060, 1300, 1130, 2850, 2350,
        2130, 1920, 1810, 1630, 2000, 950,
      ]
    : [810, 1000, 930, 3900, 850]) {
    await page.clock.fastForward(gap);
  }
  await mode("result");
  const msg = await page.locator("#status").textContent();
  expect(msg).toContain(debug ? "5000兆円" : "屋根を突き破った！");
  expect(msg?.includes("お試し")).toBe(debug);
  const post = new URL((await page.locator("#post").getAttribute("href"))!);
  expect(post.searchParams.get("text")).toBe(msg);
  expect(post.searchParams.get("url")).toBe(origin + "/");
  const saved = page.waitForEvent("download");
  await page.locator("#save").click();
  expect((await saved).suggestedFilename()).toMatch(/\.png$/);
  await page.locator("#again").click();
  await mode("idle");
  if (debug) {
    await page.locator("#debug-open").click();
    await expect(page.getByRole("radio", { name: "宇宙の彼方" })).toBeChecked();
    await page.getByRole("radio", { name: "雲の上・失速" }).check();
    await page.locator("#debug-play").click();
    await page.locator(".choice").last().click();
    await page.clock.fastForward(13400);
    await mode("run");
    await page.clock.fastForward(1200);
    await page.clock.fastForward(1600);
    await mode("result");
    await expect(page.locator("#status")).toContainText("雲の上");
  } else {
    started = false;
    await page.reload();
    await mode("title");
    await expect(page.locator("#best")).toBeVisible();
    await expect(page.locator("#sound")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  }
  expect(failures).toEqual([]);
});

if (process.env.MEASURE_FLIGHT === "1")
  test.describe("性能測定", () => {
    test.use({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2.75,
      isMobile: true,
      hasTouch: true,
    });
    test("実時間の飛行", async ({ page, origin }, info) => {
      test.skip(info.project.name !== "debug", "到達点を固定するため");
      test.setTimeout(85000);
      const session = await page.context().newCDPSession(page);
      await page.addInitScript(() => {
        let seed = 47;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const raf = window.requestAnimationFrame.bind(window);
        const rows: number[][] = [];
        Object.assign(window, { rows });
        window.requestAnimationFrame = (fn) =>
          raf((t) => {
            const start = performance.now();
            const run =
              document.getElementById("screen")?.dataset.mode === "run";
            fn(t);
            if (run) rows.push([t, performance.now() - start]);
          });
      });
      await page.goto(origin + "/debug.html");
      await page.locator("#debug-tools select").first().selectOption("7");
      await page.getByRole("radio", { name: "宇宙の彼方" }).check();
      await page.locator("#debug-play").click();
      await session.send("Emulation.setCPUThrottlingRate", { rate: 6 });
      await page.locator(".choice").first().click();
      await page.locator("[data-mode=result]").waitFor({ timeout: 40000 });
      const rows = await page.evaluate(
        () => (window as unknown as { rows: number[][] }).rows,
      );
      expect(rows.length).toBeGreaterThan(1);
      console.log("リザルトへの遷移 (ms)", rows.at(-1)![1].toFixed(1));
      console.log(
        "開始秒（-1は全体） / 回数 / コールバック時間 / 更新間隔 (ms, p50/p95/p99/最大) / 25ms超の間隔の数",
      );
      const frames = rows.slice(1).map(([t, cpu], i) => ({
        s: (t - rows[0][0]) / 1000,
        gap: t - rows[i][0],
        cpu,
      }));
      for (const s of [-1, 0, 3, 6, 9, 12, 15, 18, 21, 24, 27]) {
        const f = frames.filter((r) => s < 0 || (r.s >= s && r.s < s + 3));
        const stats = (a: number[]) => {
          a.sort((a, b) => a - b);
          return [0.5, 0.95, 0.99, 1]
            .map((p) => a[Math.ceil(p * a.length) - 1]?.toFixed(1))
            .join("/");
        };
        console.log(
          s,
          f.length,
          stats(f.map((r) => r.cpu)),
          stats(f.map((r) => r.gap)),
          f.filter((r) => r.gap > 25).length,
        );
      }
    });
  });

test("リザルトまでは再読み込みしても武器の種類と順番を維持する", async ({
  page,
  origin,
}, info) => {
  test.skip(info.project.name !== "production");
  await page.clock.install();
  const start = async (random: number) => {
    await expect(page.locator("#screen")).toHaveAttribute("data-mode", "title");
    await page.evaluate((value) => {
      Math.random = () => value;
    }, random);
    await page.locator("#start").click();
    return page
      .locator(".choice")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute("aria-label")),
      );
  };
  await page.goto(origin);
  const first = await start(0.06);
  expect(first).toHaveLength(3);
  await page.reload();
  expect(await start(0.7)).toEqual(first);
  await page.locator(".choice").first().click();
  await expect(page.locator("#screen")).toHaveAttribute("data-mode", "run");
  await page.reload();
  expect(await start(0.5)).toEqual(first);
  await page.locator(".choice").first().click();
  await page.clock.fastForward(31000);
  await expect(page.locator("#screen")).toHaveAttribute("data-mode", "result");
  await page.reload();
  const next = await start(0.06);
  expect(next.sort()).not.toEqual(first.sort());
});
