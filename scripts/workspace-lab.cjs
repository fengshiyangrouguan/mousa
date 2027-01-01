// 每次创建新目录，不接受已有库路径。实验插件与正式构建没有共同入口。
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { buildSync } = require("esbuild");
const id = "mousa-workspace-lab";
const copy = process.env.MOUSA_COPY;
const build = buildSync({
  define: copy
    ? { MOUSA_COPY: JSON.stringify(path.resolve(copy).replaceAll("\\", "/")) }
    : {},
  entryPoints: [path.resolve(__dirname, "../tests/lab/workspace.ts")],
  bundle: true,
  loader: { ".yaml": "text", ".md": "text" },
  platform: "node",
  format: "cjs",
  external: ["obsidian", "@codemirror/*"],
  write: false,
});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "Mousa-P55-"));
const plugin = path.join(dir, ".obsidian", "plugins", id);
fs.mkdirSync(plugin, { recursive: true });
fs.writeFileSync(path.join(plugin, "main.js"), build.outputFiles[0].contents);
fs.writeFileSync(
  path.join(plugin, "manifest.json"),
  JSON.stringify(
    {
      id,
      name: copy ? "Moûsa 验收副本" : "Moûsa Lab",
      author: "Moûsa",
      version: "0.16.0",
      minAppVersion: "1.6.0",
      description: "隔离验收：标签词条面板与词形变化。",
      isDesktopOnly: true,
    },
    null,
    2,
  ),
);
fs.writeFileSync(
  path.join(dir, "试读.md"),
  "# 试读\n\nὁ γεωργὸς ἐν τῷ ἀγρῷ ἐργάζεται.\n\nἀγρός · [[第二变格法]] #名词\n",
);
fs.writeFileSync(
  path.join(dir, "第二变格法.md"),
  "# 第二变格法\n\n#名词 #阳性\n",
);
// 新实验库仅初始化一次。升级已有实验库时不得覆盖学习者改写过的模板。
const templates = path.join(dir, "90 Templates");
fs.mkdirSync(templates);
fs.copyFileSync(
  path.resolve(__dirname, "../src/adapters/markdown/workspace-template.md"),
  path.join(templates, "词条模板.md"),
  fs.constants.COPYFILE_EXCL,
);
console.log(dir);
