import type { CellEditTarget } from "../../application/workspace-morphology";
import { coordinateKey } from "../../domain/morphology/space";
import { referenceKey } from "../../domain/morphology/form-index";
import { isOpenList } from "../../domain/morphology/record-draft";
import { DocumentDraft } from "../../application/document-session";
import { workspaceOwner } from "../../application/workspace-morphology";
import {
  loadWorkspaceNote,
  saveWorkspaceNote,
  type WorkspaceRules,
} from "./workspace-save";
import { editMorphology, locateMorphology } from "./morphology-block";
import { originRecords } from "./origins";
import { records } from "./word-records";

/** 宿主交给渲染器的围栏正文可能省略末尾换行，但不能忽略中间的手写内容。 */
export function cellSource(raw: string) {
  const block = locateMorphology(raw);
  return block ? raw.slice(block.from, block.to) : undefined;
}
export const comparableSource = (text: string) =>
  text.replace(/\r\n/g, "\n").trimEnd();

/** 单格修改也经过工作台事务。输入框不负责拼写展开、词性归属或历史引用判断。 */
export function editWorkspaceCell(
  raw: string,
  source: string,
  ref: CellEditTarget,
  value: string,
  rules: WorkspaceRules,
) {
  const block = cellSource(raw);
  if (
    block === undefined ||
    comparableSource(block) !== comparableSource(source)
  )
    throw Error("表格已更新，请重开词条核对，未覆盖新内容");
  const { registry } = rules;
  const note = loadWorkspaceNote(raw, registry, rules);
  const { spaceId, coordinate } = ref;
  const space = note.morphology?.spaces.find((s) => s.id === spaceId);
  if (!space) throw Error("找不到原形态空间");
  const part = note.owners?.get(spaceId) ?? workspaceOwner(registry, space);
  if (!part) throw Error("无法确定格位所属词性");
  const old = space.get(coordinate);
  // 分析与拼写独立。只更新原坐标的说明，不把分析传给拼写解析，也不走删除词形的路径。
  if (ref.field === "note") {
    if (!old || !isOpenList(space)) throw Error("找不到可编辑分析的原词形");
    const analysis = value.trim();
    if (analysis === (old.note ?? "")) return raw;
    return editMorphology(raw, raw, registry, (data) => {
      const target = data.spaces.find((s) => s.id === spaceId)!;
      target.correct(coordinate, coordinate, analysis);
    });
  }
  const pattern = value.trim();
  if (pattern === (old?.pattern ?? "")) return raw;
  if (pattern) {
    if (!old && isOpenList(space)) throw Error("请在工作台新增异形");
    const draft = new DocumentDraft({ ...note, id: spaceId });
    draft.setForm(part, {
      spaceId,
      pattern,
      coordinates: old ? [] : [coordinate],
      source: old ? { at: coordinate, move: false } : undefined,
    });
    return saveWorkspaceNote(raw, raw, draft, rules);
  }
  // 清空与改写不同：删除前必须证明原地址没有被展示视图、词次或首见使用。
  if (
    /^<!-- lexis:form\b/m.test(raw) ||
    (!note.lexemeId && /^<!-- mousa:(?:word|first)\b/m.test(raw))
  )
    throw Error("存在无法验证的历史引用，不能删除");
  if (note.lexemeId) {
    const key = referenceKey({ ...ref, lexemeId: note.lexemeId });
    if (records(raw, "mousa:word").some((w) => w.label === key))
      throw Error("此格位仍有关联的课文词次，不能删除");
    if (
      [...originRecords(raw)].some(
        ({ origin: [kind, id] }) => kind === "form" && id === key,
      )
    )
      throw Error("此格位仍有首见记录，不能删除");
  }
  const result = editMorphology(raw, raw, registry, (data) => {
    const views = Object.values(data.views ?? {}).flat();
    if (
      views.some(
        (r) =>
          r.spaceId === spaceId &&
          coordinateKey(r.coordinate) === coordinateKey(coordinate),
      )
    )
      throw Error("此格位被形态视图引用，不能删除");
    const target = data.spaces.find((s) => s.id === spaceId)!;
    target.remove(coordinate);
    // P5 头部依赖原空间；新词条也保留被视图使用的空间。空格本身绝不写回空字符串。
    if (
      !note.owners &&
      !target.cells.length &&
      data.spaces.length > 1 &&
      !views.some((v) => v.spaceId === spaceId)
    )
      data.spaces.splice(data.spaces.indexOf(target), 1);
  });
  const checked = loadWorkspaceNote(result, registry, rules);
  if (
    !note.owners &&
    !checked.morphology?.spaces.some((s) => s.cells.length) &&
    !Object.keys(checked.morphology?.views ?? {}).length
  ) {
    // 最后一个事实消失时只移除其围栏，不触碰前后的正文、词条身份或义项首见。
    const range = locateMorphology(result)!;
    const start =
      result.lastIndexOf("\n", range.from - range.newline.length - 1) + 1;
    const end = result.indexOf("\n", range.to);
    return result.slice(0, start) + (end < 0 ? "" : result.slice(end + 1));
  }
  return result;
}
