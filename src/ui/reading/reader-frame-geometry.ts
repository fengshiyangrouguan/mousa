// 上游代码来源：Obsidian Lexis src/reader-frame-geometry.ts；MIT License。
// 将嵌套阅读视图中的锚点位置换算到当前 Obsidian 文档坐标。
type ReaderRect = Pick<DOMRect, "left" | "right" | "top" | "bottom" | "width" | "height">;

// 保持在当前 Obsidian 窗口内，逐层向外查找嵌套阅读框架的宿主。
export function overlayAnchorFor(element: Element): Element {
  let anchor = element;
  while (anchor.ownerDocument.defaultView?.frameElement) {
    anchor = anchor.ownerDocument.defaultView.frameElement;
  }
  return anchor;
}

export function overlayDocumentFor(element: Element): Document {
  return overlayAnchorFor(element).ownerDocument;
}

// 将章节坐标换算到目标文档坐标，并计入 iframe 边框与 CSS 缩放。
export function readerRectInDocument(rect: ReaderRect, source: Document, destination: Document): ReaderRect {
  let result = rect;
  let current = source;
  while (current !== destination) {
    const frame = current.defaultView?.frameElement as HTMLElement | null;
    if (!frame) break;
    const bounds = frame.getBoundingClientRect();
    const scaleX = frame.offsetWidth ? bounds.width / frame.offsetWidth : 1;
    const scaleY = frame.offsetHeight ? bounds.height / frame.offsetHeight : 1;
    const left = bounds.left + (frame.clientLeft + result.left) * scaleX;
    const top = bounds.top + (frame.clientTop + result.top) * scaleY;
    const width = result.width * scaleX, height = result.height * scaleY;
    result = { left, top, width, height, right: left + width, bottom: top + height };
    current = frame.ownerDocument;
  }
  return result;
}

export function frameBelongsToDocument(frame: HTMLIFrameElement, root: Document): boolean {
  let current: Element | null = frame;
  while (current) {
    if (!current.isConnected) return false;
    const owner = current.ownerDocument;
    if (owner === root) return true;
    const parent = owner.defaultView?.frameElement as HTMLIFrameElement | null;
    // 已跳转离开的旧文档，其子元素可能仍报告 isConnected，因此还要确认 contentDocument。
    if (!parent || parent.contentDocument !== owner) return false;
    current = parent;
  }
  return false;
}


