import { formKey } from "../../languages/ancient-greek/normalization";
// 首见与词次绑定互相独立。只保存稳定锚点和原始词序，不把链接写进可见正文。
export type Origin = ["sense" | "form", string, string, string, number];
export function encodeOrigin(data: Origin) {
  return `<!-- mousa:first ${JSON.stringify(data).replace(/-->/g, "--\\u003e")} -->`;
}
export function parseOrigin(text: string): Origin | undefined {
  try {
    const v = JSON.parse(text);
    if (
      Array.isArray(v) &&
      v.length === 5 &&
      ["form", "sense"].includes(v[0]) &&
      v.slice(1, 4).every((x) => typeof x === "string") &&
      Number.isInteger(v[4]) &&
      v[4] > 0
    )
      return v as Origin;
  } catch {
    /* 未知格式原样保留 */
  }
}
export function sourceLine(
  raw: string,
  kind: Origin[0],
  key: string,
  source: string,
) {
  const pos = /^\[\[([^#\]]+)#\^(lx-[\w-]+)\]\] · 第 (\d+) 词$/.exec(source);
  if (!pos) throw Error("无法确定原句，未写入首见记录");
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->$/gm)) {
    const prev = parseOrigin(m[1]);
    if (
      prev?.[0] === kind &&
      (kind === "form" ? formKey(prev[1]) === formKey(key) : prev[1] === key)
    )
      return raw;
  }
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const at = raw.search(/^<!-- (?:lex-index:start|lexis:paradigm)/m),
    p = at < 0 ? raw.length : at;
  return (
    raw.slice(0, p).trimEnd() +
    nl +
    nl +
    encodeOrigin([kind, key, pos[1], pos[2], Number(pos[3])]) +
    nl +
    raw.slice(p)
  );
}

/** 保留注释的精确字符范围，撤销时不重新序列化 YAML、释义或其他首见事件。 */
export function* originRecords(raw: string) {
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->(?:\r?\n|$)/gm)) {
    const origin = parseOrigin(m[1]);
    if (origin) yield { origin, from: m.index!, to: m.index! + m[0].length };
  }
}
