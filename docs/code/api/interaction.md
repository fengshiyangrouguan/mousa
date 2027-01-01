# `interaction.ts` · 把视图操作变成可定位的选择

[API 索引](../API.md) · [调用链导读](../Context.md) · [打开源码](../../../src/ui/reading/interaction.ts)

`pickWord` 和 `selectionFromDOM` 让单词和范围都能交给 `locate`。后者在原文快照上恢复坐标，不持有编辑器，也不保存选择；调用者仍需在写入前核对原文。`selectedWord` 用于判断能否走单词操作。

反方向看 `wordData`：它把识别结果、当前单元和词条首见变成属性。`waves` 负责例句区间，`highlightData` 负责标记。排查视觉问题先看计划中的属性，再看样式，不要直接修改选择坐标。

## 定位实现

[`Point`](../../../src/ui/reading/interaction.ts#L14) · [`PickRange`](../../../src/ui/reading/interaction.ts#L15) · [`Row`](../../../src/ui/reading/interaction.ts#L16) · [`markers`](../../../src/ui/reading/interaction.ts#L18) · [`colors`](../../../src/ui/reading/interaction.ts#L22) · [`highlightData`](../../../src/ui/reading/interaction.ts#L26) · [`wordData`](../../../src/ui/reading/interaction.ts#L38) · [`waves`](../../../src/ui/reading/interaction.ts#L78) · [`locate`](../../../src/ui/reading/interaction.ts#L92) · [`selectedWord`](../../../src/ui/reading/interaction.ts#L111) · [`pickWord`](../../../src/ui/reading/interaction.ts#L118) · [`selectionFromDOM`](../../../src/ui/reading/interaction.ts#L126)

## 类型与签名

```ts
import type { Index } from "../../application/reading-index";
import { sentences, tokens } from "../../adapters/markdown/reading-text";
import { Relations } from "../../application/lesson";
export type Point = {
    id: string;
    line: string;
    at: number;
};
export type PickRange = {
    source: string;
    first: Point;
    last: Point;
};
export type Row = ReturnType<typeof sentences>[number];
export declare const markers: Record<string, {
    id: string;
    color: string;
    sample: string;
}>;
export declare const colors: Record<string, string>;
export declare function highlightData(entry: Index["entries"][number] | undefined, source: string, fresh?: boolean): {
    class: string;
    "data-mousa-pos": string;
};
export declare function wordData(index: Index, source: string, id: string, word: ReturnType<typeof tokens>[number]): {
    class: string;
    "data-mousa-pos": string;
    "data-mousa-key": string;
    "data-mousa-file": string;
    "data-mousa-form": string;
    "data-mousa-analysis": string;
    "data-mousa-anchor": string;
    "data-mousa-from": string;
    "data-mousa-to": string;
    "data-mousa-id": string;
};
export declare function waves(db: Relations, source: string, row: Row): {
    from: number;
    to: number;
}[];
export declare function locate(raw: string, pick: PickRange): {
    a: number;
    z: number;
    rows: {
        line: string;
        id: string;
        offset: number;
    }[];
    row: {
        line: string;
        id: string;
        offset: number;
    } | undefined;
};
export declare function selectedWord(pick: PickRange): import("../../adapters/markdown/reading-text").Word | undefined;
export declare function pickWord(source: string, row: Row, el: HTMLElement): PickRange;
export declare function selectionFromDOM(range: Range, blocks: WeakMap<Element, {
    source: string;
    row: Row;
    positions?: number[];
}>): {
    source: string;
    first: {
        line: string;
        id: string;
        at: number;
    };
    last: {
        line: string;
        id: string;
        at: number;
    };
} | undefined;
```
