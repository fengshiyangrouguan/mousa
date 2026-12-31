# 06 · 为什么屏幕已经亮了，课末表还没变？

[上一章：视图](Views.md) · [lesson.ts](../../src/legacy/lesson.ts) · [Relations API](api/lesson.md) · [下一章：构词图](Graph.md)

把断点放在 [main.ts](../../src/main.ts) 的 `loadReading()` 和 `refresh()`，然后保存一个词条。前者把新快照交给视图，后者尝试把新汇总写回课文。它们都调用 `relations()`，却不是前一个完成后再调用后一个。调试时要先知道你等的是哪一个结果。

## 先画出一次读取的边界

`Mousa.relations()` 把文件整理成 `Doc {name, raw, meta}`，按**例句、词条、语法**的次序传给 `new Relations(examples, lex, grammar)`。三个参数都是 `Doc[]`，写反了也能通过类型检查。构造器用词条创建 `Index`，再把例句的「原文位置」倒排成 `origins`。这个名字容易误导：它不是构词关系表，也不是存放所有首见记录的数据库。

以 `[[甲#^lx-123]] · 字符 3–5` 为例，`origins.get(key("甲"))` 下会多出一项 `{doc, span:{id:"lx-123", from:2, to:5}}`。`db.find("甲")` 查整篇；`db.find("甲", [{id:"lx-123",from:5,to:8}])` 不会因端点相接就命中。跨句例句即使命中两次也按例句名去重。没写字符范围时上界是 `Infinity`。若自己写过滤器，注意不传范围与传空数组的含义相反。

构造器返回时 `learned` 仍为空。阅读模式只能看到一个渲染片段，拿不到文末事件。于是 `loadReading()` 另读课文，按 **file.path** 存入 `lessonForms(raw, db.index)`，再比较 `dataVersion` 与卸载标志，只有当前版本能接管 `readingDB`、调用 `sections` 的绘制函数和 `refreshEditor`。若传入 basename 去查这张 Map，词条能认出来，旧词的新格位却可能不亮。反过来，`summarize` 收到的是整篇正文和 basename，可以自己计算事件，不依赖这个缓存。

## 跟踪一个旧词的新形式

假设词条不是本课首见，义项也不是本课首见。给它填了一个格位之后，为什么课文中的第二次出现也能亮？沿下面三个函数单步走，观察标识符如何从一个位置变成一组形式。

1. 私有生成器 `formEvents` 用 [records](api/word-records.md) 读 `lexis:form`，从块 ID 找出 `tokens(line)[ordinal - 1]`，再比较规范化拼写。词序已错或原词不符就跳过。随后从显式链接或 `resolveWord` 确定词条。到这里为止，记录只对一个位置有效。
2. `declaredForm(entry, word, id)` 在这一个词条里回查格位，优先选仍有效的人工标签，否则取首个可用格位。它取变体的 `pattern`，不是直接拿课文拼写。因此 `ἐστι` 与 `ἐστιν` 可以共同指向 `ἐστί(ν)*`。返回的 `labels` 排除了词头等占位标签，`order` 找不到时为 `Infinity`。`lessonFormKey` 再把词条名与规范化的声明形式组成同一个键。这里才发生了从单个位置到全课共享的转换。
3. `occurrenceSense` 依次读链接里的义项锚点、人工记录、默认 `01`。`isLessonWord` 对词条首见、当前义项首见、当前声明形式命中学习集合做逻辑或。改生词定义时先改这个函数，再分别验证视图与汇总传入的集合，别在 CSS 中复制业务条件。

`vocabulary` 将事件按形式和标签归并，再遍历正文。外层 Map 保留词条出现顺序，内部各形式按词典型和表格次序排列。`analyses` 来自当前词条，`fallback` 才使用历史事件或「仅收录」。所以表里分析错了，先看 `declaredForm.labels`；表里根本没有行，先看 `isLessonWord`。这两类错误的排查起点不同。

## 从字符串到磁盘，经过两道检查

`summarize(name, raw, db)` 只返回字符串。起止标记必须各出现一次、顺序正确，尾部必须存在第五或第六节个人笔记标题，否则原样返回。它用标记前的句块生成词表，用 `find` 生成重点例句；搜课文对语法的引用时跳过自动区，防止上一次生成的链接永远把自己留在表里。它还会将紧随结束标记的旧第六节标题迁到第五节。测试时既要比较第二次汇总是否不变，也要确认第一次确实生成了目标行，否则保护分支也能通过幂等测试。

`refresh()` 负责第二道检查。若正在运行，下一次请求只置 `again`，在 `finally` 中重新调度。发现新旧文本相同时跳过；若 `hasPendingEdits` 看见未保存输入也跳过。最后 `vault.process` 的回调再比较 `current === raw`，只在仍然是同一快照时写入。调试丢刷新时要观察重新调度、是否命中保护分支，以及最后一次保存事件，不能假设每次修改必有一次写入。

## 文件改名和段落改写是两种问题

有 `rebuildPending` 时，`refresh()` 先调用 `repairSources(report)`，然后才重新读 `Relations`。[SourceIndex](api/source-index.md) 用全库路径计数检查短名是否唯一，用 `add(path,raw)` 收集阅读文件的块 ID。复制一份带同样 ID 的课文会使该 ID 的值变成 `null`，不会任选一份。

`repair(raw, example)` 根据布尔参数分别看例句的原文位置或词条的首见例句。多块来源要落在同一份课文，无法安全判断时可能返回 `null`，调用方应跳过而非写入空串。词条里的 [mousa:first](api/origins.md) 则逐行恢复，不明确的单行保留原样。这里能恢复的是**文件地址**。如果在同一个句块前插入三个词，块 ID 仍然正确，旧的序号和字符范围却可能已经错了。要实现段落自愈，需要另一套位置迁移和冲突确认机制。
