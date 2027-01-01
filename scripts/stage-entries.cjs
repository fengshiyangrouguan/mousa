/** 离线迁移只从完整备份读入，写到一个全新的暂存目录。脚本没有原库写权限需求。
 * 先复用已验收的空间归属、首见与引用改址检查，再校验每篇的个人段落和正式阅读索引。 */
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  yaml = require("yaml");
const { JSDOM } = require("jsdom");
const root = new JSDOM("<main></main>").window.document.querySelector("main");
const api = { exports: {} };
const built = require("esbuild").buildSync({
  stdin: {
    contents: `export {migrate} from './tests/lab/copy-migration';export {readingIndex} from './src/application/reading-index';`,
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "cjs",
  bundle: true,
  write: false,
  loader: { ".yaml": "text", ".md": "text" },
});
new Function("module", "require", built.outputFiles[0].text)(api, require);
const { migrate, readingIndex } = api.exports;
const source = path.resolve(process.argv[2]),
  dest = path.resolve(process.argv[3]);
assert(!fs.existsSync(dest), "暂存目录必须不存在");
const docs = [],
  files = new Map();
const headings = ["释义", "词源与构词", "搭配", "个人笔记", "形态"];
for (const file of fs.readdirSync(source).filter((x) => x.endsWith(".md"))) {
  const raw = fs.readFileSync(path.join(source, file), "utf8");
  const name = file.slice(0, -3);
  const stats = migrate(raw, root, name);
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  // 保留释义区里的手写注释；只去掉旧模板的示范文字，不删除任何真实搭配或块号。
  const text = stats.result.replace(
    /<!-- 一段一个搭配，独立编号。格式：\r?\n\*\*01\*\* xxx\r?\nxxx\r?\n适用义项：\[\[#\^sense-xx\|xxxx\]\] \^pattern-xx -->/g,
    "",
  );
  const head = text.indexOf("## 释义"),
    end = text.indexOf("## 形态");
  assert(head > 0 && end > head);
  const blocks = text.slice(head, end).split(/^## 搭配[ \t]*\r?$/m);
  assert(blocks.length <= 2);
  const body = [
    blocks[0].replace(/(\r?\n)+$/, ""),
    "## 词源与构词",
    "## 搭配",
    blocks[1]?.replace(/^(\r?\n)+|(\r?\n)+$/g, ""),
    "## 个人笔记",
    text.slice(end),
  ]
    .filter(Boolean)
    .join(nl + nl);
  const result = text.slice(0, head) + body;
  assert.deepEqual(
    [...result.matchAll(/^## (.*)$/gm)].map((m) => m[1]),
    headings,
  );
  const meta = yaml.parse(result.split("---")[1]);
  assert.deepEqual(Object.keys(meta), [
    "首见单元",
    "首见例句",
    "学习日期",
    "tags",
  ]);
  for (const key of ["首见单元", "首见例句", "学习日期"])
    assert.equal(meta[key], yaml.parse(raw.split("---")[1])[key]);
  for (const line of raw.split(/\r?\n/))
    if (line.startsWith(">") || line.includes("^pattern-01"))
      assert(result.includes(line), file + JSON.stringify(line));
  docs.push({ name, raw: result, meta });
  files.set(file, { result, stats });
}
const index = readingIndex(docs);
assert.deepEqual(index.issues, []);
assert.equal(index.entries.length, docs.length);
const report = { entries: 0, forms: 0, words: 0, origins: 0, senses: 0 };
for (const entry of index.entries) {
  const { stats } = files.get(entry.name + ".md");
  assert(entry.structured);
  assert.equal(entry.structured.lexeme.id, stats.after.id);
  assert.equal(entry.structured.facts.size, stats.cells);
  assert.equal(entry.occurrences.length, stats.after.words.length);
  assert.deepEqual(
    entry.structured.lexeme.senses.map((s) => [s.id, s.text, s.english]),
    stats.after.meanings.map((s) => [s.id, s.zh, s.en]),
  );
  report.entries++;
  report.forms += stats.cells;
  report.words += entry.occurrences.length;
  report.origins += (
    entry.structured.raw.match(/^<!-- mousa:first /gm) || []
  ).length;
  report.senses += entry.structured.lexeme.senses.length;
}
fs.mkdirSync(dest);
for (const [file, { result }] of files)
  fs.writeFileSync(path.join(dest, file), result, { flag: "wx" });
console.log(report);
