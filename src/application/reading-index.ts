import type { Lexeme } from "../domain/lexicon/lexeme";
import type { FormFact } from "../domain/morphology/form-index";
import { referenceKey } from "../domain/morphology/form-index";
import type { Variant } from "../languages/ancient-greek/pattern-compiler";
import { greekContext } from "../languages/ancient-greek/pack";
import { GreekFormIndex } from "../languages/ancient-greek/structured-index";
import { formKey } from "../languages/ancient-greek/normalization";
import { formatCoordinate } from "../presentation/formatters/morphology";
import { featureLabel } from "../presentation/localization";
import { restoreLexeme } from "../adapters/markdown/structured-entry";
import { parseEntry, type Entry } from "../adapters/markdown/legacy-entry";
import { records } from "../adapters/markdown/word-records";
import { originRecords, type Origin } from "../adapters/markdown/origins";
import { skipLegacyProcessing } from "../adapters/markdown/morphology-block";
import { Index } from "../languages/ancient-greek/form-index";

/** 过渡期的阅读投影。旧词条沿用标签，新词条的 slots 和人工选择只使用稳定引用键。 */
export interface StructuredReading {
  lexeme: Lexeme;
  raw: string;
  facts: Map<string, FormFact>;
  labels: Map<string, string>;
  origins: Map<string, Origin>;
  gender: string;
  declension: string;
}
type Document = { name: string; raw: string; meta: any; error?: string };
function project(doc: Document, lexeme: Lexeme): Entry {
  const { name, labels } = greekContext();
  const index = new GreekFormIndex([lexeme]);
  const property = (id: string) =>
    Object.hasOwn(lexeme.properties, id)
      ? featureLabel(labels, labels, id, lexeme.properties[id])
      : "";
  const structured: StructuredReading = {
    lexeme,
    raw: doc.raw,
    facts: new Map(),
    labels: new Map(),
    origins: new Map(),
    gender: property("gender"),
    declension: property("declension"),
  };
  const entry: Entry = {
    structured,
    name: doc.name,
    occurrences: records(doc.raw, "mousa:word"),
    firstUnit: String(doc.meta.首见单元 || doc.meta.首见例句 || ""),
    senseUnits: new Map(),
    pos: name(lexeme.partOfSpeech),
    pending: doc.meta.状态 === "待确认",
    forms: new Map(),
    formOrder: new Map(),
  };
  // 只遍历已填写的格位。按切片、行、列排序，与用户实际填写这些格位的先后无关。
  let order = 0;
  for (const space of lexeme.morphology) {
    const layout = space.template.layout;
    const axes = [
      ...layout.slices,
      ...layout.sections,
      layout.rows,
      ...(layout.columns ? [layout.columns] : []),
    ];
    const local = space.openValues;
    const ranks = axes.map((id) => {
      const axis = space.template.axes.find((a) => a.id === id)!;
      return new Map(
        [...axis.values.map((v) => v.id), ...(local[id] ?? [])].map((v, i) => [
          v,
          i,
        ]),
      );
    });
    const cells = [...space.cells].sort((a, b) => {
      for (const [i, axis] of axes.entries()) {
        const delta =
          ranks[i].get(a.coordinate[axis])! - ranks[i].get(b.coordinate[axis])!;
        if (delta) return delta;
      }
      return 0;
    });
    for (const { coordinate } of cells) {
      const fact = index.get({
        lexemeId: lexeme.id,
        spaceId: space.id,
        coordinate,
      })!;
      const ref = referenceKey(fact),
        pattern = formKey(fact.cell.pattern);
      structured.facts.set(ref, fact);
      const label = formatCoordinate(fact.template, fact.coordinate, labels);
      const open =
        fact.template.axes.length === 1 &&
        fact.template.axes[0].mode === "open";
      // 开放列表的本地 ID 只在本词条内有意义；展示时使用说明，缺省时回落到轴名。
      const axis = fact.template.axes[0];
      const localValue =
        open && !axis.values.some((v) => v.id === coordinate[axis.id]);
      structured.labels.set(
        ref,
        localValue
          ? fact.cell.note || featureLabel(labels, labels, axis.id)
          : label,
      );
      if (!entry.formOrder.has(pattern)) entry.formOrder.set(pattern, order++);
    }
  }
  // 两个空间可能使用相同模板。即使译名一样，也要让用户能看清自己选的是哪个空间。
  const counts = new Map<string, number>();
  for (const label of structured.labels.values())
    counts.set(label, (counts.get(label) ?? 0) + 1);
  for (const [ref, label] of structured.labels)
    if (counts.get(label)! > 1) {
      const fact = structured.facts.get(ref)!;
      structured.labels.set(
        ref,
        `${label}（${fact.spaceId} · ${Object.values(fact.coordinate).join("/")}）`,
      );
    }
  for (const spelling of index.spellings()) {
    const slots = new Map<string, Variant[]>();
    for (const { fact, variants } of index.lookup(spelling)) {
      const ref = referenceKey(fact);
      slots.set(ref, [...variants]);
      if (spelling === formKey(lexeme.lemma))
        entry.formOrder.set(formKey(fact.cell.pattern), -1);
    }
    entry.forms.set(spelling, slots);
  }
  for (const { origin } of originRecords(doc.raw)) {
    const [kind, ref, unit] = origin;
    if (kind === "sense" && !entry.senseUnits.has(ref))
      entry.senseUnits.set(ref, unit);
    if (kind === "form" && !structured.origins.has(ref))
      structured.origins.set(ref, origin);
  }
  return entry;
}

/** 新旧词条在同一拼写桶消歧。坏文件不得降级成只有 lemma 的旧词条；重复 ID 两边都隔离。 */
export function readingIndex(docs: Document[]) {
  const entries: Entry[] = [],
    issues: string[] = [];
  const ids = new Map<string, number>();
  for (const doc of docs) {
    if (doc.error) {
      issues.push(`${doc.name}：${doc.error}`);
      continue;
    }
    if (doc.meta.示例 === true || /^#结构示例\s*$/m.test(doc.raw)) continue;
    try {
      if (
        doc.meta.languagePack === undefined &&
        !/^<!-- mousa:id /m.test(doc.raw) &&
        !skipLegacyProcessing(doc.raw)
      ) {
        const entry = parseEntry(doc.name, doc.raw, doc.meta);
        if (entry) entries.push(entry);
        continue;
      }
      const lexeme = restoreLexeme(doc.raw, doc.meta, greekContext().registry);
      if (!lexeme) throw Error("结构化词条缺少形态块");
      ids.set(lexeme.id, (ids.get(lexeme.id) ?? 0) + 1);
      entries.push(project(doc, lexeme));
    } catch (error) {
      issues.push(`${doc.name}：${String(error)}`);
    }
  }
  return new Index(
    entries.filter((entry) => {
      if (!entry.structured || ids.get(entry.structured.lexeme.id) === 1)
        return true;
      issues.push(`${entry.name}：重复词条 ID`);
      return false;
    }),
    issues,
  );
}
