import { correctCell, updateProperties } from "./correct-cell";
import { createLexeme } from "../../domain/lexicon/lexeme";
import type { Properties } from "../../domain/lexicon/properties";
import {
  recordDraft,
  type FormDraft,
} from "../../domain/morphology/record-draft";
import { greekContext } from "../../languages/ancient-greek/pack";
import { greekSpellings } from "../../languages/ancient-greek/input";
import type { Word } from "../../legacy/core";
import {
  readingIndex,
  type StructuredReading,
} from "../../application/reading-index";
import { structuredEntry } from "./structured-entry";
import { editMorphology } from "./morphology-block";
import { field } from "./metadata-field";
import { bindReading } from "./reading-binding";

import { saveSense } from "./sense-editor";
import { parse } from "yaml";

export interface NewEntry {
  lemma: string;
  partOfSpeech: string;
  properties: Properties;
  gloss: { zh: string; en: string };
}
/** 独立建词和课文建词必须经过同一模板及格位校验。这里没有来源信息，不能制造学习事件。 */
export function newEntryMarkdown(entry: NewEntry, draft: FormDraft) {
  const { registry } = greekContext();
  const lemma = entry.lemma.normalize("NFC");
  if (!/^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u.test(lemma))
    throw Error("词典形必须是单个希腊语词");
  const lexeme = createLexeme(registry, {
    ...entry,
    lemma,
    id: crypto.randomUUID(),
  });
  const result = recordDraft(lexeme.morphology, draft, greekSpellings);
  if (result === "covered" && draft.note?.trim())
    throw Error("原型已包含此拼写，请清空分析或填写新词形");
  return structuredEntry(lexeme, registry, entry.gloss);
}
export type SenseDraft = { id: string; zh: string; en: string; ref: string };
export interface ExistingChanges {
  sense: SenseDraft;
  properties?: Properties;
  draft?: FormDraft;
  // 用户从表中取消了原格并且选择了唯一空格时，才需要迁移旧地址。
  moveFrom?: string;
  variantNote?: string;
}
type Action =
  | {
      kind: "create";
      entry: NewEntry;
      draft: FormDraft;
      status: string;
      day: string;
    }
  | (ExistingChanges & {
      kind: "existing";
      name: string;
      data: StructuredReading;
    });
/** 在内存中一次组成完整文本，成功后宿主只提交一次。旧词次选中的格位和本次新增的格位是不同事实。 */
export function lessonEntry(
  action: Action,
  word: Word,
  block: string,
  source: string,
  context: Parameters<typeof readingIndex>[0],
) {
  let raw: string,
    name: string,
    sense = "01";
  if (action.kind === "create") {
    name = action.entry.lemma.normalize("NFC");
    raw = newEntryMarkdown(action.entry, action.draft);
    for (const [k, v] of Object.entries({
      状态: action.status,
      学习日期: action.day,
      首见单元: `[[${source}]]`,
      首见例句: `[[${source}#^${block}]]`,
    }))
      raw = field(raw, k, v);
  } else {
    const data = action.data;
    name = action.name;
    if (!context.some((d) => d.name === name && d.raw === data.raw))
      throw Error("词条已更新，请重新选择");
    const s = action.sense;
    const edited = saveSense(data.raw, s.id, s.zh, s.en);
    sense = edited.id;
    raw = edited.raw;
    const draft = action.draft;
    if (action.properties) raw = updateProperties(raw, data, action.properties);
    if (action.moveFrom) {
      const original = data.facts.get(action.moveFrom);
      if (
        !original ||
        !draft ||
        draft.spaceId !== original.spaceId ||
        draft.coordinates.length !== 1 ||
        draft.pattern !== original.cell.pattern
      )
        throw Error("改格时请保留原词形并选择一个空格");
      raw = correctCell(raw, data, action.moveFrom, draft.coordinates[0]);
    } else if (action.variantNote !== undefined) {
      const fact = data.facts.get(s.ref);
      if (!fact || draft) throw Error("请先选择已录入的异形");
      raw = correctCell(raw, data, s.ref, fact.coordinate, action.variantNote);
    } else if (draft)
      raw = editMorphology(raw, raw, greekContext().registry, (d) => {
        if (recordDraft(d.spaces, draft, greekSpellings) === "covered")
          throw Error("已有词形，请直接绑定");
      });
  }
  // 用完整的阅读索引回读新文本，右邻后附词、可选词尾、大小写规则与高亮路径一致。
  const meta = parse(
    raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "",
  );
  const idx = readingIndex([
    ...context.filter((d) => d.name !== name),
    { name, raw, meta },
  ]);
  if (idx.issues.length) throw Error(idx.issues.join("；"));
  const entry = idx.entries.find((e) => e.name === name),
    data = entry?.structured;
  if (!entry || !data) throw Error("结构化词条无法恢复");
  const matching = idx
    .matches(word, block)
    .filter((h) => h.entry === entry && h.ref);
  const refs = [...new Set(matching.map((h) => h.ref!))];
  const added =
    action.kind === "existing"
      ? refs.filter((r) => !action.data.facts.has(r))
      : refs;
  if (!refs.length || (action.draft && !added.length))
    throw Error("填入词形不能匹配当前原词，请检查拼写与格位");
  // 多选记录所有实际新增的格位，但不把第一个候选当成句法答案。
  const ref = action.draft
    ? added.length === 1
      ? added[0]
      : ""
    : action.kind === "existing"
      ? action.sense.ref
      : "";
  if (ref && !refs.includes(ref)) throw Error("格位已经失效，请重新选择");
  raw = bindReading(data, word, block, source, {
    entry,
    ref,
    sense,
    added: action.draft ? added : [],
  });
  return { name, raw };
}
