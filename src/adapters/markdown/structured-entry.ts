import { normalizeProperties } from "../../domain/lexicon/properties";
import { senses } from "./senses";

import { stringify } from "yaml";
import type { Lexeme } from "../../domain/lexicon/lexeme";
import type { TemplateRegistry } from "../../domain/schema/templates";
import { createMorphologyBlock, readMorphology } from "./morphology-block";
import skeleton from "./structured-entry.md";

/** 只为全新词条初始化章节。禁止把已有词条送入模板重建，以免覆盖释义和私人笔记。 */
export function structuredEntry(
  entry: Lexeme,
  registry: TemplateRegistry,
  gloss = { zh: "", en: "" },
) {
  if (entry.senses.length) throw Error("新建模板不能覆盖已有义项");
  const { id, lemma, languagePack, partOfSpeech, properties, morphology } =
    entry;
  const metadata = stringify({
    id,
    lemma,
    languagePack,
    partOfSpeech,
    properties,
  }).trimEnd();
  const block = createMorphologyBlock({ spaces: morphology }, registry);
  // 使用回调替换而非替换字符串，说明中即使包含 $& 也必须按用户原文写入。
  const raw = skeleton
    .replace(/\r\n/g, "\n")
    .replace("{{metadata}}", () => metadata)
    .replace("{{lemma}}", () => lemma)
    .replace("{{morphology}}", () => block);
  // 最后才将用户输入放入义项，避免释义中的模板占位符被二次展开。
  const first = senses(raw)[0];
  if (!first) throw Error("新词条模板缺少首个义项");
  return (
    raw.slice(0, first.from) +
    `**01**　释义：${gloss.zh}<br>\n英文释义：${gloss.en} ^sense-01` +
    raw.slice(first.from + first.length)
  );
}

/** 恢复时以笔记实际声明的空间为准。不能调用 createLexeme，否则默认模板或原型会污染历史。 */
export function restoreLexeme(
  raw: string,
  metadata: Record<string, unknown>,
  registry: TemplateRegistry,
): Lexeme | undefined {
  const block = readMorphology(raw, registry);
  if (!block) return;
  const { id, lemma, languagePack, partOfSpeech, properties = {} } = metadata;
  if (
    typeof id !== "string" ||
    !id.trim() ||
    typeof lemma !== "string" ||
    !lemma.trim() ||
    typeof partOfSpeech !== "string" ||
    languagePack !== registry.features.languageId
  )
    throw Error("词条身份、词性或语言包无效");
  if (
    !properties ||
    typeof properties !== "object" ||
    Array.isArray(properties)
  )
    throw Error("固有属性必须是映射");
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
    languagePack,
    partOfSpeech,
    properties: normalizeProperties(
      registry.part(partOfSpeech).properties,
      properties as Lexeme["properties"],
    ),
    senses: list,
    morphology: block.spaces,
  };
}
