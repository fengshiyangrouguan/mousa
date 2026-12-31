# 形态重构实施记录

[架构冻结稿](../Morphology-Refactor.md) · [决策记录](../decisions/README.md)

Git 标签 `pre-morphology-v03` 固定开发快照，包括阅读模式原地转换及其并发保护。它不是 Obsidian 正式插件版本，也不是整个知识库备份。对照旧入口可执行 `git show pre-morphology-v03:main.ts`。

## P0 · 可复现基线

`6b8874c` 保存了开发起点，`1bf9859` 记录了搬迁前通过的测试。由于现有的 test.cjs 直接加载磁盘上的 main.js，新入口改为 `npm test`：严格检查 TypeScript，再把每个单元测试和当前插件分别编入临时目录，最后用独立进程运行。样式断言仍读取工作区中的 styles.css。测试不依赖正式 Obsidian 仓库。直接使用 `node test.cjs` 仅限核对已有发布产物。

[18 组旧格式样本](../../tests/fixtures/legacy.ts)使用合成数据而非私人笔记，覆盖名词、动词、形容词、冠词、介词和补充词形。每组只锁定标题、行列、已声明拼写和旧索引的读法，不代表完整范式。额外验证了同形多格、补充表去重、钝音比较。真实笔记的只读预检、人工消歧与回滚演练属于 P5，尚未进行。

## P0.5 · 目录和职责

`415432e` 仅移动 25 个插件模块、修复导入与开发入口，同参数压缩后的插件字节散列与搬迁前一致。`fb0664e` 才开始拆职责。先看 [src/main.ts](../../src/main.ts) 的 `onload()`，沿 `wordAt()` 读到[弹窗](../../src/ui/components/box.ts)和[旧表写入器](../../src/adapters/markdown/legacy-writer.ts)。保存后，词条由[旧格式解析器](../../src/adapters/markdown/legacy-entry.ts)解析，课文汇总仍走 [legacy/lesson.ts](../../src/legacy/lesson.ts)。旧文件保留必要的转导出，避免一次重写全部消费者。

`src/legacy/` 是明确的过渡区域，不是新领域模型。主类仍负责表单编排、刷新和部分持久化操作，未声称已经变成纯装配入口。旧 `fix.py`、`deploy030.py` 和 `migrate.py` 是历史快照工具，引用搬迁前的路径，并非当前构建流程，切勿在正式库执行。日常使用 `npm test`，仅在需要交付时执行 `npm run build`。

## P1 · 已开始，尚未接管插件

第一批交付是[特征注册表及本地化](../code/Schema.md)。它通过测试独立加载古希腊语的 9 个特征和中英文译名。目前 `src/main.ts` 没有加载新语言包，旧笔记格式、UI 和识别结果不会随这份 YAML 改变。

下一步实现形态模板注册与词性引用校验，以 `variant` 和 `nominal` 为第一批输入，再验证三性空间和五维动词的布局与坐标。届时 `gender` 在词条属性中允许通性，三性表通过局部 `allowedValues` 限定三列或三个分区。现有中／被动作为旧录入值保留，不能在迁移时静默拆成两个已确认分析。P2 前确认唯一的形态持久化形式。
