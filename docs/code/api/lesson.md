# `lesson.ts` · 反向来源与本课汇总

[API 索引](../API.md) · [调用链导读](../Refresh.md) · [打开源码](../../../src/legacy/lesson.ts)

`Relations` 保存词条索引和例句来源。`find` 查重叠；`lessonForms` 返回本课事件键集合；`declaredForm` 与 `occurrenceSense` 确定词形及义项；`isLessonWord` 决定是否纳入。

`page` 创建骨架，`summarize` 重建受管区域。两者只返回字符串。若想修改表格列，在源文件内部找 `vocabulary`；若想改变是否入表，先看判定函数，避免破坏正文与汇总的一致性。

## 定位实现

[`Doc`](../../../src/legacy/lesson.ts#L17) · [`Span`](../../../src/legacy/lesson.ts#L18) · [`key`](../../../src/legacy/lesson.ts#L19) · [`target`](../../../src/legacy/lesson.ts#L22) · [`lessonFormKey`](../../../src/legacy/lesson.ts#L31) · [`declaredForm`](../../../src/legacy/lesson.ts#L35) · [`occurrenceSense`](../../../src/legacy/lesson.ts#L62) · [`isLessonWord`](../../../src/legacy/lesson.ts#L70) · [`lessonForms`](../../../src/legacy/lesson.ts#L105) · [`Relations`](../../../src/legacy/lesson.ts#L108) · [`start`](../../../src/legacy/lesson.ts#L152) · [`heading`](../../../src/legacy/lesson.ts#L154) · [`page`](../../../src/legacy/lesson.ts#L160) · [`meaning`](../../../src/legacy/lesson.ts#L181) · [`summarize`](../../../src/legacy/lesson.ts#L318)

## 类型与签名

```ts
import { type Entry, type Word, Index } from "./core";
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
export declare function key(path: string): string;
export declare function target(s: any): string;
export declare const lessonFormKey: (name: string, form: string) => string;
export declare function declaredForm(entry: Entry, word: Word, id: string): {
    form: string;
    labels: string[];
    order: number;
};
export declare function occurrenceSense(entry: Entry, id: string, word: Word): string;
export declare function isLessonWord(entry: Entry, source: string, sense: string, form: string, learned?: ReadonlySet<string>): boolean;
export declare function lessonForms(raw: string, index: Index): Set<string>;
export declare class Relations {
    examples: Doc[];
    lex: Doc[];
    grammar: Doc[];
    learned: Map<string, Set<string>>;
    index: Index;
    origins: Map<string, {
        doc: Doc;
        span: Span;
    }[]>;
    constructor(examples: Doc[], lex: Doc[], grammar: Doc[]);
    find(name: string, ranges?: Span[]): Doc[];
}
export declare const start = "<!-- lexis:lesson -->", end = "<!-- /lexis:lesson -->";
export declare function heading(id: string): string;
export declare function page(unit: string, body: string, date: string): string;
export declare function meaning(doc: Doc, english?: boolean): string;
export declare function summarize(name: string, raw: string, db: Relations): string;
```
