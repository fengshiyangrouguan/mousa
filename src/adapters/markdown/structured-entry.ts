import { checkedEntryBody } from "./workspace-body";
import { tagFields } from "./workspace-tags";
import { greekContext } from "../../languages/ancient-greek/pack";
import { featureLabel } from "../../presentation/localization";
import { normalizeProperties } from "../../domain/lexicon/properties";
import { senses } from "./senses";

import type { Lexeme } from "../../domain/lexicon/lexeme";
import type { TemplateRegistry } from "../../domain/schema/templates";
import { hasEntryIdentity } from "./morphology-block";
/** 恢复时以笔记实际声明的空间为准。不能调用 createLexeme，否则默认模板或原型会污染历史。 */
export function restoreLexeme(
  basename: string,
  raw: string,
  metadata: Record<string, unknown>,
  registry: TemplateRegistry,
): Lexeme | undefined {
  // 文末身份、文件名和原生标签分别负责身份、词典形与分类。绝不从旧属性猜测缺失值。
  if (!hasEntryIdentity(raw)) return;
  const split = checkedEntryBody(raw, registry);
  const id = split.identity;
  if (!id || metadata.id !== undefined || metadata.languagePack !== undefined)
    throw Error("词条身份重复或损坏");
  // 用户可以自由添加正文标题。改名只改变展示词典形，不改变稳定身份和已填写的坐标。
  const lemma = basename.trim().normalize("NFC");
  if (!lemma) throw Error("词条文件名不能为空");
  const { tags } = tagFields(raw, false);
  const { name, labels } = greekContext();
  const part = tags
    .map((t) => registry.partIds.find((id) => name(id) === t))
    .find(Boolean);
  if (!part) throw Error("请在 tags 中补充词性");
  const properties: Record<string, unknown> = {};
  for (const def of registry.part(part).properties) {
    const values = def.options.filter((v) =>
      tags.includes(featureLabel(labels, labels, def.feature, v)),
    );
    if (values.length > 1) throw Error("词条含冲突的分类标签");
    if (values.length) properties[def.feature] = values[0];
  }
  const block = split.morphology ?? { spaces: [] };
  const list = senses(raw).map(({ id, zh, en }) => ({
    id,
    text: zh,
    english: en,
  }));
  if (new Set(list.map((s) => s.id)).size !== list.length)
    throw Error("义项 ID 重复");
  return {
    id,
    lemma,
    languagePack: registry.features.languageId,
    partOfSpeech: part,
    properties: normalizeProperties(
      registry.part(part).properties,
      properties as Lexeme["properties"],
    ),
    senses: list,
    morphology: block.spaces,
  };
}
