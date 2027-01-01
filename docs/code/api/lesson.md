# `lesson.ts` · 反向来源与本课汇总

[API 索引](../API.md) · [调用链导读](../Refresh.md) · [打开源码](../../../src/application/lesson.ts)

`Relations.find` 查询例句来源与选区的交集。`occurrenceSense` 决定本次义项，`lessonReadings` 只返回符合本课首见条件的坐标投影，不扫描课末事件。

`page` 创建骨架，`summarize` 重建受管区域。两者只返回字符串。若想修改表格列，在源文件内部找 `vocabulary`；若想改变是否入表，先看判定函数，避免破坏正文与汇总的一致性。

## 定位实现

[`Doc`](../../../src/application/lesson.ts#L15) · [`Span`](../../../src/application/lesson.ts#L16) · [`occurrenceSense`](../../../src/application/lesson.ts#L18) · [`lessonReadings`](../../../src/application/lesson.ts#L26) · [`Relations`](../../../src/application/lesson.ts#L63) · [`start`](../../../src/application/lesson.ts#L104) · [`heading`](../../../src/application/lesson.ts#L106) · [`page`](../../../src/application/lesson.ts#L112) · [`summarize`](../../../src/application/lesson.ts#L233)

## 类型与签名

```ts
import { type Entry, type Index } from "./reading-index";
import { key, target } from "../adapters/markdown/links";
export { key, target };
import { type Word } from "../adapters/markdown/reading-text";
export type Doc = {
    name: string;
    raw: string;
    meta: any;
};
export type Span = {
    id: string;
    from: number;
    to: number;
};
export declare function occurrenceSense(entry: Entry, id: string, word: Word): string;
/** 两个视图和汇总必须逐坐标判断首见。多个格位即使写法相同，也不能把先前学过的格位染成新词。 */
export declare function lessonReadings(index: Index, entry: Entry, w: Word, id: string, source: string, sense: string): {
    form: string;
    order: number;
    labels: string[];
    origin: string;
}[];
export declare class Relations {
    examples: Doc[];
    lex: Doc[];
    grammar: Doc[];
    index: Index;
    origins: Map<string, {
        doc: Doc;
        span: Span;
    }[]>;
    constructor(examples: Doc[], lex: Doc[], grammar: Doc[]);
    find(name: string, ranges?: Span[]): Doc[];
}
export declare const start = "<!-- mousa:lesson -->", end = "<!-- /mousa:lesson -->";
export declare function heading(id: string): string;
export declare function page(unit: string, body: string, date: string): string;
export declare function summarize(name: string, raw: string, db: Relations): string;
```
