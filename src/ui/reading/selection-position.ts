// 移植自 Obsidian Lexis src/selection-pill-position.ts，MIT，来源见 THIRD_PARTY_NOTICES.md。
// 在当前窗口居中对齐选区，靠近底边时翻到上方，不遮住正在看的词。
interface Size {
  width: number;
  height: number;
}
interface SelectionAnchor {
  left: number;
  bottom: number;
}
interface SelectionRect extends SelectionAnchor {
  top: number;
  width: number;
}
export interface PillOffset {
  x: number;
  y: number;
}

export function positionSelectionPill(
  anchor: SelectionAnchor,
  pill: Size,
  viewport: Size,
  offset: PillOffset,
): { left: number; top: number } {
  const clamp = (value: number, extent: number, size: number) =>
    Math.max(6, Math.min(value, extent - size - 6));
  return {
    left: clamp(anchor.left + offset.x, viewport.width, pill.width),
    top: clamp(anchor.bottom + 6 + offset.y, viewport.height, pill.height),
  };
}

export function positionBrowserSelectionPill(
  rect: SelectionRect,
  pill: Size,
  viewport: Size,
  offset: PillOffset,
): { left: number; top: number } {
  const left = rect.left + (rect.width - pill.width) / 2;
  const bottom =
    offset.y === 0 && rect.bottom + 6 + pill.height > viewport.height - 6
      ? rect.top - pill.height - 12
      : rect.bottom;
  return positionSelectionPill({ left, bottom }, pill, viewport, offset);
}
