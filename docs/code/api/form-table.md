# `form-table.ts` · 双数显示与收录标签

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/lexicon/form-table.ts)

`showDual(doc)` 从当前文档读取显示状态，`markDual(root)` 在给定区域处理表格标记。这些操作服务于展示，不代表可以删除 Markdown 的双数格位。

`collectOnly` 已移至 `legacy/lexicon-policy.ts`，下方保留其协作签名。它是学习和汇总层共用的字符串常量。改 UI 用词时先查它在历史事件和标签过滤中的用途，避免旧记录被当成具体分析。

## 定位实现

[`collectOnly`](../../../src/legacy/lexicon-policy.ts#L2) · [`showDual`](../../../src/ui/lexicon/form-table.ts#L2) · [`markDual`](../../../src/ui/lexicon/form-table.ts#L11)

## 类型与签名

```ts
export declare const collectOnly = "仅收录";
export declare function showDual(doc: Document): boolean;
export declare function markDual(root: HTMLElement): void;
```
