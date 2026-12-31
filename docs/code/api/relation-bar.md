# `relation-bar.ts` · 关系栏的绘制与失效

[API 索引](../API.md) · [调用链导读](../Graph.md) · [打开源码](../../../src/ui/relations/relation-bar.ts)

`place` 管位置，`paint` 依据图与当前节点生成界面。`mountRelations` 注册生命周期，并返回接收当前与旧路径的通知函数；不要把这个返回值当清理函数。

图数据变化要通知失效，单纯的容器尺寸变化只需重新布局。`cleanLegacy` 是独立的异步清理操作，可能修改文件，不应挂在每次绘制上。

## 定位实现

[`paint`](../../../src/ui/relations/relation-bar.ts#L244) · [`place`](../../../src/ui/relations/relation-bar.ts#L349) · [`mountRelations`](../../../src/ui/relations/relation-bar.ts#L374) · [`cleanLegacy`](../../../src/ui/relations/relation-bar.ts#L470)

## 类型与签名

```ts
import { App, MarkdownView, Plugin } from "obsidian";
import { GraphStore, type Item, type Graph } from "../../adapters/obsidian/relation-graph";
export declare function paint(el: HTMLElement, store: GraphStore, g: Graph, n: Item, refresh: () => void): void;
export declare function place(view: MarkdownView, bar: HTMLElement): void;
export declare function mountRelations(plugin: Plugin): (path: string, prev: string) => void;
export declare function cleanLegacy(app: App): Promise<void>;
```
