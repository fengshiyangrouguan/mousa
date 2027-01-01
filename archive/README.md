# Moûsa 离线迁移工具包 · a262499

这是删除旧协议前的冻结源码，不是 Obsidian 插件。保留当时的解析器、语言包、迁移脚本、测试和依赖锁；不包含个人笔记或 node_modules。请先解压到独立目录，所有命令在解压根目录运行。可以解压至开发仓库的子目录以复用已经安装的 Node 依赖，也可在有 npm 缓存的机器用 `npm ci --offline` 准备锁定依赖。不要将归档目录放进知识库或正式源码目录。

只对备份副本执行。早期 Markdown 词表先用 `node scripts/preflight.cjs "库根目录"` 只读核对歧义、词次和首见；旧式迁移计划和回滚入口为 `scripts/plan.cjs`、`scripts/migrate.cjs`。P5 结构化 YAML 词条使用 `node scripts/stage-entries.cjs "备份的 02 Lexicon 目录" "尚不存在的暂存目录"`，再用 `node scripts/check-workspace.cjs "暂存目录"` 验证。不要将未核对的结果自动覆盖回原库。历史根目录的 Python 脚本和编译片段仅供考古，不是当前迁移入口。

归档识别的是旧课文界标 `lexis:lesson`。迁入 P7 时需要将完整独立行的起止注释成对改为 `mousa:lesson`，保留句块 ID 和个人笔记。旧 `lexis:evidence` 若存在，只去掉外层注释，保留内部原生双链。正式插件不会再自动读取或改写旧词表。
