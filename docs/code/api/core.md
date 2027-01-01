# `core.ts` · 切句、词次与词条解析

[API 索引](../API.md) · [调用链导读](../Context.md) · [打开源码](../../../src/legacy/core.ts)

`cut` 处理原稿，`sentences` 处理带 ID 的 Markdown。`tokens` 给出行内偏移和从 1 起算的词序，`excerpt` 却接收整篇源码的起止偏移。传值前先加上行的 `offset`，不要对已归一化的副本算位置。

`parseLegacyEntry` 消费正文和已解析的元数据，可能返回 `null`，由上层过滤。`Entry.forms` 两级 Map 分别索引拼写与分析标签，不要把一个命中的标签当作全部候选。这里还转出了 `Index` 和两个规范化函数，实际实现位于 `src/languages/ancient-greek/`。`parseLegacyEntry` 和 `Entry` 直接从此处导入，不由 core 转出：[旧表解析器](../../../src/adapters/markdown/legacy-entry.ts)。

## 定位实现

[`greek`](../../../src/legacy/core.ts#L5) · [`simple`](../../../src/legacy/core.ts#L6) · [`strip`](../../../src/legacy/core.ts#L7) · [`cut`](../../../src/legacy/core.ts#L12) · [`Word`](../../../src/legacy/core.ts#L40) · [`tokens`](../../../src/legacy/core.ts#L48) · [`Entry`](../../../src/adapters/markdown/legacy-entry.ts#L8) · [`parseLegacyEntry`](../../../src/adapters/markdown/legacy-entry.ts) · [`sentences`](../../../src/legacy/core.ts#L72) · [`excerpt`](../../../src/legacy/core.ts#L80)

## 类型与签名

```ts
import { type Variant } from "../languages/ancient-greek/pattern-compiler";
export { norm, formKey } from "../languages/ancient-greek/normalization";
export { Index } from "../languages/ancient-greek/form-index";
export declare const greek: RegExp;
export declare const simple: RegExp;
export declare const strip: (s: string) => string;
export declare function cut(raw: string): string[];
export type Word = {
    start: number;
    end: number;
    form: string;
    target: string;
    ordinal: number;
    next?: string;
};
export declare function tokens(line: string): Word[];
export type Entry = {
    name: string;
    occurrences: {
        id: string;
        ordinal: number;
        form: string;
        label: string;
        sense?: string;
    }[];
    firstUnit: string;
    senseUnits: Map<string, string>;
    pos: string;
    formOrder: Map<string, number>;
    forms: Map<string, Map<string, Variant[]>>;
};
export declare function parseLegacyEntry(name: string, raw: string, meta: any): Entry | null;
export declare function sentences(raw: string): {
    line: string;
    id: string;
    offset: number;
}[];
export declare function excerpt(raw: string, start: number, end: number): {
    id: string;
    text: string;
    from: number;
    to: number;
}[];
```
