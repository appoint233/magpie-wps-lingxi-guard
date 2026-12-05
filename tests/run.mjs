// 测试入口：node tests/run.mjs
//
// 不直接用 `node --test <glob>`，因为 glob 位置参数在 Node 20 下不受支持
// （会被当作字面路径），而 `node --test tests/` 在 Node 24 下会把目录当模块解析。
// 这里自己枚举 tests/*.test.mjs，再显式传给 `node --test`，
// 不依赖 shell 或 Node 的 glob 行为。新增测试文件无需改动 package.json。
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const files = readdirSync(dir)
  .filter((name) => name.endsWith(".test.mjs"))
  .sort()
  .map((name) => path.join(dir, name));

if (files.length === 0) {
  console.error("tests/ 下没有找到 *.test.mjs");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
if (result.error) console.error(result.error);
process.exit(result.status ?? 1);
