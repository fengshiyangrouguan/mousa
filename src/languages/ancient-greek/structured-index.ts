import type { Lexeme } from "../../domain/lexicon/lexeme";
import {
  FormIndex,
  referenceKey,
  type FormHit,
} from "../../domain/morphology/form-index";
import { effectiveFeatures } from "../../domain/morphology/effective-features";
import type { Coordinate } from "../../domain/morphology/space";
import { compileGreek } from "./input";
import { formKey } from "./normalization";
import { hostForm } from "./context-resolver";
import type { Variant } from "./pattern-compiler";

// 去重音键仅用于提示后附词对立，不能替代精确拼写，也不能去掉气符和下标。
const accentGroup = (key: string) =>
  key
    .normalize("NFD")
    .replace(/[\u0301\u0342]/g, "")
    .normalize("NFC");
const marked = (hit: FormHit<Variant>) => hit.variants.some((v) => v.enclitic);

/** 课文需要区分“词典确有该拼写”和“上下文提供了一条线索”。后者永远不进入事实表。 */
export class GreekFormIndex extends FormIndex<Variant> {
  private readonly groups = new Map<string, string[]>();
  constructor(entries: readonly Lexeme[]) {
    super(entries, { languageId: "grc", compile: compileGreek, key: formKey });
    for (const key of this.spellings()) {
      const group = accentGroup(key);
      const spellings = this.groups.get(group) ?? [];
      spellings.push(key);
      this.groups.set(group, spellings);
    }
  }
  private contrasts(surface: string) {
    const direct = this.lookup(surface);
    if (!direct.length) return [];
    const ids = new Set(direct.map((h) => h.fact.lexemeId));
    const enclitic = direct.some(marked);
    return (this.groups.get(accentGroup(formKey(surface))) ?? [])
      .flatMap((key) => this.lookup(key))
      .filter(
        (hit) => !ids.has(hit.fact.lexemeId) && (enclitic || marked(hit)),
      );
  }
  /** next 由分词器传入，必须是未跨标点的紧邻词。右侧有歧义时宁可不推导。 */
  candidates(surface: string, next?: string, context: Coordinate = {}) {
    const results: {
      hit: FormHit<Variant>;
      source: "spelling" | "contrast" | "host";
    }[] = [];
    const seen = new Set<string>();
    const add = (
      hit: FormHit<Variant>,
      source: (typeof results)[number]["source"],
    ) => {
      const key = referenceKey(hit.fact);
      if (seen.has(key)) return;
      seen.add(key);
      results.push({ hit, source });
    };
    for (const hit of this.lookup(surface)) add(hit, "spelling");
    for (const hit of this.contrasts(surface)) add(hit, "contrast");
    const base = next && hostForm(surface);
    if (next && base && !this.contrasts(next).length) {
      const right = this.lookup(next);
      if (
        new Set(right.map((h) => h.fact.lexemeId)).size === 1 &&
        right.every((h) => h.variants.every((v) => v.enclitic))
      )
        for (const hit of this.lookup(base)) add(hit, "host");
    }
    return results.map(({ hit, source }) => ({
      ...hit,
      source,
      features: effectiveFeatures(
        hit.fact.entry.properties,
        hit.fact.coordinate,
        context,
      ),
    }));
  }
}
