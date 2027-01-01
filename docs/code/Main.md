# 01 · 先读 `Mousa.onload()`，不要从第一行开始

[首页](../../README.md) · [main.ts 源码](../../src/main.ts) · [主类签名](api/main.md) · [下一章：上下文](Context.md)

## 第一遍只回答一个问题：谁把这些函数接起来？

从 [package.json](../../package.json) 的 `build` 脚本看，`main.ts` 是 esbuild 的入口，目标是 CommonJS 的 `main.js`。`obsidian` 和 `@codemirror/*` 留给运行环境提供。`manifest.json` 记录的是插件身份和版本，不是一张命令清单。真正注册命令的是默认导出 `Mousa extends Plugin` 的 `onload()`。所以新增一个菜单命令要找 `addCommand`，改应用启动逻辑要找 `onload`，而不是手改打包后的 `main.js`。

可以把 `Mousa` 当作整个插件的装配者，但不要误以为它只做装配。它既拿着 `this.app` 访问宿主，也持有索引快照、弹窗、定时器，还亲自执行词条与文件的写入。阅读它最有效的方式是分开看三种时刻：现在注册了什么、稍后哪个事件会触发它、最后谁负责撤销它。

```text
Mousa.onload()
  ├─ new ReaderHover(this)                  接收显示、移除卡片的能力
  ├─ mountRelations(this) → updateGraph     挂关系栏，返回通知文件变化的函数
  ├─ mountCoverage(this, texts)             挂课文视图按钮，内部自行注册清理
  ├─ vault.on(...) → watch(file, prev)      文件事件，不在注册时读取所有课文
  ├─ editorBridge(host) → extension, refresh
  ├─ listen(document) + window-open        文档级选区和退出操作
  ├─ registerMarkdownPostProcessor(...)    每个阅读片段独立挂载
  ├─ workspace.onLayoutReady(...)           首次装载与来源维护
  └─ addCommand / action / addRibbonIcon    等待用户操作
```

上图是按职责简化的注册图，不是一个每次刷新都会重跑的顺序函数。比如 `onLayoutReady` 注册回调，回调中的 `void this.loadReading().catch(problem)` 发起异步操作，不意味着 `await plugin.onload()` 返回后就一定有 `readingDB`。已有片段先把 `draw` 放进 `sections`；若数据库已就绪当场绘制，否则由后来的加载回调补画。这也解释了为什么刚打开库时页面能先出现文本，随后才有高亮。

## 第二遍沿三条事件线读

**命令线。** `onload` 末尾的局部函数 `action(id, name, fn)` 用 `editorCallback` 注册需要 `MarkdownView` 的命令，确认视图类型后把 `view` 交给 `fn`。例如 `action("word", …, v => this.word(v))` 最终到 `wordAt(this.context(v), false)`。`edit-form` 经过同一个入口，只多传一个 `true`。相比之下，导入、刷新等使用 `callback`，不靠选区。工作区的 `convert-reading` 也改为 `callback`，自己取当前视图；发布基线仍走 `action`。两条路径的差异可以用 `git diff 45f4196 pre-morphology-v03 -- main.ts` 看见。

**文件线。** 找 `const watch`。一次词条保存先通知 `updateGraph`，再按路径决定是否排队 `loadReading()` 与 `refresh()`。前者维护内存和屏幕，后者可能修改磁盘。语法目录的修改需要汇总，不必重绘每个词；重命名则要检查旧路径和新路径，因为移出一个目录也会使旧索引失效。不要在 `watch()` 中再直接调用一遍 `onload()`，那会重复安装监听器。[第六章](Refresh.md)会拆开看并发机制。

**交互线。** `editorBridge` 收到的是一个含 `db / hover / leave / selection / close / jump` 的对象，而不是整只插件。`db: () => this.readingDB` 故意传函数：如果传初始化时的值，之后重建数据库，编辑器仍会读到旧对象。相反，阅读模式的 `draw(db)` 接受每次重新分发的参数。这是同一个状态在两种视图中的两种传递方式。

## 主类上哪些字段必须一起理解

