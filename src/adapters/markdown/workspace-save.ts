import { records } from "./word-records";
import { moveReferences } from "./move-references";
import { referenceKey } from "../../domain/morphology/form-index";
import type { Labels } from "../../presentation/localization";
import type { MorphologyData } from "../../domain/morphology/data";
import type { DocumentDraft } from "../../application/document-session";
import {
  workspaceOwner,
  workspaceSpace,
} from "../../application/workspace-morphology";
import type { TemplateRegistry } from "../../domain/schema/templates";
import {
  coordinateKey,
  type MorphologySpace,
} from "../../domain/morphology/space";
import {
  isOpenList,
  recordDraft,
  type Spellings,
} from "../../domain/morphology/record-draft";
import {
  createMorphologyBlock,
  editMorphology,
  readMorphology,
} from "./morphology-block";
import { checkedEntryBody } from "./workspace-body";
import { workspaceTags } from "./workspace-tags";
import { senses } from "./senses";

export interface WorkspaceRules {
  registry: TemplateRegistry;
  labels: Labels;
  name(id: string): string;
  spellings: Spellings;
}

/** 编辑与读取只接受显式归属的空间。空草稿可以没有身份，但不能借标签顺序推测旧格位的归属。 */
function inspect(raw: string, registry: TemplateRegistry) {
  const split = checkedEntryBody(raw, registry);
  const { body, morphology, identity } = split;
  return {
    split,
    note: { lexemeId: identity, text: body.replace(/\r\n/g, "\n"), morphology },
  };
}
export function loadWorkspaceNote(raw: string, registry: TemplateRegistry) {
  return inspect(raw, registry).note;
}
/** 先在解码副本上验证全部页。即使最后一页失败，界面持有的原表也不改变。 */
function applyEdits(
  data: { spaces: MorphologySpace[]; views?: MorphologyData["views"] },
  draft: DocumentDraft,
  rules: WorkspaceRules,
) {
  const { registry, spellings, name } = rules;
  const { tags } = workspaceTags(draft.text, true);
  for (const { part, form } of draft.edits()) {
    if (!tags.has(name(part)))
      throw Error(`请恢复 #${name(part)} 标签或取消该页的输入`);
    let space = data.spaces.find((s) => s.id === form.spaceId);
    const owner = space && workspaceOwner(registry, space);
    const template = registry
      .part(part)
      .morphology.find((t) =>
        space
          ? owner === part && t.id === space.template.id
          : workspaceSpace(registry, part, t.id).id === form.spaceId,
      );
    if (!template) throw Error("草稿空间与词性不符");
    if (!space) {
      space = workspaceSpace(registry, part, template.id);
      // 仅修改 editMorphology 解码出的临时数组，不修改已载入的候选快照。
      data.spaces.push(space);
    }
    if (!form.pattern.trim()) throw Error(`请填写 #${name(part)} 的词形`);
    if (form.source) {
      const { at, move } = form.source;
      const old = space.get(at);
      if (!old) throw Error("原格已不存在，请重新载入");
      const incoming = spellings(form.pattern);
      if (!incoming.size) throw Error("词形拼写无效");
      if (move) {
        if (isOpenList(space) || form.coordinates.length !== 1)
          throw Error("改格请选择一个空格，或再点原格恢复");
        const to = form.coordinates[0];
        if (coordinateKey(at) === coordinateKey(to))
          throw Error("请指定不同的目标格位");
        if (
          Object.values(data.views ?? {})
            .flat()
            .some(
              (ref) =>
                ref.spaceId === space.id &&
                coordinateKey(ref.coordinate) === coordinateKey(at),
            )
        )
          throw Error("原格被形态视图引用，不能直接移动");
        space.correct(at, to, form.note, form.pattern.trim());
        continue;
      }
      if (isOpenList(space)) {
        if (form.coordinates.length)
          throw Error("开放词形不允许移动到其他格位");
        for (const cell of space.cells)
          if (
            cell !== old &&
            [...spellings(cell.pattern)].some((v) => incoming.has(v))
          )
            throw Error("拼写与其他异形重复，请核对原型和异形");
      }
      // 原格保持选中：校正其拼写或说明。另选的空格依旧交给统一录入逻辑。
      if (
        old.pattern !== form.pattern.trim() ||
        (form.note !== undefined && form.note !== (old.note ?? ""))
      )
        space.correct(at, at, form.note, form.pattern.trim());
      if (!form.coordinates.length) continue;
    }
    if (isOpenList(space) && !space.cells.length && template.initialization) {
      const lemma = /^#\s+([^\r\n]+)/m.exec(draft.text)?.[1].trim();
      if (!lemma) throw Error("开放词形需要用一级标题填写词典形");
      const base = spellings(lemma),
        incoming = spellings(form.pattern);
      const same =
        base.size === incoming.size && [...base].every((k) => incoming.has(k));
      const { axis, value } = template.initialization;
      space.record([
        {
          coordinate: { [axis]: value },
          pattern: same ? form.pattern : lemma,
          note: same ? form.note : undefined,
        },
      ]);
      if (same) continue;
    }
    if (recordDraft(data.spaces, form, spellings) === "covered")
      throw Error("此词形已收录，请勿重复添加");
  }
}

