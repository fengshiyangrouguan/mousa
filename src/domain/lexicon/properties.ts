import type { PropertyValue } from "../schema/feature";
import { matchOption, type ResolvedProperty } from "../schema/property";

/** 缺少键表示未知，不用全选代替未知。属性名与取值均使用机器 ID。 */
export type Properties = Readonly<Record<string, PropertyValue>>;

/** 创建和恢复词条共用验证路径。返回模板中的规范值，保证手改列表顺序不改变语义。 */
export function normalizeProperties(
  definitions: readonly ResolvedProperty[],
  input: Properties,
): Properties {
  const result: Record<string, PropertyValue> = {};
  for (const id of Object.keys(input)) {
    if (!definitions.some((d) => d.feature === id))
      throw new Error(`${id}：该词性未声明此属性`);
  }
  for (const property of definitions) {
    const id = property.feature;
    if (Object.hasOwn(input, id)) result[id] = matchOption(property, input[id]);
    else if (property.required) throw new Error(`${id}：缺少必填属性`);
  }
  return Object.freeze(result);
}
