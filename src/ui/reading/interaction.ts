import catalog from "../../../markers.json";
import { Index, sentences, tokens } from "../../legacy/core";
import {
  key,
  target,
  Relations,
  occurrenceSense,
  lessonReadings,
  isLessonWord,
} from "../../legacy/lesson";

// 阅读模式来自 DOM Range，编辑模式来自 CodeMirror。两者在此处以后只传句块和 UTF-16 范围。
// 不保存屏幕坐标或全篇词序；同一句前面插入段落不影响定位。文本变化后停止写入。
export type Point = { id: string; line: string; at: number };
export type PickRange = { source: string; first: Point; last: Point };
export type Row = ReturnType<typeof sentences>[number];
// 声明顺序即录入菜单的顺序。菜单与阅读、编辑模式共用同一份词性表。
export const markers: Record<
  string,
  { id: string; color: string; sample: string }
> = catalog;
export const colors: Record<string, string> = Object.fromEntries(
  Object.entries(markers).map(([label, item]) => [label, item.id]),
);
// 统一阅读、编辑及旧双链的着色规则。没有匹配的词与已建档但未分类的词使用不同色号。
export function highlightData(
  entry: Index["entries"][number] | undefined,
  source: string,
  fresh = !!entry && target(entry.firstUnit) === key(source),
) {
  return {
    class: `mousa-form-highlight${fresh ? " mousa-new" : ""}`,
    "data-mousa-pos": entry
      ? colors[String(entry.pos || "").trim()] || "other"
      : "unknown",
  };
}
export function wordData(
  index: Index,
  source: string,
  id: string,
  word: ReturnType<typeof tokens>[number],
  learned?: ReadonlySet<string>,
) {
  const hit = index.resolveWord(word, id);
  // 显式词条链接优先于拼写推断；义项锚点只负责导航，不混进词条文件名。
  const entry = word.target
    ? index.entries.find((e) => key(e.name) === target(word.target))
    : hit?.entry;
  const anchor = word.target.includes("#")
    ? word.target.slice(word.target.indexOf("#"))
    : "";
  const file = entry ? `02 Lexicon/${entry.name}.md` : "";
  return {
    ...highlightData(
      entry,
      source,
      entry &&
        (!entry.structured && !learned?.size
          ? isLessonWord(
              entry,
              source,
              occurrenceSense(entry, id, word),
              word.form,
            )
          : lessonReadings(
              index,
              entry,
              word,
              id,
              source,
              occurrenceSense(entry, id, word),
              learned,
            ).length > 0),
    ),
    "data-mousa-key": `${id}:${word.ordinal}:${word.form}`,
    "data-mousa-file": file,
    "data-mousa-form": word.form,
    "data-mousa-analysis": hit?.entry === entry ? hit?.label || "" : "",
    "data-mousa-anchor": anchor,
    "data-mousa-from": String(word.start),
    "data-mousa-to": String(word.end),
    "data-mousa-id": id,
  };
}
// 波浪线是例句区间的并集，按字符而非整句或整词绘制，避免两条例句重叠处叠画。
export function waves(db: Relations, source: string, row: Row) {
  const spans = (db.origins.get(key(source)) || [])
    .map((x) => x.span)
    .filter((s) => s.id === row.id && s.from < row.line.length && s.to > s.from)
    .sort((a, b) => a.from - b.from);
  const out: { from: number; to: number }[] = [];
  for (const span of spans) {
    const to = Math.min(row.line.length, span.to),
      prev = out.at(-1);
    if (prev && span.from <= prev.to) prev.to = Math.max(prev.to, to);
    else out.push({ from: Math.max(0, span.from), to });
  }
  return out;
}
export function locate(raw: string, pick: PickRange) {
  const rows = sentences(raw);
  const offset = (p: Point) => {
    const found = rows.filter((r) => r.id === p.id);
    if (
      found.length !== 1 ||
      found[0].line !== p.line ||
      p.at < 0 ||
      p.at > p.line.length
    )
      throw Error("原句发生变化，请重新选择");
    return found[0].offset + p.at;
  };
  const a = offset(pick.first),
    z = offset(pick.last);
  if (z <= a) throw Error("选区位置无效，请重新选择");
  return { a, z, rows, row: rows.find((r) => r.id === pick.first.id) };
}
// 识别单词按与选区相交的词次，而不是按空格分隔；跨块始终按例句处理。
export function selectedWord(pick: PickRange) {
  if (pick.first.id !== pick.last.id) return;
  const matches = tokens(pick.first.line).filter(
    (w) => w.start < pick.last.at && w.end > pick.first.at,
  );
  return matches.length === 1 ? matches[0] : undefined;
}
export function pickWord(source: string, row: Row, el: HTMLElement): PickRange {
  const { line, id } = row;
  return {
    source,
    first: { line, id, at: Number(el.dataset.mousaFrom) },
    last: { line, id, at: Number(el.dataset.mousaTo) },
  };
}
export function selectionFromDOM(
  range: Range,
  blocks: WeakMap<Element, { source: string; row: Row; positions?: number[] }>,
) {
  const endPoint = (node: Node, n: number, end = false) => {
    const el = (
      node.nodeType === 1 ? (node as Element) : node.parentElement
    )?.closest("[data-mousa-block]");
    const info = el && blocks.get(el);
    if (!el || !info) return;
    const before = el.ownerDocument.createRange();
    before.selectNodeContents(el);
    before.setEnd(node, n);
    const length = before.toString().length;
    const positions = info.positions;
    const at = positions
      ? end && length
        ? (positions[length - 1] ?? length - 1) + 1
        : (positions[length] ?? info.row.line.length)
      : length;
    return {
      root: el.closest(".markdown-preview-view") || el.getRootNode(),
      source: info.source,
      point: {
        line: info.row.line,
        id: info.row.id,
        at,
      },
    };
  };
  const a = endPoint(range.startContainer, range.startOffset),
    z = endPoint(range.endContainer, range.endOffset, true);
  if (!a || !z || a.source !== z.source || a.root !== z.root) return;
  return { source: a.source, first: a.point, last: z.point };
}
