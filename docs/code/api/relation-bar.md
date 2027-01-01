# 旧关系栏的退出

[API 索引](../API.md) · [清理依据](../Retirement.md)

[cleanLegacy](../../../src/ui/relations/clean-legacy.ts) 是原模块保留的手动清理入口。它先预览旧自动索引，再核对目标文件和关系表，防止覆盖预览后的改动。没有自动清理或关系栏挂载。
