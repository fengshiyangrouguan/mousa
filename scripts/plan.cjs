// 只在内存打包独立入口，不覆盖插件 main.js，也不在笔记库落地中间文件。
const { buildSync } = require("esbuild");
const { spawnSync } = require("node:child_process");
const bundle = buildSync({
  entryPoints: ["src/migrations/plan-cli.ts"],
  loader: { ".yaml": "text", ".md": "text" },
  platform: "node",
  format: "cjs",
  bundle: true,
  write: false,
});
const child = spawnSync(process.execPath, ["-", ...process.argv.slice(2)], {
  input: bundle.outputFiles[0].contents,
  stdio: ["pipe", "inherit", "inherit"],
});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
