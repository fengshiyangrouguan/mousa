# `editor-bridge.ts` · 把计划接入 CodeMirror

[API 索引](../API.md) · [调用链导读](../Views.md) · [打开源码](../../../src/adapters/obsidian/editor-bridge.ts)

`editorBridge` 的参数是由入口提供的回调集合。`db()` 延迟读取快照；`hover` 和 `selection` 把当前 Markdown 文件信息交回主类，`jump` 处理跳转。不要在装配时捕获永远不变的旧索引。

把 `extension` 交给 `registerEditorExtension`。外部数据变化时调用 `refresh()`，它对活跃视图派发 StateEffect 而不编辑正文。下方返回值按宿主使用方式手写为 CodeMirror 的 `Extension`，不展开匿名视图类的私有观察器。

## 定位实现

[`editorBridge`](../../../src/adapters/obsidian/editor-bridge.ts#L64)

## 类型与签名

```ts
import { type Extension } from "@codemirror/state";
import { type MarkdownFileInfo } from "obsidian";
import { type PickRange } from "../../ui/reading/interaction";
import { type Relations } from "../../application/lesson";
/** 对外只暴露扩展与刷新入口，不把 CodeMirror 内部视图类和私有观察器带入公共 API。 */
export declare function editorBridge(host: {
    db: () => Relations | undefined;
    hover: (node: HTMLElement, pick: PickRange, info: MarkdownFileInfo) => void;
    leave: (node: HTMLElement) => void;
    selection: (node: HTMLElement, pick: PickRange, rect: DOMRect, info: MarkdownFileInfo) => void;
    close: () => void;
    jump: (path: string, source: string) => void;
}): {
    extension: Extension;
    refresh: () => void;
};
```
