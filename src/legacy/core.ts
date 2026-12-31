// 过渡期保留原导出，旧调用方无需知道具体的 Markdown 解析路径。
export { parseEntry, type Entry } from "../adapters/markdown/legacy-entry";
export { norm, formKey } from "../languages/ancient-greek/normalization";
export { Index } from "../languages/ancient-greek/form-index";
export const greek = /\p{Script=Greek}/u;
export const simple = /^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u;
export const strip = (s: string) =>
  s.replace(
    /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
    (_, name, alias) => alias ?? name.split("/").pop(),
  );
export function cut(raw: string) {
  // Markdown 只取阅读正文。丢弃元数据、代码块与注释；已有链接取显示文本，原文件不变。
  const clean = strip(
    raw
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "")
      .replace(/^(```|~~~).*\n[\s\S]*?^\1.*$/gm, "")
      .replace(/<!--[^]*?-->/g, "")
      .replace(/!\[.*?\]\(.*?\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"),
  );
  const rows: string[] = [];
  for (let line of clean.split("\n")) {
    line = line
      .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+[.)]\s+)/, "")
      .replace(/\s+\^[\w-]+\s*$/, "")
      .replace(/[*_`]/g, "")
      .trim();
    if (!line) continue;
    // 希腊问号、上点、引号和跨行硬换行只作粗分界；导入前可手动调整分行。
    for (const m of line.matchAll(
      /[^.;;··!?…]+(?:[.;;··!?…]+[”’»\)\]]*)?|[.;;··!?…]+/gu,
    ))
      if (m[0].trim()) rows.push(m[0].trim());
  }
  return rows;
}
export type Word = {
  start: number;
  end: number;
  form: string;
  target: string;
  ordinal: number;
  next?: string;
};
export function tokens(line: string) {
  const result: Word[] = [];
  for (const m of line.matchAll(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?/gu,
  )) {
    const form = m[2] ?? (m[1] ? strip(m[0]) : m[0]);
    if (!greek.test(form)) continue;
    result.push({
      start: m.index!,
      end: m.index! + m[0].length,
      form,
      target: m[1] || "",
      ordinal: result.length + 1,
    });
  }
  // 用原文偏移判断相邻性。标点、其他文字、跨行都不是可推导的边界。
  for (let i = 1; i < result.length; i++) {
    const prev = result[i - 1],
      next = result[i];
    if (/^[ \t\u00a0\u3000]+$/.test(line.slice(prev.end, next.start)))
      prev.next = next.form;
  }
  return result;
}
export function sentences(raw: string) {
  return [...raw.matchAll(/^(.+?) +\^(lx-[a-z0-9-]+) *$/gm)].map((m) => ({
    line: m[1],
    id: m[2],
    offset: m.index!,
  }));
}
// 选区可以从一个块的中间延伸至另一块中间。链接内部的选区先映射到显示文字，不复制残缺的 Markdown。
export function excerpt(raw: string, start: number, end: number) {
  const picked: { id: string; text: string; from: number; to: number }[] = [];
  for (const { line, id, offset } of sentences(raw)) {
    const a = Math.max(0, start - offset),
      b = Math.min(end - offset, line.length);
    if (a >= b) continue;
    const visible = (pos: number) => {
      let n = pos;
      for (const w of tokens(line))
        if (w.target && pos > w.start) {
          const prefix = line.slice(w.start, w.end).lastIndexOf("|") + 1 || 2;
          n -=
            Math.min(pos, w.end) -
            w.start -
            Math.min(w.form.length, Math.max(0, pos - w.start - prefix));
        }
      return n;
    };
    const from = visible(a),
      to = visible(b),
      text = strip(line).slice(from, to); // 完整落在选区内的原有链接保留；只截取到半个词时退回纯文字。
    let linked = text;
    for (const w of tokens(line).reverse())
      if (w.target) {
        const left = visible(w.start),
          right = visible(w.end);
        if (left >= from && right <= to)
          linked =
            linked.slice(0, left - from) +
            line.slice(w.start, w.end) +
            linked.slice(right - from);
      }
    if (text.trim()) picked.push({ id, text: linked, from, to });
  }
  return picked;
}
