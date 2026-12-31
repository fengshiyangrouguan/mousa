import type {
  FeatureRegistry,
  PropertyDefinition,
  PropertyValue,
} from "./feature";

/** 编译后的属性不再区分显式选项和默认枚举，校验与 UI 使用同一份列表。 */
export interface ResolvedProperty extends PropertyDefinition {
  readonly options: readonly PropertyValue[];
}

// 组合按集合比较，不改传入数组。单元素列表与该元素的字符串简写是同一值。
export function propertyKey(input: PropertyValue): string {
  const ids = typeof input === "string" ? [input] : input;
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.some((id) => typeof id !== "string") ||
    new Set(ids).size !== ids.length
  )
    throw new Error("属性取值为空、重复或不是字符串");
  return JSON.stringify([...ids].sort());
}

export function resolveProperty(
  features: FeatureRegistry,
  definition: PropertyDefinition,
): ResolvedProperty {
  const { feature, required } = definition;
  const known = features.get(feature).values.map((v) => v.id);
  const options = definition.options ?? known;
  const path = `${features.languageId}.${feature}.options`;
  if (!options.length) throw new Error(`${path}：选项不能为空`);
  const seen = new Set<string>();
  const resolved = options.map((value) => {
    const key = propertyKey(value);
    if (seen.has(key)) throw new Error(`${path}：重复选项 ${key}`);
    seen.add(key);
    const ids = typeof value === "string" ? [value] : value;
    const ordered = known.filter((id) => ids.includes(id));
    if (ordered.length !== ids.length)
      throw new Error(`${path}：未定义的值 ${key}`);
    return ordered.length === 1 ? ordered[0] : Object.freeze(ordered);
  });
  return Object.freeze({ feature, required, options: Object.freeze(resolved) });
}

/** 恢复笔记或编辑已有属性时，只接受白名单中的完整选项，禁止静默挑第一个值。 */
export function matchOption(
  property: ResolvedProperty,
  value: PropertyValue,
): PropertyValue {
  const key = propertyKey(value);
  const option = property.options.find((item) => propertyKey(item) === key);
  if (option === undefined)
    throw new Error(`${property.feature}：未声明的选项 ${key}`);
  return option;
}
