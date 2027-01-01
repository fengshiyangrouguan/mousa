# `form-table.ts` · 双数显示

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/lexicon/form-table.ts)

双数开关由样式控制。`markDual(root)` 在给定区域处理表格标记。这些操作服务于展示，不代表可以删除 Markdown 的双数格位。

历史占位标签只由[旧格式策略](../../../src/legacy/lexicon-policy.ts)处理，与双数无关。

## 定位实现

[`markDual`](../../../src/ui/lexicon/form-table.ts)

## 类型与签名

```ts

export declare function markDual(root: HTMLElement): void;
```
