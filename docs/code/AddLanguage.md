# 实作二：接入第二种语言，从最小语言包到可检索词形

[编写指南](TemplateGuide.md) · [上一课：新增模板](AddTemplate.md) · [运行示例](../../tests/unit/documentation.test.ts)

**1.0.0 的形态引擎可以实例化不同语言的注册表，Obsidian 插件仍固定使用古希腊语。** 本课先用一个只有名词、两个格和两个数的拉丁语练习包，把定义、保存和查词跑通。后半部分说明还要换掉哪些古希腊语入口，才能把它做成真正可用的插件。示例是教学子集，不是完整的拉丁语范式，也不会加载到你的正式词典。

## 1. 准备一套独立定义

在练习项目中建立 `language-packs/lat/`。下面五段 YAML 各存为一个 UTF-8 文件。也可以先不创建目录，在仓库根目录执行 `npm test`；文档测试会直接读取这些代码块，在内存中建立同一套注册表。

### `manifest.yaml`

```yaml
id: lat
version: "1"
```

语言标识用于隔离注册表。这里的 `version` 必须加引号，不能被 YAML 解释为整数。它决定旧格位能否按这套定义重新解码，不跟随插件版本自动变化。

### `features.yaml`

```yaml
- id: case
  mode: enum
  values: [nominative, accusative]
- id: number
  mode: enum
  values: [singular, plural]
```

同名特征不共享取值。读完这一段，`lat` 的数轴只有两项，古希腊语注册表的双数依然存在。不要为了复用一个轴名而把两个语言包的枚举合成一个大集合。

### `morphology.yaml`

```yaml
- id: nominal
  dimensions: [case, number]
  layout: { rows: case, columns: number }
  analysisOrder: [case, number]
```

这里没有后缀规则。即使你知道一条变格规律，程序也只需要先学会容纳、核验和找回你录入的形式。

### `pos.yaml`

```yaml
- id: noun
  morphology: [nominal]
```

`noun` 让编辑器可以请求 `nominal`。如果还想把性作为固有属性，应先在特征表定义 `gender`，再给名词增加 `properties: [gender]`，并补上相应译名。不要在 `nominal` 的坐标里凭空增加这一轴。

### `locales/zh-CN.yaml`

```yaml
case: { name: 格 }
case.nominative: { name: 主格, short: 主 }
case.accusative: { name: 宾格, short: 宾 }
number: { name: 数 }
number.singular: { name: 单数, short: 单 }
number.plural: { name: 复数, short: 复 }
```

[loadLabels](../../src/adapters/language-pack/labels.ts) 校验的是特征与值的译名。词性和表名走另一份 `locales/editor.zh-CN.yaml`，可仿照古希腊语包写入 `noun: 名词`、`nominal: 名词变格`。最小实验不需要宿主 UI，因此没有读这份文件。要用一致性查询，再参考 [agreement.yaml](../../language-packs/grc/agreement.yaml) 声明修饰端、中心端及共同特征；当前只有名词，不应先写一条依赖形容词的规则。

## 2. 不经过 Obsidian，先证明能存、能查

从 [pack.ts](../../src/languages/ancient-greek/pack.ts) 看调用顺序：`loadTemplates({manifest, features, morphology, pos})` 接收四段文本而非路径。对返回的 `registry.features` 调用 `loadLabels()`。接着 `workspaceSpace(registry, "noun", "nominal")` 建立一个空空间。只填 `rosam` 的宾格单数，用 `encodeMorphology()` 和 `decodeMorphology()` 往返一次，再构建 `FormIndex`。完整实现及导入路径见 [documentation.test.ts](../../tests/unit/documentation.test.ts)。

练习包的拼写策略故意很窄：`compile(pattern)` 只返回一个 `{surface: pattern}`，`key(surface)` 只做 NFC 和小写化。这样查 `ROSAM` 可以找到刚才的格位，查 `rosa` 仍应为空，即使它正是词典形。这一对断言能检查词典形是否意外进入已学词形索引。以后要支持长音、省略或变体时，先为新语言写检索反例，不要直接搬来古希腊语的重音和后附词规则。

## 3. 从教学样例走向完整插件

第一处边界在语言装配。为新语言建立 `src/languages/latin/pack.ts`，按古希腊语包的方式导入 YAML 文本、构建独立上下文。当前 esbuild 在编译时打包静态导入的资源，向磁盘复制目录不会使插件发现它。先做一次单语言构建，确保一次读取、编辑和写回使用同一个注册表。当前词条没有单独持久化语言包 ID，因此不能在混合词典中靠模板 ID 猜语言。

第二处边界在文本。沿 [reading-text.ts](../../src/adapters/markdown/reading-text.ts) 的分词、[lesson-entry.ts](../../src/adapters/markdown/lesson-entry.ts) 的词典形校验、[reading-index.ts](../../src/application/reading-index.ts) 的索引构造和 [structured-entry.ts](../../src/adapters/markdown/structured-entry.ts) 的标签恢复逐处检查。它们今天仍有希腊文字或 `greekContext()` 依赖。把分词、输入检查、规范化、拼写展开和上下文筛选作为同一套语言策略传入，不能只把注册表换成 `lat`，更不能全局放宽希腊语校验。

第三处边界在显示和发布。接入新语言的标签译名、搜索、表头排列和高亮配置，并检查 `markers.json` 及 `build-styles.cjs`。用隔离测试库建立一个词、一次改名、一次补格和一条重名冲突；重启后确认双链、格位及首见仍能回查。最后跑原有古希腊语测试，确认两个同名的 `nominal` 没有串用。完成这些之前，测试通过仅证明语言包核心可用，不代表应用已经支持切换语言。
