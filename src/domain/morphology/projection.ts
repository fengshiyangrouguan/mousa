import type { MorphologySpace, Coordinate } from "./space";

/** 非行列轴只投影有事实的切片。行与列来自模板；空二维表仍可展示，不为每个空位创建 cell。 */
export function* projectSpace(space: MorphologySpace) {
  const { layout, axes } = space.template;
  const local = space.openValues;
  const values = (id: string) => [
    ...axes.find((a) => a.id === id)!.values.map((v) => v.id),
    ...(local[id] ?? []),
  ];
  const fixed = [...layout.slices, ...layout.sections];
  const groups = new Map<string, Coordinate>();
  if (!fixed.length) groups.set("[]", {});
  for (const { coordinate } of space.cells) {
    const group = fixed.map((id) => coordinate[id]);
    groups.set(
      JSON.stringify(group),
      Object.fromEntries(fixed.map((id) => [id, coordinate[id]])),
    );
  }
  const orders = fixed.map(
    (id) => new Map(values(id).map((value, index) => [value, index])),
  );
  const slices = [...groups.values()].sort((a, b) => {
    for (const [i, id] of fixed.entries()) {
      const delta = orders[i].get(a[id])! - orders[i].get(b[id])!;
      if (delta) return delta;
    }
    return 0;
  });
  const rows = values(layout.rows),
    columns = layout.columns ? values(layout.columns) : [];
  for (const at of slices) yield { at, rows, columns };
}
