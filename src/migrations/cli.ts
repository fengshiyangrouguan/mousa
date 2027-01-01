import { readdirSync, readFileSync, lstatSync } from "node:fs";
import { join, basename } from "node:path";
import { parse } from "yaml";
import { preflight, status, type Source } from "./preflight";
// 仅允许传入库根目录。读取两个业务目录，拒绝链接，避免漏检或误扫库外文件。
const args = process.argv.slice(2);
if (args.length !== 1 || !args[0])
  throw Error("用法：npm run --silent preflight -- <库根目录>");
function scan(dir: string): Source[] {
  const folder = join(args[0], dir);
  if (lstatSync(folder).isSymbolicLink())
    throw Error(`请先核实目录链接：${dir}`);
  const files: Source[] = [];
  for (const f of readdirSync(folder, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  )) {
    const path = dir + "/" + f.name;
    if (f.isSymbolicLink()) throw Error(`请先核实文件链接：${path}`);
    if (f.isDirectory()) {
      files.push(...scan(path));
      continue;
    }
    if (!f.isFile() || !path.toLowerCase().endsWith(".md")) continue;
    const doc: Source = {
      path,
      name: basename(path).slice(0, -3),
      raw: "",
      meta: {},
    };
    files.push(doc);
    try {
      doc.raw = new TextDecoder("utf-8", { fatal: true }).decode(
        readFileSync(join(args[0], path)),
      );
      if (/^---[ \t]*\r?\n/.test(doc.raw)) {
        const head = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(doc.raw);
        if (!head) throw Error("属性区未闭合");
        const meta = parse(head[1]) ?? {};
        if (typeof meta !== "object" || Array.isArray(meta))
          throw Error("属性区不是映射");
        doc.meta = meta;
      }
    } catch (e) {
      doc.error = String(e);
    }
  }
  return files;
}
const { items, lessons, issues } = preflight(
  scan("02 Lexicon"),
  scan("01 Reading"),
);
const print = console.log;
print(
  "# Moûsa P5 · 只读预检\n\n本报告没有改写笔记。可迁移仅表示通过当前检查，不代表已经备份或可直接切换。旧版自动添加的词头不算已学词形；汇总只比较词条、词形和释义的组合。\n",
);
for (const [label, group] of [
  ["词条", items],
  ["课文", lessons],
] as const) {
  print(
    `${label} ${group.length}：` +
      ["可迁移", "需人工确认", "无法映射", "跳过"]
        .map((s) => s + " " + group.filter((i) => status(i) === s).length)
        .join("，") +
      "。\n",
  );
}
print(
  `模拟格位 ${items.reduce((n, i) => n + i.cells, 0)}，人工关联 ${items.reduce((n, i) => n + i.bindings, 0)}，首见记录 ${items.reduce((n, i) => n + i.origins, 0)}，课文事件定位 ${lessons.reduce((n, i) => n + i.mapped, 0)}/${lessons.reduce((n, i) => n + i.events, 0)}。\n`,
);
for (const issue of issues) print("- 全局索引异常：" + issue);
for (const it of [
  ...lessons,
  ...items.map((i) => ({
    ...i,
    events: undefined,
    mapped: undefined,
    summary: undefined,
  })),
]) {
  print(`\n## ${status(it)} · ${it.path}\n`);
  print(
    it.skip ??
      (it.events !== undefined
        ? `句块 ${it.rows}，事件 ${it.mapped}/${it.events}，原汇总组合 ${it.summary}`
        : `旧表行 ${it.rows}，模拟格位 ${it.cells}，人工关联 ${it.bindings}，首见 ${it.origins}`),
  );
  for (const msg of [...it.errors, ...it.review]) print("- " + msg);
}
