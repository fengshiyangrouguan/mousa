# 形态模板编写指南：从一个格位反推定义

[开发索引](API.md) · [动手新增模板](AddTemplate.md) · [语言包教程](AddLanguage.md) · [发布说明](../Release-1.0.0.md)

假设读到 `ἀγροῖς`，希望把它记在 `ἀγρός` 的与格复数。这里有三个不同的问题：笔记里把个人备注写在哪，什么叫与格复数，实际学到的拼写是什么。它们分别归 Markdown 模板、语言包和这篇词条所有。改错文件，往往不会得到想要的结果。

## 先决定修改哪一层

想调整新笔记的章节顺序，就改库里的 `90 Templates/词条模板.md`。它以 `## 释义` 开始；`{{sense}}` 单独放在该节，用来生成义项 01。也可以省略这个占位符，让程序补出首义。`{{date}}` 用本地日期，`{{lemma}}` 仅用于自定义文本插值，默认不放，因为文件名已经是词典形。不要把机器 ID、义项锚点或形态代码块从已有笔记复制进模板。个人模板缺失时使用[内置副本](../../src/adapters/markdown/workspace-template.md)。修改它不会重排已有笔记。

想改变一类词可以选择哪些格位，就改 [morphology.yaml](../../language-packs/grc/morphology.yaml)。想记录一个词的变形，只需在词条页点单格，或在工作台选择格位。前者定义学习范围，后者才产生可检索的事实。不要把某个词暂时没有学到的形式从公共定义中删掉。

## 定义轴，再决定哪些轴属于表格

[features.yaml](../../language-packs/grc/features.yaml) 定义字典。例如 `number` 是枚举轴，取值为 `singular`、`dual` 和 `plural`。`optionalValue: dual` 让界面有机会隐藏双数，不会让已经录入的双数非法。`variant` 是开放轴，除公共值 `lemma` 外，实例还能通过 `addValue()` 登记自己的异形 ID；另一个词条不会因此多出一行。机器 ID 必须符合 `^[a-z][a-z0-9_-]*$`，中文显示名写在译名文件中。

判断某项是属性还是轴，可以问：同一个词条内，它是否随格位一起改变？名词的性通常来自词条标签，所以 `nominal` 只需格和数两个轴。冠词的性需要随格位变化，所以 `gendered-nominal` 另有 `gender` 轴。名词的通性把两个值一起作为属性，映射为一个可选标签；一个具体格位的性仍然只能取一个值。`pos.yaml` 的 `properties` 声明固有属性，`morphology` 列出此词性可用的模板。标签切换改变编辑视图，不负责补造事实。

## 一条完整的定义怎样变成两种界面

```yaml
- id: finite-verb
  dimensions: [tense, voice, mood, person, number]
  layout:
    slices: [tense, voice, mood]
    formAxis: mood
    rows: person
    columns: number
  exclude:
    - { tense: [imperfect, pluperfect], mood: [subjunctive, optative, imperative] }
    - { tense: [future, future-perfect], mood: [subjunctive, imperative] }
    - { mood: [imperative], person: [first] }
  analysisOrder: [tense, voice, mood, person, number]
```

`dimensions` 给出了一个完整坐标必须回答的五个问题。`layout` 只安排怎么读这五个答案。编辑器上方选择时态、语态、语气后，剩下人称和数，正好能画成二维表。`formAxis` 指明哪一个切片轴放进形式选择器，本身不再占一个维度。`sections` 可以在同一切片内分组，例如分词先选时态、语态，再按性分组。词条页如何把语气或性合并为跨列标题，还要看 [greekEntryLayout](../../src/languages/ancient-greek/entry-layout.ts) 和[复合表投影](../../src/presentation/entry-tables.ts)，不是只改 `columns` 就能任意跨列。

[TemplateRegistry](../../src/domain/schema/templates.ts) 要求 `slices + sections + rows + columns` 恰好覆盖全部轴一次。行是必填项，一维表不需要列。`analysisOrder` 也必须完整覆盖全部轴，但顺序独立于排版。改分析顺序不会移动格位；改轴 ID 则会改变它的身份。

## 约束到底限制什么

某一轴永久只许一部分值，用 `dimensions` 中的 `{ feature: case, allowedValues: [nominative, accusative] }`。它只裁剪这一张模板，不改变其他模板；值必须存在且不能重复，开放轴不能这么裁剪。如果只是还没学属格，请留空，不要添加约束。

只有某些组合非法时才用 `exclude`。上例最后一条只排除命令式第一人称，并没有排除全部第一人称。同一行内，同轴的多个值是“或”，不同轴之间是“且”；命中任意一行即排除。`allows({mood: "imperative"})` 仍为真，因为还有合法补全。`allows()` 假设传入轴名和值已检查，不能代替 `space.record()` 对完整坐标的校验。详见[组合约束](../../src/domain/schema/combinations.ts)。

一维模板可以用 `initialization: { axis: variant, value: lemma, source: lemma }` 表示首次录入该空间时保留原型。初始化必须能给出完整坐标，因此不能靠这条声明把词典形猜成主格单数。异形说明写入 `cell.note`，拼写才交给拼写展开器。`ἐστί(ν)*` 是一个拼写表达式，不应拆成多个格位；同形却不同格的情况正好相反。

## 写回、升级和排错

实际写回经过 [workspaceSpace](../../src/application/workspace-morphology.ts) 和 [MorphologySpace](../../src/domain/morphology/space.ts)。空间 ID 为 `pos:词性ID:模板ID`，词条 ID、空间 ID 与排序后的坐标共同构成稳定引用。`encodeMorphology()` 保存已录入的格位；`decodeMorphology()` 按保存的模板和版本恢复，不重新应用今天的默认模板。空表预览不是持久化数据。

如果表格不出现，按顺序检查：标签能否映射到 `pos.yaml` 的词性，模板是否绑定，`layout` 是否完整，已有空间是否真的保存过格位。若只在词条页没出现，先在工作台填一个合法格位再重开。若显示了 ID 而不是译名，检查 `locales/editor.zh-CN.yaml` 的词性与模板名，以及 `locales/zh-CN.yaml` 的轴和值名。现有笔记把部分译名当作标签保存，改这些名字还要迁移旧标签。

`manifest.json` 的插件版本、语言包 `manifest.yaml` 的字符串版本和形态块的 `schema` 是三个不同层次。改变已使用的模板 ID、轴、值或缩小合法范围之前，先在副本中列出受影响格位、词次和首见引用。`resolveSaved()` 只接受匹配的版本，单纯升版本不会替你迁移。新模板优先另取 ID 并保留旧绑定，确认旧数据全部转完再删除。
