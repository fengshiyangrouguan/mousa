import { randomUUID } from "node:crypto";
import { parse, stringify } from "yaml";
import { strict as assert } from "node:assert";
import { scan } from "./scan";
import { legacyRows } from "./legacy-preview";
import { preflight, summaryRows, type Plan, type Source } from "./preflight";
import { records } from "../adapters/markdown/word-records";
import { originRecords } from "../adapters/markdown/origins";
import { senses } from "../adapters/markdown/senses";
import { Relations, summarize, start } from "../application/lesson";
import { sentences, tokens } from "../adapters/markdown/reading-text";

// 只使用预检中的引用映射和已经验证过的形态块。原始笔记不是模板，不能整体重建。
function transform({ doc, preview, shadow }: Plan): Source {
  const { entry, yaml } = preview;
  const nl = doc.raw.includes("\r\n") ? "\r\n" : "\n";
  const lines = doc.raw.split(/(?<=\n)/);
  const head = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
  assert(lines[0].trim() === "---" && head > 0, doc.path);
  for (const k of ["id", "properties", "languagePack", "partOfSpeech"])
    assert(!Object.hasOwn(doc.meta, k), `${doc.path} 已有 ${k}`);
  const fields = {
    id: entry.id,
    languagePack: entry.languagePack,
    partOfSpeech: entry.partOfSpeech,
    properties: entry.properties,
  };
  const header =
    lines
      .slice(1, head)
      .filter((l) => !/^(词性|性|变格法):/.test(l))
      .join("") + stringify(fields).replace(/\n/g, nl);
  const meta = parse(header);
  const { 词性, 性, 变格法, ...rest } = doc.meta;
  assert.deepEqual(meta, { ...rest, ...fields });
  // 只认带明确标题、表头、分隔行的连续旧表。正文中的其他表、注释和个人段落原样保留。
  const consumed = new Set<number>();
  const rows = [...legacyRows(doc.raw)];
  for (const row of rows) {
    const i = row.line - 1;
    if (consumed.has(i)) continue;
    let first = i;
    while (first > head && lines[first - 1].startsWith("|")) first--;
    assert(
      first === i - 2 && /^\|[\s:|-]+$/.test(lines[first + 1]),
      `表头需人工检查：${doc.path}:${i + 1}`,
    );
    let title = first - 1;
    while (!lines[title].trim()) title--;
    assert(
      /^## (变格|六个主要形式|补充词形)$|^### [^·]+ · [^·]+ · [^·]+$/.test(
        lines[title].trim(),
      ),
      doc.path,
    );
    let begin = title;
    if (lines[title].startsWith("### ")) {
      let prev = title - 1;
      while (!lines[prev].trim()) prev--;
      if (lines[prev].trim() === "## 变位") begin = prev;
    }
    for (let j = begin; j < i; j++) consumed.add(j);
    for (let j = i; lines[j]?.startsWith("|"); j++) {
      assert(
        rows.some((r) => r.line === j + 1),
        doc.path,
      );
      consumed.add(j);
    }
  }
  const insert = consumed.size
    ? Math.min(...consumed)
    : lines.findIndex((l) => /^<!-- mousa:(word|first) /.test(l));
  const block = [
    "## 形态",
    "",
    "```mousa-morphology",
    yaml.trimEnd(),
    "```",
    "",
  ]
    .join("\n")
    .replace(/\n/g, nl);
  let raw = lines[0] + header + lines[head];
  for (let i = head + 1; i < lines.length; i++) {
    if (i === insert) raw += block + nl;
    if (!consumed.has(i)) raw += lines[i];
  }
  if (insert < 0) raw += nl + block;
  // 对应词次只换分析字段，新增格位首见独立落在词条尾部。不得复制临时影子笔记。
  const before = records(raw, "mousa:word"),
    after = records(shadow.raw, "mousa:word");
  assert.equal(before.length, after.length);
  for (let i = before.length - 1; i >= 0; i--) {
    const a = before[i],
      b = after[i];
    assert.deepEqual(
      { ...a, from: 0, to: 0, label: "" },
      { ...b, from: 0, to: 0, label: "" },
    );
    if (a.label !== b.label)
      raw =
        raw.slice(0, a.from) +
        shadow.raw.slice(b.from, b.to).trimEnd() +
        nl +
        raw.slice(a.to);
  }
  for (const o of originRecords(shadow.raw))
    if (o.origin[0] === "form")
      raw += nl + shadow.raw.slice(o.from, o.to).trimEnd() + nl;
  const gloss = (text: string) =>
    senses(text).map(({ id, zh, en }) => [id, zh, en]);
  assert.deepEqual(gloss(raw), gloss(doc.raw));
  assert.deepEqual(
    [...originRecords(raw)].map((o) => o.origin),
    [...originRecords(shadow.raw)].map((o) => o.origin),
  );
  return { ...doc, raw, meta };
}
// 原库与落盘后的副本共用校验。所有人工选择必须还能恢复到原词条，首见必须指向真实格位。
export function verify(lex: Source[], readings: Source[]) {
  const db = new Relations([], lex, []);
  assert.deepEqual(db.index.issues, []);
  const blocks = new Map(
    readings.flatMap((d) =>
      sentences(d.raw.split(start)[0]).map(
        (s) => [s.id, { name: d.name, words: tokens(s.line) }] as const,
      ),
    ),
  );
  let cells = 0,
    bindings = 0,
    forms = 0,
    meanings = 0;
  for (const item of db.index.entries) {
    const data = item.structured;
    assert(data, item.name);
    cells += data.facts.size;
    for (const r of item.occurrences) {
      const word = blocks.get(r.id)?.words[r.ordinal - 1];
      assert(word);
      assert.equal(db.index.resolveWord(word, r.id)?.entry, item, item.name);
      bindings++;
    }
    for (const {
      origin: [kind, ref, unit, id, n],
    } of originRecords(data.raw)) {
      const b = blocks.get(id);
      assert(b && b.name === unit && b.words[n - 1], item.name);
      const word = b.words[n - 1];
      assert.equal(db.index.resolveWord(word, id)?.entry, item);
      if (kind === "form") {
        assert(
          data.facts.has(ref) &&
            db.index
              .matches(word, id)
              .some((h) => h.entry === item && h.ref === ref),
          item.name,
        );
        forms++;
      } else {
        assert(data.lexeme.senses.some((s) => s.id === ref));
        meanings++;
      }
    }
  }
  return { cells, bindings, forms, meanings };
}
export function prepare(lex: Source[], readings: Source[]) {
  const check = preflight(lex, readings, randomUUID);
  assert.deepEqual(check.issues, []);
  for (const item of [...check.items, ...check.lessons]) {
    assert.deepEqual(item.errors, [], item.path);
    assert.deepEqual(
      item.review.filter((r) => r !== "词典形尚待确认"),
      [],
      item.path + item.review.join(";"),
    );
  }
  const updated = new Map(
    [...check.plans.values()].map((p) => [p.doc.path, transform(p)]),
  );
  const next = lex.map((d) => updated.get(d.path) ?? d);
  const db = new Relations([], next, []);
  for (const doc of readings) {
    let raw = doc.raw;
    const events = records(raw, "lexis:form");
    if (!events.length) continue;
    for (const e of events.reverse())
      raw = raw.slice(0, e.from) + raw.slice(e.to);
    // 仅刷新第二节，不用缺少语法库、例句库的临时索引重建其他章节。
    const section = (s: string) => {
      const a = s.indexOf("## 二、本课生词"),
        b = s.indexOf("## 三、本课语法");
      assert(a > s.indexOf(start) && b > a);
      return s.slice(a, b);
    };
    const predicted = summarize(doc.name, raw, db);
    assert.deepEqual(summaryRows(predicted), summaryRows(doc.raw));
    raw = raw.replace(section(raw), () =>
      section(predicted).replace(
        /\r?\n/g,
        raw.includes("\r\n") ? "\r\n" : "\n",
      ),
    );
    updated.set(doc.path, { ...doc, raw });
  }
  const lessons = readings.map((d) => updated.get(d.path) ?? d);
  const counts = verify(next, lessons);
  const result = preflight(next, lessons);
  assert(!result.plans.size && !result.issues.length);
  for (const l of result.lessons)
    assert(!l.errors.length && !l.review.length, l.path);
  return {
    counts,
    files: [...updated.values()].map(({ path, raw }) => ({ path, raw })),
  };
}
