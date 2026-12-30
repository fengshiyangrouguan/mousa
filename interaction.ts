import { Index, sentences, tokens } from "./core";
import { key, target, Relations } from "./lesson";

// 阅读模式来自 DOM Range，编辑模式来自 CodeMirror。两者在此处以后只传句块和 UTF-16 范围。
// 不保存屏幕坐标或全篇词序；同一句前面插入段落不影响定位。文本变化后停止写入。
export type Point = { id: string; line: string; at: number };
export type PickRange = { source: string; first: Point; last: Point };
export type Row = ReturnType<typeof sentences>[number];
// 声明顺序即录入菜单的顺序。菜单与阅读、编辑模式共用同一份词性表。
export const colors: Record<string, string> = {
  名词: "noun",
  动词: "verb",
  形容词: "adj",
  副词: "adv",
  冠词: "article",
  代词: "pron",
  介词: "prep",
  连词: "conj",
  小品词: "particle",
  数词: "number",
  感叹词: "interj",
  未分类: "other",
};
export function wordData(
  index: Index,
  source: string,
  id: string,
  word: ReturnType<typeof tokens>[number],
) {
  const hit = index.resolveWord(word, id);
  const entry = hit?.entry;
  const file = entry ? `02 Lexicon/${entry.name}.md` : "";
  const fresh = !!entry && !!source && target(entry.firstUnit) === key(source);
  return {
    class: `mousa-form-highlight${fresh ? " mousa-new" : ""}`,
    "data-mousa-pos": colors[entry?.pos || ""] || "other",
    "data-mousa-key": `${id}:${word.ordinal}:${word.form}`,
    "data-mousa-file": file,
    "data-mousa-form": word.form,
    "data-mousa-analysis": hit?.label || "",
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
  blocks: WeakMap<Element, { source: string; row: Row }>,
) {
  const endPoint = (node: Node, n: number) => {
    const el = (
      node.nodeType === 1 ? (node as Element) : node.parentElement
    )?.closest("[data-mousa-block]");
    const info = el && blocks.get(el);
    if (!el || !info) return;
    const before = el.ownerDocument.createRange();
    before.selectNodeContents(el);
    before.setEnd(node, n);
    return {
      root: el.closest(".markdown-preview-view") || el.getRootNode(),
      source: info.source,
      point: {
        line: info.row.line,
        id: info.row.id,
        at: before.toString().length,
      },
    };
  };
  const a = endPoint(range.startContainer, range.startOffset),
    z = endPoint(range.endContainer, range.endOffset);
  if (!a || !z || a.source !== z.source || a.root !== z.root) return;
  return { source: a.source, first: a.point, last: z.point };
}

// 只处理由 Moûsa 导入的纯文本段落。保留宿主原有的隐藏块锚点及节点，卸载时原样归还。
export function renderRow(
  el: HTMLElement,
  row: Row,
  source: string,
  db: Relations,
  bind: (node: HTMLElement, pick: PickRange) => void,
) {
  const doc = el.ownerDocument,
    frag = doc.createDocumentFragment(),
    ranges = waves(db, source, row);
  const text = (parent: Node, from: number, to: number) => {
    let at = from;
    for (const span of ranges) {
      const left = Math.max(from, span.from),
        right = Math.min(to, span.to);
      if (left >= right) continue;
      if (left > at)
        parent.appendChild(doc.createTextNode(row.line.slice(at, left)));
      const wave = doc.createElement("span");
      wave.className = "mousa-example";
      wave.textContent = row.line.slice(left, right);
      parent.appendChild(wave);
      at = right;
    }
    if (at < to) parent.appendChild(doc.createTextNode(row.line.slice(at, to)));
  };
  let at = 0;
  for (const w of tokens(row.line)) {
    text(frag, at, w.start);
    const node = doc.createElement("span");
    for (const [name, value] of Object.entries(
      wordData(db.index, source, row.id, w),
    ))
      node.setAttribute(name, value);
    text(node, w.start, w.end);
    bind(node, pickWord(source, row, node));
    frag.append(node);
    at = w.end;
  }
  text(frag, at, row.line.length);
  const originals = Array.from(el.childNodes);
  el.dataset.mousaBlock = row.id;
  el.replaceChildren(
    frag,
    ...originals.filter((n) => n.nodeType === 1 && !n.textContent),
  );
  return () => {
    delete el.dataset.mousaBlock;
    el.replaceChildren(...originals);
  };
}
