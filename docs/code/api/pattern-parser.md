# `morphology/pattern-parser.ts` · 从单元格提取描述

[API 索引](../API.md) · [调用链导读](../Index.md) · [打开源码](../../../src/languages/ancient-greek/pattern-parser.ts)

`patterns` 是惰性生成器。`[...patterns(cell)]` 可以一次看清各分支。每个分支保留原声明、必选与可选片段以及末尾后附标志，不生成实际拼写。

不能完整消费的分支、没有必选部分或超过六个可选组的分支不会产出结果。一个分支无效不意味着同一格的其他分支都无效。若要提示错误，需要另行保留未产出的输入。

## 定位实现

[`Pattern`](../../../src/languages/ancient-greek/pattern-parser.ts#L2) · [`patterns`](../../../src/languages/ancient-greek/pattern-parser.ts#L7)

## 类型与签名

```ts
export type Pattern = {
    source: string;
    segments: {
        text: string;
        optional: boolean;
    }[];
    enclitic: boolean;
};
export declare function patterns(cell: string): Generator<Pattern>;
```
