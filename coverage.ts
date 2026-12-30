import { MarkdownView, Plugin } from "obsidian";

// 只切换课文视图的显示范围，不重建索引，不改动词条的首见单元或课文的 Markdown。
// 两种渲染器都已经给成功解析的词次写入 data-mousa-file，CSS 直接使用同一标志。
export function mountCoverage(plugin: Plugin, prefix: string) {
  const ws = plugin.app.workspace;
  const buttons = new Map<MarkdownView, HTMLElement>();
  const scope = "mousa-show-linked";
  let stopped = false;
  function sync() {
    if (stopped) return;
    const views = new Set(
      ws
        .getLeavesOfType("markdown")
        .map((l) => l.view)
        .filter(
          (v): v is MarkdownView =>
            v instanceof MarkdownView && !!v.file?.path.startsWith(prefix),
        ),
    );
    // 标签页被复用时撤销临时样式；两个并排窗口可以独立选择高亮范围。
    for (const [view, button] of buttons) {
      if (views.has(view) && button.parentElement) continue;
      button.remove();
      buttons.delete(view);
      if (!views.has(view)) view.contentEl.classList.remove(scope);
    }
    for (const view of views) {
      if (buttons.has(view)) continue;
      const button = view.addAction("highlighter", "高亮所有已关联词汇", () => {
        view.contentEl.classList.toggle(scope);
        update();
      });
      function update() {
        const enabled = view.contentEl.classList.contains(scope);
        button.classList.toggle("is-active", enabled);
        button.setAttribute("aria-pressed", String(enabled));
        button.setAttribute(
          "aria-label",
          enabled
            ? "已高亮所有关联词汇 · 点击恢复本课生词和新增词形"
            : "高亮所有已关联词汇",
        );
      }
      button.classList.add("mousa-coverage");
      buttons.set(view, button);
      update();
    }
  }
  for (const event of [
    "file-open",
    "layout-change",
    "active-leaf-change",
  ] as const)
    plugin.registerEvent(ws.on(event as "file-open", sync));
  ws.onLayoutReady(sync);
  plugin.register(() => {
    stopped = true;
    for (const [view, button] of buttons) {
      view.contentEl.classList.remove(scope);
      button.remove();
    }
    buttons.clear();
  });
}
