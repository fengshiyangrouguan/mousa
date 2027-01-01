import { formKey } from "../../languages/ancient-greek/normalization";

// 使用条件是对词形的解释，不是消歧标签。只处理专用表格，绝不改动手写的其他分析表。
const title = "## 补充词形";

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
