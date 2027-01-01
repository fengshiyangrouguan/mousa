import { parse } from "yaml";
import {
  FeatureRegistry,
  type FeatureDefinition,
} from "../../domain/schema/feature";

/**
 * YAML 是外部输入。先检验容器和字段，再交给注册表校验语义；禁止直接断言为 TS 接口。
 * 调用方传入文本，避免把读磁盘或 Obsidian 专属 API 带入领域层。
 */
export function loadFeatures(
  languageId: string,
  text: string,
): FeatureRegistry {
  const rows: unknown = parse(text);
  if (!Array.isArray(rows))
    throw new Error(`${languageId}/features.yaml：需要定义列表`);
  const features = rows.map((row, index): FeatureDefinition => {
    const at = `${languageId}/features.yaml[${index}]`;
    if (
      !row ||
      typeof row !== "object" ||
      typeof row.id !== "string" ||
      !["open", "enum"].includes(row.mode) ||
      !Array.isArray(row.values) ||
      Object.keys(row).some(
        (k) => !["id", "mode", "values", "optionalValue"].includes(k),
      )
    )
      throw new Error(`${at}：应提供 id、mode、values 三个字段，可选 optionalValue`);
    const values = row.values.map((id: unknown) => {
      if (typeof id !== "string")
        throw new Error(`${at}：取值 ID 必须是字符串`);
      return { id };
    });
    return {
      id: row.id,
      mode: row.mode,
      values,
      optionalValue: row.optionalValue,
    };
  });
  return new FeatureRegistry(languageId, features);
}
