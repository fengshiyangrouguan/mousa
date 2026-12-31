# 02 · 一段文本如何变成可写的操作上下文

[上一章](Main.md) · [core 签名](api/core.md) · [interaction 签名](api/interaction.md) · [下一章](Index.md)

## 第一步：找到创建地址的代码

在 [main.ts](../../src/main.ts) 搜索 `lines.map`，会看到两个入口都给确认后的每行追加 ` ^lx-` 与 `uid()`，再用空行连接。`importer(): void` 打开导入框，最终在 `courses` 下 `vault.create`；`convert(v: MarkdownView): Promise<void>` 保留当前文件，预览、备份并替换正文。后一条路径先排除已含生成区或句块的文件，所以它不是增量扫描。`page(unit,body,date)` 只负责生成字符串骨架，`summarize` 填充汇总，持久化由调用方负责。

`cut(raw)` 与 `sentences(raw)` 虽然都涉及句子，返回类型却说明了两者在不同阶段工作。前者接收原稿，清理标记，识别句读，得到可人工校订的 `string[]`。后者不再做语言切分，只找带合法块标记的行，得到 `{line,id,offset}[]`。`line` 没有尾部块标记，`offset` 却是该行在完整 Markdown 字符串中的起点。不要在已转换正文上再次调用 `cut()` 来恢复 ID：它恰好会移除块标记。

工作区的 `convert` 为阅读模式增加了第二条写入路径。打开预览时保存 `file/path/raw/preview`；确认时 `check()` 复核身份与模式，再写备份。若是阅读视图，进入 `vault.process` 后还要比较 `current === raw`；若是编辑视图，用 `replaceRange` 覆盖原快照范围并 `save()`。如果只看 `onload` 新增的命令回调，而没有跟到这个分支，就很容易又从隐藏的旧编辑器读原文。此处是未发布差异，不要误认为正式版已经有这条路径。

## 第二步：手算四种坐标

打开 [core.ts](../../src/legacy/core.ts) 的 `tokens()` 和 [reading-renderer.ts](../../src/ui/reading/reading-renderer.ts) 的 `projection()`。给定一行 `ὁ [[ἀγρός|ἀγρῷ]]`，显示出来是 `ὁ ἀγρῷ`。第二个词的 `ordinal` 为 2；`Word.start` 指向第一个 `[`，不是别名的首字母。`plan()` 为它计算 `raw` 指向别名首字母，`start` 则是可见文本中这个字母的位置。下面的代码可以在[实验环境](Lab.md)里重做：

```ts
const line = 'ὁ [[ἀγρός|ἀγρῷ]]';
const w = tokens(line)[1];
const map = projection(line);
// 源码范围包含双链外壳；可见坐标 2 对应竖线后的第一个字母。
console.assert(line.slice(w.start, w.end) === '[[ἀγρός|ἀγρῷ]]');
console.assert(map.positions[2] === line.indexOf('|') + 1);
console.assert(map.text.slice(2) === w.form);
```

| 值 | 单位与原点 | 典型用途 |
|---|---|---|
| `row.offset`、`ctx.a/z` | 整份源码中的 UTF-16 偏移，从 0 开始 | 编辑器选区、跨句截取 |
| `word.start/end`、`point.at` | 当前句块的源码偏移 | 词次相交、手动消歧 |
| `span.from/to` | 当前块的可见文本偏移，左闭右开 | 波浪线与反向查询 |
| `word.ordinal` | 当前行从 1 开始的希腊语词序 | 隐藏记录中识别某次出现 |

不要用 `formKey` 之后的字符串长度计算原始偏移。预组字符与分解附标比较时可以相等，长度却不必相同。`tokens()` 还会在相邻词之间只含指定空白时给前一个词补 `next`，这一信息稍后参与后附词推导。调整分词规则会影响历史词序，并非单纯改变界面。

## 第三步：看两条输入路径在哪里汇合

```text
编辑命令  word(v) → context(v) ───────────────────┐
悬浮操作  runTool(intent, 'word') → intentContext ├─→ wordAt(ctx, edit)
                       ↑                         │
      Intent = {pick: PickRange, editor?} ────────┘
```

`context(v)` 同步读取 `v.editor.getValue()` 和光标起止位置，用 `posToOffset()` 转成源码偏移，再找选区起点所在行。光标没有选区时 `a === z` 是合法的。`row` 可以为空，比如光标在标题。`scan()` 需要全部 `rows`，而 `wordAt()` 需要单个 `row`，所以在具体动作中再验证。返回值比 `TaskContext` 多了 `ed` 和 `rows`，TypeScript 的结构类型允许较丰富对象传给只要求部分字段的函数。

`intentContext(intent)` 面对的是更早采集的悬浮或选区。`PickRange` 的 `first`、`last` 各有 `id`、采集时完整的 `line` 和行内 `at`。`locate(raw,pick)` 在新快照中重新找块，端点必须各自唯一、文本相同且不越界，并要求 `z > a`。如果句子改过，就抛错要求重选。它不尝试把用户的写入平移到看起来相近的词上。`selectedWord` 用区间相交判断是否恰好一个词，不是按空格数判断；跨块不返回单词。

```ts
// main.ts 内部类型。调用方知道文本从哪来，业务逻辑只依赖下面的能力。
type TaskContext = {
  raw: string; f: TFile; a: number; z: number; row?: Row; unit: string;
  check: () => void | Promise<void>;
  addEvent: (event: string) => void | Promise<void>;
};
```

最值得学的是最后两个字段。它们是捕获原文件和原快照的闭包。编辑模式可以立即 `replaceRange`，阅读模式需要等待磁盘上的 `process`；业务层统一 `await check()` 和 `await addEvent(...)`。如果从 `wordAt` 直接改成 `app.workspace.getActiveViewOfType(...)` 取当前文档，用户在弹窗期间切换标签就可能改错文件。`check()` 也不是永久加锁：只要中间还有 `await`，写入前就要再次确认相应快照。

## 第四步：沿例句分支检查坐标有没有用反

`runTool` 对 `extract`、`related` 分别调用 `extractAt()`、`relatedAt()`，编辑器命令对应 `extract(v)` 和 `related(v)`。`excerpt(raw,start,end)` 先对每个句块求交集，然后把源码范围转换成可见范围，返回 `{id,text,from,to}[]`。完整包住的旧链接可保留原壳，截到半个链接时只留可见文本。零选区的整句摘录由 `extractAt` 先扩展范围，而不是 `excerpt` 自动把任何零宽区间变成一句。

`extractAt` 把结果写成一份例句，起点显示为 `from + 1`，终点显示为 `to`。`Relations` 再解析时只对起点减一。`relatedAt` 用同一类范围查询重叠。若修改后恰好漏掉首字符或误选紧挨的下一句，先对照这两个方向，而不是立即改正则。`evidence(v)` 则完全是另一条路径：它以语法文档为输入，维护 `lexis:evidence` 受管块，不应更改原课文。

**改动练习。** 如果准备实现新增段落初始化，将发现候选段落的代码置于粗切与正式句块解析之间，返回计划而不是直接替换文件。不要让 `sentences` 每次读取时发明随机 ID。否则两次 `locate()` 即使读取同一份文件，也不能证明它们指向同一句。
