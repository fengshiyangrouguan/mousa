# `morphology/form-index.ts` · 候选、人工选择与唯一解析

[API 索引](../API.md) · [调用链导读](../Index.md) · [打开源码](../../../src/languages/ancient-greek/form-index.ts)

`new Index(entries)` 先建索引。`get` 按拼写查，`candidates` 供表单建议；`matches` 带入词序、块和右邻。检查 `Hit.candidateOnly`，不要用第一个候选替代自动解析。

`resolveWord` 返回确定的词条和标签或 `undefined`；空标签仍可命中。`resolve` 的参数里没有右邻，需要宿主回退时优先传完整的 `Word`。索引快照没有持久化 API，改变 Markdown 后应重新解析。

## 定位实现

[`Hit`](../../../src/languages/ancient-greek/form-index.ts#L5) · [`Index`](../../../src/languages/ancient-greek/form-index.ts#L19) · [`constructor`](../../../src/languages/ancient-greek/form-index.ts#L25) · [`get`](../../../src/languages/ancient-greek/form-index.ts#L66) · [`candidates`](../../../src/languages/ancient-greek/form-index.ts#L69) · [`picks`](../../../src/languages/ancient-greek/form-index.ts#L93) · [`matches`](../../../src/languages/ancient-greek/form-index.ts#L106) · [`resolveWord`](../../../src/languages/ancient-greek/form-index.ts#L139) · [`resolve`](../../../src/languages/ancient-greek/form-index.ts#L151)

## 类型与签名

```ts
import type { Entry, Word } from "../../legacy/core";
import type { Variant } from "./pattern-compiler";
export type Hit = {
    entry: Entry;
    label: string;
    variants: Variant[];
    host?: string;
    candidateOnly?: boolean;
};
export declare class Index {
    entries: Entry[];
    exact: Map<string, Hit[]>;
    private contrasts;
    private byBlock;
    constructor(entries: Entry[]);
    get(s: string): Hit[];
    candidates(s: string): string[];
    private picks;
    matches(word: Pick<Word, "form" | "ordinal" | "next">, id?: string): Hit[];
    resolveWord(word: Pick<Word, "form" | "ordinal" | "next">, id?: string): {
        entry: Entry;
        label: string;
    } | undefined;
    resolve(form: string, id?: string, ordinal?: number): {
        entry: Entry;
        label: string;
    } | undefined;
}
```
