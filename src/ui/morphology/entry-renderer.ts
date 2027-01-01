import { entryTables, type EntryLayout } from "../../presentation/entry-tables";
import { featureLabel, type Labels } from "../../presentation/localization";
import type { MorphologyData } from "../../domain/morphology/data";
import type { CellEditTarget } from "../../application/workspace-morphology";
import { renderMorphology, unavailableCell } from "./table-renderer";

/** 独立词条页与紧凑编辑器是两种投影。只读取同一批空间，不生成 Markdown 副本。 */
export function renderEntryTables(
  root: HTMLElement,
  data: MorphologyData,
  context: { labels: Labels; name: (id: string) => string },
  layout: EntryLayout,
  expanded: boolean,
  owner: (id: string) => string | undefined,
  bindCell?: (td: HTMLTableCellElement, ref: CellEditTarget) => void,
) {
  const doc = root.ownerDocument;
  const label = (axis: string, value?: string) =>
    featureLabel(context.labels, context.labels, axis, value);
  const output = doc.createDocumentFragment();
  const filled = data.spaces.filter((s) => s.cells.length);
  const owners = new Set(filled.map((s) => owner(s.id)));
  // 手写的命名视图仍按原顺序呈现，过滤没有任何事实的空视图。
  const views = Object.fromEntries(
    Object.entries(data.views ?? {}).filter(([, refs]) =>
      refs.some((ref) =>
        filled.find((s) => s.id === ref.spaceId)?.get(ref.coordinate),
      ),
    ),
  );
  if (Object.keys(views).length) {
    const host = doc.createElement("div");
    renderMorphology(
      host,
      { ...data, views },
      context.labels,
      undefined,
      true,
      bindCell,
    );
    output.append(host);
  }
  for (const space of filled) {
    const part = owner(space.id);
    const prefix = part && owners.size > 1 ? context.name(part) : "";
    if (!space.template.layout.columns) {
      const host = doc.createElement("div");
      renderMorphology(
        host,
        { spaces: [space] },
        context.labels,
        undefined,
        false,
        bindCell,
      );
      if (prefix) host.querySelector("table")?.createCaption().append(prefix);
      output.append(host);
      continue;
    }
    for (const model of entryTables(space, layout, expanded)) {
      const wrap = doc.createElement("div");
      wrap.style.overflowX = "auto";
      const table = doc.createElement("table");
      wrap.append(table);
      output.append(wrap);
      table.dataset.mousaProjection = "true";
      table.style.cssText = "width:100%;white-space:nowrap";
      const title = [
        prefix,
        layout.titles.has(space.template.id)
          ? context.name(space.template.id)
          : "",
        ...Object.entries(model.fixed).map(([a, v]) => label(a, v)),
      ]
        .filter(Boolean)
        .join(" · ");
      if (title) table.createCaption().textContent = title;
      function header(row: HTMLTableRowElement, text: string, scope = "col") {
        const th = doc.createElement("th");
        th.scope = scope;
        th.textContent = text;
        row.append(th);
        return th;
      }
      const head = table.createTHead();
      const top = head.insertRow();
      header(top, label(model.rows)).rowSpan = model.group ? 2 : 1;
      const bottom = model.group ? head.insertRow() : top;
      for (const outer of model.groups) {
        if (model.group && outer)
          header(top, label(model.group, outer), "colgroup").colSpan =
            model.visible.length;
        for (const col of model.visible)
          header(bottom, label(model.columns, col));
      }
      const body = table.createTBody();
      for (const row of model.rowValues) {
        const tr = body.insertRow();
        header(tr, label(model.rows, row), "row");
        for (const outer of model.groups)
          for (const col of model.visible) {
            const coordinate = model.address(row, outer, col);
            if (!space.template.allows(coordinate)) {
              unavailableCell(tr);
              continue;
            }
            const cell = space.get(coordinate);
            const td = tr.insertCell();
            td.textContent = cell?.pattern ?? "";
            if (cell?.note) td.title = cell.note;
            bindCell?.(td, { spaceId: space.id, coordinate });
          }
      }
    }
  }
  root.replaceChildren(output);
}
