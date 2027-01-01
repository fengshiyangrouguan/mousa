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
/** 保留注释的精确字符范围，撤销时不重新序列化 YAML、释义或其他首见事件。 */
export function* originRecords(raw: string) {
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->(?:\r?\n|$)/gm)) {
    const origin = parseOrigin(m[1]);
    if (origin) yield { origin, from: m.index!, to: m.index! + m[0].length };
  }
}
