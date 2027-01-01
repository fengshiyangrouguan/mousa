# 03 · 从 Markdown 表格到 `Index.resolveWord()`

[上一章](Context.md) · [core](api/core.md) · [Index 签名](api/form-index.md) · [下一章](Write.md)

## 从调用者倒着读

在 `main.ts` 搜索 `async wordAt`。代码为一个 `Word` 取三份不同的结果：`idx.matches(w,row.id)` 供界面列候选；`idx.candidates(w.form)` 供查找拼写近似的词条；`idx.resolveWord(w,row.id)` 决定现在有没有唯一去向。看起来像重复查询，实际对应三个不同的问题。现在从这里跳到 [core.ts](../../src/legacy/core.ts)，会发现 `Index` 只是转导出，实现要沿 `export { Index }` 进入 [form-index.ts](../../src/languages/ancient-greek/form-index.ts)。

结构化文档首先由 [readingIndex](../../src/application/reading-index.ts) 恢复，只有旧格式才走下文的表头推断。参见 [P7 读取边界](Retirement.md)。

## `parseLegacyEntry` 负责解释文档，不负责看句子

`Mousa.index()` 遍历词条文件，传入 basename、完整 Markdown 和另行解析好的元数据。`parseLegacyEntry(name,raw,meta): Entry | null` 跳过结构示例；`null` 代表这篇文档不进入索引，不是一个待确认的空词条。`Entry.name` 是文件身份，未必等于 YAML 的 `lemma`。旧词头、占位文件和同形词都使这个区别有意义。

解析器扫描标题、表头和数据行，局部函数 `add(value,label)` 将一格内容交给 `compile`。假设某表只有第三人称单数一格 `ἐστί(ν)*`，最终的数据结构可近似画成下面这样。这里为方便阅读展示原写法，Map 的外层键实际是 `formKey(surface)`。

```text
Entry.forms: Map<比较键, Map<分析标签, Variant[]>>
  ἐστί ─┐
  ἐστίν ├─ 每个键各有自己的「第三人称 · 单数」桶
  ἐστι  │    └─ {pattern, surface, enclitic, steps}
  ἐστιν ┘
Entry.formOrder: Map<声明比较键, 首次声明次序>
  ἐστί(ν)* → 一次声明的次序
```

一个表层写法可能落入多个格位，所以第二层是 Map 而不是一个字符串。同一格位又可能有多条推导证据，因此叶子是数组。`formOrder` 按声明而不是按每次展开排列，词典形获得优先序。补充表晚于正式格位处理，最后再补未被表格覆盖的词头。`occurrences` 和 `senseUnits` 分别来自定位记录和首见记录，不是形态表的一部分。

## 编译器为什么是两个生成器

[patterns(cell)](api/pattern-parser.md) 先产生 `Pattern`，只分析分支和可选组；[compile(cell)](api/pattern-compiler.md) 再枚举每个分支的可见写法。两者返回迭代器，不能把 `patterns(text)` 本身当布尔校验：即便没有任何合法分支，迭代器对象仍然为真。`wordAt` 检查的是展开后的有效分支数量，并在单次录入框额外拒绝并列分隔符。手写表格支持 `/`，不代表每个输入框都支持同样的语法。

编译期间 `pattern` 保留声明，`surface` 是某个展开结果，`steps` 记录发生过的变换，`enclitic` 表示分支有后附标记。对于括号，每一步从原候选生成有、无该组的结果，最多六组的限制控制组合数量。星号分支只在满足重音条件时追加失重音的结果。要增加一种表达式，先确定它改变的是声明解析、展开还是邻词条件；只有最后一种需要知道句子。

## 三种看似相似的字符串处理

- [norm 与 formKey](api/normalization.md)：前者去边缘空白并用 NFC，后者生成匹配键，处理大小写、词尾 sigma 和锐钝音。前者适合保留拼写，后者用于比较而非展示。
- `form-index.ts` 内部的 `loose`：忽略附标等差异，用于 `candidates` 的排序。[searchKey](../../src/languages/ancient-greek/search-key.ts) 还服务用户输入的转写过滤。二者都不应代替精确键。
- [hostForm(form)](api/context-resolver.md)：只计算带额外末音节锐音的可能回退键。它不检查邻词，也不直接认定存在语法关系。是否纳入候选由 `Index.matches` 决定。

## `Index` 的三张表和五个查询入口

`new Index(entries)` 构造 `exact`、`byBlock` 与 `contrasts`。`exact` 把各词条的匹配键汇集为 `Hit[]`。`byBlock` 先缩小需要查询的人工定位范围，私有 `picks(form,id,ordinal)` 再核对句块、词序和形式。`contrasts` 只对相关后附重音对立补入 `candidateOnly` 候选，不能把近似搜索的所有结果塞进这里。

| 方法 | 返回什么 | 调用者必须注意 |
|---|---|---|
| `get(s)` | `Hit[]`，无结果为空数组 | 仅查精确比较键，不看句内选择 |
| `candidates(s)` | 按相似度排列的名称数组 | 名称不是可自动绑定的 `Hit` |
| `matches(word,id?)` | 含邻接证据和受限候选的 `Hit[]` | `candidateOnly` 表示不能单凭这一项自动认定 |
| `resolveWord(word,id?)` | `{entry,label}` 或 `undefined` | 先取人工定位；多条相冲突的定位不任取一条 |
| `resolve(form,id?,ordinal?)` | 与上一项相同 | 只是方便包装，不带 `next`，不能代替有右邻的查询 |

`matches` 先收精确与对立候选，若有 `word.next` 才尝试 `hostForm`。它核对后一个词是否被人工指定、是否仍有词条歧义、剩余变体是否全是后附形式，然后才把宿主的候选补回来。`κλῆρός ἐστιν` 和 `κλῆρός, ἐστιν` 不能想当然地走相同分支，第二个例子的逗号已使 `tokens` 不设置 `next`。

最容易写错的是 `resolveWord` 的返回值。人工选择可能带具体标签；自动解析即使只有一个词条，也可以返回 `label: ""`。这表示确定的是词条，**不是分析已经被人工指定**。需要展示候选标签时，取 `matches` 并限制在已锁定的词条；需要生成课末行时，使用 `declaredForm`。不要把空字符串直接渲染成「没找到词条」。

## 维护练习：给词形表达式增加一种分隔符

先在生成器级别测试 `patterns` 的分支数；再验证 `compile` 让每条分支保留自己的 `pattern`；最后搜 `main.ts` 中录入框拒绝的分隔符集合。否则你会出现一种微妙错误：表格能拆两项，编辑框却误把两项当作一次学习。另做反例测试，确保 `τις / τίς` 这种跨词条冲突不能仅凭顺序变成自动命中。可运行的最小查询见[实验一](Lab.md)。
