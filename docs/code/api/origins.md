# `origins.ts` · 首见的五元组

[API 索引](../API.md) · [调用链导读](../Write.md) · [打开源码](../../../src/adapters/markdown/origins.ts)

`Origin` 依次为种类、义项号或形式、来源、块 ID、正整数词序。`encodeOrigin` 输出完整注释，`parseOrigin` 要的是注释内部 JSON；无法识别时返回 `undefined`。

`sourceLine` 需要形如 `[[甲#^lx-123]] · 第 2 词` 的来源，格式不对抛错。相同义项或等价形式已记录时保留第一次的来源。返回新文本后由调用者保存。

## 定位实现

[`Origin`](../../../src/adapters/markdown/origins.ts#L3) · [`encodeOrigin`](../../../src/adapters/markdown/origins.ts#L4) · [`parseOrigin`](../../../src/adapters/markdown/origins.ts#L7) · [`sourceLine`](../../../src/adapters/markdown/origins.ts#L23)

## 类型与签名

```ts
export type Origin = ["sense" | "form", string, string, string, number];
export declare function encodeOrigin(data: Origin): string;
export declare function parseOrigin(text: string): Origin | undefined;
export declare function sourceLine(raw: string, kind: Origin[0], key: string, source: string): string;
```
