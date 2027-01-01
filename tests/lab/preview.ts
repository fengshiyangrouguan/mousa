import { tokens } from "../../src/adapters/markdown/reading-text";
import { passage, type PassageWord } from "./reading";

/** 阅读视图没有编辑器偏移。先用宿主给出的行区间限定词次，再核对整个片段
 * 中的可见希腊词序列。绝不拿相同拼写在全文搜索，否则同句重复会错绑。 */
export function markPreview(
  root: HTMLElement,
  raw: string,
  first: number,
  last: number,
  path?: string,
) {
  if (root.querySelector("[data-lab-preview]")) return [];
  const lines = raw.split("\n");
  if (first < 0 || first >= lines.length || last < first) return [];
  const start = first ? lines.slice(0, first).join("\n").length + 1 : 0;
  const end = start + lines.slice(first, last + 1).join("\n").length;
  const words = passage(raw, path).filter(
    (w) => w.start >= start && w.end <= end,
  );
  if (!words.length) return [];
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */);
  const pieces: { node: Text; start: number; end: number; form: string }[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (
      node.parentElement?.closest(
        "a, code, pre, button, .internal-embed, .math, .metadata-container, .tag, [data-lab-preview]",
      )
    )
      continue;
    for (const token of tokens(node.data)) pieces.push({ node, ...token });
  }
  // Markdown、第三方插件或缺少块号的重复行都可能让两侧不再一一对应。
  if (
    pieces.length !== words.length ||
    pieces.some((p, i) => p.form.normalize() !== words[i].form.normalize())
  )
    return [];
  const marks: { el: HTMLElement; word: PassageWord }[] = [];
  // 逆序截取文本以保留同一节点内尚未处理的偏移；不替换父节点或原生链接。
  for (let i = pieces.length - 1; i >= 0; i--) {
    const { node, start, end } = pieces[i];
    const text = node.splitText(start);
    text.splitText(end - start);
    const el = doc.createElement("span");
    el.dataset.labPreview = "";
    text.replaceWith(el);
    el.append(text);
    marks.push({ el, word: words[i] });
  }
  return marks.reverse();
}

export function releasePreview(marks: ReturnType<typeof markPreview>) {
  const parents = new Set<Node>();
  for (const { el } of marks) {
    if (el.parentNode) parents.add(el.parentNode);
    el.replaceWith(...Array.from(el.childNodes));
  }
  for (const node of parents) node.normalize();
}
