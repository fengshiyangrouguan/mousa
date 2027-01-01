# `reading-renderer.ts` · 渲染计划和 DOM 落地

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/reading/reading-renderer.ts)

`projection` 给出可见文本和源码位置映射。`plan` 将它与 `Index`、句块和例句来源组合；返回的 `words` 有显示范围、原文起点和属性，`spans` 是例句范围。这里可以无 DOM 测试。

`renderBlock` 才会修改节点。`hooks.bind` 让入口接管交互，`hooks.link` 帮忙判断链接目标。返回的函数负责清理，重绘和片段销毁都要考虑它。

## 定位实现

[`projection`](../../../src/ui/reading/reading-renderer.ts#L14) · [`plan`](../../../src/ui/reading/reading-renderer.ts#L30) · [`renderBlock`](../../../src/ui/reading/reading-renderer.ts#L65)

## 类型与签名

```ts
import { type Index } from "../../application/reading-index";
import { type Row, type PickRange } from "./interaction";
import type { Relations } from "../../application/lesson";
export declare function projection(line: string): {
    text: string;
    positions: number[];
};
export declare function plan(index: Index, source: string, row: Row, db?: Relations): {
    text: string;
    positions: number[];
    words: {
        word: import("../../adapters/markdown/reading-text").Word;
        start: number;
        end: number;
        raw: number;
        attrs: {
            class: string;
            "data-mousa-pos": string;
            "data-mousa-key": string;
            "data-mousa-file": string;
            "data-mousa-form": string;
            "data-mousa-analysis": string;
            "data-mousa-anchor": string;
            "data-mousa-from": string;
            "data-mousa-to": string;
            "data-mousa-id": string;
        };
    }[];
    spans: {
        from: number;
        to: number;
    }[];
};
type Hooks = {
    bind: (node: HTMLElement, pick: PickRange) => void;
    link: (target: string) => string | undefined;
};
export declare function renderBlock(el: HTMLElement, index: Index, source: string, hooks: Hooks, row?: Row, db?: Relations): () => void;
export {};
```
