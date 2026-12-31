# `word-records.ts` · 人工绑定与学习事件的定位

[API 索引](../API.md) · [调用链导读](../Write.md) · [打开源码](../../../src/adapters/markdown/word-records.ts)

`records(raw, kind)` 分别解析词条的 `mousa:word` 与课文的 `lexis:form`。同一个词次可能两边都有记录，`from/to` 只适用于生成它的那份字符串快照。

`sameOccurrence(id,word)` 返回谓词，适合传给 `find` 或 `filter`。它比较块、序号和规范化词形，不判断义项是否相同。同一句重复词不能只用拼写来删除。

## 定位实现

[`records`](../../../src/adapters/markdown/word-records.ts#L5) · [`WordRecord`](../../../src/adapters/markdown/word-records.ts#L51) · [`sameOccurrence`](../../../src/adapters/markdown/word-records.ts#L52)

## 类型与签名

```ts
export declare function records(raw: string, kind: "lexis:form" | "mousa:word"): {
    id: string;
    ordinal: number;
    form: string;
    label: string;
    sense: string;
    from: number;
    to: number;
}[];
export type WordRecord = ReturnType<typeof records>[number];
export declare function sameOccurrence(id: string, word: {
    ordinal: number;
    form: string;
}): (r: Pick<WordRecord, "id" | "ordinal" | "form">) => boolean;
```
