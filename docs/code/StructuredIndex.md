# P4 · 从一个拼写查到多个形态坐标

[API 首页](API.md) · [旧课文索引](Index.md) · [可运行的例子](../../tests/unit/form-index.test.ts)

当前从测试而非 `main.ts` 进入。旧课文调用的是 `legacy/core.ts` 转出的 `Index`，其分析身份仍是标签。新路径以已经恢复好的 `Lexeme[]` 为输入，不读文件，不注册 Obsidian 事件，也不能替用户保存词次选择。接入课文时应在词典变化后重建快照，而不是每次悬浮都编译整本词典。

## 为什么需要两张表

打开 [FormIndex 构造器](../../src/domain/morphology/form-index.ts)。外层循环只访问词条实际拥有的空间，内层只访问已经填写的 `space.cells`。例如录入 `καλός` 作为形容词词头并不会自动建立阳性主格。反过来，开放模板如果在初始化时已经写入原型，索引也会像对待其他格位一样读到它，不需要按词性判断。

`facts` 回答「我学过哪些格位」。每个 `FormFact` 以词条 ID、空间 ID、命名坐标定位，`referenceKey` 复用空间的 `coordinateKey` 对轴名排序。因此换一种显示语言、调整表格列序甚至改变 YAML 键序都不会改变身份。持久化引用时只取 `FormReference` 的这三个字段，不要把整个 `fact` 或内部字符串键写进笔记。

`exact` 回答「看到这个拼写时，可以查到哪些格位」。同一格内的 `ἐστί(ν)*` 可以从几种拼写查到同一个事实；反过来，三个不同格位写了 `καλόν` 就得到三个候选。构造器的 `groups` 必须留在单个格位的循环内：若移到词条外面，便可能误把同形多解合并。每个 `FormHit` 的 `variants` 保留导致本次命中的分支和推导步骤，`fact.cell.pattern` 则始终是原始表达式。

## 选择查询入口

```ts
const index = new GreekFormIndex(entries);
const hits = index.lookup("καλὸν");
const readings = index.analyze("καλόν", { gender: "neuter" });
const possible = readings.filter(r => r.features.compatible);
const learned = index.query({ case: "accusative", number: "singular" });
```

`lookup` 查规范化后的拼写，不作近似猜测。`analyze` 只对这些命中逐个应用上下文，返回全部结果以便解释为何排除其中某项。`query` 不限定拼写，遍历事实表，用已知属性和坐标严格筛选；适合做词典查询，不适合对课文每个词调用。`get(ref)` 用稳定引用回查一个事实，找不到时返回 `undefined`，不应退回到同词条第一个候选。

[effectiveFeatures](../../src/domain/morphology/effective-features.ts) 先复制固有属性，再加入坐标，最后才检查上下文。通性名词的性是两个值；本次要求阴性时结果只剩阴性，词条仍保留两个值。要求中性则产生 `conflicts`，记录冲突来源和双方取值。如果词条没有性，`unknown` 记录缺证，此时也不满足严格筛选，但这并不是矛盾。调用者负责提供机器 ID；这里没有自动从冠词推断条件的句法程序。

## 哪些规则属于古希腊语

[GreekFormIndex](../../src/languages/ancient-greek/structured-index.ts) 给通用索引提供比较键和严格编译入口。编辑器和索引共用 [compileGreek](../../src/languages/ancient-greek/input.ts)，任一无效分支会抛错，调用端需要报告问题而非静默使用残缺快照。旧表解析仍可跳过不合法的分支。可选片段的组合由 [expandSegments](../../src/domain/morphology/expand.ts) 完成；希腊字母校验、星号与失重音仍属于语言实现。

阅读时需要额外线索才用 `candidates(surface, next, context)`。`spelling` 表示已录表达式支持该拼写，`contrast` 表示后附词重音对立提示，`host` 表示右邻提供了回退附加重音的证据。右邻必须由调用端保证不跨标点。`τις` 与 `τίς` 的对立不能凭返回顺序自动裁决，任何来源也都不代表用户已经确认。这些结果不增加已学格位，更不自动生成首见事件。
