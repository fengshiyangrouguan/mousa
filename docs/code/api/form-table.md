# `form-table.ts` · 双数显示

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/lexicon/form-table.ts)

双数开关由样式控制。`markDual(root)` 在给定区域处理表格标记。这些操作服务于展示，不代表可以删除 Markdown 的双数格位。

表格只控制显示，不负责判定某个分析是否属于历史占位符。

## 定位实现

[`markDual`](../../../src/ui/lexicon/form-table.ts)

## 类型与签名

```ts

export declare function markDual(root: HTMLElement): void;
```
