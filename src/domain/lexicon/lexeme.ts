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
  const morphology = spacesForPart(registry, partOfSpeech, [], lemma);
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

/** 新建与更换词性共用同一套默认空间。已有模板沿用原对象，其他历史空间保留，
 * 防止词次、首见和视图引用失效。预览不传 lemma，保存时才初始化新原型。 */
export function spacesForPart(
  registry: TemplateRegistry,
  partOfSpeech: string,
  previous: readonly MorphologySpace[],
  lemma?: string,
) {
  const defaults = registry.part(partOfSpeech).morphology.map((template) => {
    const saved = previous.find((s) => s.template.id === template.id);
    if (saved) return saved;
    const space = new MorphologySpace(template.id, template);
    const init = template.initialization;
    if (init && lemma)
      space.record([
        { coordinate: { [init.axis]: init.value }, pattern: lemma },
      ]);
    return space;
  });
  return [...defaults, ...previous.filter((s) => !defaults.includes(s))];
}
