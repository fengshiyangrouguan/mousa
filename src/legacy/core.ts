import { parseOrigin } from "../adapters/markdown/origins";
import { records } from "../adapters/markdown/word-records";
import { formKey } from "../languages/ancient-greek/normalization";
import { compile, type Variant } from "../languages/ancient-greek/pattern-compiler";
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
export type Entry = {
  name: string;
  // 只在词条侧记录首见位置或人工消歧。词序与原词必须同时吻合，避免改句后错配。
  occurrences: {
    id: string;
    ordinal: number;
    form: string;
    label: string;
    sense?: string;
  }[];
  firstUnit: string;
  senseUnits: Map<string, string>;
  pos: string;
  pending: boolean;
  // 记住声明顺序而不是展开后各拼写的索引顺序。词典形优先，补充表最后处理。
  formOrder: Map<string, number>;
  forms: Map<string, Map<string, Variant[]>>;
};
export function parseEntry(name: string, raw: string, meta: any): Entry | null {
  if (/^#结构示例\s*$/m.test(raw) || meta.示例 === true) return null;
  // 同一表面形式可有不同格位；同格位的多条推导保留证据但只展示一次。
  const forms: Entry["forms"] = new Map();
  const formOrder = new Map<string, number>();
  const lemmaKey = formKey(String(meta.lemma || ""));
  function add(v: string, label: string) {
    for (const variant of compile(v)) {
      const k = formKey(variant.surface);
      const patternKey = formKey(variant.pattern);
      if (!formOrder.has(patternKey)) formOrder.set(patternKey, formOrder.size);
      if (k === lemmaKey || patternKey === lemmaKey)
        formOrder.set(patternKey, -1);
      if (!forms.has(k)) forms.set(k, new Map());
      const slots = forms.get(k)!;
      if (!slots.has(label)) slots.set(label, []);
      slots.get(label)!.push(variant);
    }
  }
  // 只从有明确词形含义的表格中取值，不将说明、义项、例句或搭配误作已学词。
  let section = "",
    head: string[] = [];
  const supplemental: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    if (/^#{2,4} /.test(line)) {
      section = line.replace(/^#+ /, "");
      head = [];
      continue;
    }
    if (!line.startsWith("|")) {
      head = [];
      continue;
    }
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((x) => x.trim());
    if (!head.length) {
      head = cells;
      continue;
    }
    if (
      !["格", "人称", "系统", "词形", "形态"].includes(head[0]) ||
      !cells[0] ||
      /^[-:]+$/.test(cells[0])
    )
      continue;
    if (head[0] == "词形") {
      if (head[1] === "使用说明") supplemental.push(cells[0]);
      else add(cells[0], cells[1] || "已确认");
      continue;
    }
    cells
      .slice(1)
      .forEach((v, i) =>
        add(v, [section, cells[0], head[i + 1]].filter(Boolean).join(" · ")),
      );
  }
  // 说明不能产生额外候选；已填变格或变位时，直接采用格位分析。
  for (const form of supplemental)
    if (!forms.has(formKey(form))) add(form, "已确认");
  // 只认词头和手动填写的形态；原文显示形式不会自动进入已学词形库。
  if (typeof meta.lemma === "string" && !forms.has(formKey(meta.lemma)))
    add(meta.lemma, "词头");
  // 义项首见记录只读入词条索引；不把普通的词次绑定当作新增义项。
  const senseUnits = new Map<string, string>();
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->$/gm)) {
    const origin = parseOrigin(m[1]);
    if (origin?.[0] === "sense" && !senseUnits.has(origin[1]))
      senseUnits.set(origin[1], origin[2]);
  }
  return {
    name,
    senseUnits,
    occurrences: records(raw, "mousa:word"),
    firstUnit: String(meta.首见单元 || meta.首见例句 || ""),
    pos: meta.词性 || "",
    pending: !meta.lemma || ["待补 lemma", "待确认"].includes(meta.状态),
    formOrder,
    forms,
  };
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
