# `relation-graph.ts` · 关系合法性与 Vault 提交

[API 索引](../API.md) · [调用链导读](../Graph.md) · [打开源码](../../../relation-graph.ts)

`describe` 形成节点，`slots` 和 `connect` 描述合法操作，`graph` 组装快照，`draft` 准备新节点。要验证新关系类型，先在这些函数上完成正反两个方向的测试。

`GraphStore` 依赖 Obsidian App。`load` 读，`check` 防覆盖，`update` 提交关系表，`commit` 还处理节点校验与可选创建。创建和关系更新并非跨文件事务。

## 定位实现

[`dirs`](../../../relation-graph.ts#L18) · [`Kind`](../../../relation-graph.ts#L25) · [`kindOf`](../../../relation-graph.ts#L26) · [`Item`](../../../relation-graph.ts#L28) · [`describe`](../../../relation-graph.ts#L43) · [`Slot`](../../../relation-graph.ts#L72) · [`slots`](../../../relation-graph.ts#L74) · [`connect`](../../../relation-graph.ts#L93) · [`graph`](../../../relation-graph.ts#L120) · [`Graph`](../../../relation-graph.ts#L135) · [`Draft`](../../../relation-graph.ts#L136) · [`draft`](../../../relation-graph.ts#L138) · [`GraphStore`](../../../relation-graph.ts#L190) · [`constructor`](../../../relation-graph.ts#L191) · [`file`](../../../relation-graph.ts#L192) · [`load`](../../../relation-graph.ts#L197) · [`template`](../../../relation-graph.ts#L208) · [`check`](../../../relation-graph.ts#L214) · [`update`](../../../relation-graph.ts#L232) · [`commit`](../../../relation-graph.ts#L240)

## 类型与签名

```ts
import { App, TFile } from "obsidian";
import { type Edge } from "./paradigm";
export declare const dirs: {
    词条: string;
    词根: string;
    词干: string;
    范式: string;
    特征: string;
};
export type Kind = keyof typeof dirs;
export declare const kindOf: (path: string) => "特征" | "范式" | "词干" | "词条" | "词根" | undefined;
export type Item = {
    kind: Kind;
    name: string;
    label: string;
    path: string;
    detail: string;
    pos: string;
    system: string;
};
export declare function describe(path: string, raw: string): Item;
export type Slot = {
    kind: Kind;
    reverse: boolean;
};
export declare function slots(n: Item): Slot[];
export declare function connect(a: Item, b: Item): Edge | undefined;
export declare function graph(raw: string, all: Item[]): {
    raw: string;
    items: Map<string, Item>;
    links: import("./paradigm").Route[];
};
export type Graph = ReturnType<typeof graph>;
export type Draft = {
    item: Item;
    body: string;
};
export declare function draft(kind: Kind, value: string, pos: string, system: string, template: string): Draft;
export declare class GraphStore {
    readonly app: App;
    constructor(app: App);
    file(path: string): TFile;
    load(): Promise<{
        raw: string;
        items: Map<string, Item>;
        links: import("./paradigm").Route[];
    }>;
    template(kind: Kind): Promise<string>;
    check(raw: string): Promise<TFile>;
    update(raw: string, next: string): Promise<void>;
    commit(g: Graph, e: Edge, add: boolean, create?: Draft): Promise<void>;
}
```
