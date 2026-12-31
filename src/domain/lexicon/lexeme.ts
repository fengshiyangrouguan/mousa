import { MorphologySpace } from "../morphology/space";
import type { TemplateRegistry } from "../schema/templates";
import { normalizeProperties, type Properties } from "./properties";

/** 领域对象不依赖 Markdown 表头、文件名或存储语法。义项沿用独立 ID，不使用译文作键。 */
export interface Lexeme {
  readonly id: string;
  readonly languagePack: string;
  readonly lemma: string;
  readonly partOfSpeech: string;
  readonly properties: Properties;
  readonly senses: readonly {
    readonly id: string;
    readonly text: string;
    readonly english?: string;
  }[];
  readonly morphology: readonly MorphologySpace[];
}

/** 仅用于新建，读取旧笔记不能根据当前默认绑定重建历史空间。原型初始化不产生首见事件。 */
export function createLexeme(
  registry: TemplateRegistry,
  input: {
    id: string;
    lemma: string;
    partOfSpeech: string;
    properties?: Properties;
  },
): Lexeme {
  const { id, lemma, partOfSpeech } = input;
  if (!id.trim() || !lemma.trim())
    throw new Error("新词条需要稳定 ID 与非空词头");
  const part = registry.part(partOfSpeech);
  const properties = normalizeProperties(
    part.properties,
    input.properties ?? {},
  );
  const morphology = part.morphology.map((template) => {
    const space = new MorphologySpace(template.id, template);
    const init = template.initialization;
    if (init)
      space.record([
        { coordinate: { [init.axis]: init.value }, pattern: lemma },
      ]);
    return space;
  });
  return Object.freeze({
    id,
    languagePack: registry.features.languageId,
    lemma,
    partOfSpeech,
    properties,
    senses: Object.freeze([]),
    morphology: Object.freeze(morphology),
  });
}
