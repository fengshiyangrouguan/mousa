# 04 · 拆开 `wordAt`：从一次选词到三处写入

[上一章](Index.md) · [main.ts](../../src/main.ts) · [表单与义项 API](api/word-card.md) · [下一章](Views.md)

读写边界：[旧词条读取](../../src/adapters/markdown/legacy-entry.ts) · [字段、词次和格位写入](../../src/adapters/markdown/legacy-writer.ts) · [弹窗](../../src/ui/components/box.ts)。

## 先画出时间线，再读局部变量

`Mousa.wordAt(ctx,edit=false)` 是主类中最值得拆读的方法之一。它没有返回一个代表最终词条的对象，而是在一次调用中构造一组互相引用的闭包。搜索下面五个符号作为路标。最后一行 `await change(); b.open()` 发生在用户点击保存**之前**，虽然文本顺序上它位于保存函数的后面。

```text
word(v) 或 runTool(intent, …)
  → wordAt：定位 w，取 Index、hits、current，决定是否直接提示
  → 构造 Box 与控件，定义 updateDescription、change、save.onclick
  → await change()，b.open()，本次 wordAt 返回
      ├─ 搜索、换词条、换词性 → change → 读取文件或模板 → 重建面板
      ├─ 选择格位、改填入形式 → updateDescription → 重算可见项及分析
      └─ 点击保存 → 校验 → 构造新字符串 → 写词条 → 写课文事件 → 写关系
```

第一道检查用 `row.offset` 将文档偏移还原为行内位置，要求相交的希腊语词次恰好为一个。随后区分已知词条、候选和拼写建议。`edit=false` 且只有一个明确词条和一个有效分析时，可以只弹 Notice 就返回。若调试时发现表单断点根本没命中，请使用 `edit-form` 命令触发强制编辑，而不是先删掉这条提前返回。

## 读窗口：哪些值是一开始确定的，哪些值会变化

`w.form` 始终是课文原词，`lemma.value` 是新词的词典形，`dictionary` 是当前已有词条的词典形，`written.value` 是打算填进格位的声明。四者不能共用一个状态。以 `ἀγρὸς` 为例，课文记录仍需保留钝音，格位可以写成 `ἀγρός`。如果把原词也重写，位置校验、历史显示和来源说明会悄悄发生变化。

`change()` 用 `existing.selectedIndex` 区分未决定、创建和已有目标。搜索时会清除当前选择，防止筛选后误把列表中第一项保存为目标。切换时 `++seq` 产生本轮编号，`ready=false` 阻止旧表单提交。若先点 A 随即点 B，而 A 的文件后读完，`if (seq !== id) return` 使 A 不再覆盖 B。新词先查 `90 Templates/<词性>模板.md`，缺失再取通用模板；已有目标读取其完整文件。`original` 是这一轮的基线，不能边编辑边将它改成新文本。

| 局部状态 | 选择条件与职责 |
|---|---|
| `new` | 新词，显示 lemma、确认状态和词性；尚未写文件 |
| `choose` | 当前目标有多个有效分析，需保留本次消歧的入口 |
| `known` | 已有充分的匹配证据且不是强制编辑；不用重复创建格位 |
| `add` | 给已有词条补充形式或进入编辑路径；不意味着一定要写补充表 |

`updateDescription()` 同时读取 `selectedCells()` 和 `knownLabels`，把新勾选的格位与旧格位合并成当前分析候选。多选表示这个写法可以占多个格位，不能把多选全部当作本句的人工断言。`show(control,visible)` 同时设置行的 `hidden` 和控件的 `disabled`，保存分支会检查 `disabled`。仅用 CSS 隐藏控件可能把上一轮值写回。

## 表单模块不是持久化模块

[cardFields(root,form)](api/word-card.md) 返回 `{panel,load,apply}`。`load(name,kind,raw,meta,bound,explicit)` 把当前词条值与词次选择装入控件，`explicit` 是原文链接指定的义项，`bound` 是已有词次选择。`apply(raw,source,field)` 接受调用方传入的属性写入函数，返回 `{raw,id}`，没有访问 Vault。`hasNominalFields(kind)` 被表单和悬浮层共同使用。要调整某个词性显示的整词属性，除了这个判断，还要核对模板与 `lesson.ts` 的列选择，它们不是同一个开关。

