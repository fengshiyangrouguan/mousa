import { parse } from "yaml";
import type { FeatureRegistry } from "../../domain/schema/feature";
import { labelKey, type Labels } from "../../presentation/localization";

/** 逐项检查翻译键，避免误拼的 ID 以无声回退的形式长期留在语言包中。 */
export function loadLabels(registry: FeatureRegistry, text: string): Labels {
  const source: unknown = parse(text);
  if (!source || typeof source !== "object" || Array.isArray(source))
    throw new Error("译名文件应为键值表");
  const result = new Map<string, { name: string; short?: string }>();
  for (const [key, label] of Object.entries(source)) {
    const [id, value, extra] = key.split(".");
    const feature = registry.get(id);
    const values = value === undefined ? [] : value.split("+");
    const normalized = labelKey(id, values);
    if (
      extra !== undefined ||
      new Set(values).size !== values.length ||
      values.some((item) => !feature.values.some((v) => v.id === item))
    )
      throw new Error(`${registry.languageId}.${key}：无法识别的翻译键`);
    if (
      !label ||
      typeof label.name !== "string" ||
      !label.name.trim() ||
      (label.short !== undefined &&
        (typeof label.short !== "string" || !label.short.trim())) ||
      Object.keys(label).some((k) => k !== "name" && k !== "short")
    )
      throw new Error(`${key}：无效的显示名称`);
    if (result.has(normalized)) throw new Error(`${key}：重复组合译名`);
    result.set(
      normalized,
      Object.freeze({ name: label.name, short: label.short }),
    );
  }
  return result;
}
