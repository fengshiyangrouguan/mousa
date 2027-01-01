/** 草稿中的双链只用于查阅。优先使用原文偏移，避免把别名、同名链接或标题当成文件名。 */
export function wikiTarget(line: string, offset: number) {
  for (const match of line.matchAll(/\[\[([^\[\]\n]+)\]\]/g)) {
    if (offset >= match.index! && offset < match.index! + match[0].length)
      return match[1].split("|")[0].trim();
  }
}

/** 在编辑器处理按下事件前截获双链，但仅在 click 时打开一次。不得接管普通文字、右键或外部链接。 */
export function interceptDraftLinks(
  root: HTMLElement,
  resolve: (el: HTMLElement) => string | undefined,
  open: (link: string) => void,
) {
  function intercept(event: MouseEvent) {
    if (event.button !== 0 && event.button !== 1) return;
    const target = (event.target as Element | null)?.closest?.<HTMLElement>(
      ".cm-hmd-internal-link:not(.cm-formatting), .internal-link, .cm-underline",
    );
    if (!target || !root.contains(target)) return;
    // 同一主题可能也给外链加下划线。只有能还原出双链时才接管这类元素。
    const resolved = resolve(target);
    if (!resolved && !target.matches(".cm-hmd-internal-link, .internal-link"))
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== "click" && event.type !== "auxclick") return;
    const link = resolved || target.dataset.href || target.textContent?.trim();
    if (link) open(link);
  }
  const events = [
    "pointerdown",
    "mousedown",
    "mouseup",
    "click",
    "auxclick",
  ] as const;
  for (const type of events) root.addEventListener(type, intercept, true);
  return () => {
    for (const type of events) root.removeEventListener(type, intercept, true);
  };
}
