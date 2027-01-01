/** 同一笔录入只能操作一个空间，但可以跨切片多选，例如同形的中动与被动。 */
import type { Coordinate, MorphologySpace } from "./space";
export interface FormDraft {
  spaceId: string;
  coordinates: readonly Coordinate[];
  pattern: string;
  note?: string;
}
/** 拼写比较由语言包提供；领域层不懂希腊语重音、括号或后附标记。 */
export type Spellings = (pattern: string) => ReadonlySet<string>;
export function isOpenList(space: MorphologySpace) {
  const { axes } = space.template;
  return axes.length === 1 && axes[0].mode === "open";
}

/** 只在新建对象或 editMorphology 的临时副本上执行。任何失败都应丢弃整个副本。 */
export function recordDraft(
  spaces: readonly MorphologySpace[],
  draft: FormDraft,
  spellings: Spellings,
) {
  const space = spaces.find((s) => s.id === draft.spaceId);
  if (!space) throw Error("找不到目标空间");
  const pattern = draft.pattern.trim(),
    note = draft.note?.trim() || undefined;
  const incoming = spellings(pattern);
  if (!incoming.size) throw Error("请输入有效的词形");
  if (!isOpenList(space)) {
    if (!draft.coordinates.length) throw Error("请至少选择一个空格位");
    space.record(
      draft.coordinates.map((coordinate) => ({ coordinate, pattern, note })),
    );
    return "recorded";
  }
  // 开放列表按展开拼写判重，不能把这个规则推广到枚举空间，否则会吞掉同形多解。
  const known = new Set(
    space.cells.flatMap((cell) => [...spellings(cell.pattern)]),
  );
  const overlap = [...incoming].filter((value) => known.has(value));
  if (overlap.length === incoming.size) return "covered";
  if (overlap.length) throw Error("部分拼写已经收录，请只填写新增形式");
  const axis = space.template.axes[0];
  const ids = new Set([
    ...axis.values.map((v) => v.id),
    ...(space.openValues[axis.id] ?? []),
  ]);
  let index = 1;
  while (ids.has(`v-${index}`)) index++;
  const value = `v-${index}`;
  space.addValue(axis.id, value);
  space.record([{ coordinate: { [axis.id]: value }, pattern, note }]);
  return "recorded";
}
