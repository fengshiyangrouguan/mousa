import { agreementCandidates, type AgreementRule } from "./agreement";
import type { Lexeme } from "../lexicon/lexeme";
import type { CellReference } from "./data";
import { coordinateKey, type Coordinate, type MorphologyCell } from "./space";
import type { ResolvedTemplate } from "../schema/templates";
import { effectiveFeatures } from "./effective-features";

/** 词次选择只需持久化这三个字段，不保存候选序号、译名、表格位置或表面拼写。 */
export interface FormReference extends CellReference {
  readonly lexemeId: string;
}
export interface FormFact extends FormReference {
  readonly entry: Lexeme;
  readonly template: ResolvedTemplate;
  readonly cell: MorphologyCell;
}
export interface FormHit<V> {
  readonly fact: FormFact;
  readonly variants: readonly V[];
}
export interface SpellingRules<V extends { surface: string }> {
  languageId: string;
  compile(pattern: string): Iterable<V>;
  key(surface: string): string;
}

/** 身份采用有序的轴值对，既不依赖对象插入顺序，也不会因词条 ID 含分隔符而碰撞。 */
export function referenceKey(ref: FormReference) {
  return JSON.stringify([
    ref.lexemeId,
    ref.spaceId,
    coordinateKey(ref.coordinate),
  ]);
}

/** 一次构建对应一次阅读快照。事实表按坐标计数，倒排表按可见拼写查找，两者共享事实对象。 */
export class FormIndex<V extends { surface: string }> {
  private readonly facts = new Map<string, FormFact>();
  private readonly exact = new Map<string, FormHit<V>[]>();
  constructor(
    entries: readonly Lexeme[],
    private readonly rules: SpellingRules<V>,
  ) {
    const ids = new Set<string>();
    for (const entry of entries) {
      if (entry.languagePack !== rules.languageId)
        throw Error(`${entry.id}：语言包不匹配`);
      if (ids.has(entry.id)) throw Error(`${entry.id}：重复词条 ID`);
      ids.add(entry.id);
      const spaces = new Set<string>();
      for (const space of entry.morphology) {
        if (spaces.has(space.id))
          throw Error(`${entry.id}：重复空间 ID ${space.id}`);
        spaces.add(space.id);
        for (const cell of space.cells) {
          const fact: FormFact = Object.freeze({
            lexemeId: entry.id,
            spaceId: space.id,
            coordinate: cell.coordinate,
            entry,
            template: space.template,
            cell,
          });
          this.facts.set(referenceKey(fact), fact);
          // 同一格位经两条分支得到相同拼写时，保留两份证据，但不能重复列出候选。
          const groups = new Map<string, V[]>();
          for (const variant of rules.compile(cell.pattern)) {
            const key = rules.key(variant.surface);
            const group = groups.get(key) ?? [];
            group.push(variant);
            groups.set(key, group);
          }
          if (!groups.size)
            throw Error(`${entry.id}/${space.id}：无法展开 ${cell.pattern}`);
          for (const [key, variants] of groups) {
            const hits = this.exact.get(key) ?? [];
            hits.push({ fact, variants });
            this.exact.set(key, hits);
          }
        }
      }
    }
  }
  /** 语言层按规范拼写建立辅助索引，不暴露可写的倒排表。 */
  spellings() {
    return this.exact.keys();
  }
  get(ref: FormReference) {
    return this.facts.get(referenceKey(ref));
  }
  lookup(surface: string): readonly FormHit<V>[] {
    return this.exact.get(this.rules.key(surface)) ?? [];
  }
  /** 不指定拼写时按事实查询；同一表达式展开出的多种写法不重复计数。 */
  query(filter: Coordinate = {}) {
    return [...this.facts.values()].filter(
      (fact) =>
        effectiveFeatures(fact.entry.properties, fact.coordinate, filter)
          .compatible,
    );
  }
  /** 保留被上下文排除的原因，便于界面区分矛盾、缺证和真正的同形多解。 */
  analyze(surface: string, context: Coordinate = {}) {
    return this.lookup(surface).map((hit) => ({
      ...hit,
      features: effectiveFeatures(
        hit.fact.entry.properties,
        hit.fact.coordinate,
        context,
      ),
    }));
  }

  /** 两个词位由调用方指定，不猜测句中距离或方向。空间所属词性由外部解析，
   * 不把多标签词条的第一词性强加给每个格位。保留候选及下标，供解释冲突使用。 */
  analyzePair(
    rule: AgreementRule,
    modifier: string,
    head: string,
    owner: (fact: FormFact) => string | undefined,
  ) {
    const modifiers = this.analyze(modifier).filter(
      (h) => owner(h.fact) === rule.modifier,
    );
    const heads = this.analyze(head).filter((h) => owner(h.fact) === rule.head);
    const suggestions = agreementCandidates(
      rule,
      modifiers.map((h) => h.features),
      heads.map((h) => h.features),
    );
    return { modifiers, heads, suggestions };
  }
}
