import { MorphologySpace } from "../domain/morphology/space";
import type { TemplateRegistry } from "../domain/schema/templates";
import type { CellReference, MorphologyData } from "../domain/morphology/data";

/** 两列共享同一个格位。字段只用于定位本次编辑，不进入词次、首见或持久化引用。 */
export type CellEditTarget = CellReference & {
  readonly field?: "pattern" | "note";
};

/** 仅用于工作台新建空间。机器 ID 不含冒号，因此不同词性即使共享模板也不会碰撞。
 * P5 已有空间保持原 ID，绝不按当前标签顺序猜测旧空间归属或重建引用。
 */
export function workspaceSpace(
  registry: TemplateRegistry,
  part: string,
  templateId: string,
) {
  const template = registry
    .part(part)
    .morphology.find((t) => t.id === templateId);
  if (!template) throw Error(`${part} 未绑定模板 ${templateId}`);
  return new MorphologySpace(`pos:${part}:${templateId}`, template);
}

/** 没有明确归属的历史空间交给原有读取流程。新命名空间内损坏的归属必须报错。 */
export function workspaceOwner(
  registry: TemplateRegistry,
  space: MorphologySpace,
) {
  if (!space.id.startsWith("pos:")) return undefined;
  const part = space.id.split(":")[1];
  if (workspaceSpace(registry, part, space.template.id).id !== space.id)
    throw Error(`词性与空间身份不一致：${space.id}`);
  return part;
}

/** 只过滤本次新建的空白预览。历史数据中可能存在暂时空白却被视图引用的空间，
 * 不能对整个词条按 cells.length 过滤。undefined 表示新笔记无需输出机器块。
 */
export function collectWorkspaceFacts(
  registry: TemplateRegistry,
  existing: MorphologyData | undefined,
  additions: readonly MorphologySpace[],
): MorphologyData | undefined {
  const spaces = [...(existing?.spaces ?? [])];
  const ids = new Set(spaces.map((space) => space.id));
  for (const space of additions) {
    if (!space.cells.length) continue;
    if (!workspaceOwner(registry, space)) throw Error("新增空间缺少词性归属");
    if (ids.has(space.id)) throw Error(`不能覆盖已有空间：${space.id}`);
    ids.add(space.id);
    spaces.push(space);
  }
  if (spaces.length === (existing?.spaces.length ?? 0)) return existing;
  return { ...existing, spaces };
}

/** P5 兼容性检查只读。优先使用显式归属；历史空间必须与原词性声明一致，
 * 不凭模板名猜词性，也不能把同一词性下两份同模板的记录静默折叠成一个页面。 */
export function inspectOwnership(
  registry: TemplateRegistry,
  previousPart: string,
  data: MorphologyData,
) {
  const declared = registry.part(previousPart).morphology;
  const assigned = new Map<string, string>();
  const pages = new Set<string>();
  for (const space of data.spaces) {
    const explicit = workspaceOwner(registry, space);
    if (!explicit && !declared.some((t) => t.id === space.template.id))
      throw Error(`历史空间 ${space.id} 与原词性不符`);
    const part = explicit ?? previousPart;
    const key = JSON.stringify([part, space.template.id]);
    if (pages.has(key))
      throw Error(`同一词性存在重复模板：${space.template.id}`);
    pages.add(key);
    assigned.set(space.id, part);
  }
  return assigned;
}
