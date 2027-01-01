# 关系表的写入边界

[API 索引](../API.md) · [清理依据](../Retirement.md)

[GraphStore](../../../src/adapters/obsidian/relation-graph.ts) 的 `file` 要求路径对应一个文件，`check` 比对打开的编辑缓冲和磁盘，`update` 在提交时再次检查快照。`kindOf` 按目录识别清理对象，不负责扫描全库或创建节点。
