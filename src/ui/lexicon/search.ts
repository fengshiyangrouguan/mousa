import { searchKey } from "../../languages/ancient-greek/search-key";

/**
 * 每次输入只编译一次查询，供词典形、文件名和所有已学词形复用。
 * 先数原文中的字母：θ 转写后是 th，带气符的 α 也可能由多个码点组成。
 * 这些宽松的检索规则不能用于课文自动绑定。
 */
export function lexemeQuery(input: string) {
  const raw = input.trim();
  const prefix = raw.match(/\p{L}/gu)?.length === 1;
  const key = searchKey(raw);
  return {
    key,
    matches: (candidateKey: string) =>
      prefix ? candidateKey.startsWith(key) : candidateKey.includes(key),
  };
}
