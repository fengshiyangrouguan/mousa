# 课文录入 API · 表单、草稿与提交

[API 索引](../API.md) · [从 main.ts 开始](../Write.md)

旧的 `word-card.ts` 和 `legacy-writer.ts` 已在 P5 删除。过去由一个组件完成的任务，现在沿以下接口传递。这里保留原文档地址，便于从旧链接进入。

[openMorphologyEditor(app, context, mode)](../../../src/ui/morphology/table-editor.ts) 创建独立窗口。`mountMorphologyEditor(box, context, mode, initial)` 则把同一套控件装进现有窗口；`initial` 仅预填录入值，不替换原文。`mode.kind` 为 `create` 时回调取得 `NewEntry` 与 `FormDraft`，为 `append` 时只取得 `FormDraft`。当前格位和拼写在点击确认之前都只是内存中的选择。

[bindingFields(panel, data, hits, prior)](../../../src/ui/reading/binding-fields.ts) 返回 `{read, form}`，前者读取当前选择，后者让格位表与多解选择器同步。返回的 `SenseDraft` 包含 `id`、`zh`、`en` 和 `ref`。`id` 为 `new` 表示新增义项，空 `ref` 表示没有指定本次坐标。选择已有义项后修改译文会影响整个词条，切换义项不会立即保存。

[lessonEntry(action, word, block, source, context)](../../../src/adapters/markdown/lesson-entry.ts) 返回 `{name, raw}`。`context` 是最新词典快照；`block` 是句块 ID，`source` 是课文名。函数负责重建候选与验证，不访问 Vault。独立创建只调用同文件中的 `newEntryMarkdown(entry, draft)`。

[saveSense(raw, selected, zh, en)](../../../src/adapters/markdown/sense-editor.ts) 返回 `{raw, id}`，它不推断首见。[bindReading(data, word, block, source, choice)](../../../src/adapters/markdown/reading-binding.ts) 接受唯一的词次选择 `ref` 和可多选的新增格位 `added`。把两者分开才能同时记录同形知识，又不替本句做强制消歧。提交结果使用原文换行符，发现重复关联时抛错。

## 已有词条怎样传回修改（P5 Dev.7–8）

`mode.kind === "edit"` 时，`data` 是打开时的结构化快照，`hits` 是当前原词能匹配的格位，`prior` 是这一次出现已有的选择。`mountMorphologyEditor` 将三者还原成表单初值。`bindingFields` 直接挂在表单根节点，不依赖额外的 `fieldset`。查找字段时按标签定位，不依赖它是第几个下拉框。

保存回调接收 [ExistingChanges](../../../src/adapters/markdown/lesson-entry.ts)。`sense.ref` 是本句的选择。若没有新增格位，`pattern` 和 `note` 表示对这个格位的修改；没有提交该字段表示保留原值，空字符串可清除说明。`draft` 表示写入新坐标；同时存在 `moveFrom` 则表示移动原有事实，而不是多学一个同形格。`wordAt` 再将有变化的确认状态交给 `lessonEntry`。这些字段描述写入差异，不对应几套用户模式。

[spacesForPart](../../../src/domain/lexicon/lexeme.ts) 让界面预览与保存采用同一套空间合并规则。预览不传词典形，真正保存时才为新增空间初始化原型。已有格位的移动由 [correctCell](../../../src/adapters/markdown/correct-cell.ts) 同步调整首见和已指定的词次。`lessonEntry` 不做文件操作；[saveHeadword](../../../src/main.ts) 才检查重名、比较文件快照、写入并在需要时改名。若改名失败，仅在原路径内容仍是本次写入时回滚，避免覆盖并发编辑。
