# P3.5 · 展示规则与渲染器

[API 索引](API.md) · [录入流程](EntryEditor.md) · [阅读视图](Views.md) · [进度与边界](../plans/Progress.md)

判断一个修改应该放在哪里，可以先问：关闭 Obsidian 以后，这条规则还成立吗？例如，把与格复数写成「与复」不需要窗口；把它放在按钮的无障碍名称里则必须知道哪个按钮正在显示。这就是 `presentation` 和 `ui` 的分界。渲染器仍在 UI 内，按形态表和阅读卡片分别组织，没有一个统一调度所有界面的中心对象。

## 路线一：从形态坐标到表格

从 [Mousa.onload](../../src/main.ts#L874) 进入 [registerMorphology](../../src/adapters/obsidian/morphology.ts)。阅读笔记时，代码块处理器解码后直接调用 [renderMorphology](../../src/ui/morphology/table-renderer.ts)。录入时，[openMorphologyEditor](../../src/ui/morphology/table-editor.ts) 维护选择集合、切片和输入草稿，再调用同一个渲染器。两条路线唯一区别是后者可以传入 `GridInteraction`。保存仍由适配器负责，表格组件不访问 Vault。

[formatCoordinate](../../src/presentation/formatters/morphology.ts) 是两个组件共用的纯函数。它接收模板、已校验的完整坐标、译名表和可选的紧凑开关。即使输入对象先写数再写格，描述顺序仍由模板的 `analysisOrder` 决定。以下示例假定 `registry` 和 `labels` 来自古希腊语包。

```ts
const noun = registry.template("nominal");
const at = { number: "plural", case: "dative" };
formatCoordinate(noun, at, labels);       // 与格 · 复数
formatCoordinate(noun, at, labels, true); // 与复
```

目前，摘录视图的坐标名、格位按钮的无障碍名称和编辑器已选摘要都走完整描述。行头、列头和切片标题只表示部分轴，不能当成完整坐标。`previewSelection` 只更新选中的按钮；保存过的格位没有按钮。修改草稿的粗体或勾号看渲染器，修改跨切片选择规则看编辑器，调整所有完整描述的分隔符看格式化函数。不要用格式化后的文字作为选择键。

## 路线二：从课文词次到悬浮卡片

从 [Mousa.showPopover](../../src/main.ts#L420) 开始。主类取得词次、关联目标、候选、义项和父节点。[P4 阅读适配器](StructuredIndex.md) 负责从坐标生成标签，主类整理本次命中的属性和说明，画卡片的组件不访问索引。

[presentHover](../../src/presentation/models/hover-card.ts) 把这些证据变成 `HoverModel`。`hint` 是可选的候选提示；`toolbar.items` 只包含动作 ID 和按钮标题；`lines` 是有顺序的词形、属性、释义和分析文本。选中多词时只提供例句操作，未关联的新词没有管理入口。已经指定的义项在词条里找不到时，不能擅自借用另一个编号的译文。只有相关证据一致，才显示后附或附加锐音说明。这些判断都能在没有浏览器的环境里运行。

[HoverCard](../../src/ui/reading/hover-card.ts) 接收模型和事件回调，把文本写进对应元素。它负责按钮、悬停、选区保护、跨框架定位、当前锚点及清理，不负责读文件或判断希腊语。按下工具栏按钮时先阻止焦点抢走正文选区，点击时把动作 ID 发回主类，由主类调用 `runTool`、`manageWord` 或打开词条。想增加按钮时，先在展示模型定义它何时出现，再在主类接入动作；不要在渲染器里按中文按钮标题分支。

### 为什么要在读文件之前调用 begin？

假设鼠标先停在甲，随后移到乙。甲的词条比乙读得慢。如果两个请求各自在读完以后直接画卡片，最后显示的就会是已经离开的甲。`HoverCard.begin` 先清理旧节点并返回本次展示回调。切换目标或调用 `remove` 会使旧回调失效；甲即使最后返回，也不能抢走乙的卡片。`ReaderHover` 只处理何时打开、何时关闭，`_popover` 则是主类提供给已有监听器的只读访问口。

## 验证与后续边界

先读[纯函数测试](../../tests/unit/presentation.test.ts)，再到[集成测试](../../tests/integration/plugin.cjs)搜索「迟到的读取」。前者检查文字和动作，后者人为颠倒两次读取的完成顺序，检查最终节点和高亮锚点。运行 `npm test` 会覆盖这两条路径。

旧课文汇总使用的 [senses](../../src/adapters/markdown/senses.ts) 与[旧词条规则](../../src/legacy/lexicon-policy.ts) 已不再从 UI 导入。旧版词条弹窗仍在原路径，结构化索引已于 P4 接入，复习热力图和其他展示模式尚未接入。本轮不改笔记协议，也不生成第二套事实记录。
