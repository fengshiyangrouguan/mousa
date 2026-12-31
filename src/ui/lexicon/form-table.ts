// 仅收录是一种完整的学习结果，不代表等待分析。
export const collectOnly = "仅收录";

// 与样式表使用同一个开关。未装 Style Settings 时不折叠任何列。
export function showDual(doc: Document) {
  const classes = doc.body.classList;
  return (
    !classes.contains("css-settings-manager") ||
    classes.contains("mousa-show-dual")
  );
}

// 按实际表头定位双数，不假设它总在第三列。编辑表格时只增减展示类，不改 Markdown。
export function markDual(root: HTMLElement) {
  const tables = root.matches("table")
    ? [root as HTMLTableElement]
    : root.querySelectorAll("table");
  for (const table of tables) {
    // 新视图按稳定坐标标记，旧表才需要读取中文列头。
    if (table.dataset.mousaProjection) continue;
    const headers = Array.from(table.rows[0]?.cells ?? [], (cell) =>
      cell.textContent?.trim(),
    );
    const dual = ["格", "人称"].includes(headers[0] || "")
      ? headers.indexOf("双数")
      : -1;
    for (const row of Array.from(table.rows)) {
      for (const cell of Array.from(row.cells)) {
        const hiddenColumn = cell.cellIndex === dual;
        if (cell.classList.contains("mousa-dual-cell") !== hiddenColumn)
          cell.classList.toggle("mousa-dual-cell", hiddenColumn);
      }
    }
  }
}
