# P2 · 一条词形怎样变成一张表

[API 索引](API.md) · [P1 定义层](Schema.md) · [实施边界](../plans/Progress.md)

从 [Mousa.onload](../../src/main.ts#L874) 进入，先跟 `registerMorphology(...)`，不要从 `wordAt()` 开始。前者负责新代码块显示和 [P3 实验录入](EntryEditor.md)，后者还是旧表录入流程。这里有意让两者分开：显示一张表不需要写文件，而保存一次编辑必须确认用户操作的是哪个版本的笔记。

## 先做一次可重复的观察

下面是开发版的独立测试片段，不是旧词条的迁移步骤。请在隔离的测试笔记中使用，别追加到正在学习的旧词条。开发版内置 `grc`，若笔记属性显式指定 `languagePack`，它必须与已加载的包匹配。

````markdown
```mousa-morphology
schema: 1
spaces:
  - id: n
    templateId: nominal
    templateVersion: "1"
    cells:
      - coordinate: { case: dative, number: plural }
        pattern: "ἀγροῖς"
views:
  摘录:
    - spaceId: n
      coordinate: { case: dative, number: plural }
    - spaceId: n
      coordinate: { case: nominative, number: singular }
```
````

你会看到一张两行的摘录和一张名词表。摘录的第一行与名词表的与格复数来自同一条记录；第二行指定了有效坐标，但未填写，所以为空。删除整个 `views` 只会删除摘录。反过来，删除 `cells` 里的记录并写成 `cells: []`，两张表都不再显示这个词形。若把 `plural` 写错，插件应报告非法坐标，而不是显示一个貌似正常的空表。

`n` 是当前词条内的空间 ID，`nominal` 是语言包的模板 ID，两者不必同名。`schema: 1` 是数字，描述代码块协议；`templateVersion: "1"` 是字符串，描述保存时依据的模板定义。不同空间可以使用不同模板。六个主要形式的做法就是给一个命名视图列出六个引用，每项都明确指向已有空间的完整坐标。系统不从视图名猜测时态，也不要求其他视图恰好有六行。

## 从围栏到领域对象

[宿主适配器](../../src/adapters/obsidian/morphology.ts)向 Obsidian 注册 `mousa-morphology`。回调接收的是围栏内部的 YAML，不是整篇 Markdown。宿主能提供全文时，先检查有没有多个形态块；否则只校验当前块。发生错误时，提示和原始数据都按纯文本保留。读取不触发 `refresh()`，也不把生成的 HTML 写回笔记。

[greekContext](../../src/languages/ancient-greek/pack.ts) 在第一次使用时解析随插件打包的 YAML，并缓存注册表和中文标签。需要更改行列时，改的是 [morphology.yaml](../../language-packs/grc/morphology.yaml) 并重新打包，不是用户的坐标。当前没有从库目录热加载语言包。

[decodeMorphology(source, registry)](../../src/adapters/markdown/morphology-codec.ts) 先检查 YAML 和字段，再由 `resolveSaved` 按保存的模板 ID、版本恢复空间。先调用 `addValue` 注册局部开放值，然后用 `record` 批量装入格位；最后统一检查视图引用，因此引用不依赖空间声明次序。恢复不调用 `createLexeme`，否则每次打开一维异形词条都会尝试重新写入原型。未知字段、别名、重复坐标、失效版本和找不到的引用都不能静默舍弃。

[形态数据接口](../../src/domain/morphology/data.ts)只包含空间和可选视图。`pattern` 保存用户原样写下的 `ἐστί(ν)*` 或斜杠表达式，不保存展开的搜索结果。`note` 解释这一格怎么用。索引展开和词次消歧不是编解码器的职责。

## 从空间到屏幕

[projectSpace(space)](../../src/domain/morphology/projection.ts) 是生成器，每次产出固定坐标 `at`、行值 `rows` 和列值 `columns`。名词没有额外切片，所以即使未填写也能展示一张空表。限定动词固定时态、语态、语气，再以人称和数为行列；只枚举已经出现的切片，按模板值排序。中动和被动即使拼写一样，也会投影到各自的表里。一个高维空间完全未录入时只给出提示，不生成所有可能的空表。

[renderMorphology](../../src/ui/morphology/table-renderer.ts) 将固定坐标与行列值合起来查 `space.get()`，只在最后换成可读名称。双数标记由轴 ID 和取值 ID 决定，不依赖中文表头。一维表把说明单独列出，多维格位把说明放在单元格的 `title` 上。想验证布局与身份分离，可读[转置测试](../../tests/unit/morphology-block.test.ts)：将名词表改为数在行、格在列，再用同一份 YAML 读取，`ἀγροῖς` 仍由与格复数查到。

## 从编辑意图到安全写回

[区块适配器](../../src/adapters/markdown/morphology-block.ts) 的 `locateMorphology(raw)` 只定位顶格、独立的围栏，跳过前置属性、独立注释和更长围栏里的示例。`readMorphology` 对缺块返回 `undefined`，对坏块抛错。`createMorphologyBlock` 只给新笔记生成一个区块，不会接管旧文本。`editMorphology` 则要求已有唯一可用区块。下面是简化的调用示例。P3 实际按钮通过 `recordDraft` 分配局部 ID 并检查拼写：

```ts
// snapshot 是打开编辑器时保存的整篇原文；弹窗确认前不进行任何写入。
await vault.process(file, current =>
  editMorphology(snapshot, current, registry, draft => {
    const space = draft.spaces.find(s => s.id === "adverb");
    if (!space) throw Error("目标空间不存在");
    // 本例假定 variant 空间已有原型 οὐ，v-1 是本次分配的新 ID。
    space.addValue("variant", "v-1");
    space.record([{coordinate: {variant: "v-1"}, pattern: "οὐκ", note: "我的用法说明"}]);
  }),
);
```

回调同步修改临时对象；局部 ID 与事实一起接受验证，失败时不返回新文本。`encodeMorphology` 重新读回生成的 YAML，防止写出断开的引用。内容未变就返回原文；有变化时只重排围栏内部 YAML，保留块外文字、围栏、换行风格和文件末尾。内部缩进和引号不保证原样保留。为避免丢掉手写注释，有 YAML 注释时允许读和无改动返回，但拒绝重写，请把说明放进 `note` 或正文。任何快照差异都需重新打开，不做自动合并。宿主还需另行检查未保存编辑器和文件身份。

## 如何验证边界

在仓库根目录执行 `npm test`。[单元测试](../../tests/unit/morphology-block.test.ts)不启动 Obsidian；[插件集成测试](../../tests/integration/plugin.cjs)使用宿主替身，从真正的 `onload()` 取得处理器并检查 DOM。它能验证表格内容，不能代替真实主题和实时预览的目视验收。旧表命令不会给新格式补写另一套词形表，旧表解析器也跳过新块。开发版 [P4 阅读适配器](StructuredIndex.md) 单独恢复这些词条，再与旧表合并查询；正式库仍使用旧格式。
