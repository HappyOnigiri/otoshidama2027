import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  reporter: "list",
  use: { browserName: "chromium", channel: "chrome", acceptDownloads: true },
  projects: [{ name: "production" }, { name: "debug" }],
});
