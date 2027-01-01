# P3 · 从点击一个格位到写入一条知识

[API 索引](API.md) · [P2 持久化与表格](Persistence.md) · [实施记录](../plans/Progress.md)

如果你想自己改录入逻辑，建议先以 `λύεται` 为例跟一次调用。目标是只输入一次拼写，分别勾选中动和被动，最后得到两条独立事实。整个过程中不需要一个叫「中被动」的值，也不需要通过行号、表头或中文标签猜测用户选中了什么。

## 在隔离测试库中体验

使用从当前源码构建的插件，并确保测试库已经有 `02 Lexicon` 文件夹。打开命令面板，选择「新建结构化词条（实验）」。输入词典形 `λύω`，词性选动词，形态空间选限定动词，填入词形写 `λύεται`。先在现在、中动、直陈式下选择第三人称单数，再把语态切换为被动，选择同一行列。摘要应显示两个坐标。切回中动，选中的 `λύεται` 仍在；再次点击即可取消该格。

保存后，笔记中会有两个限定动词格位，不定式和分词空间仍为空。点击表格下的「补充词形」，把空间切换到不定式，即可另存 `λύειν`。**切换切片保留选择，切换空间或词性会清空选择。** 一次保存只针对一个空间，不能让同一次勾选从限定动词悄悄转成不定式。已经填写的格位只展示内容，不提供覆盖按钮。

这个实验入口没有课文上下文，不产生首见记录、义项绑定或学习事件。[P4](StructuredIndex.md) 已能从课文关联这些词条；在独立编辑器补写后，回到课文明确标记首见。不要在正式词典里为同一个词并行维护两种格式。

## 入口如何分开创建与追加

从 [Mousa.onload](../../src/main.ts#L874) 找到 [registerMorphology](../../src/adapters/obsidian/morphology.ts)。主类只传入插件实例、词典目录和检查未保存编辑的函数。适配器注册一个独立命令和一个代码块处理器。两者都调用 [openMorphologyEditor](../../src/ui/morphology/table-editor.ts)，但传入不同的 `mode`。

`create` 模式让用户选择词性。`TemplateRegistry.partIds` 按语言包定义顺序列出所有词性，`registry.part(id)` 决定属性和默认空间。中文名称来自[界面译名](../../language-packs/grc/locales/editor.zh-CN.yaml)，名词的通性选项来自属性定义，不是界面写死的第四种性。选择后取得对应的完整值 `[masculine, feminine]`，由 `createLexeme` 再次校验。预览期间只构造临时空间，正式保存才初始化原型。

`append` 模式取回已有笔记的实际空间，不重新按词性生成。打开前比较磁盘数据块和屏幕所见；保存前再核对路径、文件对象和未保存缓冲区，最后在 `Vault.process` 内用 `editMorphology` 比较整个快照。这样即使另一窗口只修改了私人笔记，旧弹窗也不会用自己的快照覆盖那次修改。

## 同一个表格如何支持两种操作

[projectSpace](../../src/domain/morphology/projection.ts) 不接收焦点时只返回已学习的高维切片。编辑器传入 `focus` 后，生成器先检查固定轴是否完整、取值是否合法，再给出当前切片，即使它没有任何记录。用户浏览十种时态与语态组合，不会因此产生十张空表。

[renderMorphology](../../src/ui/morphology/table-renderer.ts) 的第四个参数 `GridInteraction` 是可选的。没有它就只读；有它时，空格位上的按钮捕获完整坐标。`selected` 决定按钮是否勾选，`toggle` 负责更新外层选择集合。集合的键按 `analysisOrder` 组织，只在当前弹窗中使用，不作为持久化 ID。切片改变时旧 DOM 被替换，但集合还在，因而选择能恢复。未选格位显示 `＋`。勾选后，填入词形为空时显示 `✓`，有内容时用选中底色和粗体预览实际拼写。`previewSelection` 在输入时只刷新当前切片的已选按钮；切回其他切片时从 `draftPattern()` 读取最新输入。已保存的词形是普通文本，输入时不会被覆盖。按钮保留 `aria-pressed` 状态。

## 哪一层决定是否生成记录

弹窗提交 `FormDraft`，只有 `spaceId`、坐标列表、`pattern` 和可选 `note`。[recordDraft](../../src/domain/morphology/record-draft.ts) 不知道当前词是名词还是动词。普通表格要求显式选择坐标，再把整个批次交给 `MorphologySpace.record`；若某个坐标冲突，整批都不能写。不同坐标允许相同拼写，这正是上面的 `λύεται` 能录入两次的原因。

只有一维开放列表按拼写检查重复。新建 `οὐ` 而填入 `οὐκ` 时，词典形先初始化原型，新的拼写和说明再写进本空间的 `v-1`。若词典形是 `καί` 而填入 `καὶ`，比较键已经相同，只保留原型。比较由 [greekSpellings](../../src/languages/ancient-greek/input.ts) 注入，它逐项校验、展开并规范化，领域层不解析希腊语。全覆盖时返回 `covered`，部分重合时拒绝整次提交并请用户只填新增拼写，避免悄悄改写表达式。追加时遇到全覆盖只提示，不把新说明偷偷写给旧格位。

[structuredEntry](../../src/adapters/markdown/structured-entry.ts) 仅在创建时使用[内嵌 Markdown 骨架](../../src/adapters/markdown/structured-entry.md)。骨架决定章节和占位符，不定义性、数、格或变位。新建同名文件会停止；追加只更新原区块，不再套用骨架。

## 修改后怎样检查

在 [record-draft.test.ts](../../tests/unit/record-draft.test.ts) 中可以单独试验展开、判重和空切片。若修改了弹窗，请在[插件集成测试](../../tests/integration/plugin.cjs)中搜索 `plugin.newStructured`，从命令入口按顺序操作控件，最后检查写入的 YAML，而不仅检查按钮颜色。运行 `npm test` 会从当前源码构建并执行这些测试，不需要打开正式知识库。
