import { projectSpace } from "../domain/morphology/projection";
import type { MorphologySpace, Coordinate } from "../domain/morphology/space";
import { coordinateKey } from "../domain/morphology/space";

export interface EntryLayout {
  groups: Readonly<Record<string, readonly string[]>>;
  titles: ReadonlySet<string>;
}
/** 把一个切片轴提升为列组。先从已填写的切片提取定表坐标，
 * 再展开每组的全部列；不枚举没有事实的时态和语态，也不向空间写入空格。 */
export function* entryTables(
  space: MorphologySpace,
  layout: EntryLayout,
  expanded: boolean,
) {
  if (!space.cells.length) return;
  const {
    axes,
    layout: { rows, columns, slices, sections },
  } = space.template;
  if (!columns) return;
  const optional = axes.find((a) => a.id === columns)?.optionalValue;
  const group = [...slices, ...sections].find((id) => layout.groups[id]);
  const values = group
    ? axes.find((a) => a.id === group)!.values.map((v) => v.id)
    : [];
  const order = group ? layout.groups[group] : [];
  // 扩展语言包时未指定列序的新枚举仍展示在末尾，不静默隐藏知识。
  const groups = group
    ? [
        ...order.filter((v) => values.includes(v)),
        ...values.filter((v) => !order.includes(v)),
      ]
    : [undefined];
  const seen = new Set<string>();
  for (const slice of projectSpace(space)) {
    const fixed: Coordinate = Object.fromEntries(
      Object.entries(slice.at).filter(([id]) => id !== group),
    );
    const key = coordinateKey(fixed);
    if (seen.has(key)) continue;
    seen.add(key);
    const visible = slice.columns.filter((v) => expanded || v !== optional);
    yield {
      fixed,
      group,
      groups: groups.filter(
        (value) =>
          !group ||
          !value ||
          space.template.allows({ ...fixed, [group]: value }),
      ),
      rows,
      columns,
      visible,
      rowValues: slice.rows.filter((value) =>
        space.template.allows({ ...fixed, [rows]: value }),
      ),
      // 原位编辑也必须拿完整坐标，不能从表头译名或列下标反猜格位。
      address(row: string, outer: string | undefined, col: string): Coordinate {
        return {
          ...fixed,
          ...(group && outer ? { [group]: outer } : {}),
          [rows]: row,
          [columns]: col,
        };
      },
    };
  }
}
