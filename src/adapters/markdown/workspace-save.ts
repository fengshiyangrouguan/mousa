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
import { workspaceBody } from "./workspace-body";
import { workspaceTags } from "./workspace-tags";
import { senses } from "./senses";

export interface WorkspaceRules {
  registry: TemplateRegistry;
  name(id: string): string;
  spellings: Spellings;
}

/** 文档快照只用于乐观并发校验。正式 P5 的无归属空间不能直接交给实验版写入。 */
export function loadWorkspaceNote(raw: string, registry: TemplateRegistry) {
  const { body, morphology } = workspaceBody(raw, registry);
  for (const space of morphology?.spaces ?? [])
    if (!workspaceOwner(registry, space))
      throw Error("历史空间未确定词性归属，不可用实验版改写");
  return { text: body.replace(/\r\n/g, "\n"), morphology };
}

/** 先在解码副本上验证全部页。即使最后一页失败，界面持有的原表也不改变。 */
function applyEdits(
  data: { spaces: MorphologySpace[]; views?: MorphologyData["views"] },
  draft: DocumentDraft,
  rules: WorkspaceRules,
) {
  const { registry, spellings, name } = rules;
  const { tags } = workspaceTags(draft.text);
  for (const { part, form } of draft.edits()) {
    if (!tags.has(name(part)))
      throw Error(`请恢复 #${name(part)} 标签或取消该页的输入`);
    const template = registry
      .part(part)
      .morphology.find(
        (t) => workspaceSpace(registry, part, t.id).id === form.spaceId,
      );
    if (!template) throw Error("草稿空间与词性不符");
    let space = data.spaces.find((s) => s.id === form.spaceId);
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
  const loaded = loadWorkspaceNote(snapshot, registry);
  if (loaded.text !== draft.original.text)
    throw Error("候选与打开时的正文不一致");
  if (workspaceTags(draft.text).warning) throw Error("请先修正笔记属性");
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
  const joined = workspaceBody(snapshot, registry).join(
    draft.text.replace(/\r?\n/g, nl),
    current,
  );
  if (!draft.editedParts.length) return joined;
  // Lab 没有正式词条 ID，不能安全迁移旧版首见及人工绑定。宁可拒绝，也不制造悬空引用。
  if (
    [...draft.edits()].some(({ form }) => form.source) &&
    /^<!-- (?:mousa:(?:first|word)|lexis:form)\b/m.test(snapshot)
  )
    throw Error("此词条含历史引用，请在原编辑器中纠错");
  if (loaded.morphology)
    return editMorphology(joined, joined, registry, (data) =>
      applyEdits(data, draft, rules),
    );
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
