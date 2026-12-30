// 词形描述语言只接受希腊文、并列分隔符、可选组和末尾后附标记；绝不直接执行用户正则。
export type Pattern = {
  source: string;
  segments: { text: string; optional: boolean }[];
  enclitic: boolean;
};
export function* patterns(cell: string): Generator<Pattern> {
  for (const part of cell.split(/[,，、/／]/)) {
    const source = part.trim().normalize("NFC");
    const body = source.replace(/\\?\*$/u, "");
    const segments = [];
    let count = 0,
      at = 0;
    // 允许词首、词中及词尾的多字符组。限制为六组，单个分支至多展开 64 种组合。
    for (const m of body.matchAll(
      /\(((?:\p{Script=Greek}\p{M}*)+)\)|((?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?)/gu,
    )) {
      if (m.index !== at) break;
      at += m[0].length;
      if (m[1] && ++count > 6) break;
      segments.push({ text: m[1] || m[2], optional: !!m[1] });
    }
    if (at === body.length && count <= 6 && segments.some((s) => !s.optional))
      yield { source, segments, enclitic: body !== source };
  }
}
