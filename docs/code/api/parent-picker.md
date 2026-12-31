# `parent-picker.ts` · 延迟提交父节点

[API 索引](../API.md) · [调用链导读](../Graph.md) · [打开源码](../../../src/ui/relations/parent-picker.ts)

`parentPicker` 装入现有图和初始选择，返回一个接收最终词条名的函数。UI 改动先留在控件状态里，调用这个函数才得到待提交的关系表字符串。

真正的文件检查和写入发生在 `Mousa.wordAt` 的保存回调。排查取消操作时先确认调用方没有提前执行写入，再看选择框初始化是否重用了旧值。

## 定位实现

[`Parent`](../../../src/ui/relations/parent-picker.ts#L2) · [`parentPicker`](../../../src/ui/relations/parent-picker.ts#L3)

## 类型与签名

```ts
export type Parent = {
    name: string;
    system?: string;
};
export declare function parentPicker(panel: HTMLElement, raw: string, nodes: Parent[], name: string, kind: string): (entry: string) => string;
```
