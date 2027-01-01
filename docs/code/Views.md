# 05 · 一个词如何同时出现在两种视图

[上一章](Write.md) · [渲染器签名](api/reading-renderer.md) · [编辑器桥](api/editor-bridge.md) · [下一章](Refresh.md)

## 先找共用计算，再读两套界面

假设你想给所有「待确认」词条加一个特殊标记。最不理想的做法是在阅读 DOM 和编辑器的 `mouseover` 各查一遍词典。两条路径本来就共享 [plan()](../../src/ui/reading/reading-renderer.ts)。先在 [wordData()](../../src/ui/reading/interaction.ts) 检查 `entry?.pending`，生成稳定的 `data-` 属性，再让两套适配器带到界面。这样不用在 CSS 里猜测一个中文提示的含义，也不需要为标记改正文。

`plan(index,source,row,db?,learned?)` 返回 `{text,positions,words,spans}`。它先做 `projection`，过滤代码与无效写法，再为每个可显示词生成 `word/start/end/raw/attrs`。`start/end` 属于可见文本，`raw` 属于该行源码。`attrs` 包括词条路径、原词、句块、位置、分析与样式；`spans` 是 `waves` 合并后的可见例句范围。这里没有创建 DOM，也不会打开文件。一个画面问题若能在 `plan()` 的输出复现，就不必先启动 Obsidian 调试。

## 阅读模式：把临时装饰装上去，也要知道如何取下来

`Mousa.onload()` 的 Markdown 后处理器先按 `context.sourcePath` 分流。词条页调用 [markDual](api/form-table.md)，课文与例句才进入高亮流程。`getSectionInfo` 给出片段位置，`sentences` 提供可写句块。局部 `draw(db)` 把 `strip(row.line)` 与段落文字配对，已消费的候选从 `pending` 移除。课文找不到可靠行就跳过；语料可以只读装饰，不伪造课文 ID。

`renderReading` 将宿主能力注入 `renderBlock`：`hooks.bind` 接到 `bindWord`，`hooks.link` 只接受元数据缓存解析到词典目录的目标。`renderBlock` 遍历文本叶子，避开代码、已有高亮等不应该重复处理的位置，返回清理函数。`renderReading` 另在 `blocks` 记录段落到原句与位置映射，清理时先删除映射再撤销装饰。`draw` 重跑之前会先恢复旧结果，`MarkdownRenderChild` 卸载后还要移除该片段的绘制回调。

阅读中的 `bindWord` 对未关联词也注册悬浮，但没有词条路径时不注册跳转。已关联词可以单击，另开标签由修饰键或中键决定，存在有效选区时不抢走选择。文档级 `mouseup` 通过 `selectionFromDOM(range,blocks)` 计算两个端点；只有同一来源和同一阅读根节点的选区才继续。选区最后一个有效矩形用作卡片锚点，不用于持久定位。

## 编辑器：为什么不能复用 `renderBlock` 的 DOM 操作

CodeMirror 维护自己的文档与视图。`editorBridge(host)` 内部的 `decorate(view)` 遍历 `visibleRanges`，按 `readLine` 找可识别行，然后把 `line.from + word.raw` 作为装饰起点。直接替换编辑器的文本节点，可能在下一次更新时丢失，且会使光标和选区不一致。`Decoration.mark` 只改变显示。语料额外用 `excludedLines` 排除属性、代码与注释；课文则要求有句块标记。

`ViewPlugin.fromClass` 中的匿名类拥有每个编辑窗口自己的状态。构造时登记 `view` 并生成装饰，`update` 因文档、视口、来源路径或显式刷新 effect 变化重新计算。`snapshots` 以不可变 `Text` 为键，还要比较 `db` 身份，因为没改课文时也可能改了词条。`refresh()` 向已登记视图派发 effect，而不是插入一个空字符迫使更新。`destroy` 移除视图、断开表格观察器并清定时器。

编辑器普通单击必须允许落光标，因此跳转要求 Ctrl 或 Cmd 且没有选区。拖选期间 `dragging` 阻止过早弹出工具；选区提交后才安排读取。`host.selection` 比阅读模式多传一个 `MarkdownFileInfo`，这正是后续能用编辑器的未保存快照而非磁盘文件的原因。

## 悬浮与选区是两种进入同一卡片的方式

`enterWord(node,pick,editor?)` 在有可靠句块时将 `Intent` 放入 WeakMap，再交给 [ReaderHover.enter](api/reader-hover.md)，当前延迟 360ms。`selectTools` 则已经有显式选区和矩形，调用 `selectedWord` 和 `resolveWord` 后直接打开 `showPopover`。一次选中多词时没有 `selected`，于是 `sentence = !!selection && !selected` 进入例句操作。没有词条也没有可写意图时直接返回，防止给只读文本一个不能完成的按钮。

`showPopover` 先调用 `HoverCard.begin` 使旧卡片失效，再读取词条。`presentHover` 生成工具栏与内容，`HoverCard` 负责绘制。详见 [P3.5 展示与渲染](Rendering.md)。义项优先级是显式锚点、词次记录、默认 `01`。有已编号义项与完全没有编号义项时，取释义的回退路径不同。形态分析先过滤到当前词条，若有仍合法的本次选择只显示该项，否则展示候选。这里只展示 `parents()` 提供的父节点摘要，不负责推导范式。改动默认义项时请对照 `lesson.occurrenceSense`，当前两个地方都含类似判断。

异步加载期间鼠标可能已离开。`ReaderHover.leave` 可以取消尚未打开的请求，`scheduleHide` 给鼠标从单词移到卡片留出 220ms，`keepOpen` 撤销关闭计时。主类 `removePopover` 委托 `HoverCard.remove()` 递增卡片版本，让已经开始的文件读取即使晚到也不能重新挂上旧卡。`dispose` 清理时序状态，实际移除节点由 `HoverCard` 完成。调整打开延迟看 `enterWord`，调整关闭宽限看 `ReaderHover`，不要把两者都改成一个全局延迟。

## 定位、样式和视图范围

[reader-frame-geometry](api/reader-frame-geometry.md) 的 `overlayDocumentFor` 找挂载文档，`readerRectInDocument` 逐层考虑框架边框和缩放。再由 [positionBrowserSelectionPill](api/selection-position.md) 计算水平居中、下方空间不足时的翻转，最后交给 `positionSelectionPill` 做视口约束。不要拿一个窗口的鼠标坐标直接放进另一个窗口的 `document.body`。

[mountCoverage](api/coverage.md) 给每个课文视图加按钮，只切换容器上的 `mousa-show-linked`。`mousa-new` 是数据判断，前者是临时显示范围。添加新的阅读透镜时，若只是改变呈现，先模仿这个边界；若要改变候选集合，才去索引层。颜色与纹理的输入在 [markers.json](../../markers.json) 和 [build-styles.cjs](../../build-styles.cjs)，不要只修改 `styles.css` 的生成尾部。

**排错顺序。** 两种视图都错，先看 `wordData` 与 `plan`；只有阅读模式错，比较 `strip(row.line)` 和实际段落；只有编辑模式错，比较 `raw`、`line.from` 和刷新 effect；卡片内容正确却显示在旧位置，最后才查锚点、计时器和窗口换算。
