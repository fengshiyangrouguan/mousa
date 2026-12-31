# `morphology/normalization.ts` · 比较键与原文的边界

[API 索引](../API.md) · [调用链导读](../Index.md) · [打开源码](../../../src/languages/ancient-greek/normalization.ts)

`norm` 只去两端空白并做 NFC；`formKey` 先拆分字符，统一大小写、词尾 sigma 和重音方向，再合回 NFC。它保留气符和重音位置，不能代替检索框的 `searchKey`。

例如比较 `ἀγρὸς` 与 `ἀγρός` 用 `formKey`，写回正文仍用原串。两个函数均返回新字符串，不负责解释可选括号或星号。

## 定位实现

[`norm`](../../../src/languages/ancient-greek/normalization.ts#L2) · [`formKey`](../../../src/languages/ancient-greek/normalization.ts#L6)

## 类型与签名

```ts
export declare const norm: (s: string) => string;
export declare const formKey: (s: string) => string;
```
