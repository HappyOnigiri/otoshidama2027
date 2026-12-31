import { execFileSync } from "node:child_process";
import { readFileSync, lstatSync, existsSync } from "node:fs";
export function countLines(text: string) {
  if (!text) return 0;
  const rows = text.split(/\r\n?|\n/);
  return rows.length - Number(rows.at(-1) === "");
}
export function exceedsLimit(text: string) {
  return countLines(text) > 1000;
}
if (import.meta.main) {
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  ).split("\0");
  let max = 0,
    longest = "";
  for (const file of files) {
    if (
      !file ||
      file === "package-lock.json" ||
      !existsSync(file) ||
      !lstatSync(file).isFile()
    )
      continue;
    const data = readFileSync(file);
    if (data.includes(0)) continue;
    const text = data.toString("utf8");
    const lines = countLines(text);
    if (lines > max) {
      max = lines;
      longest = file;
    }
    if (exceedsLimit(text)) {
      console.error(
        `${file} は ${lines} 行です。1,000 行以内になるよう分割してください。`,
      );
      process.exitCode = 1;
    }
  }
  console.log(`最長 ${longest} (${max} 行)`);
}
