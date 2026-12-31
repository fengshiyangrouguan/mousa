# 开发、验证与发布

[首页](../README.md) · [数据边界](Architecture.md) · [进度看板](Status.md)

## 三个目录，三个不同职责

开发仓库为 `E:\project\mousa`，包含 `.git`、TypeScript、构建脚本、测试和此 Wiki。个人学习库为 `E:\Knowledge\语言与文字\古希腊语`。Obsidian 实际加载的是学习库下的 `.obsidian\plugins\mousa-ancient-greek`，而不是开发仓库。移动仓库不会自动升级插件，运行测试也不需要写入个人笔记。

旧工作路径 `work/lexis` 不再是开发入口。历史备份、上游研究副本和先前发布时的临时目录不是主仓库。不要运行旧的 `deploy030.py`、`migrate.py` 来发布当前版本：这些是特定历史阶段的迁移脚本，含旧路径和旧插件名。也不要用整个仓库覆盖安装目录，否则插件自己的备份和配置很容易丢失。

## 从一个可复现的状态开始

迁移时使用 Node.js 24.11.0 和 npm 11.6.1 验证；这是一次测试环境记录，不是最低版本声明。先看当前分支和未提交差异，再决定要测正式版本还是正在开发的版本。新检出目录没有依赖时运行 `npm ci`。已有可用依赖的工作区不必每次重装。示例使用 PowerShell：

```powershell
Set-Location -LiteralPath 'E:\project\mousa'
git status -sb
git log -1 --oneline
git diff --stat
node -v
npm -v
```

`main.ts` 是插件入口。`npm run build` 先调用 `build-styles.cjs`，再用 esbuild 将入口打包为 `main.js`，Obsidian 和 CodeMirror 由宿主提供。`styles.css` 同时含手写区和生成区；调整词性颜色和示例优先改 `markers.json`，调整生成规则改脚本。生成边界以后的手工修改会在下次构建时消失。

```powershell
& .\node_modules\.bin\tsc --noEmit --target es2022 --moduleResolution bundler --module esnext --skipLibCheck --strict main.ts
if ($LASTEXITCODE) { throw '类型检查失败' }
npm test
if ($LASTEXITCODE) { throw '构建或测试失败' }
git diff --check
git status -sb
```

`npm test` 会重新构建，因而可能改变被跟踪的 `main.js`、`styles.css`。只想验证当前已有的 bundle，使用 `node test.cjs`，但它不能证明磁盘上的 TypeScript 已被编译。迁移时刻意选择后者配合单独类型检查，使原有工作区字节保持不变。若有其他人尚未完成的修改，不要把工作区生成物当成正式发布物。

## 如何只验证一个提交

需要确认已发布功能时，可以从指定提交导出到一个全新的临时目录。这样既不必重置工作区，也不会顺带发布未完成的交互。下面以 0.13.4 对应的代码为例，后续版本应更换提交号。这不是另一个长期开发仓库。

```powershell
$check = Join-Path $env:TEMP ('mousa-check-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $check | Out-Null
git archive --format=zip -o "$check\source.zip" cce8b58
Expand-Archive -LiteralPath "$check\source.zip" -DestinationPath "$check\src"
Push-Location "$check\src"
try {
  npm ci
  if ($LASTEXITCODE) { throw '依赖安装失败' }
  npm test
  if ($LASTEXITCODE) { throw '发布验证失败' }
} finally { Pop-Location }
```

## 在独立测试库安装

先准备空白测试库。按[目录约定](Architecture.md)建立 `01 Reading/Athenaze/`、`02 Lexicon/`、`04 Grammar/`、`07 Corpus/Sentences/`、`90 Templates/` 和需要的构词节点目录。把仓库 `templates/` 中的模板放进测试库 `90 Templates/`。如需测试构词关系，在 `06 Relations/构词关系.md` 建立[示例表头](Relations.md)，准备对应节点。节点样本在 `nodes/`，需按库内实际的 `03 Morphology/` 子目录组织。已有学习库中的个性化模板和关系表不能直接覆盖。

在测试库 `.obsidian/plugins/mousa-ancient-greek/` 放入同一构建的 `main.js`、`styles.css`、`manifest.json`。检查 manifest 中的 ID，启用 Moûsa。Style Settings 提供纹理和双数等配置面板。不要同时启用旧 Lexis 来验证同一段文本，否则难以区分是谁创建了悬浮层。

## 测试通过后仍要亲手看的内容

`test.cjs` 使用内存仓库、模拟的 Obsidian API、DOM 和编辑器测试交互。它适合验证规则、并发保护和 Markdown 写入边界，不能替代真实主题中的视觉检查。建议在独立库做一次从原稿到例句的闭环：导入两句，创建一个词条，给第二个形式补格，切换全部关联，跨句摘录并反查，再在另一个分栏修改释义。保存后核对表格、原文、个人笔记和光标。关闭插件，原文应仍可阅读，临时界面应消失。

发布前核对版本号、代码差异和生成物来源。先将正式插件目录备份到库外，再仅替换同一发布构建的三件文件，核对 SHA-256 后重新启用。出现异常先禁用插件，恢复备份中的对应文件。若发布包含数据迁移，回滚插件不等于回滚笔记，必须另有数据备份和还原步骤。

## 来源和后续维护

复用的悬浮计时、几何定位等部分见[第三方来源](../THIRD_PARTY_NOTICES.md)和[上游许可](../LICENSE-Obsidian-Lexis.txt)。新增移植代码时记录上游路径、版本和改动，不把希腊语词形引擎与上游知识模型混为一谈。新增功能的提交应同时更新对应模块页和[总进度](Status.md)，注明读写位置、用户能观察到的结果、失败时的保护及验证方式。
