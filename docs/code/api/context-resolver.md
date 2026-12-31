# `morphology/context-resolver.ts` · 宿主额外重音的候选恢复

[API 索引](../API.md) · [调用链导读](../Index.md) · [打开源码](../../../src/languages/ancient-greek/context-resolver.ts)

`hostForm` 是字符串函数。它要求有两处重音并检查末尾锐音和前一重音，满足条件时返回移去额外锐音后的比较键，否则为 `undefined`。

它没收到后一个词，所以成功不等于允许自动关联。右邻是否明确属于后附形式由 `Index.matches` 判断。不要在这个函数里跨过标点寻找词次。

## 定位实现

[`hostForm`](../../../src/languages/ancient-greek/context-resolver.ts#L4)

## 类型与签名

```ts
export declare function hostForm(form: string): string | undefined;
```
