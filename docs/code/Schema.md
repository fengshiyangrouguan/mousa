# 从一条与格定义读懂新的特征注册表

[源码导读](Main.md) · [实施进度](../plans/Progress.md) · [设计依据](../Morphology-Refactor.md)

这里介绍 P1 已经可以独立运行的部分，不是当前 Obsidian 插件的调用栈。要跟着调试，先从 [features.test.ts](../../tests/unit/features.test.ts) 进入。测试负责读取真实文件，解析器只收字符串，所以无需启动 Obsidian 也不需要访问个人笔记。

## 1. 从数据进入领域对象

打开 [features.yaml](../../language-packs/grc/features.yaml)，找到 `id: case`。列表里的 `dative` 是稳定 ID，既不是 UI 中的「与格」，也不是表格第三行。调整显示顺序并不改变原值。另一个语言包即使也声明 `case`，也要通过自己的注册表解释。

[loadFeatures(languageId, text)](../../src/adapters/language-pack/features.ts) 先验证 YAML 的形状，把存储中的字符串缩写转换成 `{ id }`。随后 [FeatureRegistry](../../src/domain/schema/feature.ts) 校验重复 ID、空枚举和无效标识，并复制和冻结定义。这样调用者后来修改原始数组，不会影响已经加载的语言包。解析器不依赖文件系统；领域对象甚至不需要知道定义来自 YAML。

## 2. 同一份定义有两种用途

`registry.get("gender")` 读取完整公共定义，词条属性可引用它。`registry.resolveAxis({feature: "gender", allowedValues: ["masculine", "neuter", "feminine"]})` 则把可用值限制在三性表内，保留公共顺序。限制值必须来自已注册枚举，限制不会反向删除名词能使用的通性。`open` 允许每个空间追加自己的局部 ID，而不是随录入修改公共列表；当前阶段尚未实现实例追加。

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
