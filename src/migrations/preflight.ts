import { parseLegacyEntry } from "./legacy-entry";
import { Index, type LookupEntry } from "../languages/ancient-greek/form-index";
import { readingIndex } from "../application/reading-index";
import { sameOccurrence } from "../adapters/markdown/word-records";
import { GreekFormIndex } from "../languages/ancient-greek/structured-index";
import { previewLegacy, type Findings } from "./legacy-preview";
import {
  Relations,
  start,
  end,
  summarize,
  type Doc,
} from "../application/lesson";
import { formKey } from "../languages/ancient-greek/normalization";
import {
  sentences,
  tokens,
  type Word,
} from "../adapters/markdown/reading-text";
import { key, target } from "../adapters/markdown/links";
import { encodeOrigin, originRecords } from "../adapters/markdown/origins";
import { records, type WordRecord } from "../adapters/markdown/word-records";
import { senses } from "../adapters/markdown/senses";
import { hasStructuredMarkers } from "../adapters/markdown/morphology-block";
import { referenceKey } from "../domain/morphology/form-index";

export interface Source extends Doc {
  path: string;
  error?: string;
}
interface Item extends Findings {
  path: string;
  rows: number;
  cells: number;
  bindings: number;
  origins: number;
  skip?: string;
}
function item(path: string): Item {
  return {
    path,
    review: [],
    errors: [],
    rows: 0,
    cells: 0,
    bindings: 0,
    origins: 0,
  };
}
export function status(it: Item) {
  return it.errors.length
    ? "无法映射"
    : it.review.length
      ? "需人工确认"
      : it.skip
        ? "跳过"
        : "可迁移";
}
type Preview = ReturnType<typeof previewLegacy>;
export interface Plan {
  doc: Source;
  result: Item;
  preview: Preview;
  shadow: Doc;
  seen: Set<string>;
}
/** 只有旧记录中明确选定的分析才锁定坐标。词次可不消歧，格位首见则必须能唯一定位。 */
function resolve(
  index: GreekFormIndex,
  plan: Plan,
  word: Word,
  record: WordRecord,
  event: boolean,
) {
  const { preview, result } = plan;
  const refs = index
    .candidates(word.form, word.next)
    .filter(
      (h) => h.fact.lexemeId === preview.entry.id && h.source !== "contrast",
    )
    .map((h) => referenceKey(h.fact));
  const generic = ["", "仅收录", "词头", "已确认"].includes(record.label);
  if (generic && !event && refs.length) return "";
  const matches = generic
    ? refs
    : refs.filter(
        (ref) => ref === preview.labels.get(record.label.replace(/\r/g, "")),
      );
  if (matches.length === 1) return matches[0];
  result.review.push(
    `${record.id} 第 ${word.ordinal} 词 ${word.form}：${record.label.replace(/\r/g, "") || "未指定"} ${matches.length ? "对应多个格位" : "无对应格位"}`,
  );
}
export function summaryRows(raw: string) {
  const body =
    raw.split("## 二、本课生词")[1]?.split("## 三、本课语法")[0] ?? "";
  // 比较实际展示的词条、词形和义项，不要求新版分析文本与旧版逐字相同。
  let name = "";
  const rows = new Set<string>();
  for (const line of body.split(/\r?\n/)) {
    const m = /^\|\s*(?:\[\[([^\]]+)\]\])?\s*\|([^|]+)\|([^|]+)\|/.exec(line);
    if (!m) continue;
    if (m[1]) name = m[1];
    if (name) rows.add(`${name} · ${m[2].trim()} · ${m[3].trim()}`);
  }
  return rows;
}
/** 整个演练只接受字符串快照。shadow 仅供真实阅读索引和汇总器消费，不是待写入的文件。 */
export function preflight(
  lex: Source[],
  readings: Source[],
  allocateId?: () => string,
) {
  const items = lex.map((d) => item(d.path));
  const plans = new Map<string, Plan>();
  const shadows: Doc[] = [];
  const lessons = readings.map((d) => ({
    ...item(d.path),
    events: 0,
    mapped: 0,
    summary: 0,
  }));
  const blocks = new Map<string, { file: Source; words: Word[] } | null>();
  // 只有离线迁移需要混合两代数据。历史人工绑定可能只写了中文标签，不能当成新坐标。
  const valid = lex.filter((d) => !d.error);
  const modern = readingIndex(
    valid.filter(
      (d) => d.meta.languagePack !== undefined || hasStructuredMarkers(d.raw),
    ),
  );
  const old = valid.flatMap(
    (d) => parseLegacyEntry(d.name, d.raw, d.meta) ?? [],
  );
  const original = new Index<LookupEntry>([...modern.entries, ...old]);
  const issues = [...modern.issues];
  function originalWord(word: Word, id: string) {
    const picks = original.entries.flatMap((entry) =>
      entry.occurrences.filter(sameOccurrence(id, word)).map(() => entry),
    );
    if (picks.length === 1 && !picks[0].structured) return { entry: picks[0] };
    return original.resolveWord(word, id);
  }
  for (const [i, file] of readings.entries()) {
    const out = lessons[i];
    if (file.error) out.errors.push(file.error);
    const rows = sentences(file.raw.split(start)[0]);
    out.rows = rows.length;
    if (
      !file.raw.includes(start) &&
      !rows.length &&
      !file.raw.includes("lexis:form")
    ) {
      out.skip = "未转换课文";
      continue;
    }
    if (
      file.raw.split(start).length !== 2 ||
      file.raw.split(end).length !== 2 ||
      file.raw.indexOf(start) > file.raw.indexOf(end) ||
      !rows.length ||
      !/^## [五六]、个人笔记与疑问[ \t]*$/m.test(
        file.raw.slice(file.raw.indexOf(end)),
      )
    )
      out.errors.push("汇总边界或正文句块异常");
    for (const row of rows) {
      if (blocks.has(row.id)) {
        out.errors.push(`重复句块 ${row.id}`);
        blocks.set(row.id, null);
      } else blocks.set(row.id, { file, words: tokens(row.line) });
    }
  }
  const names = new Set<string>();
  for (const [i, doc] of lex.entries()) {
    const result = items[i];
    if (doc.error) {
      result.errors.push(doc.error);
      continue;
    }
    if (names.has(key(doc.name))) {
      result.errors.push("同名词条");
      plans.get(key(doc.name))?.result.errors.push("同名词条");
      continue;
    }
    names.add(key(doc.name));
    if (doc.meta.示例 === true || /^#结构示例\s*$/m.test(doc.raw)) {
      result.skip = "模板示例";
      continue;
    }
    if (doc.meta.languagePack !== undefined || hasStructuredMarkers(doc.raw)) {
      const check = new Relations([], [doc], []).index;
      result.errors.push(...check.issues);
      result.skip = "已有结构化词条";
      shadows.push(doc);
      continue;
    }
    try {
      const preview = previewLegacy(doc, result, allocateId?.());
      result.rows = preview.rows;
      result.cells = preview.cells;
      const { entry, yaml } = preview;
      const shadow = {
        name: doc.name,
        meta: {
          ...doc.meta,
          id: entry.id,
          properties: entry.properties,
          partOfSpeech: entry.partOfSpeech,
          languagePack: entry.languagePack,
        },
        raw: doc.raw + "\n```mousa-morphology\n" + yaml + "```\n",
      };
      const plan: Plan = { doc, result, preview, shadow, seen: new Set() };
      plans.set(key(doc.name), plan);
      shadows.push(shadow);
    } catch (error) {
      result.errors.push(String(error));
    }
  }
  // 必须先建完整索引。附加重音的还原依赖右邻词条，不能只拿当前词的表去验证。
  const index = new GreekFormIndex(
    [...plans.values()]
      .map((p) => p.preview.entry)
      .concat(modern.entries.map((e) => e.structured.lexeme)),
  );
  for (const plan of plans.values()) {
    const { doc, result, shadow } = plan;
    const list = senses(doc.raw).map((s) => s.id);
    if (!list.includes("01") || list.length !== new Set(list).size)
      result.review.push("首义缺失或义项编号重复");
    const picks = records(doc.raw, "mousa:word"),
      origins = [...originRecords(doc.raw)];
    result.bindings = picks.length;
    result.origins = origins.length;
    if (
      picks.length !== (doc.raw.match(/^<!-- mousa:word\b/gm) ?? []).length ||
      origins.length !== (doc.raw.match(/^<!-- mousa:first\b/gm) ?? []).length
    )
      result.errors.push("存在无法解析的手工记录");
    // 逆序替换使全部字符区间仍以原文为准，遇到异常则保留原记录供审核。
    for (const rec of picks.reverse()) {
      const word = blocks.get(rec.id)?.words[rec.ordinal - 1];
      if (!word || formKey(word.form) !== formKey(rec.form)) {
        result.review.push(
          `${rec.id} 第 ${rec.ordinal} 词：原文错位 ${rec.form}`,
        );
        continue;
      }
      if (rec.sense && !list.includes(rec.sense))
        result.review.push(`${rec.id}：找不到义项 ${rec.sense}`);
      if (originalWord(word, rec.id)?.entry.name !== doc.name)
        result.review.push(`${rec.id} 第 ${rec.ordinal} 词：人工关联冲突`);
      const ref = resolve(index, plan, word, rec, false);
      if (ref === undefined) continue;
      const line = `<!-- mousa:word ${JSON.stringify([rec.id, rec.ordinal, rec.form, ref, ...(rec.sense ? [rec.sense] : [])])} -->\n`;
      shadow.raw =
        shadow.raw.slice(0, rec.from) + line + shadow.raw.slice(rec.to);
    }
    const seenOrigins = new Set<string>();
    for (const {
      origin: [kind, ref, unit, id, n],
    } of origins) {
      if (seenOrigins.has(kind + ":" + ref))
        result.review.push(`${id}：重复首见 ${kind} ${ref}`);
      seenOrigins.add(kind + ":" + ref);
      const block = blocks.get(id),
        word = block?.words[n - 1];
      if (
        !block ||
        !word ||
        key(block.file.name) !== target(unit) ||
        originalWord(word, id)?.entry.name !== doc.name
      )
        result.review.push(`${id} 第 ${n} 词：首见来源不匹配`);
      if (kind === "sense" && !list.includes(ref))
        result.review.push(`${id}：首见义项 ${ref} 不存在`);
      if (kind === "form")
        result.review.push(`${id}：旧式词形首见 ${ref} 需核对`);
    }
  }
  for (const [i, doc] of readings.entries()) {
    const out = lessons[i];
    const events = records(doc.raw, "lexis:form");
    out.events = events.length;
    if (events.length !== (doc.raw.match(/^<!-- lexis:form\b/gm) ?? []).length)
      out.errors.push("存在无法解析的学习事件");
    for (const rec of events) {
      const block = blocks.get(rec.id),
        w = block?.words[rec.ordinal - 1];
      if (!w || block?.file !== doc || formKey(w.form) !== formKey(rec.form)) {
        out.review.push(`${rec.id} 第 ${rec.ordinal} 词：事件错位 ${rec.form}`);
        continue;
      }
      const name = target(w.target) || originalWord(w, rec.id)?.entry.name;
      const plan = name && plans.get(key(name));
      if (!plan) {
        out.review.push(
          `${rec.id} 第 ${rec.ordinal} 词 ${w.form}：找不到唯一旧词条`,
        );
        continue;
      }
      const ref = resolve(index, plan, w, rec, true);
      if (!ref || plan.seen.has(ref)) {
        out.review.push(
          `${rec.id} 第 ${rec.ordinal} 词 ${w.form}：格位未定位或首见重复`,
        );
        continue;
      }
      plan.seen.add(ref);
      out.mapped++;
      plan.shadow.raw +=
        encodeOrigin(["form", ref, doc.name, rec.id, rec.ordinal]) + "\n";
    }
  }
  const after = new Relations([], shadows, []);
  issues.push(...after.index.issues);
  // 再经过插件正式读取路径，防止临时模型可用但序列化后词次无法被解析。
  for (const { shadow, result } of plans.values()) {
    for (const rec of records(shadow.raw, "mousa:word")) {
      const word = blocks.get(rec.id)?.words[rec.ordinal - 1];
      if (
        word &&
        after.index.resolveWord(word, rec.id)?.entry.name !== shadow.name
      )
        result.review.push(
          `${rec.id} 第 ${rec.ordinal} 词：新版未能恢复人工关联`,
        );
    }
  }
  for (const [i, doc] of readings.entries()) {
    const out = lessons[i];
    if (out.skip || out.errors.length) continue;
    const before = summaryRows(doc.raw),
      predicted = summaryRows(summarize(doc.name, doc.raw, after));
    out.summary = before.size;
    for (const r of before)
      if (!predicted.has(r)) out.review.push(`汇总减少：${r}`);
    for (const r of predicted)
      if (!before.has(r)) out.review.push(`汇总增加：${r}`);
  }
  return { plans, items, lessons, issues: [...new Set(issues)] };
}
