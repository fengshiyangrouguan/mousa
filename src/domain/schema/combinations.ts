import type { FeatureDefinition } from "./feature";

/** 同一轴内是「或」，不同轴之间是「且」。只允许引用模板内已声明的枚举，
 * 避免把尚不存在的本地开放值或拼错的 ID 编译成永远不会触发的规则。 */
export type Exclusion = Readonly<Record<string, readonly string[]>>;
export function compileCombinations(
  axes: readonly FeatureDefinition[],
  rules: readonly Exclusion[],
  path: string,
) {
  const conditions = rules.map((rule, i) => {
    const entries = Object.entries(rule);
    if (!entries.length) throw Error(`${path}.exclude[${i}]：不能使用空条件`);
    return entries.map(([key, ids]) => {
      const axis = axes.find((a) => a.id === key);
      if (
        !axis ||
        axis.mode !== "enum" ||
        !ids.length ||
        new Set(ids).size !== ids.length ||
        ids.some((id) => !axis.values.some((v) => v.id === id))
      )
        throw Error(`${path}.exclude[${i}].${key}：轴或枚举值无效、为空或重复`);
      return { key, ids: new Set(ids), axis };
    });
  });
  /** 输入是已通过轴范围检查的完整或部分坐标。部分坐标只需找到一种合法补全；
   * 优先跳过已不匹配的规则，不遍历未被约束的轴，也不创建任何词形。 */
  function allows(at: Readonly<Record<string, string>>): boolean {
    let next: FeatureDefinition | undefined;
    for (const rule of conditions) {
      if (
        rule.some(({ key, ids }) => Object.hasOwn(at, key) && !ids.has(at[key]))
      )
        continue;
      const missing = rule.find(({ key }) => !Object.hasOwn(at, key));
      if (!missing) return false;
      next ??= missing.axis;
    }
    if (!next) return true;
    const axis = next;
    return axis.values.some((v) => allows({ ...at, [axis.id]: v.id }));
  }
  if (!allows({})) throw Error(`${path}.exclude：所有组合均被排除`);
  return allows;
}
