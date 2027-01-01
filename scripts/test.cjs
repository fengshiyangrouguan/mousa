// 在独立目录编译当前源码。测试不得依赖上次发布留下的 main.js，也不写回正式插件。
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { buildSync } = require("esbuild");
const root = path.resolve(__dirname, "..");
process.chdir(root);
// 临时目录位于项目内，Node 可以沿父目录找到宿主替身和 CodeMirror。
const temp = fs.mkdtempSync(path.join(root, ".mousa-test-"));
const bundle = path.join(temp, "main.js");
const run = (file, env = {}) =>
  execFileSync(process.execPath, [file], {
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
try {
  const options = {
    loader: { ".yaml": "text", ".md": "text" },
    bundle: true,
    platform: "node",
    format: "cjs",
  };
  for (const file of fs.readdirSync("tests/unit").sort()) {
    if (!file.endsWith(".test.ts")) continue;
    buildSync({
      ...options,
      entryPoints: [`tests/unit/${file}`],
      outfile: bundle,
      packages: "external",
    });
    run(bundle);
  }
  buildSync({
    ...options,
    entryPoints: ["src/main.ts"],
    outfile: bundle,
    external: ["obsidian", "@codemirror/*"],
  });
  run("tests/integration/plugin.cjs", { MOUSA_TEST_BUNDLE: bundle });
} finally {
  // 只清理本次执行创建的单个构建产物，不递归删除任何目录。
  if (fs.existsSync(bundle)) fs.unlinkSync(bundle);
  fs.rmdirSync(temp);
}
