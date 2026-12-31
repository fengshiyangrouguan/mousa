# `supplements.ts` · 补充表与宽松检索

[API 索引](../API.md) · [调用链导读](../Write.md) · [打开源码](../../../src/adapters/markdown/supplements.ts)

`usage` 查说明，`supplement` 返回更新的词条文本。第三参为 `null` 时只清理无说明的行，空串则表示记录这个形式但不给说明。重复行或已有标题下表头不合法可能导致拒写。

`searchKey` 在同一文件中却不依赖表格，它忽略附标并允许转写检索。若删除补充表，要单独保留或迁出这个函数，否则关联框的搜索也会受影响。

## 定位实现

[`usage`](../../../src/adapters/markdown/supplements.ts#L29) · [`supplement`](../../../src/adapters/markdown/supplements.ts#L33) · [`searchKey`](../../../src/adapters/markdown/supplements.ts#L95)

## 类型与签名

```ts
export declare function usage(raw: string, form: string): string | undefined;
export declare function supplement(raw: string, form: string, note: string | null): string;
export declare function searchKey(value: string): string;
```
