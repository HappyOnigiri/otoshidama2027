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
