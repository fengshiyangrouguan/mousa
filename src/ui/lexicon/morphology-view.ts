import type { MorphologyData } from "../../domain/morphology/data";
import { projectSpace } from "../../domain/morphology/projection";
import { featureLabel, type Labels } from "../../presentation/localization";

/** 只读投影。所有手写内容作为纯文本输出，说明不得执行 HTML 或触发双链预览。 */
export function renderMorphology(
  el: HTMLElement,
  data: MorphologyData,
  labels: Labels,
) {
  const label = (id: string, value?: string) =>
    featureLabel(labels, labels, id, value);
  const doc = el.ownerDocument;
  const fragment = doc.createDocumentFragment();
  function add<K extends keyof HTMLElementTagNameMap>(
    parent: Node,
    tag: K,
    text = "",
  ) {
    const child = doc.createElement(tag);
    child.textContent = text;
    parent.appendChild(child);
    return child;
  }
  function grid(title: string, headers: string[]) {
    const table = add(fragment, "table");
    // 结构化表已经知道每个轴的 ID，不再让兼容层通过中文表头猜测双数所在的列。
    table.dataset.mousaProjection = "true";
    if (title) add(table, "caption", title);
    const tr = add(add(table, "thead"), "tr");
    for (const header of headers) add(tr, "th", header).scope = "col";
    return add(table, "tbody");
  }
  const spaces = new Map(data.spaces.map((s) => [s.id, s]));
  for (const [title, refs] of Object.entries(data.views ?? {})) {
    const body = grid(title, ["形态", "词形"]);
    for (const ref of refs) {
      const space = spaces.get(ref.spaceId)!;
      const row = add(body, "tr");
      add(
        row,
        "th",
        space.template.analysisOrder
          .map((id) => label(id, ref.coordinate[id]))
          .join(" · "),
      ).scope = "row";
      add(row, "td", space.get(ref.coordinate)?.pattern ?? "");
    }
  }
  for (const space of data.spaces) {
    const { layout } = space.template;
    let rendered = false;
    for (const { at, rows, columns } of projectSpace(space)) {
      const caption = Object.entries(at).map(([axis, id]) => label(axis, id));
      if (data.spaces.length > 1) caption.unshift(space.id);
      const headers = layout.columns
        ? columns.map((v) => label(layout.columns!, v))
        : ["词形", "说明"];
      const body = grid(caption.join(" · "), [label(layout.rows), ...headers]);
      if (layout.columns === "number") {
        const dual = columns.indexOf("dual");
        if (dual >= 0)
          body
            .parentElement!.querySelectorAll("th")
            [dual + 1].classList.add("mousa-dual-cell");
      }
      rendered = true;
      for (const id of rows) {
        const tr = add(body, "tr");
        add(tr, "th", label(layout.rows, id)).scope = "row";
        if (layout.rows === "number" && id === "dual")
          tr.classList.add("mousa-dual-cell");
        const base = { ...at, [layout.rows]: id };
        if (layout.columns) {
          for (const col of columns) {
            const cell = space.get({ ...base, [layout.columns]: col });
            const td = add(tr, "td", cell?.pattern ?? "");
            if (layout.columns === "number" && col === "dual")
              td.classList.add("mousa-dual-cell");
            if (cell?.note) td.title = cell.note;
          }
        } else {
          const cell = space.get(base);
          add(tr, "td", cell?.pattern ?? "");
          add(tr, "td", cell?.note ?? "");
        }
      }
    }
    if (!rendered) add(fragment, "p", `${space.id} · 暂无已录入的切片`);
  }
  el.replaceChildren(fragment);
}
