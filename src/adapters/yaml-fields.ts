/** 语言包和词条文件共用的输入边界。未知字段不能被忽略，否则下一次保存就会把它丢掉。 */
export function object(
  value: unknown,
  path: string,
  keys: string[],
): Record<string, unknown> {
  if (typeof value !== "object" || !value || Array.isArray(value))
    throw new Error(`${path}：需要映射`);
  for (const key of Object.keys(value))
    if (!keys.includes(key)) throw new Error(`${path}.${key}：未知字段`);
  return value as Record<string, unknown>;
}
export function list(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${path}：需要列表`);
  return value;
}
