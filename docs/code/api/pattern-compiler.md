# `morphology/pattern-compiler.ts` · 将描述展开为可索引变体

[API 索引](../API.md) · [调用链导读](../Index.md) · [打开源码](../../../src/languages/ancient-greek/pattern-compiler.ts)

`compile` 消费 `patterns` 的结果。调用方应逐个读取变体，把它们归入词条格位。可选部分改变实际可匹配的拼写，星号允许后附形式，原 `pattern` 则供课末表回显。

检查 `ἐστί(ν)*` 时既要测试带 ν 与不带 ν，也要验证回查声明仍含括号和星号。这里不检查右邻，也没有权力确定某次出现属于哪个词条。

## 定位实现

[`Variant`](../../../src/languages/ancient-greek/pattern-compiler.ts#L4) · [`compile`](../../../src/languages/ancient-greek/pattern-compiler.ts#L10)

## 类型与签名

```ts
export type Variant = {
    pattern: string;
    surface: string;
    enclitic: boolean;
    steps: string[];
};
export declare function compile(cell: string): Generator<Variant>;
```
