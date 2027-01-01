// 只用于构造早期结构化快照，正式插件严禁写出这套历史头部。
import { stringify } from "yaml";
import { createMorphologyBlock } from "../../src/adapters/markdown/morphology-block";
import { senses } from "../../src/adapters/markdown/senses";
import type { Lexeme } from "../../src/domain/lexicon/lexeme";
import type { TemplateRegistry } from "../../src/domain/schema/templates";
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
