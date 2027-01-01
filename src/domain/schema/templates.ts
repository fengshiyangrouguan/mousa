import { compileCombinations, type Exclusion } from "./combinations";
import { resolveProperty, type ResolvedProperty } from "./property";
import {
  checkId,
  FeatureRegistry,
  type FeatureDefinition,
  type DimensionDefinition,
  type PropertyDefinition,
} from "./feature";

/** 布局只规定“如何读表”，不能用于恢复坐标。单列列表不需要虚构第二条轴。 */
export interface MorphologyLayout {
  /** 将一条切片轴提升到「形式」导航，不改变坐标身份。 */
  readonly formAxis?: string;
  readonly rows: string;
  readonly columns?: string;
  readonly sections: readonly string[];
  readonly slices: readonly string[];
}
export interface MorphologyTemplate {
  readonly id: string;
  readonly exclude?: readonly Exclusion[];
  readonly dimensions: readonly DimensionDefinition[];
  readonly layout: MorphologyLayout;
  readonly analysisOrder: readonly string[];
  readonly initialization?: {
    readonly axis: string;
    readonly value: string;
    readonly source: "lemma";
  };
}
export interface PartOfSpeechTemplate {
  readonly id: string;
  readonly properties: readonly PropertyDefinition[];
  readonly morphology: readonly string[];
}

/** 运行时已解析的定义。实例只引用此对象，不复制模板或重新解析 YAML。 */
export interface ResolvedTemplate {
  readonly languageId: string;
  readonly version: string;
  readonly id: string;
  readonly allows: ReturnType<typeof compileCombinations>;
  readonly axes: readonly FeatureDefinition[];
  readonly layout: MorphologyLayout;
  readonly analysisOrder: readonly string[];
  readonly initialization?: MorphologyTemplate["initialization"];
}
export interface ResolvedPartOfSpeech {
  readonly id: string;
  readonly properties: readonly ResolvedProperty[];
  readonly morphology: readonly ResolvedTemplate[];
}

function unique(ids: readonly string[], path: string) {
  for (const id of ids) checkId(id, path);
  if (new Set(ids).size !== ids.length) throw new Error(`${path}：重复引用`);
}

/** 表头和分析顺序都要完整覆盖每一条轴，避免不同格位错误地投影到同一位置。 */
function cover(ids: readonly string[], axes: readonly string[], path: string) {
  unique(ids, path);
  if (ids.length !== axes.length || !axes.every((axis) => ids.includes(axis)))
    throw new Error(`${path}：必须且只能覆盖 ${axes.join(", ")}`);
}

/** 一份注册表属于一个语言包的一个兼容版本，不依赖全局“当前语言”。 */
export class TemplateRegistry {
  private readonly templates = new Map<string, ResolvedTemplate>();
  private readonly parts = new Map<string, ResolvedPartOfSpeech>();

  constructor(
    readonly features: FeatureRegistry,
    readonly version: string,
    templates: readonly MorphologyTemplate[],
    parts: readonly PartOfSpeechTemplate[],
  ) {
    if (!version.trim() || !templates.length || !parts.length)
      throw new Error("语言包缺少兼容版本、形态模板或词性");
    // 先编译全部空间，再绑定词性；文件中定义的先后顺序不影响引用解析。
    for (const input of templates) {
      const { id, dimensions, layout, initialization, analysisOrder } = input;
      const path = `${features.languageId}.morphology.${id}`;
      checkId(id, path);
      if (this.templates.has(id)) throw new Error(`${path}：重复模板`);
      if (!dimensions.length) throw new Error(`${path}：形态空间至少一维`);
      const names = dimensions.map((d) => d.feature);
      unique(names, `${path}.dimensions`);
      const axes = dimensions.map((d) => features.resolveAxis(d));
      cover(
        [
          ...layout.slices,
          ...layout.sections,
          layout.rows,
          ...(layout.columns === undefined ? [] : [layout.columns]),
        ],
        names,
        `${path}.layout`,
      );
      cover(analysisOrder, names, `${path}.analysisOrder`);
      // 当前初始化声明只能给出一个值。多维空间不能用一条轴的值猜测其他维度。
      if (
        initialization &&
        (initialization.source !== "lemma" ||
          axes.length !== 1 ||
          axes[0].id !== initialization.axis ||
          !axes[0].values.some((v) => v.id === initialization.value))
      )
        throw new Error(`${path}.initialization：必须给出完整的预置坐标`);
      if (layout.formAxis && !layout.slices.includes(layout.formAxis))
        throw Error(`${path}.layout.formAxis：必须是切片轴`);
      const allows = compileCombinations(axes, input.exclude ?? [], path);
      if (
        initialization &&
        !allows({ [initialization.axis]: initialization.value })
      )
        throw Error(`${path}：初始化坐标被排除`);
      this.templates.set(
        id,
        Object.freeze({
          id,
          version,
          languageId: features.languageId,
          axes: Object.freeze(axes),
          allows,
          analysisOrder: Object.freeze([...analysisOrder]),
          layout: Object.freeze({
            ...layout,
            slices: Object.freeze([...layout.slices]),
            sections: Object.freeze([...layout.sections]),
          }),
          initialization:
            initialization && Object.freeze({ ...initialization }),
        }),
      );
    }
    for (const { id, properties, morphology } of parts) {
      const path = `${features.languageId}.pos.${id}`;
      checkId(id, path);
      if (this.parts.has(id)) throw new Error(`${path}：重复词性`);
      if (!morphology.length) throw new Error(`${path}：必须绑定形态空间`);
      unique(morphology, `${path}.morphology`);
      unique(
        properties.map((p) => p.feature),
        `${path}.properties`,
      );
      this.parts.set(
        id,
        Object.freeze({
          id,
          properties: Object.freeze(
            properties.map((p) => resolveProperty(features, p)),
          ),
          morphology: Object.freeze(
            morphology.map((name) => this.template(name)),
          ),
        }),
      );
    }
  }

  template(id: string): ResolvedTemplate {
    const template = this.templates.get(id);
    if (!template)
      throw new Error(`${this.features.languageId}.${id}：未注册的形态模板`);
    return template;
  }

  /** 读取旧实例必须核对语言和版本，不能按今天的词性默认值重新解释旧数据。 */
  resolveSaved(
    languageId: string,
    templateId: string,
    version: string,
  ): ResolvedTemplate {
    if (this.features.languageId !== languageId || version !== this.version)
      throw new Error(
        `${languageId}.${templateId}@${version}：缺少兼容定义，禁止写入`,
      );
    return this.template(templateId);
  }

  /** 按语言包声明顺序列出词性，界面不再维护另一份枚举。 */
  get partIds() {
    return [...this.parts.keys()];
  }

  part(id: string): ResolvedPartOfSpeech {
    const part = this.parts.get(id);
    if (!part)
      throw new Error(`${this.features.languageId}.${id}：未注册的词性`);
    return part;
  }
}
