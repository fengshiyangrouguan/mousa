# 内部 API · 从调用端查到定义

[回首页](../../README.md) · [从 onload 开始](Main.md) · [运行最小实验](Lab.md)

新形态系统先读 [P1 · 语法特征注册与本地化](Schema.md)。接着读 [P2 · 从代码块到动态表格](Persistence.md)，跟踪 `onload()` 注册的显示入口，再用 [P3 · 从点击到写入](EntryEditor.md) 理解同一个组件怎样参与录入。[P3.5 · 展示与渲染](Rendering.md) 介绍形态表及悬浮卡片的职责边界。[P4 · 结构化查询](StructuredIndex.md) 解释格位身份、拼写证据和上下文筛选。下方旧表调用路线仍负责日常录入与检索。

按调用路线排列，而不是按字母排序。左侧打开模块说明和签名，右侧列出搜索入口。签名来自当前工作区的 TypeScript 声明，编辑器桥的返回类型按消费端归纳。每页的源码行号只用于这次快照；改动后以符号名定位。`declare` 表示描述已有实现，并非要把声明再粘贴进源码。`private` 字段只用于理解内部状态。

## [01 · 先读 `Mousa.onload()`，不要从第一行开始](Main.md)

| 模块与职责 | 关键符号 |
|---|---|
| [main.ts](api/main.md) · 宿主入口与命令路由 | `Mousa` |

## [02 · 一段文本如何变成可写的操作上下文](Context.md)

| 模块与职责 | 关键符号 |
|---|---|
| [core.ts](api/core.md) · 切句、词次与词条解析 | `greek`、`simple`、`strip`、`cut`、`Word`、`tokens`、`Entry`、`parseEntry`、`sentences`、`excerpt` |
| [interaction.ts](api/interaction.md) · 把视图操作变成可定位的选择 | `Point`、`PickRange`、`Row`、`markers`、`colors`、`highlightData`、`wordData`、`waves`、`locate`、`selectedWord`、`pickWord`、`selectionFromDOM` |

## [03 · 从 Markdown 表格到 `Index.resolveWord()`](Index.md)

| 模块与职责 | 关键符号 |
|---|---|
| [morphology/normalization.ts](api/normalization.md) · 比较键与原文的边界 | `norm`、`formKey` |
| [morphology/pattern-parser.ts](api/pattern-parser.md) · 从单元格提取描述 | `Pattern`、`patterns` |
| [morphology/pattern-compiler.ts](api/pattern-compiler.md) · 将描述展开为可索引变体 | `Variant`、`compile` |
| [morphology/context-resolver.ts](api/context-resolver.md) · 宿主额外重音的候选恢复 | `hostForm` |
| [morphology/form-index.ts](api/form-index.md) · 候选、人工选择与唯一解析 | `Hit`、`Index` |

## [04 · 拆开 `wordAt`：从一次选词到三处写入](Write.md)

| 模块与职责 | 关键符号 |
|---|---|
| [word-card.ts](api/word-card.md) · 义项与格位表单 | `saveSense`、`gridDraft`、`morphologyGrid`、`cardFields` |
| [word-records.ts](api/word-records.md) · 人工绑定与学习事件的定位 | `records`、`WordRecord`、`sameOccurrence` |
| [origins.ts](api/origins.md) · 首见的五元组 | `Origin`、`encodeOrigin`、`parseOrigin`、`sourceLine` |
| [supplements.ts](api/supplements.md) · 补充表与宽松检索 | `usage`、`supplement`、`searchKey` |

## [05 · 一个词如何同时出现在两种视图](Views.md)

| 模块与职责 | 关键符号 |
|---|---|
| [reading-renderer.ts](api/reading-renderer.md) · 渲染计划和 DOM 落地 | `projection`、`plan`、`renderBlock` |
| [editor-bridge.ts](api/editor-bridge.md) · 把计划接入 CodeMirror | `editorBridge` |
| [reader-hover.ts](api/reader-hover.md) · 悬浮延迟与退出 | `ReaderHover` |
| [reader-frame-geometry.ts](api/reader-frame-geometry.md) · 跨窗口坐标 | `overlayAnchorFor`、`overlayDocumentFor`、`readerRectInDocument`、`frameBelongsToDocument` |
| [selection-position.ts](api/selection-position.md) · 选区工具栏位置 | `PillOffset`、`positionSelectionPill`、`positionBrowserSelectionPill` |
| [coverage.ts](api/coverage.md) · 视图级的高亮开关 | `mountCoverage` |
| [form-table.ts](api/form-table.md) · 双数显示 | `showDual`、`markDual` |
| [义项读取](../../src/adapters/markdown/senses.ts) · [旧词条规则](../../src/legacy/lexicon-policy.ts) | `senses`、`collectOnly`、`hasNominalFields` |

## [06 · 为什么屏幕已经亮了，课末表还没变？](Refresh.md)

| 模块与职责 | 关键符号 |
|---|---|
| [lesson.ts](api/lesson.md) · 反向来源与本课汇总 | `Doc`、`Span`、`key`、`target`、`lessonFormKey`、`declaredForm`、`occurrenceSense`、`isLessonWord`、`lessonForms`、`Relations`、`start`、`heading`、`page`、`meaning`、`summarize` |
| [source-index.ts](api/source-index.md) · 按块修复地址 | `SourceIndex` |

## [07 · 从词条上的一个父节点追到关系表](Graph.md)

| 模块与职责 | 关键符号 |
|---|---|
| [paradigm.ts](api/paradigm.md) · 关系表行、直接边与继承 | `stems`、`systems`、`roots`、`Edge`、`rows`、`same`、`editEdge`、`setEdge`、`Route`、`routes`、`parents`、`stripIndexes` |
| [relation-graph.ts](api/relation-graph.md) · 关系合法性与 Vault 提交 | `dirs`、`Kind`、`kindOf`、`Item`、`describe`、`Slot`、`slots`、`connect`、`graph`、`Graph`、`Draft`、`draft`、`GraphStore` |
| [parent-picker.ts](api/parent-picker.md) · 延迟提交父节点 | `Parent`、`parentPicker` |
| [relation-bar.ts](api/relation-bar.md) · 关系栏的绘制与失效 | `paint`、`place`、`mountRelations`、`cleanLegacy` |
