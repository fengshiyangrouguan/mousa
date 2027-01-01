# P4 · 从一个拼写查到多个形态坐标

[API 首页](API.md) · [旧课文索引](Index.md) · [可运行的例子](../../tests/unit/form-index.test.ts)

从 `main.ts` 的 `index()` 或 `relations()` 进入，两条路径都使用 [readingIndex](../../src/application/reading-index.ts)。如果想先理解算法，可以从单元测试开始。下面先讲不读文件的领域索引，再讲如何在真实插件的阅读流程中组合它。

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

## 从 main.ts 追踪一次课文扫描

在 [main.ts](../../src/main.ts) 搜索 `documents()`。它负责从 Vault 读取词条原文和属性。主动选词沿 `index()` 建立快照，后台刷新沿 `relations()` 进入 [Relations](../../src/legacy/lesson.ts)；两者都调用 `readingIndex(docs)`，不是共享一个永远不更新的全局缓存。阅读和编辑视图则复用 `loadReading()` 最近一次成功发布的快照。这样鼠标移动时不必重新解析全库，保存时仍能检查文件是否已经改变。

[restoreLexeme](../../src/adapters/markdown/structured-entry.ts) 与 `createLexeme` 的区别是，恢复不初始化原型，也不按今天的词性默认值重新选择空间。它校验属性，读取笔记实际保存的空间，并用 `^sense-01` 等块 ID 恢复义项。新建模板中的 `<br>` 是排版记号，空白义项不应显示成字面上的 `<br>`。

[readingIndex](../../src/application/reading-index.ts) 为每个新词条构建 `GreekFormIndex`，将已学格位及其拼写证据投影到过渡期的 `Entry`。`structured.facts` 保存可回查的事实，`structured.labels` 只缓存显示文本，`forms` 的内层键对新词条是 `referenceKey`，对旧词条仍是旧标签。这样同形异义的新旧词条会进入同一份 [Index](../../src/languages/ancient-greek/form-index.ts)，由它在合并后统一处理重音对立、右邻证据和人工选择。不是先分别决出唯一答案再任选一个。坏块及重复 ID 会进入 `issues`；其余条目仍可查询，但 `refresh()` 拒绝用不完整的快照覆盖旧汇总。

## 读课文时怎样确认一个格位

先用「新建结构化词条（实验）」录入形态，或在词条的形态表补写。回到课文，通过词汇工具栏编辑这个词。`wordAt()` 选择已有结构化词条时打开 [bindingFields](../../src/ui/reading/binding-fields.ts)，不再执行旧 Markdown 表格的填格逻辑。若没有任何命中，先回到词条补格；课文弹窗中的新建入口仍创建旧格式词条。此阶段适合在测试库验证，不需要手工迁移日常笔记。

例如 `καλόν` 已有中性主格和宾格两个候选。可以先只确认词条和义项，保留两种分析；也可以选中宾格，并勾选「本课首次学习这个格位」。另一处相同拼写不会因此被强行判作宾格。「本课首次学习这个义项」是另一项独立选择。已有首见的选项会被禁用，避免重复学习时覆盖最初来源。扫描本身只在缺少绑定时使用默认义项 01，不会写入批量确认记录。

[bindReading](../../src/adapters/markdown/reading-binding.ts) 只返回改好的词条原文，不负责写盘。`mousa:word` 的第四项保存稳定引用键，空串表示未指定坐标；第五项保存义项 ID。`mousa:first` 分别保存 `form` 或 `sense` 的首见。二者都以句块和词序定位，前者还要核对原拼写。提交时主类复核课文、目标文件、未保存编辑和最新内容，避免把过期表单写进已被修改的词条。在「管理关联」中，取消人工选择与撤销某条首见是两种不同操作，都不会删除形态表中的知识。

## 为什么高亮和汇总不会各算一次新词

[互动层的 wordData](../../src/ui/reading/interaction.ts) 和 [汇总的 vocabulary](../../src/legacy/lesson.ts) 都通过 `lessonReadings` 判断结构化候选是否属于本课。它先限制到已选格位，再检查格位来源及当前绑定义项的来源。一个格位的多个可选拼写都回到 `fact.cell.pattern`，汇总按原声明合并；表格顺序取决于模板轴和词典形，而不是 YAML 里先写了哪一格。`showPopover()` 同样使用这些候选的标签、词条固有属性和说明，卡片组件不重新解释形态块。

想动手修改时，先看[跨课与改名测试](../../tests/unit/reading-index.test.ts)，再到[插件集成测试](../../tests/integration/plugin.cjs)搜索「结构索引课」和「形容词消歧课」。前者检查拼写、首见和跨格式冲突；后者从实际表单点击一直检查到生成的课文、荧光标记和悬浮文字。
