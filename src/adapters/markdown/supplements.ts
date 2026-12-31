import { formKey } from "../../languages/ancient-greek/normalization";

// 使用条件是对词形的解释，不是消歧标签。只处理专用表格，绝不改动手写的其他分析表。
const title = "## 补充词形";
const header = "| 词形 | 使用说明 |";
function table(raw: string) {
  const lines = raw.split(/\r?\n/);
  const start = lines.findIndex((s) => s.trim() === title);
  let head = start + 1;
  while (head < lines.length && !lines[head].trim()) head++;
  if (
    start < 0 ||
    !/^\|\s*词形\s*\|\s*使用说明\s*\|\s*$/.test(lines[head] || "") ||
    !/^\|[\s:|-]+\|$/.test(lines[head + 1] || "")
  )
    return;
  let end = head + 2;
  while (lines[end]?.startsWith("|")) end++;
  const rows = lines.slice(head + 2, end).map((line, i) => {
    const match = line.match(/^\|([^|]+)\|(.+)\|\s*$/);
    return {
      at: head + 2 + i,
      key: formKey(match?.[1] || ""),
      note: (match?.[2] || "").trim().replace(/\\\|/g, "|"),
    };
  });
  return { lines, start, end, rows };
}
export function usage(raw: string, form: string) {
  return table(raw)?.rows.find((r) => r.key === formKey(form))?.note;
}
// null 表示补填格位后清理空行；已有手写说明仍保留。空字符串则表示仅收录异形。
export function supplement(raw: string, form: string, note: string | null) {
  const t = table(raw),
    nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const matches = t?.rows.filter((r) => r.key === formKey(form)) || [];
  if (matches.length > 1) throw Error("补充词形中有重复行，请先在词条中核对");
  const row = matches[0];
  if (note === null && (!row || row.note)) return raw;
  const text = (note || "").trim().replace(/[\r\n]+/g, " ");
  if (row && note !== null && text === row.note) return raw;
  const line = `| ${form} | ${text.replace(/\|/g, "\\|")} |`;
  if (!t) {
    if (/^## 补充词形\s*$/m.test(raw))
      throw Error("请先检查补充词形表，表头应为「词形、使用说明」");
    const at = raw.search(/^<!-- (?:mousa:word|lex-index:start)/m);
    const before = at < 0 ? raw : raw.slice(0, at),
      after = at < 0 ? "" : raw.slice(at);
    return [
      before.trimEnd(),
      "",
      title,
      "",
      header,
      "|---|---|",
      line,
      "",
      after,
    ].join(nl);
  }
  if (!row) t.lines.splice(t.end, 0, line);
  else if (note !== null) t.lines[row.at] = line;
  else if (t.rows.length > 1) t.lines.splice(row.at, 1);
  else t.lines.splice(t.start, t.end - t.start);
  return t.lines.join(nl);
}

// 检索可以宽松匹配：忽略附标，允许输入拉丁转写。这个键绝不用于自动识别或写入。
const latin: Record<string, string> = {
  α: "a",
  β: "b",
  γ: "g",
  δ: "d",
  ε: "e",
  ζ: "z",
  η: "e",
  θ: "th",
  ι: "i",
  κ: "k",
  λ: "l",
  μ: "m",
  ν: "n",
  ξ: "x",
  ο: "o",
  π: "p",
  ρ: "r",
  σ: "s",
  τ: "t",
  υ: "u",
  φ: "ph",
  χ: "kh",
  ψ: "ps",
  ω: "o",
};
export function searchKey(value: string) {
  return formKey(value)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[α-ω]/g, (c) => latin[c] || c);
}
