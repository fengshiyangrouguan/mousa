# `coverage.ts` · 视图级的高亮开关

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/ui/reading/coverage.ts)

`mountCoverage(plugin,prefix)` 在匹配目录的 MarkdownView 上维护按钮。按钮切换该视图的 `mousa-show-linked`，通过已有的 `data-mousa-file` 显示已识别词，不会写回学习记录。

它没有返回卸载函数，生命周期挂在传入的插件上。用两个并排标签页检查独立性，然后把其中一个切换到非课文文件，检查按钮和作用域类是否撤销。

## 定位实现

[`mountCoverage`](../../../src/ui/reading/coverage.ts#L5)

## 类型与签名

```ts
import { Plugin } from "obsidian";
export declare function mountCoverage(plugin: Plugin, prefix: string): void;
```
