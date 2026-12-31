import { tokens, strip, simple, type Index } from "../../legacy/core";
import {
  wordData,
  waves,
  type Row,
  type PickRange,
  pickWord,
} from "./interaction";
import type { Relations } from "../../legacy/lesson";

// 双链的源码偏移与屏幕偏移不同。所有选区、词形消歧使用原文位置，例句范围使用可见字符。
// 把换算集中在一处，避免每遇到一个别名，后面所有词和波浪线就错位。
export function projection(line: string) {
  const text = strip(line),
    positions: number[] = [];
  let cursor = 0;
  for (const m of line.matchAll(
    /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
  )) {
    for (; cursor < m.index!; cursor++) positions.push(cursor);
    const shown = m[2] ?? m[1],
      start = m.index! + (m[2] === undefined ? 2 : m[0].lastIndexOf("|") + 1);
    for (let i = 0; i < shown.length; i++) positions.push(start + i);
    cursor = m.index! + m[0].length;
  }
  for (; cursor < line.length; cursor++) positions.push(cursor);
  return { text, positions };
}
export function plan(
  index: Index,
  source: string,
  row: Row,
  db?: Relations,
  learned = db?.learned?.get(source),
) {
  const map = projection(row.line);
  const code = [...row.line.matchAll(/`+[^`]*`+/g)];
  const words = tokens(row.line)
    .filter(
      (w) =>
        simple.test(w.form) &&
        !code.some(
          (m) => w.start >= m.index! && w.start < m.index! + m[0].length,
        ),
    )
    .map((word) => {
      const prefix = word.target
        ? row.line.slice(word.start, word.end).lastIndexOf("|") + 1 || 2
        : 0;
      const raw = word.start + prefix;
      const start = map.positions.indexOf(raw);
      return {
        word,
        start,
        end: start + word.form.length,
        raw,
        attrs: wordData(index, source, row.id, word, learned),
      };
    })
    .filter((w) => w.start >= 0);
  return { ...map, words, spans: db ? waves(db, source, row) : [] };
}

type Hooks = {
  bind: (node: HTMLElement, pick: PickRange) => void;
  link: (target: string) => string | undefined;
};
// 阅读模式唯一的 DOM 适配器：按可见区间装饰文本叶子，不重新生成段落，不吞掉无关双链和格式。
// 无句块的例句只读，仍共享词性、推导、悬浮与跳转，但不能向虚构的位置写入学习记录。
export function renderBlock(
  el: HTMLElement,
  index: Index,
  source: string,
  hooks: Hooks,
  row?: Row,
  db?: Relations,
) {
  const noop = () => {};
  if (
    el.closest("a,pre,code,.metadata-container,.mousa-form-highlight") ||
    el.querySelector(".mousa-form-highlight") ||
    el.hasAttribute("data-mousa-block")
  )
    return noop;
  const doc = el.ownerDocument,
    content = el.textContent || "";
  // 无原始句块时屏蔽代码和普通链接，保留等长间隔，防止相邻节点被误拼成一个词。
  let visible = "";
  const walker = doc.createTreeWalker(el, 4),
    leaves: { node: Text; offset: number }[] = [];
  let offset = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const skip = node.parentElement?.closest(
      "code,pre,textarea,button,script,style,.metadata-container,.mousa-hover-card,.internal-embed,a:not(.internal-link)",
    );
    if (!skip) leaves.push({ node, offset });
    visible += skip ? "·".repeat(node.length) : node.data;
    offset += node.length;
  }
  const current = row ?? { id: "", line: visible, offset: 0 };
  const model = plan(index, source, current, db);
  if (row && content.trimEnd() !== model.text.trimEnd()) return noop;
  const undo: (() => void)[] = [];
  if (row) el.dataset.mousaBlock = row.id;
  function append(parent: Node, from: number, to: number) {
    let at = from;
    for (const s of model.spans) {
      const left = Math.max(s.from, from),
        right = Math.min(to, s.to);
      if (left >= right) continue;
      if (left > at)
        parent.appendChild(doc.createTextNode(content.slice(at, left)));
      const wave = doc.createElement("span");
      wave.className = "mousa-example";
      wave.textContent = content.slice(left, right);
      parent.appendChild(wave);
      at = right;
    }
    if (at < to) parent.appendChild(doc.createTextNode(content.slice(at, to)));
  }
  for (const { node, offset } of leaves) {
    const anchor = node.parentElement?.closest("a");
    const dest = anchor?.dataset.href;
    const file = dest && hooks.link(dest.split("#")[0]);
    if (
      anchor &&
      (!file || anchor.textContent !== node.data || !simple.test(node.data))
    )
      continue;
    const end = offset + node.length;
    const original = anchor || node,
      frag = doc.createDocumentFragment();
    let at = offset;
    for (const item of model.words) {
      if (item.start < offset || item.end > end) continue;
      const attrs = file
        ? wordData(
            index,
            source,
            current.id,
            {
              ...item.word,
              target:
                file.slice("02 Lexicon/".length, -3) +
                (dest?.includes("#") ? dest.slice(dest.indexOf("#")) : ""),
            },
            db?.learned?.get(source),
          )
        : item.attrs;
      if (!attrs["data-mousa-file"] && (!row || item.word.target)) continue;
      append(frag, at, item.start);
      const mark = doc.createElement("span");
      for (const [k, v] of Object.entries(attrs)) mark.setAttribute(k, v);
      append(mark, item.start, item.end);
      hooks.bind(mark, pickWord(source, current, mark));
      frag.append(mark);
      at = item.end;
    }
    if (
      at === offset &&
      !model.spans.some((s) => s.from < end && s.to > offset)
    )
      continue;
    append(frag, at, end);
    const nodes = Array.from(frag.childNodes);
    original.replaceWith(frag);
    undo.push(() => {
      if (!nodes[0]?.parentNode) return;
      nodes[0].replaceWith(original);
      for (const n of nodes.slice(1)) n.remove();
    });
  }
  return () => {
    if (row) delete el.dataset.mousaBlock;
    for (const restore of undo) restore();
  };
}
