import assert from "node:assert/strict";
import { test } from "node:test";
import { countLines, exceedsLimit } from "../tools/check-lines.ts";
test("空行・コメント・末尾に改行のない行も数える", () => {
  assert.equal(countLines(""), 0);
  assert.equal(countLines("// comment\n\nlast"), 3);
  for (const eol of ["\n", "\r\n", "\r"]) {
    const full = ("x" + eol).repeat(1000);
    assert.equal(countLines(full), 1000);
    assert(!exceedsLimit(full));
    assert(exceedsLimit(full + "x"));
    assert(exceedsLimit(full + eol));
  }
});
