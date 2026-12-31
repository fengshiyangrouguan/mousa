# `main.ts` · 宿主入口与命令路由

[API 索引](../API.md) · [调用链导读](../Main.md) · [打开源码](../../../src/main.ts)

把 `Mousa` 实例视作持有 Vault、视图与异步任务的对象。`v` 返回 Vault，`files` 按目录前缀筛文件，`file` 要求找到真实 TFile；`index` 仅构造词条索引，`relations` 还读取例句和语法。只想做词形查询时不必触发 `refresh`，它可能写入多篇课文。

从 `onload` 看注册，从 `context` 看编辑器快照，从 `showPopover` 看悬浮展示。下方 `private` 的无类型名字是编译器保留的私有成员占位，并不表示它们没有参数。具体调用见本页末尾。

## 定位实现

[`constructor`](../../../src/ui/components/box.ts#L6) · [`note`](../../../src/ui/components/box.ts#L11) · [`input`](../../../src/ui/components/box.ts#L14) · [`select`](../../../src/ui/components/box.ts#L20) · [`button`](../../../src/ui/components/box.ts#L27) · [`Mousa`](../../../src/main.ts#L123) · [`loadReading`](../../../src/main.ts#L144) · [`enterWord`](../../../src/main.ts#L162) · [`selectTools`](../../../src/main.ts#L171) · [`intentContext`](../../../src/main.ts#L197) · [`insertEvent`](../../../src/main.ts#L234) · [`runTool`](../../../src/main.ts#L240) · [`manageWord`](../../../src/main.ts#L250) · [`showPopover`](../../../src/main.ts#L375) · [`removePopover`](../../../src/main.ts#L592) · [`bindWord`](../../../src/main.ts#L599) · [`renderReading`](../../../src/main.ts#L632) · [`v`](../../../src/main.ts#L667) · [`file`](../../../src/main.ts#L670) · [`files`](../../../src/main.ts#L675) · [`index`](../../../src/main.ts#L680) · [`openFile`](../../../src/main.ts#L689) · [`relations`](../../../src/main.ts#L693) · [`hasPendingEdits`](../../../src/main.ts#L710) · [`schedule`](../../../src/main.ts#L730) · [`paradigm`](../../../src/main.ts#L734) · [`repairSources`](../../../src/main.ts#L785) · [`refresh`](../../../src/main.ts#L826) · [`related`](../../../src/main.ts#L859) · [`relatedAt`](../../../src/main.ts#L862) · [`onload`](../../../src/main.ts#L884) · [`convert`](../../../src/main.ts#L1145) · [`importer`](../../../src/main.ts#L1235) · [`template`](../../../src/main.ts#L1304) · [`context`](../../../src/main.ts#L1309) · [`scan`](../../../src/main.ts#L1336) · [`word`](../../../src/main.ts#L1346) · [`wordAt`](../../../src/main.ts#L1349) · [`extract`](../../../src/main.ts#L1787) · [`extractAt`](../../../src/main.ts#L1790) · [`status`](../../../src/main.ts#L1824) · [`lemma`](../../../src/main.ts#L1846) · [`table`](../../../src/main.ts#L1927) · [`evidence`](../../../src/main.ts#L1961) · [`review`](../../../src/main.ts#L1997)

## 类型与签名

```ts
import { type PickRange } from "./ui/reading/interaction";
import type { MarkdownFileInfo } from "obsidian";
import type { Word } from "./legacy/core";
type Intent = {
    pick: PickRange;
    editor?: MarkdownFileInfo;
};
import { Relations } from "./legacy/lesson";
import { Plugin, TFile, MarkdownView, Editor } from "obsidian";
import { Index } from "./legacy/core";
export default class Mousa extends Plugin {
    _popover: HTMLElement | null;
    private hover;
    private cardVersion;
    private blocks;
    private intents;
    private readingDB?;
    private refreshEditor?;
    private sections;
    private dataVersion;
    private cardAnchor?;
    private closeTools;
    private loadReading;
    private enterWord;
    private selectTools;
    private intentContext;
    private insertEvent;
    private runTool;
    private manageWord;
    showPopover(target: HTMLElement, selection?: Intent, anchor?: DOMRect, selected?: Word, hit?: ReturnType<Index["resolve"]>): Promise<void>;
    removePopover(): void;
    private bindWord;
    private readingStopped;
    private readingCleanups;
    private renderReading;
    v(): import("obsidian").Vault;
    file(path: string): TFile;
    files(prefix: string): TFile[];
    index(): Promise<Index>;
    openFile(f: TFile): Promise<void>;
    relations(): Promise<Relations>;
    private hasPendingEdits;
    private timer?;
    private running;
    private again;
    private schedule;
    paradigm(v: MarkdownView): Promise<void>;
    private rebuildPending;
    private reportPending;
    private repairSources;
    refresh(): Promise<void>;
    related(v: MarkdownView): Promise<void>;
    private relatedAt;
    onload(): Promise<void>;
    convert(v: MarkdownView): Promise<void>;
    importer(): void;
    template(kind: string, title: string): Promise<string>;
    context(v: MarkdownView): {
        raw: string;
        ed: Editor;
        rows: {
            line: string;
            id: string;
            offset: number;
        }[];
        row: {
            line: string;
            id: string;
            offset: number;
        } | undefined;
        f: TFile;
        a: number;
        z: number;
        check: () => void;
        addEvent: (event: string) => void;
        unit: string;
    };
    scan(v: MarkdownView): Promise<void>;
    word(v: MarkdownView, edit?: boolean): Promise<void>;
    private wordAt;
    extract(v: MarkdownView): Promise<void>;
    private extractAt;
    status(v: MarkdownView): Promise<void>;
    lemma(v: MarkdownView): Promise<void>;
    table(v: MarkdownView): Promise<void>;
    evidence(v: MarkdownView): Promise<void>;
    review(v: MarkdownView): Promise<void>;
}
export {};
```

## 私有方法：谁调用，等到什么时候

以下是按调用端整理的简写，`TaskContext` 代表两条入口都能消费的上下文，不是另一个插件可以导入的类。上面的 `constructor`、`note`、`input`、`select`、`button` 属于 [Box 弹窗](../../../src/ui/components/box.ts)，不是 `Mousa` 的方法。

| 方法或函数属性 | 结果与副作用 |
|---|---|
| `loadReading()` | `Promise<void>`。异步构造视图快照；版本已过期时直接返回，不将旧数据交给视图。 |
| `renderReading(el, index, source = "", row?, db?)` | 返回 `() => void`。装饰 DOM 并记录块的坐标；调用返回函数解除映射和装饰。 |
| `bindWord(node, pick)` | `void`。将阅读视图的节点与选择信息接起来，供后续交互使用。 |
| `enterWord(node, pick, editor?)` | `void`。非折叠选区优先；普通进入时交由悬浮控制器计时。 |
| `selectTools(node, pick, rect, editor?)` | `void`。按选择范围决定工具，矩形用作浮层锚点。 |
| `closeTools()` | `void`。这是箭头函数字段，可作为回调传递；取消悬浮计时并移除当前卡片。 |
| `intentContext(intent)` | 异步返回满足 `TaskContext` 的对象。重新定位并验证来源，保留再次检查和按需写事件的闭包；来源不再一致时拒绝操作。 |
| `runTool(intent, action)` | `Promise<void>`。识别 `word`、`edit`、`extract`、`related`。管理已有绑定走独立的 `manageWord`，不是第五个 action。 |
| `wordAt(ctx, edit = false)` | `Promise<void>`。解析选词并装配表单；写入发生在确认回调内。`edit` 控制进入已有记录的编辑路径。 |
| `manageWord(intent)` | `Promise<void>`。按选中词次列出绑定与事件，具体修改在内部 `patch` 路径。 |
| `insertEvent(ed, event)` | `void`。操作编辑器中的课文受管标记前区域，阅读模式无编辑器时不能调用。 |
| `extractAt(ctx)`、`relatedAt(ctx)` | 均返回 `Promise<void>`。前者准备摘录并等待用户另行确认，后者查找重叠来源。 |
| `hasPendingEdits(file, snapshot)` | `boolean`。检查打开视图的内容；不是对磁盘的加锁操作。 |
| `schedule()` | `void`。重置 300 毫秒计时器。需要观察本轮写入完成时要跟进 `refresh`，不能等待这个函数。 |
| `repairSources(report)` | `Promise<void>`。收集来源并尝试修复文件，`report` 控制反馈，不能用它切换成只读预览。 |

## 文件级函数：哪些可以脱离宿主读

`meta(raw)` 解析开头的 YAML，`field(raw,key,value)` 更新或追加一行属性并返回完整文本，缺少属性区时抛错。`safe(s)` 校验文件名，不负责检查库中是否重名。`problem(e)` 则依赖宿主，用 `Notice` 展示错误。`field`、`remember`、`record`、`verbTable` 和 `append` 已提取至[旧格式写入器](../../../src/adapters/markdown/legacy-writer.ts)，它们不依赖宿主。

`remember(raw,id,n,form,label,sense = "")` 按句块与词序写入或替换人工记录。`record(raw,form,slots)` 接受形如 `行号:列号` 的数组，按原表的分隔符切片，只允许写空格；所有格位处理完后才清理空补充行。两个函数都返回新字符串，前者改变一个位置的解释，后者改变后续所有课文可识别的形式。`analyses(labels)` 对标签去重并去除非格位标志。`verbTable(title,imperative)` 生成空表，命令式略去第一人称。`append(raw,s)` 保证新增内容尽量排在旧反向索引前。

## 将公开命令映射到具体实现

`scan(v)` 只计数；`review(v)` 用同一组句块组织未连接词次、已关联词条及例句，并为待处理项注册定位按钮。若你想练习只读 API，从两者之间抽出一个「只看当前句」的命令最合适，见[实验二](../Lab.md)。`word`、`extract`、`related` 都把编辑视图适配后转发到对应的 `At` 方法。`status`、`lemma`、`table` 直接针对词条工作，`evidence` 针对语法文档，`paradigm` 则要检查关系表。新增操作前先确定它依赖哪类文件，不能因为都收 `MarkdownView` 就假设能在任何笔记执行。
