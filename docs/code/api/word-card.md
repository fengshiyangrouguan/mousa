# 课文录入 API · 表单、草稿与提交

[API 索引](../API.md) · [从 main.ts 开始](../Write.md)

旧的 `word-card.ts` 和 `legacy-writer.ts` 已在 P5 删除。过去由一个组件完成的任务，现在沿以下接口传递。这里保留原文档地址，便于从旧链接进入。

[openMorphologyEditor(app, context, mode)](../../../src/ui/morphology/table-editor.ts) 创建独立窗口。`mountMorphologyEditor(box, context, mode, initial)` 则把同一套控件装进现有窗口；`initial` 仅预填录入值，不替换原文。`mode.kind` 为 `create` 时回调取得 `NewEntry` 与 `FormDraft`，为 `append` 时只取得 `FormDraft`。当前格位和拼写在点击确认之前都只是内存中的选择。

[bindingFields(panel, data, hits, prior)](../../../src/ui/reading/binding-fields.ts) 返回 `{read, form}`，前者读取当前选择，后者让格位表与多解选择器同步。返回的 `SenseDraft` 包含 `id`、`zh`、`en` 和 `ref`。`id` 为 `new` 表示新增义项，空 `ref` 表示没有指定本次坐标。选择已有义项后修改译文会影响整个词条，切换义项不会立即保存。

[lessonEntry(action, word, block, source, context)](../../../src/adapters/markdown/lesson-entry.ts) 返回 `{name, raw}`。`context` 是最新词典快照；`block` 是句块 ID，`source` 是课文名。函数负责重建候选与验证，不访问 Vault。独立创建只调用同文件中的 `newEntryMarkdown(entry, draft)`。

[saveSense(raw, selected, zh, en)](../../../src/adapters/markdown/sense-editor.ts) 返回 `{raw, id}`，它不推断首见。[bindReading(data, word, block, source, choice)](../../../src/adapters/markdown/reading-binding.ts) 接受唯一的词次选择 `ref` 和可多选的新增格位 `added`。把两者分开才能同时记录同形知识，又不替本句做强制消歧。提交结果使用原文换行符，发现重复关联时抛错。
