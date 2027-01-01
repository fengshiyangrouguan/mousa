// 只替换 YAML 单行属性，形态块和正文中的同名标签不能作为目标。
const q = JSON.stringify;
export function field(raw: string, key: string, value: string) {
  const m = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw Error("笔记缺少 YAML 属性");
  const row = key + ": " + (value ? q(value) : ""),
    re = new RegExp("^" + key + ":.*$", "m");
  return (
    (re.test(m[0])
      ? m[0].replace(re, () => row)
      : m[0].replace(/\n---$/, () =>
          raw.includes("\r\n") ? "\n" + row + "\r\n---" : "\n" + row + "\n---",
        )) + raw.slice(m[0].length)
  );
}
export function append(raw: string, s: string) {
  const i = raw.indexOf("<!-- lex-index:start -->");
  return i < 0
    ? raw.trimEnd() + "\n\n" + s + "\n"
    : raw.slice(0, i).trimEnd() + "\n\n" + s + "\n\n" + raw.slice(i);
}
