// 只允许发布到全新、非嵌套的副本。源库不打开写句柄；不复制符号链接或运行第三方脚本。
const fs = require("node:fs"),
  path = require("node:path"),
  { buildSync } = require("esbuild"),
  { JSDOM } = require("jsdom");
const opts = {
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
  loader: { ".yaml": "text", ".md": "text" },
};
const api = { exports: {} };
const built = buildSync({
  ...opts,
  entryPoints: ["tests/lab/copy-migration.ts"],
});
new Function("module", "require", built.outputFiles[0].text)(api, require);
const { migrate, passage } = api.exports;
const src = fs.realpathSync(process.argv[2]);
const dest = process.argv[3] && path.resolve(process.argv[3]);
if (
  dest &&
  (fs.existsSync(dest) ||
    !path.relative(src, fs.realpathSync(path.dirname(dest))).startsWith(".."))
)
  throw Error("请选择库外不存在的新目录");
const inputs = new Map();
function scan(dir) {
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, file.name);
    if (file.isSymbolicLink()) throw Error("副本不跟随链接");
    if (file.isDirectory()) scan(full);
    else if (file.isFile())
      inputs.set(
        path.relative(src, full).replaceAll("\\", "/"),
        fs.readFileSync(full),
      );
  }
}
scan(src);
const anchors = new Map();
const edits = new Map(),
  ids = new Set(),
  blocks = new Map();
const root = new JSDOM("<div></div>").window.document.querySelector("div");
const stats = {
  lessons: 0,
  anchored: 0,
  entries: 0,
  cells: 0,
  words: 0,
  origins: 0,
  unmatched: 0,
  firstLinks: 0,
};
for (const [key, bytes] of inputs)
  if (key.startsWith("01 Reading/") && key.endsWith(".md")) {
    stats.lessons++;
    const words = passage(bytes.toString(), key);
    if (words.length) stats.anchored++;
    for (const word of words) {
      const id = word.blockId + ":" + word.ordinal;
      if (blocks.has(id)) throw Error("句块冲突");
      blocks.set(id, word.form);
      anchors.set(word.blockId, path.basename(key, ".md"));
    }
  }
for (const [key, bytes] of inputs)
  if (/^02 Lexicon\/[^/]+\.md$/.test(key)) {
    try {
      const { result, after, cells, titleDiff } = migrate(
        bytes.toString(),
        root,
        path.basename(key, ".md"),
      );
      const meta = require("yaml").parse(result.split(/^---\r?$/m)[1]);
      const id = meta.首见例句.match(/#\^(lx-[a-z0-9-]+)\]\]$/)?.[1];
      const unit = anchors.get(id);
      if (
        !unit ||
        meta.首见单元 !== `[[${unit}]]` ||
        meta.首见例句 !== `[[${unit}#^${id}]]`
      )
        throw Error("首见链接无法回到原课文");
      stats.firstLinks++;
      if (titleDiff) console.log("采用与文件名一致的正文词头", key);
      if (ids.has(after.id)) throw Error("词条 ID 重复");
      ids.add(after.id);
      stats.entries++;
      stats.cells += cells;
      stats.words += after.words.length;
      stats.origins += after.origins.length;
      for (const w of after.words)
        if (
          blocks.get(w.id + ":" + w.ordinal)?.normalize() !== w.form.normalize()
        ) {
          stats.unmatched++;
          console.log(
            key,
            w.id,
            w.ordinal,
            w.form,
            blocks.get(w.id + ":" + w.ordinal),
          );
        }
      for (const [, , unit, id, n] of after.origins)
        if (!blocks.has(id + ":" + n) || anchors.get(id) !== unit)
          stats.unmatched++;
      edits.set(key, Buffer.from(result));
    } catch (error) {
      console.error(key);
      throw error;
    }
  }
console.log(stats);
if (!stats.entries || !stats.anchored || stats.unmatched)
  throw Error("核对未通过，未写出副本");
if (dest) {
  const id = "mousa-workspace-lab",
    dir = ".obsidian/plugins/" + id + "/";
  const plugin = buildSync({
    ...opts,
    entryPoints: ["tests/lab/workspace.ts"],
    external: ["obsidian", "@codemirror/*"],
    define: { MOUSA_COPY: JSON.stringify(dest.replaceAll("\\", "/")) },
  });
  edits.set(dir + "main.js", Buffer.from(plugin.outputFiles[0].contents));
  edits.set(
    dir + "manifest.json",
    Buffer.from(
      JSON.stringify({
        id,
        name: "Moûsa 验收副本",
        version: "0.16.0",
        minAppVersion: "1.6.0",
        isDesktopOnly: true,
        author: "Moûsa",
        description: "仅在迁移副本中验证标签词条面板",
      }),
    ),
  );
  edits.set(
    ".obsidian/community-plugins.json",
    Buffer.from(JSON.stringify(["obsidian-style-settings", id])),
  );
  edits.set(
    "90 Templates/词条模板.md",
    fs.readFileSync("src/adapters/markdown/workspace-template.md"),
  );
  // 不携带正在使用的窗格布局，避免副本启动时自动打开旧工作区的临时页面。
  inputs.delete(".obsidian/workspace.json");
  fs.mkdirSync(dest);
  for (const [key, bytes] of new Map([...inputs, ...edits])) {
    const file = path.join(dest, key);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes, { flag: "wx" });
    if (!fs.readFileSync(file).equals(bytes)) throw Error("副本写入校验失败");
  }
  console.log("已校验副本", dest);
}
