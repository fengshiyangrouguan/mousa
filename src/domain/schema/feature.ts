/**
 * 定义层只处理稳定 ID，不知道文件格式、界面语言和当前 Obsidian 窗口。
 * values 代表语言包发布的公共取值。开放轴的用户取值属于空间实例，不能写回这里。
 */
export interface FeatureValue {
  readonly id: string;
}
export interface FeatureDefinition {
  readonly id: string;
  readonly mode: "enum" | "open";
  readonly values: readonly FeatureValue[];
  readonly optionalValue?: string;
}
export interface DimensionDefinition {
  readonly feature: string;
  readonly allowedValues?: readonly string[];
}
export type PropertyValue = string | readonly string[];
export interface PropertyDefinition {
  readonly feature: string;
  readonly required?: boolean;
  // 仅词条固有属性可声明多值。表格中的一个格位始终每轴一个值。
  readonly options?: readonly PropertyValue[];
}

/** 只校验机器 ID，不对用户录入的词形、说明或翻译应用这些限制。 */
export function checkId(
  value: unknown,
  location: string,
): asserts value is string {
  if (typeof value !== "string" || !/^[a-z][a-z0-9_-]*$/.test(value))
    throw new Error(`${location}：无效 ID ${String(value)}`);
}

/** 每次加载创建独立注册表。两个包里的 case 不会因为同名而共享对象。 */
export class FeatureRegistry {
  private readonly definitions = new Map<string, FeatureDefinition>();

  constructor(
    readonly languageId: string,
    features: readonly FeatureDefinition[],
  ) {
    checkId(languageId, "语言包");
    if (!features.length) throw new Error(`${languageId}：缺少特征`);
    for (const { id, mode, values, optionalValue } of features) {
      checkId(id, languageId);
      const path = `${languageId}.${id}`;
      if (this.definitions.has(id)) throw new Error(`${path}：重复特征`);
      if (mode !== "enum" && mode !== "open")
        throw new Error(`${path}：未知取值模式`);
      if (mode === "enum" && !values.length)
        throw new Error(`${path}：枚举不能为空`);
      const ids = new Set<string>();
      const copy = values.map(({ id: value }) => {
        checkId(value, path);
        if (ids.has(value)) throw new Error(`${path}.${value}：重复取值`);
        ids.add(value);
        return Object.freeze({ id: value });
      });
      if (optionalValue !== undefined && !ids.has(optionalValue))
        throw Error(`${path}：可折叠的取值未定义`);
      // 复制后再冻结，防止一个模板排序或加载器复用输入对象时污染其他调用方。
      this.definitions.set(
        id,
        Object.freeze({
          id,
          mode,
          ...(optionalValue ? { optionalValue } : {}),
          values: Object.freeze(copy),
        }),
      );
    }
  }

  get(id: string): FeatureDefinition {
    const result = this.definitions.get(id);
    if (!result) throw new Error(`${this.languageId}.${id}：未注册的特征`);
    return result;
  }

  /** 局部限制是语法约束而非显示偏好。隐藏双数不应改变这里返回的合法值。 */
  resolveAxis(axis: DimensionDefinition): FeatureDefinition {
    const feature = this.get(axis.feature);
    const ids = axis.allowedValues;
    if (ids === undefined) return feature;
    const path = `${this.languageId}.${axis.feature}`;
    if (feature.mode === "open")
      throw new Error(`${path}：开放轴不能限定为固定枚举`);
    if (!ids.length || new Set(ids).size !== ids.length)
      throw new Error(`${path}：局部约束为空或重复`);
    for (const id of ids) {
      if (!feature.values.some((v) => v.id === id))
        throw new Error(`${path}.${id}：未定义的取值`);
    }
    return Object.freeze({
      ...feature,
      values: Object.freeze(feature.values.filter((v) => ids.includes(v.id))),
    });
  }
}
