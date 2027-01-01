import { readingIndex } from "../application/reading-index";
import { key, target } from "../adapters/markdown/links";
export { key, target };
import { hostForm } from "../languages/ancient-greek/context-resolver";
import catalog from "../../markers.json";
import { senses } from "../adapters/markdown/senses";
import { records, sameOccurrence } from "../adapters/markdown/word-records";
import { collectOnly } from "./lexicon-policy";
import {
  type Entry,
  type Word,
  formKey,
  Index,
  strip,
  sentences,
  tokens,
} from "./core";
// 统一的来源索引：由例句保存的「文件 + 块 ID + 字符区间」推导反向边，不在课文里插入第二份来源数据。
export type Doc = { name: string; raw: string; meta: any };
export type Span = { id: string; from: number; to: number };
// 词条首见与新增词形是两种独立事实。用词条名和规范化拼写联合定位，
// 既让全课重复词次共享荧光，也避免同形异义词或同词条的其他格位被误标。
export const lessonFormKey = (name: string, form: string) =>
  JSON.stringify([key(name), formKey(form)]);
// 调用前已由索引或人工绑定锁定词条。只回查这一个词条，不把重音回退用作跨词条猜测。
// 可选词尾、失重音等多个表层拼写都指向同一条声明；保留原表中的括号与星号。
export function declaredForm(entry: Entry, word: Word, id: string) {
  const slots =
    entry.forms.get(formKey(word.form)) ??
    entry.forms.get(hostForm(word.form) || "");
  const pick = entry.occurrences.find(sameOccurrence(id, word))?.label;
  const choices = Array.from(slots || []);
  const selected = choices.find(([label]) => label === pick) ?? choices[0];
  // 旧手动关联若已删掉表格内容，不捏造格位，也不丢失其原句入口。
  const form = selected?.[1][0]?.pattern ?? word.form;
  const labels = choices
    .filter(
      ([label, variants]) =>
        (!pick || !slots?.has(pick) || label === pick) &&
        variants.some((v) => formKey(v.pattern) === formKey(form)),
    )
    .map(([label]) => label)
    .filter(
      (label) =>
        label !== "已确认" && label !== "词头" && label !== collectOnly,
    );
  return {
    form,
    labels,
    order: entry.formOrder.get(formKey(form)) ?? Infinity,
  };
}
// 扫描时的 01 是虚拟默认值。明确义项链接和手动选择优先，不靠修改笔记来初始化。
export function occurrenceSense(entry: Entry, id: string, word: Word) {
  return (
    word.target.match(/#\^sense-(\d+)$/)?.[1] ||
    entry.occurrences?.find(sameOccurrence(id, word))?.sense ||
    "01"
  );
}
// 正文和汇总唯一的生词判定。旧词只点亮新学到的写法或义项，不波及其他已学用法。
export function isLessonWord(
  entry: Entry,
  source: string,
  sense: string,
  form: string,
  learned?: ReadonlySet<string>,
) {
  const unit = key(source);
  return (
    !!unit &&
    (target(entry.firstUnit) === unit ||
      target(entry.senseUnits?.get(sense)) === unit ||
      !!learned?.has(lessonFormKey(entry.name, form)))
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
  learned?: ReadonlySet<string>,
): { form: string; order: number; labels: string[]; origin?: string }[] {
  const data = entry.structured;
  if (!data) {
    const declared = declaredForm(entry, w, id);
    return isLessonWord(entry, source, sense, declared.form, learned)
      ? [declared]
      : [];
  }
  const pick = entry.occurrences.find(sameOccurrence(id, w))?.label;
  const unit = key(source);
  const newSense =
    !!unit &&
    (target(entry.firstUnit) === unit ||
      target(entry.senseUnits.get(sense)) === unit);
  return index.matches(w, id).flatMap((hit) => {
    if (
      hit.entry !== entry ||
      !hit.ref ||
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
function* formEvents(
  raw: string,
  index: Index,
  rows = sentences(raw.split(start, 1)[0]),
) {
  const byBlock = new Map(rows.map((r) => [r.id, tokens(r.line)]));
  for (const { id, ordinal, form, label } of records(raw, "lexis:form")) {
    const w = byBlock.get(id)?.[ordinal - 1];
    if (!w || formKey(w.form) !== formKey(form)) continue;
    const entry = w.target
      ? index.entries.find((e) => key(e.name) === target(w.target))
      : index.resolveWord(w, id)?.entry;
    if (!entry) continue;
    if (entry.structured) continue;
    yield {
      group: lessonFormKey(entry.name, declaredForm(entry, w, id).form),
      label,
      id,
    };
  }
}
export function lessonForms(raw: string, index: Index) {
  return new Set([...formEvents(raw, index)].map((event) => event.group));
}
export class Relations {
  learned = new Map<string, Set<string>>();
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
// 卡片与单元汇总共用同一套释义解析。横向空白不能跨行，否则空义项会吞掉下一行英文。
export function meaning(doc: Doc, english = false) {
  const body = doc.raw.replace(/<!--[^]*?-->/g, "").replace(/\r/g, "");
  const section =
    body.split(/^##[ \t]+释义[ \t]*$/m)[1]?.split(/^##? /m)[0] ?? body;
  const values = [
    ...section.matchAll(
      /^[ \t　]*(?:\*\*\d+\*\*[ \t　]*)?(英文)?释义[：:]([^\n]*)/gm,
    ),
  ]
    .filter((m) => Boolean(m[1]) === english)
    .map((m) => m[2].replace(/\^sense-\d+\s*$/, "").trim())
    .filter(Boolean);
  return (
    values.join("；") ||
    String(
      english ? doc.meta.英文释义 || "" : doc.meta.释义 || doc.meta.gloss || "",
    ).trim()
  );
}
function links(raw: string) {
  return [...raw.matchAll(/\[\[([^\]#|\n]+)/g)].map((m) => key(m[1]));
}
// 汇总只按课文中实际出现的词形分行。不从变格表扩展未出现的形式，也不把词典形伪造为例句。
function vocabulary(
  name: string,
  raw: string,
  db: Relations,
  rows: ReturnType<typeof sentences>,
) {
  const entries = new Map(db.index.entries.map((e) => [key(e.name), e]));
  const docs = new Map(db.lex.map((d) => [key(d.name), d]));
  const events = new Map<string, Map<string, string>>();
  for (const { group, label, id } of formEvents(raw, db.index, rows)) {
    if (!events.has(group)) events.set(group, new Map());
    const labels = events.get(group)!;
    if (!labels.has(label)) labels.set(label, id);
  }
  const learned = new Set(events.keys());
  type Line = {
    form: string;
    order: number;
    senses: Set<string>;
    analyses: Set<string>;
    fallback: string[];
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
        learned,
      )) {
        const k = key(entry.name),
          group = lessonFormKey(k, declared.form);
        if (!words.has(k)) words.set(k, new Map());
        const forms = words.get(k)!;
        if (!forms.has(group)) {
          const labels = new Map(events.get(group));
          if (labels.size > 1) labels.delete(collectOnly);
          forms.set(group, {
            form: declared.form,
            order: declared.order,
            senses: new Set(),
            analyses: new Set(),
            // 旧笔记可能只有词条声明而没有学习事件；显示收录状态，不因刷新而写回历史。
            fallback: labels.size
              ? [...labels.keys()]
              : entry.forms.has(formKey(w.form))
                ? [collectOnly]
                : [],
            origins: new Set(labels.values()),
          });
        }
        const row = forms.get(group)!;
        row.senses.add(sense);
        if (declared.origin) row.origins.add(declared.origin);
        else if (!row.origins.size) row.origins.add(id);
        // 表格是当前分析的依据。若没有任何格位，才回退到课文保存的历史标注。
        for (const label of declared.labels) row.analyses.add(label);
      }
    }
  // Map 保留首次出现顺序。续行留空重复的词条和名词属性，释义按本行实际使用的义项组合。
  const groups = new Map<string, string[][]>();
  for (const [k, forms] of words) {
    const doc = docs.get(k)!;
    const item = entries.get(k)!;
    const pos = String(item.pos || doc.meta.词性 || "未分类").trim();
    if (!groups.has(pos)) groups.set(pos, []);
    const list = senses(doc.raw);
    let first = true;
    for (const row of [...forms.values()].sort((a, b) => a.order - b.order)) {
      const gloss = [...row.senses]
        .map((id) => {
          const s = list.find((x) => x.id === id);
          return (
            s?.zh ||
            s?.en ||
            (!list.length && id === "01"
              ? meaning(doc) || meaning(doc, true)
              : "")
          );
        })
        .filter(Boolean);
      const line = [
        first ? `[[${doc.name}]]` : "",
        row.form,
        [...new Set(gloss)].join("；") || "—",
        (row.analyses.size ? [...row.analyses] : row.fallback).join("；") ||
          "—",
        [...row.origins].map((id) => `[[#^${id}|原句]]`).join("、"),
      ];
      if (pos === "名词")
        line.push(
          first ? String(item.structured?.gender || doc.meta.性 || "—") : "",
          first
            ? String(item.structured?.declension || doc.meta.变格法 || "—")
            : "",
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
  const words = vocabulary(name, raw, db, rows);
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