`senses(raw)` 的 `from` 和 `length` 用于原位替换，不能把 `length` 当成终点。`saveSense` 允许新增时复用空白义项；已存在义项没有改动时原样返回，目标已消失、与另一义项完全重复或要无意清空非空义项时拒绝保存。新义项或首次填入空义项时才交给 [sourceLine](api/origins.md) 记录首见，选择旧义项并不会更新它的生日。

`gridDraft(raw,kind)` 可以在内存补一张空表。`morphologyGrid(root,raw,form,changed)` 返回的是**读取当前已选按钮的函数**，不是初始数组。每个按钮的 `dataset.slot` 形如 `行号:列号`，列号按带左右竖线的原字符串 `split('|')` 计算。`record(gridSource,form,slots)` 必须基于构建网格的同一份快照写所有单元格，且拒绝覆盖非空格位。写完再清理空的补充行，否则行号会提前偏移。

## 点击保存：把条件和实际副作用分开看

1. 回调先 `await check()`、检查 `ready`，重新查其他词条是否已人工占用了这个词次，随后再次核对课文。`safe(name)` 不是重名校验的替代。对已有词条来说，稍后 `process()` 内还要比较 `s === original`。
2. 勾选格位时 `record` 产生新词条字符串。无格位、与词典形不同且满足收录条件时走 [supplement](api/supplements.md)。`note === null` 表示只清理无说明的行；空字符串表示明确收录但说明为空；`usage` 返回 `undefined` 才是没有这一行。若写成 `if (!usage(...))`，就把两种状态混在了一起。
3. `firstLemma` 解决先学 `οὐκ`、后在首课主动绑定 `οὐ` 的情况。代码检查是旧目标、与词头相同、没选格位、存在本课首见的词头命中，且本课尚无对应声明事件。`changedForm` 先于义项写入计算，避免仅改翻译也制造学习记录。
4. `changedEdges(name)` 返回候选关系表字符串，有变化时先 `GraphStore.check`。`fields.apply` 返回更新后的词条与义项编号。文件内的 `remember()` 按 `[id,ordinal]` 前缀替换或追加 `mousa:word`，只有需要新建或更新指定时才调用。它与 `cardFields` 内保存草稿的同名局部函数并不是一回事。
5. 已有目标用 `vault.process` 做快照比较，新目标补齐属性后用 `vault.create`。之后再次 `check()`，按 `changedForm` 决定是否调用 `addEvent`。选中多个格位会生成多条 `lexis:form`，但合并成一次追加；无格位使用 `collectOnly`。最后调用 `GraphStore.update()`，不是 `commit()`。

这不是跨文件事务。比如词条创建成功后，关系表在另一窗口发生变化，插件会提示词条已保存而父节点需重选。修复故障时先看词条、课文事件和构词表哪一处已经落地；不能从「最后一步报错」推出「前面全部没写」。若准备重构，可先提取一个只接收快照和选择、返回三个目标差异的纯函数，再保留一个薄的异步提交器；当前并没有这样的独立类。

## 逆向读：管理关联与其他写入口

`manageWord(intent)` 用 [records 和 sameOccurrence](api/word-records.md) 分别收集词条里的 `mousa:word` 和课文里的 `lexis:form`。局部 `patch(file,snapshot,rec,replacement)` 用 `rec.from/to` 对**记录所在文件**切片，非句内词形坐标。编辑当前课文走 `ed.replaceRange`，其他目标走 `vault.process`。取消人工绑定、删除学习事件、修改词典表格是三件独立的事。删除绑定后仍能自动识别并非失败。

`status(v)` 只管确认状态。`lemma(v)` 则先校验重名及磁盘变化，可能调用 `fileManager.renameFile`，尝试保存确实在旧记录中出现的旧词头，最后修补明确指向旧词头的 Wiki 链接，跳过模板并避开代码片段。它不是课文文件改名时的 `SourceIndex.repair`。`table(v)` 校验时态语气、拒绝重复标题，再用 `verbTable` 和 `append` 填入编辑器；不调用形态生成器来填答案。

**修改练习。** 计划取消补充表时，至少一起检查 `record` 的清理、`wordAt` 的新增与说明、`lemma` 的旧词头保留、`showPopover` 的 `usage`、`parseEntry` 的读取和 `declaredForm` 的回查。只删掉输入框会留下还能写旧格式的其他路径。
