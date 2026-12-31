# `reader-hover.ts` · 悬浮延迟与退出

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/reading/reader-hover.ts)

`ReaderHover` 依赖一个很小的 `HoverHost` 和可替换时钟。`enter` 安排打开，`leave`、`move` 和 `keepOpen` 协调从目标进入卡片；真正创建和移除内容仍调用宿主。

`cancelOpen` 管尚未触发的显示，`scheduleHide` 安排关闭，`dispose` 用于整体释放。已经进入异步读文件的展示任务还要靠主类版本检查，清除计时器无法撤回已经执行的回调。

## 定位实现

[`showPopover`](../../../src/ui/reading/reader-hover.ts#L10) · [`removePopover`](../../../src/ui/reading/reader-hover.ts#L11) · [`ReaderHover`](../../../src/ui/reading/reader-hover.ts#L15) · [`constructor`](../../../src/ui/reading/reader-hover.ts#L21) · [`enter`](../../../src/ui/reading/reader-hover.ts#L27) · [`leave`](../../../src/ui/reading/reader-hover.ts#L48) · [`move`](../../../src/ui/reading/reader-hover.ts#L59) · [`keepOpen`](../../../src/ui/reading/reader-hover.ts#L69) · [`scheduleHide`](../../../src/ui/reading/reader-hover.ts#L74) · [`cancelOpen`](../../../src/ui/reading/reader-hover.ts#L91) · [`dispose`](../../../src/ui/reading/reader-hover.ts#L97)

## 类型与签名

```ts
type Clock = Pick<Window, "setTimeout" | "clearTimeout">;
interface HoverHost {
    readonly _popover: HTMLElement | null;
    showPopover(target: HTMLElement): Promise<void>;
    removePopover(): void;
}
export declare class ReaderHover {
    private readonly host;
    private readonly clock;
    private showing;
    private hiding;
    private target;
    private surfaceTarget;
    constructor(host: HoverHost, clock?: Clock);
    enter(target: HTMLElement, delay: number): void;
    leave(target: HTMLElement): void;
    move(target: HTMLElement | null, insidePopover: boolean): boolean;
    keepOpen(): void;
    scheduleHide(): void;
    cancelOpen(): void;
    dispose(): void;
}
export {};
```
