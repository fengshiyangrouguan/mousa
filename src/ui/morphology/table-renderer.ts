import { isOpenList } from "../../domain/morphology/record-draft";
import { formatCoordinate } from "../../presentation/formatters/morphology";
import type { MorphologyData } from "../../domain/morphology/data";
import type { CellEditTarget } from "../../application/workspace-morphology";
import { projectSpace } from "../../domain/morphology/projection";
import { featureLabel, type Labels } from "../../presentation/localization";

import type { Coordinate } from "../../domain/morphology/space";

/** 编辑器一次聚焦一个空间的一个切片。选择状态由外层维护，切换切片不丢失选择。 */
export interface GridInteraction {
  focus: Coordinate;
  // 只读取「填入词形」的原始表达式；保存时的词典形回退不属于用户已填写的内容。
  draftPattern: () => string;
  selected: (coordinate: Coordinate) => boolean;
  toggle: (coordinate: Coordinate) => void;
  // 只有当前词形的已填格可交互；其他词形仍是普通文本，防止误覆盖。
  saved?: (
    coordinate: Coordinate,
  ) => { active: boolean; removed: boolean; choose: () => void } | undefined;
}

/** 按钮点击、切片重绘和输入事件共享预览规则。粗体让草稿与已存文本不只靠底色区分。 */
function showSelection(button: HTMLButtonElement, pattern: string) {
  const text = pattern.trim();
  button.textContent = text || "✓";
  button.style.fontWeight = text ? "bold" : "";
}

/** 只刷新当前切片的已选按钮，不重建表格，也不触碰已保存的单元格。 */
export function previewSelection(grid: HTMLElement, pattern: string) {
  for (const button of grid.querySelectorAll<HTMLButtonElement>(
    'button[aria-pressed="true"]:not([data-saved])',
  ))
    showSelection(button, pattern);
}

/** 默认只读投影。所有手写内容作为纯文本输出，说明不得执行 HTML 或触发双链预览。 */
export function renderMorphology(
  el: HTMLElement,
  data: MorphologyData,
  labels: Labels,
  interaction?: GridInteraction,
  viewsOnly = false,
  bindCell?: (td: HTMLTableCellElement, ref: CellEditTarget) => void,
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
        formatCoordinate(space.template, ref.coordinate, labels),
      ).scope = "row";
      const td = add(row, "td", space.get(ref.coordinate)?.pattern ?? "");
      bindCell?.(td, ref);
    }
  }
  if (viewsOnly) {
    el.replaceChildren(fragment);
    return;
  }
  for (const space of data.spaces) {
    const { layout } = space.template;
    const open = isOpenList(space);
    const optional = (id?: string) =>
      space.template.axes.find((a) => a.id === id)?.optionalValue;
    const optionalColumn = optional(layout.columns),
      optionalRow = optional(layout.rows);
    function drawCell(tr: HTMLTableRowElement, coordinate: Coordinate) {
      if (!space.template.allows(coordinate)) return unavailableCell(tr);
      const cell = space.get(coordinate);
      const td = add(tr, "td", cell?.pattern ?? "");
      if (cell?.note) td.title = cell.note;
      if (!interaction && (!open || cell))
        bindCell?.(td, { spaceId: space.id, coordinate });
      const saved = cell && interaction?.saved?.(coordinate);
      if (saved) {
        td.textContent = "";
        const button = add(td, "button", saved.removed ? "＋" : cell!.pattern);
        button.type = "button";
        button.setAttribute(
          "aria-label",
          formatCoordinate(space.template, coordinate, labels),
        );
        button.setAttribute("aria-pressed", String(saved.active));
        button.dataset.saved = "true";
        button.classList.toggle("mod-cta", saved.active);
        button.onclick = saved.choose;
      }
      if (interaction && !cell) {
        const button = add(td, "button");
        button.type = "button";
        button.setAttribute(
          "aria-label",
          formatCoordinate(space.template, coordinate, labels),
        );
        const update = () => {
          const pressed = interaction.selected(coordinate);
          button.setAttribute("aria-pressed", String(pressed));
          button.classList.toggle("mod-cta", pressed);
          if (pressed) showSelection(button, interaction.draftPattern());
          else {
            button.textContent = "＋";
            button.style.fontWeight = "";
          }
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
        : ["词形", "分析"];
      const body = grid(
        caption.join(" · "),
        open ? headers : [label(layout.rows), ...headers],
      );
      if (optionalColumn) {
        const dual = columns.indexOf(optionalColumn);
        if (dual >= 0)
          body
            .parentElement!.querySelectorAll("th")
            [dual + 1].classList.add("mousa-dual-cell");
      }
      rendered = true;
      for (const id of rows) {
        if (!space.template.allows({ ...at, [layout.rows]: id })) continue;
        const tr = add(body, "tr");
        if (!open) add(tr, "th", label(layout.rows, id)).scope = "row";
        if (id === optionalRow) tr.classList.add("mousa-dual-cell");
        const base = { ...at, [layout.rows]: id };
        if (layout.columns) {
          for (const col of columns) {
            const td = drawCell(tr, { ...base, [layout.columns]: col });
            if (col === optionalColumn) td.classList.add("mousa-dual-cell");
          }
        } else {
          const cell = space.get(base);
          const td = drawCell(tr, base);
          if (space.template.initialization?.value === id)
            td.dataset.prototype = "true";
          // 「原型」是展示占位，不是学习者写入的分析。清空说明后仍显示该提示。
          const fallback =
            space.template.initialization?.value === id
              ? label(layout.rows, id)
              : "";
          const analysis = add(tr, "td", cell?.note || fallback);
          if (!interaction && open && cell && bindCell) {
            analysis.dataset.fallback = fallback;
            analysis.dataset.value = cell.note ?? "";
            bindCell(analysis, {
              spaceId: space.id,
              coordinate: base,
              field: "note",
            });
          }
        }
      }
    }
    if (!rendered) add(fragment, "p", `${space.id} · 暂无已录入的切片`);
  }
  el.replaceChildren(fragment);
}

/** 复合表中的局部缺口仍占据一列，保证后续格位对齐；绝不注册编辑或键盘事件。 */
export function unavailableCell(tr: HTMLTableRowElement) {
  const td = tr.insertCell();
  td.textContent = "—";
  td.title = "此组合不适用";
  td.setAttribute("aria-disabled", "true");
  return td;
}
