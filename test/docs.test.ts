import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

test("docs の Markdown と AGENTS.md のドキュメント索引が一致する", () => {
  const agents = readFileSync("AGENTS.md", "utf8");
  const index = agents.split(/^## ドキュメント索引$/m)[1]?.split(/^## /m)[0];
  assert.ok(index, "AGENTS.md にドキュメント索引が必要です");
  const links = Array.from(
    index.matchAll(/\]\((\/docs\/[^)#]+\.md)(?:#[^)]*)?\)/g),
    (match) => decodeURIComponent(match[1]),
  );
  const files = readdirSync("docs", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md"))
    .map((file) => "/docs/" + file.replaceAll("\\", "/"));
  assert.deepEqual(new Set(links), new Set(files));
});