| 字段 | 谁写入、谁读取 | 如果删除或误用 |
|---|---|---|
| `readingDB`, `dataVersion` | `loadReading` 发布完整快照；视图读快照 | 较慢的旧请求可能覆盖新索引 |
| `sections`, `refreshEditor` | 后处理器登记绘制函数；桥提供编辑器失效通知 | 只更新数据库不会让现有视图自动重画 |
| `blocks`, `intents` | `renderReading` 及 `enterWord` 以 DOM 元素作为 WeakMap 键 | 同形词不能仅用字符串恢复它所在的那一处 |
| `_popover`, `hoverCard`, `hover` | `HoverCard` 持有锚点与展示版本；`ReaderHover` 管计时，`_popover` 只读 | 清 DOM 和取消异步任务是两个动作 |
| `timer`, `running`, `again` | `schedule` 合并短时间事件；`refresh` 串行执行 | 同时写汇总或丢掉运行中到达的更新 |
| `rebuildPending`, `reportPending` | 改名或手动命令标志；下一轮 `refresh` 消费 | 普通刷新与来源重建不再可区分 |
| `readingStopped`, `readingCleanups` | 卸载回调关闭后续结果并恢复已有片段 | 已卸载插件可能重新在旧页面插入节点 |

`dataVersion` 防的是索引请求乱序，`HoverCard.version` 防的是悬浮卡片乱序，`running` 防的是写入重叠。三个问题看起来都是「异步」，但拿一个全局锁把它们合起来会让悬浮操作被全库扫描阻塞。

## 入口附近的工具函数和宿主边界

`v()` 只是 `app.vault` 的短写。`file(path)` 规范化路径并要求结果为 `TFile`，目录或缺失目标会抛错；`files(prefix)` 对所有 Markdown 路径做前缀过滤，所以目录常量保留末尾 `/`。`openFile(f)` 负责导航。若手里只有链接文本，则参考 `bindWord()` 的 `workspace.openLinkText` 分支，不要把带 `#^` 的字符串直接当作文件路径。

`index()` 只读取词条并构造 `Index`，适合临时查询；`relations()` 读取例句、词条和语法，构造 `Relations`，后者已经含有 `index`。`loadReading()` 在此基础上再读取课文，填好每篇的 `learned`。它们不是三个别名。若在每个段落的回调里重新 `await this.index()`，一篇文章就会反复扫描整库。

`day()` 用本地日期，`uid()` 取 UUID 的一部分，`safe()` 校验输入名称；它不负责保证全库名称唯一。`meta(raw)` 只解析文首 YAML，`field(raw,key,value)` 只修改单行字段，缺少文首会抛错。它们不是能保留任意 YAML 结构的编辑器。`q` 是 `JSON.stringify` 的短名，`append` 在笔记结构中追加文本。`problem(e)` 将错误变为 Notice，不负责修复已经成功的前一步。

## `Box` 的回调是读懂主类的关键

[Box extends Modal](../../src/ui/components/box.ts) 是独立的轻量弹窗包装。`note(text)` 放说明，`input(label,value,multi)` 创建可读写的输入控件，`select(label,items)` 返回下拉框，`button(label,fn,stay)` 返回按钮节点。`button` 装配异步 `onclick`，用 `busy` 防双击，等待 `fn()` 成功后才在 `stay` 为假时关闭；异常经 `problem` 提示，`finally` 复位 `busy`。导入窗口的粗切预览用 `stay=true`，因此用户能继续调整。

这导致一个常见误读：`await this.word(v)` 可以只意味着「已准备并打开窗口」，不代表用户按下确认。`convert`、`lemma`、`extractAt` 也有类似的时间分界。若想增加保存后的回调，把它放到确认回调成功路径，而不是 `await this.word(v)` 的下一行。测试里也是先打开，再模拟点击 `ok()`。

## 卸载和第一个调试练习

主类主要通过 `register`、`registerEvent`、`registerDomEvent` 与 `MarkdownRenderChild.onunload` 分散登记释放动作，不靠一个巨大的 `onunload()`。新增长期监听时要明确寿命属于插件、视图、渲染片段还是一次弹窗。一个段落离开屏幕时应撤销该段的注册，不应销毁整库的 `ReaderHover`。

第一次练习可以在 `onload`、`loadReading` 发布快照处、`refresh` 比较新旧字符串处各设一个断点。启动一次，再只改词条释义。预期后两处可能再次命中，而 `onload` 不应重复。若你关心的是「保存按钮为何没有落盘」，跳到[写入章](Write.md)而不是继续跟踪启动流程。
