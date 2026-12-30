import { records } from "./word-records";
import { collectOnly } from "./form-table";
import { formKey, Index, parseEntry, strip, sentences, tokens } from "./core";
// 统一的来源索引：由例句保存的「文件 + 块 ID + 字符区间」推导反向边，不在课文里插入第二份来源数据。
export type Doc = { name: string; raw: string; meta: any };
export type Span = { id: string; from: number; to: number };
export function key(path: string) {
  return path.trim().split("/").pop()!.replace(/\.md$/, "").normalize("NFC");
}
export function target(s: any) {
  return key(
    String(s || "")
      .replace(/^\[\[/, "")
      .split(/[\]#|]/)[0],
  );
}
export class Relations {
  index: Index;
  origins = new Map<string, { doc: Doc; span: Span }[]>();
  constructor(
    public examples: Doc[],
    public lex: Doc[],
    public grammar: Doc[],
  ) {
    // 单元汇总不依赖正文双链，复用词条中的已学形式和人工定位。
    this.index = new Index(lex.flatMap(doc => parseEntry(doc.name, doc.raw, doc.meta) ?? []));
    for (const doc of examples) {
      const area =
        doc.raw.split(/^## 原文位置\s*$/m)[1]?.split(/^## /m)[0] || "";
      for (const hit of area.matchAll(
        /\[\[([^#\]\n]+)#\^(lx-[\w-]+)(?:\|[^\]\n]*)?\]\][ \t]*(?:·[ \t]*字符[ \t]*(\d+)[–—-](\d+))?/g,
      )) {
        const name = key(hit[1]);
        if (!this.origins.has(name)) this.origins.set(name, []);
        this.origins.get(name)!.push({
          doc,
          span: {
            id: hit[2],
            from: hit[3] ? Number(hit[3]) - 1 : 0,
            to: hit[4] ? Number(hit[4]) : Infinity,
          },
        });
      }
    }
  }
  // 区间为左闭右开，端点相接不算重叠。同一例句引用多个块只返回一次。
  find(name: string, ranges?: Span[]) {
    const hits = new Map<string, Doc>();
    for (const { doc, span: s } of this.origins.get(key(name)) || [])
      if (
        !ranges ||
        ranges.some((r) => r.id === s.id && r.from < s.to && r.to > s.from)
      )
        hits.set(doc.name, doc);
    return [...hits.values()];
  }
}
export const start = "<!-- lexis:lesson -->",
  end = "<!-- /lexis:lesson -->";
export function heading(id: string) {
  const m = id.match(/^ATH-(\d+)-(\d+)([AB])$/i);
  return m
    ? `Athenaze ${["", "I", "II"][Number(m[1])] || m[1]} · ${m[2]}${m[3].toUpperCase() === "A" ? "α" : "β"}`
    : id;
}
export function page(unit: string, body: string, date: string) {
  return `---\n单元: ${JSON.stringify(unit)}\n学习日期: ${date}\n---\n\n# ${heading(unit)}\n\n## 一、课文\n\n${body}\n\n${start}\n${end}\n\n## 六、个人笔记与疑问\n\n`;
}
function cell(s: string) {
  return s.replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ").trim() || "—";
}
function table(head: string[], rows: string[][]) {
  return [
    "| " + head.join(" | ") + " |",
    "|" + head.map(() => "---").join("|") + "|",
    ...rows.map((r) => "| " + r.map(cell).join(" | ") + " |"),
  ].join("\n");
}
// 卡片与单元汇总共用同一套释义解析。横向空白不能跨行，否则空义项会吞掉下一行英文。
export function meaning(doc: Doc, english = false) {
  const body = doc.raw.replace(/<!--[^]*?-->/g, "").replace(/\r/g, "");
  const section = body.split(/^##[ \t]+释义[ \t]*$/m)[1]?.split(/^##? /m)[0] ?? body;
  const values = [...section.matchAll(/^[ \t　]*(?:\*\*\d+\*\*[ \t　]*)?(英文)?释义[：:]([^\n]*)/gm)]
    .filter(m => Boolean(m[1]) === english)
    .map(m => m[2].replace(/\^sense-\d+\s*$/, "").trim()).filter(Boolean);
  return values.join("；") || String(english ? doc.meta.英文释义 || "" : doc.meta.释义 || doc.meta.gloss || "").trim();
}
function links(raw: string) {
  return [...raw.matchAll(/\[\[([^\]#|\n]+)/g)].map((m) => key(m[1]));
}
// 新增形态的来源取自手动填格位的事件，不把导入时已经认识的词形记成新学。
export function summarize(name: string, raw: string, db: Relations) {
  if (
    raw.split(start).length !== 2 ||
    raw.split(end).length !== 2 ||
    raw.indexOf(end) < raw.indexOf(start) ||
    !raw.slice(raw.indexOf(end)).includes("## 六、个人笔记与疑问")
  )
    return raw;
  const before = raw.slice(0, raw.indexOf(start)),
    after = raw.slice(raw.indexOf(end));
  const rows = sentences(before);
  const order = new Map<string, number>(),
    first = new Map<string, string>();
  for (const r of rows)
    for (const w of tokens(r.line)) {
      const k = target(w.target) || db.index.resolveWord(w, r.id)?.entry.name;
      if (k && !order.has(k)) {
        order.set(k, order.size);
        first.set(k, w.form);
      }
    }
  const src = (x: Doc) =>
    target(x.meta.首见单元) === key(name) ||
    target(x.meta.首见例句) === key(name);
  const words = db.lex
    .filter(src)
    .sort(
      (a, b) =>
        (order.get(a.name) ?? Infinity) - (order.get(b.name) ?? Infinity),
    )
    .map((x) => [`[[${x.name}]]`, first.get(x.name) || "", meaning(x)]);
  // 只在当前课文的派生视图合并。先按词条和规范化词形分组，再按分析去重，
  // 因而前后顺序不影响具体分析的优先级，也不会把同形异义词或不同格位合并。
  const groups = new Map<string, Map<string, string[]>>();
  const byBlock = new Map(rows.map(r=>[r.id, tokens(r.line)]));
  for (const {id,ordinal,form,label} of records(raw, "lexis:form")) {
    const w = byBlock.get(id)?.[ordinal-1];
    if (!w || formKey(w.form)!==formKey(form)) continue;
    const k = target(w.target) || db.index.resolveWord(w,id)?.entry.name;
    if (!k) continue;
    const group = JSON.stringify([k,formKey(form)]);
    if (!groups.has(group)) groups.set(group,new Map());
    const entries = groups.get(group)!;
    if (!entries.has(label)) entries.set(label,[`[[${k}]]`,w.form,label,`[[#^${id}|原句]]`]);
  }
  const forms = [...groups.values()].flatMap(entries=>{
    if(entries.size>1) entries.delete(collectOnly);
    return [...entries.values()];
  });
  const examples = db.find(name);
  const exampleNames = new Set(examples.map((e) => key(e.name))),
    byExample = new Set(examples.flatMap((e) => links(e.raw)));
  const grammar = db.grammar
    .filter(
      (g) =>
        src(g) ||
        links(before + after).includes(key(g.name)) ||
        byExample.has(key(g.name)) ||
        links(g.raw).some((k) => exampleNames.has(k)),
    )
    .map((g) => `- [[${g.name}]]`);
  const selections = examples.map((e) => {
    const quote = strip(
      (e.raw.split(/^## 原句\s*$/m)[1] || "")
        .split(/^## /m)[0]
        .replace(/<!--[^]*?-->/g, "")
        .trim()
        .replace(/\s+/g, " "),
    );
    return `- [[${e.name}]]${quote ? "　" + quote : ""}`;
  });
  const body = [
    "## 二、本课生词",
    table(["词条", "首见词形", "释义"], words),
    "## 三、本课新增词形",
    table(["词条", "词形", "分析", "出处"], forms),
    "## 四、本课语法",
    grammar.join("\n") || "暂无关联语法。",
    "## 五、重点例句",
    selections.join("\n") || "尚未摘录。",
  ].join("\n\n");
  return before + start + "\n\n" + body + "\n\n" + after;
}
