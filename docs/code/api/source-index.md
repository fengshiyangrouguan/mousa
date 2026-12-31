# `source-index.ts` · 按块修复地址

[API 索引](../API.md) · [调用链导读](../Refresh.md) · [打开源码](../../../src/application/source-index.ts)

先向构造器传全库路径，再逐篇 `add` 阅读文件，最后对待修复文件调用 `repair`。未收集完就开始修，会漏掉稍后才发现的同名文件或重复块。

`example=true` 处理例句，反之处理词条。返回 `null` 代表不能安全修复，不是空文本。返回字符串也不一定发生了变化，保存前必须与原快照比较。

## 定位实现

[`SourceIndex`](../../../src/application/source-index.ts#L6) · [`constructor`](../../../src/application/source-index.ts#L10) · [`add`](../../../src/application/source-index.ts#L16) · [`repair`](../../../src/application/source-index.ts#L26)

## 类型与签名

```ts
export declare class SourceIndex {
    private blocks;
    private counts;
    private readings;
    constructor(paths: string[]);
    add(path: string, raw: string): void;
    repair(raw: string, example: boolean): string | null;
}
```
