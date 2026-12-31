import { supplement } from "./supplements";

// 仅负责旧 Markdown 的局部变换，不读写文件。调用方仍须在提交前检查笔记快照。
// 旧格位使用行列号，新空间不能把这些临时位置当作稳定的形态坐标。
const q = JSON.stringify;
export function field(raw: string, key: string, value: string) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw Error("笔记缺少 YAML 属性");
  const row = key + ": " + (value ? q(value) : ""),
    re = new RegExp("^" + key + ":.*$", "m");
  return (
    (re.test(m[0])
      ? m[0].replace(re, () => row)
      : m[0].replace(/\n---$/, "\n" + row + "\n---")) + raw.slice(m[0].length)
  );
}
// 定位记录只属于词条，不将词条链接插入课文。手工纠正同一词次时原位替换。
export function remember(
  raw: string,
  id: string,
  n: number,
  form: string,
  label: string,
  sense = "",
) {
  const prefix =
    "<!-- mousa:word " + JSON.stringify([id, n]).slice(0, -1) + ",";
  const line =
    "<!-- mousa:word " +
    JSON.stringify([id, n, form, label, ...(sense ? [sense] : [])]) +
    " -->";
  if (!raw.includes(prefix)) return append(raw, line);
  return raw
    .split("\n")
    .map((x) => (x.startsWith(prefix) ? line : x))
    .join("\n");
}
export function verbTable(title: string, imperative = false) {
  return (
    `\n\n### ${title}\n\n| 人称 | 单数 | 复数 |\n|---|---|---|\n` +
    ["第一", "第二", "第三"]
      .slice(imperative ? 1 : 0)
      .map((v) => `| ${v}人称 |  |  |`)
      .join("\n") +
    "\n"
  );
}
// 仅写入选定词形格位；已填的另一种形式不得静默覆盖。不变词可直接仅收录，无需指定格位。
// 在同一份快照上一次写入所有格位，最后才整理补充词形，避免删行导致后续格位偏移。
export function record(raw: string, form: string, slots: string[]) {
  const lines = raw.split(/\r?\n/);
  for (const slot of slots) {
    const [i, j] = slot.split(":").map(Number),
      cells = lines[i]?.split("|");
    if (!cells || !j || j >= cells.length - 1 || cells[j].trim())
      throw Error("格位已变化，请重新选择");
    cells[j] = " " + form + " ";
    lines[i] = cells.join("|");
  }
  const filled = lines.join(raw.includes("\r\n") ? "\r\n" : "\n");
  // 只在实际收录形式能覆盖旧词形时清理，不能因手工改写而误删另一种写法。
  return supplement(filled, form, null);
}

export function append(raw: string, s: string) {
  const i = raw.indexOf("<!-- lex-index:start -->");
  return i < 0
    ? raw.trimEnd() + "\n\n" + s + "\n"
    : raw.slice(0, i).trimEnd() + "\n\n" + s + "\n\n" + raw.slice(i);
}
