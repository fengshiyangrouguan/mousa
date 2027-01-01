// 仅将源码打包到内存。子进程只读用户指定的词典目录，不扫描其他仓库，也不输出正文。
const { buildSync } = require("esbuild");
const { spawnSync } = require("node:child_process");
if (!process.argv[2]) throw Error("请提供待检查的词典目录");
const build = buildSync({
  entryPoints: ["tests/lab/check-workspace.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  loader: { ".yaml": "text", ".md": "text" },
  write: false,
});
const child = spawnSync(process.execPath, ["-", process.argv[2]], {
  input: build.outputFiles[0].contents,
  stdio: ["pipe", "inherit", "inherit"],
});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
