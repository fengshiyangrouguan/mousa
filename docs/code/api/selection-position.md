# `selection-position.ts` · 选区工具栏位置

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/reading/selection-position.ts)

两个函数只消费几何数据并返回 `left/top`，不创建 DOM。`positionSelectionPill` 接受简化锚点，`positionBrowserSelectionPill` 还拿到选区顶部和宽度。

先将矩形换到目标窗口，再传入同一窗口测得的工具栏尺寸和视口。改动后用靠左、靠右和下边界的矩形做纯函数测试，再检查实际样式。

## 定位实现

[`PillOffset`](../../../src/ui/reading/selection-position.ts#L15) · [`positionSelectionPill`](../../../src/ui/reading/selection-position.ts#L20) · [`positionBrowserSelectionPill`](../../../src/ui/reading/selection-position.ts#L34)

## 类型与签名

```ts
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
export declare function positionSelectionPill(anchor: SelectionAnchor, pill: Size, viewport: Size, offset: PillOffset): {
    left: number;
    top: number;
};
export declare function positionBrowserSelectionPill(rect: SelectionRect, pill: Size, viewport: Size, offset: PillOffset): {
    left: number;
    top: number;
};
export {};
```
