// 每次创建新目录，不接受已有库路径。实验插件与正式构建没有共同入口。
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { buildSync } = require("esbuild");
const id = "mousa-workspace-lab";
const build = buildSync({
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
      name: "Moûsa Lab",
      author: "Moûsa",
      version: "0.11.0",
      minAppVersion: "1.6.0",
      description: "验证隔离编辑器，手动保存仅写入 Moûsa Lab 词条目录。",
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
console.log(dir);
