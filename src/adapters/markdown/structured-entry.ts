import { workspaceBody } from "./workspace-body";
import { verifyLegacyReferences } from "./workspace-legacy";
import { tagFields } from "./workspace-tags";
import { greekContext } from "../../languages/ancient-greek/pack";
import { featureLabel } from "../../presentation/localization";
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
  // 新词条只在文末保存一次稳定身份。标题是词典形，原生 tags 是分类的唯一来源。
  // 在读取边界还原领域对象，课文索引、悬浮和汇总不需要分辨两种笔记格式。
  if (/^<!-- mousa:id\b/m.test(raw)) {
    const split = workspaceBody(raw, registry);
    if (!split.identity || metadata.id || metadata.languagePack)
      throw Error("词条身份重复或损坏");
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
    verifyLegacyReferences(
      raw,
      split.identity,
      split.morphology ?? { spaces: [] },
    );
    metadata = {
      id: split.identity,
      lemma: /^#[ \t]+([^\r\n]+)/m.exec(split.body)?.[1].trim(),
      partOfSpeech: part,
      properties,
      languagePack: registry.features.languageId,
    };
  }
  const block =
    readMorphology(raw, registry) ??
    (/^<!-- mousa:id /m.test(raw) ? { spaces: [] } : undefined);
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
