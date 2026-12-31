# `reader-frame-geometry.ts` · 跨窗口坐标

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/reading/reader-frame-geometry.ts)

先用 `overlayDocumentFor` 看浮层属于哪份文档，再看 `overlayAnchorFor` 选择的锚点。`readerRectInDocument` 负责将矩形换到目标文档的坐标系。

`frameBelongsToDocument` 处理 frame 归属。若主窗口位置正确而嵌套窗口偏移，先确认传入的 Document 和矩形来源，不要用固定像素修正所有窗口。

## 定位实现

[`overlayAnchorFor`](../../../src/ui/reading/reader-frame-geometry.ts#L6) · [`overlayDocumentFor`](../../../src/ui/reading/reader-frame-geometry.ts#L14) · [`readerRectInDocument`](../../../src/ui/reading/reader-frame-geometry.ts#L19) · [`frameBelongsToDocument`](../../../src/ui/reading/reader-frame-geometry.ts#L37)

## 类型与签名

```ts
type ReaderRect = Pick<DOMRect, "left" | "right" | "top" | "bottom" | "width" | "height">;
export declare function overlayAnchorFor(element: Element): Element;
export declare function overlayDocumentFor(element: Element): Document;
export declare function readerRectInDocument(rect: ReaderRect, source: Document, destination: Document): ReaderRect;
export declare function frameBelongsToDocument(frame: HTMLIFrameElement, root: Document): boolean;
export {};
```
