import type { MorphologyData } from "../../domain/morphology/data";
import { projectSpace } from "../../domain/morphology/projection";
import { featureLabel, type Labels } from "../../presentation/localization";

import type { Coordinate } from "../../domain/morphology/space";

/** 编辑器一次聚焦一个空间的一个切片。选择状态由外层维护，切换切片不丢失选择。 */
export interface GridInteraction {
  focus: Coordinate;
  selected: (coordinate: Coordinate) => boolean;
  toggle: (coordinate: Coordinate) => void;
}

/** 默认只读投影。所有手写内容作为纯文本输出，说明不得执行 HTML 或触发双链预览。 */
export function renderMorphology(
  el: HTMLElement,
  data: MorphologyData,
  labels: Labels,
  interaction?: GridInteraction,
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
    function drawCell(tr: HTMLTableRowElement, coordinate: Coordinate) {
      const cell = space.get(coordinate);
      const td = add(tr, "td", cell?.pattern ?? "");
      if (cell?.note) td.title = cell.note;
      if (interaction && !cell) {
        const button = add(td, "button");
        button.type = "button";
        button.setAttribute(
          "aria-label",
          space.template.analysisOrder
            .map((axis) => label(axis, coordinate[axis]))
            .join(" · "),
        );
        const update = () => {
          const pressed = interaction.selected(coordinate);
          button.setAttribute("aria-pressed", String(pressed));
          button.classList.toggle("mod-cta", pressed);
          button.textContent = pressed ? "✓" : "＋";
        };
        button.onclick = () => {
          interaction.toggle(coordinate);
          update();
        };
        update();
      }
      return td;
    }
    let rendered = false;
    for (const { at, rows, columns } of projectSpace(
      space,
      interaction?.focus,
    )) {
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
            const td = drawCell(tr, { ...base, [layout.columns]: col });
            if (layout.columns === "number" && col === "dual")
              td.classList.add("mousa-dual-cell");
          }
        } else {
          const cell = space.get(base);
          const td = drawCell(tr, base);
          if (space.template.initialization?.value === id)
            td.dataset.prototype = "true";
          add(tr, "td", cell?.note ?? "");
        }
      }
    }
    if (!rendered) add(fragment, "p", `${space.id} · 暂无已录入的切片`);
  }
  el.replaceChildren(fragment);
}
