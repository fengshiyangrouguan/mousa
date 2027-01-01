# `morphology/form-index.ts` · 候选、人工选择与唯一解析

[API 索引](../API.md) · [调用链导读](../Index.md) · [打开源码](../../../src/languages/ancient-greek/form-index.ts)

`new Index(entries)` 先建索引。`get` 按拼写查，`candidates` 供表单建议；`matches` 带入词序、块和右邻。检查 `Hit.candidateOnly`，不要用第一个候选替代自动解析。

`resolveWord` 返回确定的词条和标签或 `undefined`；空标签仍可命中。`resolve` 的参数里没有右邻，需要宿主回退时优先传完整的 `Word`。索引快照没有持久化 API，改变 Markdown 后应重新解析。

## 定位实现

[`LookupEntry`](../../../src/languages/ancient-greek/form-index.ts#L5) · [`Hit`](../../../src/languages/ancient-greek/form-index.ts#L25) · [`Index`](../../../src/languages/ancient-greek/form-index.ts#L40)

## 类型与签名

```ts
import type { Variant } from "./pattern-compiler";
/** 词形匹配只依赖拼写、引用和词次，不需要知道词条从什么文件恢复。离线预检也复用同一匹配规则。 */
export type LookupEntry = {
    structured?: {
        labels: Map<string, string>;
    };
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
type Token = {
    form: string;
    ordinal: number;
    next?: string;
};
export type Hit<T extends LookupEntry> = {
    entry: T;
    label: string;
    ref: string;
    variants: Variant[];
    host?: string;
    candidateOnly?: boolean;
};
export declare class Index<T extends LookupEntry> {
    entries: T[];
    readonly issues: string[];
    exact: Map<string, Hit<T>[]>;
    private contrasts;
    private byBlock;
    constructor(entries: T[], issues?: string[]);
    get(s: string): Hit<T>[];
    candidates(s: string): string[];
    private picks;
    matches(word: Token, id?: string): Hit<T>[];
    resolveWord(word: Token, id?: string): {
        entry: T;
        label: string;
    } | undefined;
    resolve(form: string, id?: string, ordinal?: number): {
        entry: T;
        label: string;
    } | undefined;
}
export {};
```
