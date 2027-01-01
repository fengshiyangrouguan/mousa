import { readingIndex, type Entry, type Index } from "./reading-index";
import { key, target } from "../adapters/markdown/links";
export { key, target };
import catalog from "../../markers.json";
import { senses } from "../adapters/markdown/senses";
import { sameOccurrence } from "../adapters/markdown/word-records";
import {
  type Word,
  strip,
  sentences,
  tokens,
} from "../adapters/markdown/reading-text";
import { formKey } from "../languages/ancient-greek/normalization";
// 统一的来源索引：由例句保存的「文件 + 块 ID + 字符区间」推导反向边，不在课文里插入第二份来源数据。
export type Doc = { name: string; raw: string; meta: any };
export type Span = { id: string; from: number; to: number };
// 扫描时的 01 是虚拟默认值。明确义项链接和手动选择优先，不靠修改笔记来初始化。
export function occurrenceSense(entry: Entry, id: string, word: Word) {
  return (
    word.target.match(/#\^sense-(\d+)$/)?.[1] ||
    entry.occurrences.find(sameOccurrence(id, word))?.sense ||
    "01"
  );
}
/** 两个视图和汇总必须逐坐标判断首见。多个格位即使写法相同，也不能把先前学过的格位染成新词。 */
export function lessonReadings(
  index: Index,
  entry: Entry,
  w: Word,
  id: string,
  source: string,
  sense: string,
): { form: string; order: number; labels: string[]; origin: string }[] {
  const data = entry.structured;
  const pick = entry.occurrences.find(sameOccurrence(id, w))?.label;
  const unit = key(source);
  const newSense =
    !!unit &&
    (target(entry.firstUnit) === unit ||
      target(entry.senseUnits.get(sense)) === unit);
  return index.matches(w, id).flatMap((hit) => {
    if (
      hit.entry !== entry ||
      (pick && hit.ref !== pick) ||
      (!pick && hit.candidateOnly)
    )
      return [];
    const fact = data.facts.get(hit.ref)!;
    const origin = data.origins.get(hit.ref);
    const fresh = origin && target(origin[2]) === unit;
    if (!newSense && !fresh) return [];
    const form = fact.cell.pattern;
    return [
      {
        form,
        order: entry.formOrder.get(formKey(form)) ?? Infinity,
        labels: [hit.label],
        origin: fresh ? origin[3] : id,
      },
    ];
  });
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
    this.index = readingIndex(lex);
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
  return `---\n单元: ${JSON.stringify(unit)}\n学习日期: ${date}\n---\n\n# ${heading(unit)}\n\n## 一、课文\n\n${body}\n\n${start}\n${end}\n\n## 五、个人笔记与疑问\n\n`;
}
function cell(s: string) {
  return (
    s
      .replace(/\|/g, "\\|")
      .replace(/[\r\n]+/g, " ")
      .trim() || "—"
  );
}
function table(head: string[], rows: string[][]) {
  return [
    "| " + head.join(" | ") + " |",
    "|" + head.map(() => "---").join("|") + "|",
    ...rows.map(
      (r) => "| " + r.map((v) => (v === "" ? "" : cell(v))).join(" | ") + " |",
    ),
  ].join("\n");
}
function links(raw: string) {
  return [...raw.matchAll(/\[\[([^\]#|\n]+)/g)].map((m) => key(m[1]));
}
// 汇总只按课文中实际出现的词形分行。不从变格表扩展未出现的形式，也不把词典形伪造为例句。
function vocabulary(
  name: string,
  db: Relations,
  rows: ReturnType<typeof sentences>,
) {
  const entries = new Map(db.index.entries.map((e) => [key(e.name), e]));
  const docs = new Map(db.lex.map((d) => [key(d.name), d]));
  type Line = {
    form: string;
    order: number;
    senses: Set<string>;
    analyses: Set<string>;
    origins: Set<string>;
  };
  const words = new Map<string, Map<string, Line>>();
  for (const { id, line } of rows)
    for (const w of tokens(line)) {
      const entry = w.target
        ? entries.get(target(w.target))
        : db.index.resolveWord(w, id)?.entry;
      if (!entry) continue;
      const sense = occurrenceSense(entry, id, w);
      for (const declared of lessonReadings(
        db.index,
        entry,
        w,
        id,
        name,
        sense,
      )) {
        const k = key(entry.name),
          group = formKey(declared.form);
        if (!words.has(k)) words.set(k, new Map());
        const forms = words.get(k)!;
        if (!forms.has(group)) {
          forms.set(group, {
            form: declared.form,
            order: declared.order,
            senses: new Set(),
            analyses: new Set(),
            origins: new Set<string>(),
          });
        }
        const row = forms.get(group)!;
        row.senses.add(sense);
        row.origins.add(declared.origin);
        for (const label of declared.labels) row.analyses.add(label);
      }
    }
  // Map 保留首次出现顺序。续行留空重复的词条和名词属性，释义按本行实际使用的义项组合。
  const groups = new Map<string, string[][]>();
  for (const [k, forms] of words) {
    const doc = docs.get(k)!;
    const item = entries.get(k)!;
    const pos = String(item.pos || "未分类").trim();
    if (!groups.has(pos)) groups.set(pos, []);
    const list = senses(doc.raw);
    let first = true;
    for (const row of [...forms.values()].sort((a, b) => a.order - b.order)) {
      const gloss = [...row.senses]
        .map((id) => {
          const s = list.find((x) => x.id === id);
          return s?.zh || s?.en || "";
        })
        .filter(Boolean);
      const line = [
        first ? `[[${doc.name}]]` : "",
        row.form,
        [...new Set(gloss)].join("；") || "—",
        [...row.analyses].join("；") || "—",
        [...row.origins].map((id) => `[[#^${id}|原句]]`).join("、"),
      ];
      if (pos === "名词")
        line.push(
          first ? String(item.structured.gender || "—") : "",
          first ? String(item.structured.declension || "—") : "",
        );
      groups.get(pos)!.push(line);
      first = false;
    }
  }
  const headers = ["词条", "词形", "释义", "分析", "出处"];
  return (
    [...new Set([...Object.keys(catalog), ...groups.keys()])]
      .filter((p) => groups.has(p))
      .map(
        (p) =>
          `### ${p}\n\n` +
          table(
            p === "名词" ? [...headers, "性", "变格法"] : headers,
            groups.get(p)!,
          ),
      )
      .join("\n\n") || "暂无记录。"
  );
}
// 新增形态的来源取自手动填格位的事件，不把导入时已经认识的词形记成新学。
export function summarize(name: string, raw: string, db: Relations) {
  if (
    raw.split(start).length !== 2 ||
    raw.split(end).length !== 2 ||
    raw.indexOf(end) < raw.indexOf(start) ||
    !/^## [五六]、个人笔记与疑问[ \t]*$/m.test(raw.slice(raw.indexOf(end)))
  )
    return raw;
  const before = raw.slice(0, raw.indexOf(start)),
    after = raw
      .slice(raw.indexOf(end))
      .replace(
        /^(<!-- \/lexis:lesson -->\s*)## 六、个人笔记与疑问/m,
        "$1## 五、个人笔记与疑问",
      );
  const rows = sentences(before);
  const src = (x: Doc) =>
    target(x.meta.首见单元) === key(name) ||
    target(x.meta.首见例句) === key(name);
  const words = vocabulary(name, db, rows);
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
    words,
    "## 三、本课语法",
    grammar.join("\n") || "暂无关联语法。",
    "## 四、重点例句",
    selections.join("\n") || "尚未摘录。",
  ].join("\n\n");
  return before + start + "\n\n" + body + "\n\n" + after;
}
