// 纯文本层：所有偏移均按原始 UTF-16 计数，与编辑器一致。只在比较键上归一化，绝不重写希腊语原文。
export const norm = (s: string) => s.trim().normalize("NFC");
// 只给词形索引使用，不能拿它改写 lemma、文件名或用户选中的原文。
// 先拆开多调字符，把重音符 U+0300 统一为锐音符 U+0301；保留位置、气符、
// 扬抑符、分音符及下标 iota。大小写转换后再统一词尾 sigma，避免全大写漏查。
export const formKey = (s: string) =>
  s.trim().normalize("NFD").toLowerCase().replace(/ς/g, "σ")
    .replace(/\u0300/g, "\u0301").normalize("NFC");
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
  return result;
}
export type Entry = {
  name: string;
  // 只在词条侧记录首见位置或人工消歧。词序与原词必须同时吻合，避免改句后错配。
  occurrences: { id: string; ordinal: number; form: string; label: string }[];
  firstUnit: string;
  pos: string;
  pending: boolean;
  forms: Map<string, Set<string>>;
};
export function parseEntry(name: string, raw: string, meta: any): Entry | null {
  if (/^#结构示例\s*$/m.test(raw) || meta.示例 === true) return null;
  const forms = new Map<string, Set<string>>();
  function add(v: string, label: string) {
    for (const a of v.split(/[,，、/／]/)) {
      const f = norm(a);
      if (/\(ν\)$/.test(f)) {
        add(f.slice(0, -3), label);
        add(f.slice(0, -3) + "ν", label);
        continue;
      }
      if (!simple.test(f)) continue;
      const k = formKey(f);
      if (!forms.has(k)) forms.set(k, new Set());
      forms.get(k)!.add(label);
    }
  }
  // 只从有明确词形含义的表格中取值，不将说明、义项、例句或搭配误作已学词。
  let section = "",
    head: string[] = [];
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
      add(cells[0], cells[1] || "已确认");
      continue;
    }
    cells
      .slice(1)
      .forEach((v, i) =>
        add(v, [section, cells[0], head[i + 1]].filter(Boolean).join(" · ")),
      );
  }
  // 只认词头和手动填写的形态；原文显示形式不会自动进入已学词形库。
  if (typeof meta.lemma === "string" && !forms.has(formKey(meta.lemma)))
    add(meta.lemma, "词头");
  return {
    name,
    occurrences: [...raw.matchAll(/^<!-- mousa:word (.+) -->$/gm)].flatMap(
      (m) => {
        try {
          const [id, ordinal, form, label] = JSON.parse(m[1]);
          if (
            typeof id === "string" &&
            Number.isInteger(ordinal) &&
            typeof form === "string" &&
            typeof label === "string"
          )
            return [{ id, ordinal, form, label }];
        } catch {
          /* 损坏的定位数据不参与扫描，仍可读取词形表。 */
        }
        return [];
      },
    ),
    firstUnit: String(meta.首见单元 || meta.首见例句 || ""),
    pos: meta.词性 || "",
    pending: !meta.lemma || ["待补 lemma", "待确认"].includes(meta.状态),
    forms,
  };
}
function loose(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ς/g, "σ");
}
export class Index {
  exact = new Map<string, { entry: Entry; label: string }[]>();
  // 词次按块预索引，避免每次移动或滚动编辑器都为每个词遍历整本词典。
  private byBlock = new Map<string, Entry[]>();
  constructor(public entries: Entry[]) {
    for (const entry of entries)
      for (const id of new Set(entry.occurrences.map((o) => o.id))) {
        if (!this.byBlock.has(id)) this.byBlock.set(id, []);
        this.byBlock.get(id)!.push(entry);
      }
    for (const e of entries)
      for (const [form, labels] of e.forms) {
        if (!this.exact.has(form)) this.exact.set(form, []);
        for (const label of labels)
          this.exact.get(form)!.push({ entry: e, label });
      }
  }
  get(s: string) {
    return this.exact.get(formKey(s)) || [];
  }
  candidates(s: string) {
    // 近似只供人工搜索；不推断未录入的屈折形式，前缀规则可能漏掉异干动词。
    const query = formKey(s),
      q = loose(query),
      hits = new Map<string, number>();
    for (const [f, items] of this.exact) {
      const a = loose(f);
      let n = 0;
      while (n < Math.min(q.length, a.length) && q[n] == a[n]) n++;
      const score =
        query === f
          ? 100
          : a == q
            ? 90
            : n >= 3 && Math.max(q.length, a.length) - n <= 4
              ? n
              : 0;
      if (score)
        for (const { entry } of items)
          hits.set(entry.name, Math.max(score, hits.get(entry.name) || 0));
    }
    return [...hits].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }
  // 所有阅读入口共用同一个精确索引；局部选择不能扩散成全库通用的已学词形。
  resolve(form: string, id = "", ordinal = 0) {
    const exact = this.get(form);
    if (id) {
      const picks = (this.byBlock.get(id) || []).flatMap((entry) =>
        entry.occurrences
          .filter(
            (o) =>
              o.id === id &&
              o.ordinal === ordinal &&
              formKey(o.form) === formKey(form),
          )
          .map((o) => ({ entry, label: o.label })),
      );
      if (picks.length > 1) return;
      if (picks.length === 1) return picks[0];
    }
    if (new Set(exact.map((h) => h.entry)).size === 1)
      return { entry: exact[0].entry, label: "" };
  }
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
