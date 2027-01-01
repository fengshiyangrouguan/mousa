# P6 · 从语言包约束到一致性候选

[首页](../../README.md) · [形态计划](../Morphology-Refactor.md) · [词形索引](StructuredIndex.md)

P6 处理两个不同的问题：一个格位在当前模板中是否成立，以及两个已经录入的分析能否在指定关系下同时成立。前一个问题决定编辑器开放哪些选项，后一个问题只产生可解释的建议。两者都不生成单词。以空表为例，允许选择“现在 · 主动 · 直陈式 · 第一人称 · 单数”，不代表索引认识 λύω。

## 从入口读到组合规则

从 [greekContext](../../src/languages/ancient-greek/pack.ts) 开始。首次调用会读取构建时打包的语言文件，调用 `loadTemplates` 建立注册表，再把译名与一致性规则挂到同一个语言上下文。这里的 v1 是定义兼容版本，不是插件的发布版本。修改仓库里的 YAML 后需要重新构建并重载插件；不是在笔记目录里热加载一份文件。

[形态模板](../../language-packs/grc/morphology.yaml)中的 `layout.formAxis` 决定哪条切片轴进入编辑器的「形式」菜单。其他切片轴依原顺序显示。`features.yaml` 中的 `optionalValue` 只影响可折叠的行列，不参与合法性判定。隐藏双数不会让双数词形从索引中消失。

例如下面是有限动词模板的一部分。一个列表内取任意值，同一行的不同轴必须同时命中；任意一行命中就排除该组合。

```yaml
exclude:
  - { tense: [future, future-perfect], mood: [subjunctive, imperative] }
  - { mood: [imperative], person: [first] }
```

[compileCombinations](../../src/domain/schema/combinations.ts) 在模板注册时核对每个条件引用的轴和枚举，拒绝空条件、未知值、重复值和完全不可用的模板。返回的 `template.allows(at)` 专门检查组合，调用者须提供已知轴和值。对完整坐标，它检查是否命中排除规则。对部分坐标，它只沿相关轴寻找一个可行补全，找到就停。因此两个条件联手排除了某个选项的所有后续取值时，那个选项也不会被开放。开放轴的本地值不能作为静态排除条件。

[编辑器](../../src/ui/morphology/table-editor.ts) 按「形式 → 切片 → 格位」逐层检查。切到命令式时不出现第一人称行，不能选择将来；切回直陈式会恢复相应选项。已在其他切片选中的合法格位仍然保留。[词条页](../../src/presentation/entry-tables.ts) 的复合表不一样：未完成过去只显示直陈式列组；现在时的第一人称行仍有其他语气需要使用，所以命令式对应的局部空缺显示 `—`，没有点击与 Tab 编辑入口。真正尚未学习的空格仍可录入。非限定表中，未完成过去和过去完成不提供录入位置。

一维开放表的「词形」和「分析」可以分别单击编辑。按 Enter 保存、Esc 取消，Tab 或 Shift+Tab 在两列间移动。分析列写入当前格的 `note`，清空分析不会删除拼写或课文关联。「原型」是未填分析时的显示提示，不会作为手写说明保存。

最后的写入边界是 [MorphologySpace](../../src/domain/morphology/space.ts)。`validate` 先检查坐标是否完整、各轴取值是否存在，再检查组合。`record` 在整批合法后写入，`correct` 在移除旧值前检查目标。手改代码块不能绕过这道检查。若收紧规则后遇到历史禁格，结构化读取会报告错误，并不会自动删格或降级为旧版索引。发布新规则前必须对实际库做只读检查。当前约束是教学模板的明确排除清单，不是对所有可能方言、缺格动词或特殊用法的穷尽描述。

## 从已学候选到一致性建议

[agreement.yaml](../../language-packs/grc/agreement.yaml) 声明两个角色和它们需要比较的特征。`loadAgreements` 检查两端的属性或形态空间是否有能力提供这些特征，不要求每个词条今天就填完。以形容词和名词为例，名词的性可以来自属性，形容词的性来自格位。比较时只读取 `effectiveFeatures` 的结果，不再读取标签、列标题或原始坐标。

```ts
// index 是本次阅读快照的 FormIndex；owner 由调用方按空间归属提供。
const rule = greekContext().agreements.get("adjective-noun")!;
const { modifiers, heads, suggestions } = index.analyzePair(
  rule, "καλὸν", "ἀγρόν", owner,
);
```

[FormIndex.analyzePair](../../src/domain/morphology/form-index.ts) 只查询两个指定拼写已收录的格位。`owner(fact)` 必须按实际空间给出角色；多标签词条不能简单地把第一词性套到每个格位。不明归属返回 `undefined`。两端若有一端没有候选，返回空建议，不会凭模板补齐。单词已有上下文条件时，也可以先调用 `index.analyze(surface, context)`，再把两端的有效特征数组传给 [agreementCandidates](../../src/domain/morphology/agreement.ts)。

假设 καλόν 只录了阳性宾单和中性宾单，ἀγρόν 只录了阳性宾单。结果是两对证据，前者相容，后者的 `conflicts` 指出性冲突。若名词没有性标签，这两对都缺证，不能擅自给名词补性。通性与阳性求交只收窄本次 `shared`，原属性仍保留两个值。逐对求交可以避免把一个候选的性和另一个候选的格拼出虚假分析。

`kind: suggestion` 的 `modifier` 和 `head` 是本次结果数组下标，不是持久 ID。`status` 为 `compatible`、`unknown` 或 `conflict`，已知冲突优先于缺证。原型不猜测谁修饰谁，不在课文上绘制箭头，也不把唯一相容项自动写成用户选择。词次关联、义项、首见与词形事实仍走原来的保存入口。

## 核心语言无关性检查报告与评审清单

- [x] `src/domain` 不导入古希腊语包、Obsidian 或适配器，不按特定词性、格位或时态 ID 分支。`tests/unit/p6.test.ts` 对常见字面量及导入做静态检查；它不代替对动态拼接和别名的人工评审。
- [x] 用与古希腊语无关的双轴测试包验证：只改 YAML 就能改变可用切片，核心类型不变。没有实际交付拉丁语词典或拼写分析器。
- [x] 正式开发卡和旧实验面板均从模板读取导航轴。语言特有的教材列序仍归 `languages/ancient-greek/entry-layout.ts`。现有双数 CSS 类只负责样式，不决定格位合法性。
- [x] 形态规则不读中文分析字符串；迁移器中的旧中文表头对照、课文汇总的性与变格法展示、希腊语拼写归一化均在领域层之外。这不意味着整个 Obsidian 插件已能任意切换语言。
- [x] 检查规则是否只过滤候选而不新增事实；验证通性、缺证、同形冲突、非法改格、组合表不可编辑位置、切换形式和真实词库往返。

运行 `npm test` 做类型检查、单元和模拟宿主回归。`node scripts/check-workspace.cjs "词库目录"` 只读原文件，所有改格试验都在内存中进行。P6 检查原库 66 个文件，66 个原文往返和 66 个标签往返通过，失败 0。模拟宿主不等于真实主题下的视觉验收。
