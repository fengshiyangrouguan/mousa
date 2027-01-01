# 07 · 从词条上的一个父节点追到关系表

[上一章：课文汇总](Refresh.md) · [paradigm.ts](../../src/adapters/markdown/paradigm.ts) · [relation-graph.ts](../../src/adapters/obsidian/relation-graph.ts) · [下一章：动手实验](Lab.md)

先在 [main.ts](../../src/main.ts) 找范式命令和 `cleanLegacy`。独立关系栏已退出，录入卡也不写父节点。下面只说明仍可调用的关系表逻辑。

## 在内存里走一遍继承

先只看 [paradigm 的签名](api/paradigm.md)。`rows(raw)` 将表格文本投影到行，非关系行也占位置。要遍历有效边，像 `parents` 那样先过滤 `from` 和 `to`。不要把过滤后数组的索引当作原文件行号。`same` 判断两条边是否相同；只有 `follows_paradigm` 需要额外比较 `system`，因为同一个动词可以在不同系统采用不同范式。

假设表里有 `A —has_stem→ S` 和 `S —follows_paradigm→ P`。`routes(edges)` 先按起点归组，检查 A 的词干，再把可继承的范式路径表现成 `edge.from = A`、`edge.to = P`、`via = S`。它没有新增第三条存储记录。查词根也可经过这一跳；这不是遍历任意深度的图算法。若要删除这条继承关系，先弄清要改 A 与 S，还是要改 S 与 P，后者可能影响更多词条。

同系统的直接指定优先于继承。查看 `Route.conflict` 时要核对当前生效的同系统目标是否不同；`redundant` 则帮助识别与可继承结果重复的直接边。`parents(raw,name)` 只抽出范式和特征，并把 `via` 还原为来源。若想列出全部词根，用它会漏项；应该从 `routes` 查起。

## 现在谁能写文件

范式命令通过 [GraphStore](api/relation-graph.md) 检查并更新关系表。[旧索引清理](api/relation-bar.md) 则由用户主动触发，先预览，再检查文件有没有变化。插件不再为关系栏监听文件、创建节点或重绘图。
