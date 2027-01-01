# `word-card.ts` · 义项与格位表单

[API 索引](../API.md) · [调用链导读](../Write.md) · [打开源码](../../../src/ui/lexicon/word-card.ts)

P3.5 后，`senses` 由 Markdown 适配器提供，`hasNominalFields` 属于旧词条规则。下方签名包含这两个协作函数。`senses` 返回义项和源码范围；`saveSense` 返回新文本和最终编号。使用 `cardFields` 时先 `load` 装入当前词条和已绑定义项，再 `apply`，通过传入的 `field` 函数处理属性。返回值尚未写入文件。

`gridDraft` 准备格位文本，`morphologyGrid` 创建控件并返回读取所选按钮的函数。点击可以多选，保存时再调用读取函数；若只在初始化时取一次数组，后续选择不会反映到提交中。

## 定位实现

[`senses`](../../../src/adapters/markdown/senses.ts#L2) · [`saveSense`](../../../src/ui/lexicon/word-card.ts#L13) · [`gridDraft`](../../../src/ui/lexicon/word-card.ts#L59) · [`morphologyGrid`](../../../src/ui/lexicon/word-card.ts#L82) · [`hasNominalFields`](../../../src/legacy/lexicon-policy.ts#L6) · [`cardFields`](../../../src/ui/lexicon/word-card.ts#L160)

## 类型与签名

```ts
export declare function senses(raw: string): {
    id: string;
    zh: string;
    en: string;
    from: number;
    length: number;
}[];
export declare function saveSense(raw: string, selected: string, zh: string, en: string, source: string): {
    raw: string;
    id: string;
};
export declare function gridDraft(raw: string, kind: string): string;
export declare function morphologyGrid(root: HTMLElement, raw: string, form: string, changed: () => void): () => HTMLButtonElement[];
export declare const hasNominalFields: (kind: string) => boolean;
export declare function cardFields(root: HTMLElement, form: string): {
    panel: HTMLDivElement;
    load: (name: string, kind: string, raw: string, meta: Record<string, unknown>, bound: string, explicit: string) => void;
    apply: (raw: string, source: string, field: (s: string, k: string, v: string) => string) => {
        raw: string;
        id: string;
    };
};
```
