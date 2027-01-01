# `reading-text.ts` · 切句与词次定位

[API 索引](../API.md) · [调用链导读](../Context.md) · [打开源码](../../../src/adapters/markdown/reading-text.ts)

`cut` 处理原稿，`sentences` 处理带 ID 的 Markdown。`tokens` 给出行内偏移和从 1 起算的词序，`excerpt` 却接收整篇源码的起止偏移。传值前先加上行的 `offset`，不要对已归一化的副本算位置。

词条文件由 [readingIndex](../../../src/application/reading-index.ts) 恢复。文本定位不读取形态，也不转导出词典或规范化函数。

## 定位实现

[`greek`](../../../src/adapters/markdown/reading-text.ts#L2) · [`simple`](../../../src/adapters/markdown/reading-text.ts#L3) · [`strip`](../../../src/adapters/markdown/reading-text.ts#L4) · [`cut`](../../../src/adapters/markdown/reading-text.ts#L9) · [`Word`](../../../src/adapters/markdown/reading-text.ts#L37) · [`tokens`](../../../src/adapters/markdown/reading-text.ts#L45) · [`sentences`](../../../src/adapters/markdown/reading-text.ts#L69) · [`excerpt`](../../../src/adapters/markdown/reading-text.ts#L77)

## 类型与签名

```ts
/** Markdown 原文定位。所有偏移都基于未规范化的原文，不能先展开链接或转换附标。 */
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
