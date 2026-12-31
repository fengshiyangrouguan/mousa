# 从一条与格定义读懂新的特征注册表

[源码导读](Main.md) · [实施进度](../plans/Progress.md) · [设计依据](../Morphology-Refactor.md)

这里介绍 P1 可以独立运行的定义层。[P2 的只读视图](Persistence.md)已经从插件调用这些模块。要跟着调试，先从 [features.test.ts](../../tests/unit/features.test.ts) 进入。测试负责读取真实文件，解析器只收字符串，所以无需启动 Obsidian 也不需要访问个人笔记。

## 1. 从数据进入领域对象

打开 [features.yaml](../../language-packs/grc/features.yaml)，找到 `id: case`。列表里的 `dative` 是稳定 ID，既不是 UI 中的「与格」，也不是表格第三行。调整显示顺序并不改变原值。另一个语言包即使也声明 `case`，也要通过自己的注册表解释。

[loadFeatures(languageId, text)](../../src/adapters/language-pack/features.ts) 先验证 YAML 的形状，把存储中的字符串缩写转换成 `{ id }`。随后 [FeatureRegistry](../../src/domain/schema/feature.ts) 校验重复 ID、空枚举和无效标识，并复制和冻结定义。这样调用者后来修改原始数组，不会影响已经加载的语言包。解析器不依赖文件系统；领域对象甚至不需要知道定义来自 YAML。

## 2. 同一份定义有两种用途

`registry.get("gender")` 只返回阳、中、阴三个值。名词的 [pos.yaml](../../language-packs/grc/pos.yaml) 在 `gender.options` 最后增加一项 `[masculine, feminine]`。这个列表是一个可选的组合，而不是打开任意多选。变格表直接引用 `gender`，不需要排除第四个值。局部限制仍适用于其他情形：例如 `gendered-four-case` 引用 `case` 时用 `allowedValues` 选择四个格，不改变名词共享的五格定义。

## 3. 显示名称不参与检索键

[loadLabels](../../src/adapters/language-pack/labels.ts) 将[中文](../../language-packs/grc/locales/zh-CN.yaml)或[英文](../../language-packs/grc/locales/en-US.yaml)键值表与注册表交叉检查。写错 `case.dative` 的键会报错；少写某项译名则允许回退。使用 [featureLabel](../../src/presentation/localization.ts) 时先选当前语言，缺项再选默认语言，两者都没有时显示 ID。紧凑模式优先请求同一语言的短名，没有短名则使用全名。

```ts
// 这里的 grc、zh、en 来自上述测试。整个过程不改变原坐标。
const axis = grc.resolveAxis({ feature: "case" });
const value = "dative";
featureLabel(zh, en, axis.id, value);       // 与格
featureLabel(zh, en, axis.id, value, true); // 与
featureLabel(en, zh, axis.id, value, true); // Dat.
```

尝试只在测试中复制一份特征表，给 `case` 增加重复值，观察异常中包含的包、特征和取值 ID。再试着仅更改中文短名，观察英文及坐标断言仍然独立。这两个实验分别验证结构校验和显示解耦；都不应修改正式词条。

## 4. 一次单选如何保存两个值

从 [loadTemplates](../../src/adapters/language-pack/templates.ts) 读起。它把 YAML 中的简写展开，再把定义交给 [TemplateRegistry](../../src/domain/schema/templates.ts)。构造函数依次检查各轴、布局、描述顺序和词性引用。`registry.part("noun").properties` 返回已编译的选项；没有显式选项的变格法属性使用全部单值。恢复已有空间要调用 `resolveSaved` 核对语言及版本，不能用新词条的默认值替换旧定义。

[resolveProperty](../../src/domain/schema/property.ts) 检查组合只含合法且不重复的值。[bindPropertySelect](../../src/ui/lexicon/property-select.ts) 建立选项键与真实值的映射，返回一个读取函数。选择「通性」读到两个 ID，反序数组也能选中同一项。清空读到 `undefined`，保存时省略该属性。[normalizeProperties](../../src/domain/lexicon/properties.ts) 再次校验白名单，不接受未声明的组合。界面译名来自 `gender.masculine+feminine`，不是数据库中的第四个值。可运行[单选往返测试](../../tests/unit/templates.test.ts)。

## 5. 从词条到稀疏坐标

[createLexeme](../../src/domain/lexicon/lexeme.ts) 只在新建时按词性绑定默认空间。只有模板明确要求时才初始化词头。进入 [MorphologySpace](../../src/domain/morphology/space.ts)，`record` 会先逐个校验批次内的坐标，全部通过后才写入；`get` 按轴名规范排序查找，缺少合法坐标上的事实时返回 `undefined`。`addValue` 只增加当前空间自己的开放轴取值。整个过程没有生成完整表格。

对照[空间测试](../../tests/unit/space.test.ts)与[插件集成测试](../../tests/integration/plugin.cjs)中的 `λύεται`：词条可以把同一拼写录在两个坐标，但同一词次不能因拼写相同而同时确认两种语态。新核心校验坐标，现行插件仍由旧表解析器和已有词次选择器处理消歧。两条路径分别验证，并未切换持久化格式。
