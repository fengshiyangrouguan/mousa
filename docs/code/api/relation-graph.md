# `relation-graph.ts` · 关系合法性与 Vault 提交

[API 索引](../API.md) · [调用链导读](../Graph.md) · [打开源码](../../../src/adapters/obsidian/relation-graph.ts)

`describe` 形成节点，`slots` 和 `connect` 描述合法操作，`graph` 组装快照，`draft` 准备新节点。要验证新关系类型，先在这些函数上完成正反两个方向的测试。

`GraphStore` 依赖 Obsidian App。`load` 读，`check` 防覆盖，`update` 提交关系表，`commit` 还处理节点校验与可选创建。创建和关系更新并非跨文件事务。

## 定位实现

[`dirs`](../../../src/adapters/obsidian/relation-graph.ts#L19) · [`Kind`](../../../src/adapters/obsidian/relation-graph.ts#L26) · [`kindOf`](../../../src/adapters/obsidian/relation-graph.ts#L27) · [`Item`](../../../src/adapters/obsidian/relation-graph.ts#L29) · [`describe`](../../../src/adapters/obsidian/relation-graph.ts#L44) · [`Slot`](../../../src/adapters/obsidian/relation-graph.ts#L73) · [`slots`](../../../src/adapters/obsidian/relation-graph.ts#L75) · [`connect`](../../../src/adapters/obsidian/relation-graph.ts#L94) · [`graph`](../../../src/adapters/obsidian/relation-graph.ts#L121) · [`Graph`](../../../src/adapters/obsidian/relation-graph.ts#L136) · [`Draft`](../../../src/adapters/obsidian/relation-graph.ts#L137) · [`draft`](../../../src/adapters/obsidian/relation-graph.ts#L139) · [`GraphStore`](../../../src/adapters/obsidian/relation-graph.ts#L191) · [`constructor`](../../../src/adapters/obsidian/relation-graph.ts#L192) · [`file`](../../../src/adapters/obsidian/relation-graph.ts#L193) · [`load`](../../../src/adapters/obsidian/relation-graph.ts#L198) · [`template`](../../../src/adapters/obsidian/relation-graph.ts#L209) · [`check`](../../../src/adapters/obsidian/relation-graph.ts#L215) · [`update`](../../../src/adapters/obsidian/relation-graph.ts#L233) · [`commit`](../../../src/adapters/obsidian/relation-graph.ts#L241)

## 类型与签名

```ts
import { App, TFile } from "obsidian";
import { type Edge } from "../../legacy/paradigm";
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
    links: import("../../legacy/paradigm").Route[];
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
        links: import("../../legacy/paradigm").Route[];
    }>;
    template(kind: Kind): Promise<string>;
    check(raw: string): Promise<TFile>;
    update(raw: string, next: string): Promise<void>;
    commit(g: Graph, e: Edge, add: boolean, create?: Draft): Promise<void>;
}
```
