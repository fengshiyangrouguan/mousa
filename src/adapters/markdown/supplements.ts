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