/** 返回完整候选文件内容；调用方必须在 vault.process 内核对实际内容，不直接覆盖文件。 */
export function saveWorkspaceNote(
  snapshot: string,
  current: string,
  draft: DocumentDraft,
  rules: WorkspaceRules,
) {
  const { registry } = rules;
  if (current !== snapshot)
    throw Error("笔记已在其他窗口修改，未覆盖文件，草稿仍在");
  const { note: loaded, split } = inspect(snapshot, registry);
  if (loaded.text !== draft.original.text)
    throw Error("候选与打开时的正文不一致");
  if (workspaceTags(draft.text, true).warning) throw Error("请先修正笔记属性");
  const ids = senses(draft.text).map((s) => s.id);
  const blocks = [...draft.text.matchAll(/\^sense-(\d+)[ \t]*$/gm)].map(
    (m) => m[1],
  );
  if (
    new Set(blocks).size !== blocks.length ||
    new Set(ids).size !== ids.length
  )
    throw Error("义项编号重复");
  if (draft.senseId && !ids.includes(draft.senseId))
    throw Error("当前选择的义项已不存在");
  if (senses(snapshot).some((s) => !ids.includes(s.id)))
    throw Error("实验版暂不允许删除已保存的义项编号");
  const nl = snapshot.includes("\r\n") ? "\r\n" : "\n";
  const visible =
    draft.text === loaded.text ? split.body : draft.text.replace(/\r?\n/g, nl);
  let joined = split.join(visible, current);
  if (
    !loaded.lexemeId &&
    [...draft.edits()].some(({ form }) => form.source) &&
    /^<!-- (?:mousa:(?:first|word)|lexis:form)\b/m.test(snapshot)
  )
    throw Error("此词条含历史引用，请在原编辑器中纠错");
  if (loaded.lexemeId) {
    for (const { form } of draft.edits()) {
      if (!form.source) continue;
      const base = { lexemeId: loaded.lexemeId, spaceId: form.spaceId };
      const ref = referenceKey({ ...base, coordinate: form.source.at });
      const old = loaded.morphology?.spaces
        .find((space) => space.id === form.spaceId)
        ?.get(form.source.at);
      // 引用地址仍有效不代表原句还能被新拼写识别。仅当原先可识别的词次会失配时拒绝变更。
      if (old && old.pattern !== form.pattern.trim()) {
        const before = rules.spellings(old.pattern),
          after = rules.spellings(form.pattern);
        for (const word of records(snapshot)) {
          if (word.label !== ref) continue;
          const matches = [...rules.spellings(word.form)].filter((key) =>
            before.has(key),
          );
          if (matches.length && !matches.some((key) => after.has(key)))
            throw Error(
              `新拼写无法匹配已绑定的 ${word.form}，请保留原拼写或先核对关联`,
            );
        }
      }
      if (form.source.move && form.coordinates.length === 1)
        joined = moveReferences(
          joined,
          ref,
          referenceKey({ ...base, coordinate: form.coordinates[0] }),
        );
    }
  }
  if (loaded.morphology) {
    const result = draft.editedParts.length
      ? editMorphology(joined, joined, registry, (data) =>
          applyEdits(data, draft, rules),
        )
      : joined;
    if (loaded.lexemeId) inspect(result, registry);
    return result;
  }
  if (!draft.editedParts.length) return joined;
  const data: { spaces: MorphologySpace[] } = { spaces: [] };
  applyEdits(data, draft, rules);
  const result =
    joined +
    (joined.endsWith(nl) ? "" : nl) +
    createMorphologyBlock(data, registry, nl) +
    nl;
  if (!readMorphology(result, registry))
    throw Error("形态块被正文遮蔽，请检查属性与围栏");
  return result;
}
