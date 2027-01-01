import { workspaceBody } from "./workspace-body";
import { verifyLegacyReferences } from "./workspace-legacy";
import { tagFields } from "./workspace-tags";
import { greekContext } from "../../languages/ancient-greek/pack";
import { featureLabel } from "../../presentation/localization";
import { normalizeProperties } from "../../domain/lexicon/properties";
import { senses } from "./senses";

import type { Lexeme } from "../../domain/lexicon/lexeme";
import type { TemplateRegistry } from "../../domain/schema/templates";
import { hasEntryIdentity, readMorphology } from "./morphology-block";
/** 恢复时以笔记实际声明的空间为准。不能调用 createLexeme，否则默认模板或原型会污染历史。 */
export function restoreLexeme(
  raw: string,
  metadata: Record<string, unknown>,
  registry: TemplateRegistry,
): Lexeme | undefined {
  // 新词条只在文末保存一次稳定身份。标题是词典形，原生 tags 是分类的唯一来源。
  // 在读取边界还原领域对象，课文索引、悬浮和汇总不需要分辨两种笔记格式。
  // 紧凑笔记在拆分正文时已经解码过围栏。验证引用与建立索引必须复用同一份快照。
  let block: ReturnType<typeof readMorphology>;
  if (hasEntryIdentity(raw)) {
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
    block = split.morphology ?? { spaces: [] };
    verifyLegacyReferences(raw, split.identity, block);
    metadata = {
      id: split.identity,
      lemma: /^#[ \t]+([^\r\n]+)/m.exec(split.body)?.[1].trim(),
      partOfSpeech: part,
      properties,
      languagePack: registry.features.languageId,
    };
  } else block = readMorphology(raw, registry);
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
