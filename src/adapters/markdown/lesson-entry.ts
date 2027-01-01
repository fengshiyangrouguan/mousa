import { createMorphologyBlock, locateMorphology } from "./morphology-block";
import { expandTemplate } from "./workspace-template";
import standardTemplate from "./workspace-template.md";
import { addStudyProperties, localDay } from "./study-properties";
import { tagFields } from "./workspace-tags";
import { workspaceSpace } from "../../application/workspace-morphology";
import type { MorphologySpace } from "../../domain/morphology/space";
import { correctCell, updateProperties } from "./correct-cell";
import { createLexeme, spacesForPart } from "../../domain/lexicon/lexeme";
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

/** 主词性沿用 P5 原有空间 ID，不能为接入标签改写已有引用。其他词性只在
 * 首次真正提交格位时增加独立空间；同模板的形容词与冠词也不会共用事实。 */
function ensureTaggedSpace(
  spaces: readonly MorphologySpace[],
  draft: FormDraft,
  tags: readonly string[] | undefined,
  lemma: string,
) {
  if (
    !draft.spaceId.startsWith("pos:") ||
    spaces.some((s) => s.id === draft.spaceId)
  )
    return spaces;
  const { registry, name } = greekContext();
  const [, part, id] = draft.spaceId.split(":");
  const space = workspaceSpace(registry, part, id);
  if (space.id !== draft.spaceId || !tags?.includes(name(part)))
    throw Error("请先添加对应的词性标签");
  const init = space.template.initialization;
  if (init)
    space.record([{ coordinate: { [init.axis]: init.value }, pattern: lemma }]);
  return [...spaces, space];
}
export interface NewEntry {
  template?: string;
  sense?: SenseDraft;
  tags?: string[];
  lemma: string;
  partOfSpeech: string;
  properties: Properties;
  gloss: { zh: string; en: string };
}
function checkedLemma(value: string) {
  const lemma = value.trim().normalize("NFC");
  if (!/^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u.test(lemma))
    throw Error("词典形必须是单个希腊语词");
  return lemma;
}
/** 独立建词和课文建词必须经过同一模板及格位校验。这里没有来源信息，不能制造学习事件。 */
export function newEntryMarkdown(entry: NewEntry, draft: FormDraft) {
  const { registry } = greekContext();
  const lemma = checkedLemma(entry.lemma);
  const lexeme = createLexeme(registry, {
    ...entry,
    lemma,
    id: crypto.randomUUID(),
  });
  const morphology = ensureTaggedSpace(
    entry.tags && draft.spaceId.startsWith("pos:") ? [] : lexeme.morphology,
    draft,
    entry.tags,
    lemma,
  );
  const result = recordDraft(morphology, draft, greekSpellings);
  if (result === "covered" && draft.note?.trim()) {
    // 新建时原型由模板初始化。命中它时只补说明，不要再生成一个异形。
    const space = morphology.find((s) => s.id === draft.spaceId)!;
    const at = space.cells[0].coordinate;
    space.correct(at, at, draft.note);
  }
  // P5 新入口直接使用个人模板。只序列化真正录入的空间；旧 API 留给历史文件回归测试。
  let raw: string;
  if (entry.tags && draft.spaceId.startsWith("pos:")) {
    raw = expandTemplate(entry.template ?? standardTemplate, lemma).trimEnd();
    if (!/^## 形态[ \t]*$/m.test(raw)) raw += "\n\n## 形态";
    raw = raw.replace(
      /^\*\*01\*\*　释义：<br>\n英文释义： \^sense-01/m,
      () =>
        `**01**　释义：${entry.gloss.zh}<br>\n英文释义：${entry.gloss.en} ^sense-01`,
    );
    raw += `\n\n${createMorphologyBlock({ spaces: morphology }, registry)}\n\n<!-- mousa:id ${lexeme.id} -->\n`;
    raw = addStudyProperties(raw, undefined, localDay(new Date()));
  } else
    raw = structuredEntry({ ...lexeme, morphology }, registry, entry.gloss);
  if (entry.sense) raw = applySenses(raw, entry.sense).raw;
  return entry.tags ? tagFields(raw, false).write(entry.tags) : raw;
}
export type SenseDraft = {
  id: string;
  zh: string;
  en: string;
  ref: string;
  edits?: { id: string; zh: string; en: string; fresh: boolean }[];
};
/** 保存所有实际修改的义项，但只把当前义项绑定到原句。编号不一致时整笔放弃。 */
function applySenses(raw: string, sense: SenseDraft) {
  if (!sense.edits) return saveSense(raw, sense.id, sense.zh, sense.en);
  for (const edit of sense.edits) {
    const next = saveSense(raw, edit.fresh ? "new" : edit.id, edit.zh, edit.en);
    if (next.id !== edit.id) throw Error("义项编号已变化，请重新打开");
    raw = next.raw;
  }
  return { raw, id: sense.id };
}
export interface ExistingChanges {
  tags?: string[];
  sense: SenseDraft;
  properties?: Properties;
  draft?: FormDraft;
  // 用户从表中取消了原格并且选择了唯一空格时，才需要迁移旧地址。
  moveFrom?: string;
  lemma?: string;
  partOfSpeech?: string;
  status?: string;
  pattern?: string;
  note?: string;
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
    sense = action.entry.sense?.id ?? "01";
    for (const [k, v] of Object.entries({
      ...(/^<!-- mousa:id /m.test(raw) ? {} : { 状态: action.status }),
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
    const edited = editEntryMarkdown(data, action);
    raw = edited.raw;
    sense = edited.sense;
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

/** 工作台和课文录入共享同一笔变更；独立编辑不构造虚假的课文、首见或人工绑定。 */
export function editEntryMarkdown(
  data: StructuredReading,
  action: ExistingChanges,
) {
  const s = action.sense;
  const edited = applySenses(data.raw, s);
  let raw = edited.raw;
  const compact = /^<!-- mousa:id /m.test(raw);
  const draft = action.draft;
  // 词头、词性和格位各自独立。只更新确实改过的字段，保留自定义标题与稳定 ID。
  const old = data.lexeme,
    lemma = action.lemma === undefined ? old.lemma : checkedLemma(action.lemma);
  const part = action.partOfSpeech ?? old.partOfSpeech;
  if (lemma !== old.lemma) {
    raw = (compact ? raw : field(raw, "lemma", lemma)).replace(
      /^# ([^\r\n]+)$/m,
      (line, title) => (title === old.lemma ? "# " + lemma : line),
    );
  }
  if (!compact && action.status !== undefined)
    raw = field(raw, "状态", action.status);
  if (!compact && part !== old.partOfSpeech) {
    raw = field(raw, "partOfSpeech", part);
    const { registry } = greekContext();
    raw = editMorphology(raw, raw, registry, (d) => {
      Object.assign(d, {
        spaces: spacesForPart(registry, part, d.spaces, lemma),
      });
    });
  }
  if (!compact && action.properties)
    raw = updateProperties(raw, data, action.properties, part);
  if (action.moveFrom) {
    const original = data.facts.get(action.moveFrom);
    if (
      !original ||
      !draft ||
      draft.spaceId !== original.spaceId ||
      draft.coordinates.length !== 1
    )
      throw Error("改格时请选择一个空格");
    raw = correctCell(
      raw,
      data,
      action.moveFrom,
      draft.coordinates[0],
      draft.note ?? "",
      draft.pattern,
    );
  } else if (action.note !== undefined || action.pattern !== undefined) {
    const fact = data.facts.get(s.ref);
    if (!fact || draft) throw Error("请先选择本次分析，再修改对应的词形");
    raw = correctCell(
      raw,
      data,
      s.ref,
      fact.coordinate,
      action.note,
      action.pattern,
    );
  } else if (draft && compact && !locateMorphology(raw)) {
    const spaces = ensureTaggedSpace([], draft, action.tags, lemma);
    recordDraft(spaces, draft, greekSpellings);
    raw =
      raw.trimEnd() +
      "\n\n" +
      createMorphologyBlock({ spaces }, greekContext().registry) +
      "\n";
  } else if (draft)
    raw = editMorphology(raw, raw, greekContext().registry, (d) => {
      const previous = d.spaces;
      const spaces = ensureTaggedSpace(previous, draft, action.tags, lemma);
      Object.assign(d, { spaces });
      if (recordDraft(spaces, draft, greekSpellings) === "covered") {
        if (spaces === previous) throw Error("已有词形，请直接绑定");
        const added = spaces.at(-1)!;
        const at = added.cells[0].coordinate;
        if (draft.note) added.correct(at, at, draft.note);
      }
    });
  if (action.tags) raw = tagFields(raw, false).write(action.tags);
  return { raw, sense: edited.id };
}
