# 实作一：给现有语言包增加形态模板

[编写指南](TemplateGuide.md) · [下一课：新增语言包](AddLanguage.md) · [可运行的回归测试](../../tests/unit/documentation.test.ts)

这次练习给名词增加一张只看主格、宾格与单复数的小表。它只是演示如何限制轴，不代表希腊语名词只有这四格。练习在内存中完成，避免在真实词典留下两份相同的事实。如果你只是想少看几列，应调整显示而不是新增空间。

## 第一步：复用已有特征

打开 [features.yaml](../../language-packs/grc/features.yaml)，确认 `case` 与 `number` 已存在。现在把下面这一项追加到**练习副本**的 [morphology.yaml](../../language-packs/grc/morphology.yaml)。保留顶层的短横线，因为整个文件是一个列表。

```yaml
- id: practice-nominal
  dimensions:
    - { feature: case, allowedValues: [nominative, accusative] }
    - { feature: number, allowedValues: [singular, plural] }
  layout: { rows: case, columns: number }
  analysisOrder: [case, number]
```

这里没有 `initialization`。读到 `ἀγρόν` 时，用户只确认宾格单数；系统没有证据推断另外三个格位。以后希望把分析写成“单数 · 宾格”，只调换 `analysisOrder`，不要交换轴名或手工移动格位。

## 第二步：绑定到词性

在 [pos.yaml](../../language-packs/grc/pos.yaml) 找原有 `noun`，把 `morphology: [nominal]` 改为 `morphology: [nominal, practice-nominal]`，属性保持不动。不要再增加第二个同名 `noun`。在 [editor.zh-CN.yaml](../../language-packs/grc/locales/editor.zh-CN.yaml) 增加 `practice-nominal: 主宾格练习`。两个轴都已有中文译名，无须再定义。把新模板放在原模板后面，可以保留原有默认顺序。

如果你只读了定义而没有绑定，`registry.template("practice-nominal")` 能找到模板，但 `workspaceSpace(registry, "noun", "practice-nominal")` 会拒绝建立实例。这两个调用分别回答“有这张表吗”和“这个词性允许用它吗”。

## 第三步：在不启动 Obsidian 的情况下验证

在仓库根目录运行 `npm test`。其中 `tests/unit/documentation.test.ts` 直接读取本页的 YAML，将它拼到当前语言包的内存副本中，再把模板绑定给名词。测试先确认空间为空，随后只保存一个宾格单数，编码再解码，最后尝试录入属格并确认写入被拒绝。要练习排错，可以临时在本页把 `columns: number` 改为 `columns: case`，观察轴覆盖错误，恢复后重跑。不需要同时改生产配置。

```ts
const table = workspaceSpace(registry, "noun", "practice-nominal");
table.record([{
  coordinate: { case: "accusative", number: "singular" },
  pattern: "ἀγρόν",
}]);
```

如果决定真正接入，先把上述改动应用到独立检出目录的语言包，再运行 `npm run build`。把构建结果装进测试库，在名词标签下切换两张表。只浏览练习表后保存，不应产生该空间；实际填写后重开，应只有一个格位。同一词性有多个模板时，检查选择器能否区分它们，再核对词条页和课文悬浮卡。教程测试中的临时注入不要与实际接入重复执行，改为直接验证已注册的模板即可。

最后，试着只在旧表录入一个词，确认刷新后没有跑到练习表。两张表即使轴名完全相同，空间 ID 也不同；删除练习模板前必须先处理试填的事实和引用。这就是为什么本教程默认不写入你的学习库。
