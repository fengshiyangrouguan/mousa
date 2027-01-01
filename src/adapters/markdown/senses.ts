// 义项的身份只由稳定块号决定，不能依赖译文、排序或当前下拉框序号。
export function senses(raw: string) {
  const section =
    /^## 释义[ \t]*\r?\n([\s\S]*?)(?=^##? |^<!-- (?:mousa:|lex-index:)|$(?![\s\S]))/m.exec(
      raw,
    );
  if (!section) return [];
  return [
    ...section[0].matchAll(
      /^\*\*(\d+)\*\*[ \t　]*释义[：:]([^\r\n]*)\r?\n英文释义[：:]([^\r\n]*?)\s*\^sense-(\d+)[ \t]*$/gm,
    ),
  ].map((m) => ({
    id: m[4],
    zh: m[2].replace(/<br\s*\/?>\s*$/i, "").trim(),
    en: m[3].trim(),
    from: section.index + m.index!,
    length: m[0].length,
  }));
}
