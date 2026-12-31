# `paradigm.ts` · 关系表行、直接边与继承

[API 索引](../API.md) · [调用链导读](../Graph.md) · [打开源码](../../../src/legacy/paradigm.ts)

`rows` 保留文本行位置，`same` 比较边身份。`editEdge` 和 `setEdge` 返回文本；`routes` 从有效边推导路径，`parents` 仅供范式和特征摘要。

不要将 `via` 对应的继承结果作为新直接边自动保存。`stripIndexes` 是旧版索引迁移工具，先确认当前关系表足以重建旧段落再考虑清除。

## 定位实现

[`stems`](../../../src/legacy/paradigm.ts#L3) · [`systems`](../../../src/legacy/paradigm.ts#L6) · [`roots`](../../../src/legacy/paradigm.ts#L15) · [`Edge`](../../../src/legacy/paradigm.ts#L17) · [`rows`](../../../src/legacy/paradigm.ts#L19) · [`same`](../../../src/legacy/paradigm.ts#L36) · [`editEdge`](../../../src/legacy/paradigm.ts#L42) · [`setEdge`](../../../src/legacy/paradigm.ts#L78) · [`Route`](../../../src/legacy/paradigm.ts#L99) · [`routes`](../../../src/legacy/paradigm.ts#L105) · [`parents`](../../../src/legacy/paradigm.ts#L152) · [`stripIndexes`](../../../src/legacy/paradigm.ts#L162)

## 类型与签名

```ts
export declare const stems = "03 Morphology/Stems/", paradigms = "03 Morphology/Paradigms/Verbs/", relations = "06 Relations/构词关系.md";
export declare const systems: string[];
export declare const roots = "03 Morphology/Roots/", features = "03 Morphology/Features/";
export type Edge = {
    from: string;
    to: string;
    type: string;
    system: string;
};
export declare function rows(raw: string): {
    line: string;
    from: string;
    to: string;
    type: string;
    system: string;
}[];
export declare const same: (a: Edge, b: Edge) => boolean;
export declare function editEdge(raw: string, edge: Edge, add: boolean): string;
export declare function setEdge(raw: string, name: string, system: string, dest: string): string;
export type Route = {
    edge: Edge;
    via?: string;
    conflict?: boolean;
    redundant?: boolean;
};
export declare function routes(edges: Edge[]): Route[];
export declare function parents(raw: string, name: string): {
    to: string;
    type: string;
    system: string;
    from: string;
}[];
export declare function stripIndexes(raw: string, name: string, table: string): string;
```
