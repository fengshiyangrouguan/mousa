import { MarkdownView, Modal, Notice, Plugin } from "obsidian";

/**
 * 仅供隔离库使用。测试的是原生 MarkdownView 能否在没有文件的情况下工作，
 * 0.1.0 直接复用原文窗格，实机触发了容器保护。现在让独立窗格管理
 * 原生视图的打开与卸载，弹窗只借用其正文区域，不移动原文或整个窗格。
 */
class ScratchView extends MarkdownView {
  private marker?: Comment;
  saveRequests = 0;
  override async save() {
    this.saveRequests++;
  }
  override async onLoadFile() {
    throw new Error("实验视图禁止载入文件");
  }

  async mount(host: HTMLElement, source: MarkdownView, text: string) {
    this.requestSave = () => {
      this.saveRequests++;
    };
    await this.leaf.open(this);
    // 宿主可以先将新视图接入文档。已经连接 DOM 本身并不意味着复用了原文。
    if (this.leaf.view !== this || source.leaf.view !== source)
      throw new Error("打开后窗格与视图不对应");
    if (this.file) throw new Error("临时视图意外绑定了文件");
    if (
      source.containerEl === this.containerEl ||
      source.containerEl.contains(this.contentEl)
    )
      throw new Error("临时视图复用了原文容器");
    if (!this.containerEl.contains(this.contentEl))
      throw new Error("临时正文未挂载在新窗格");
    if (!this.editor || this.editor === source.editor)
      throw new Error("临时视图没有独立编辑器");
    if (this.getMode() !== "source")
      throw new Error("临时视图处于阅读模式，请将新标签页的默认模式设为编辑");
    this.marker = host.ownerDocument.createComment("Moûsa Lab 临时正文原位");
    this.contentEl.before(this.marker);
    host.appendChild(this.contentEl);
    this.setViewData(text, true);
    this.leaf.onResize();
    if (this.editor.getValue() !== text) throw new Error("草稿载入不完整");
  }
  release() {
    // 归还正文后交给宿主关闭；用户若已把临时页换成其他笔记，不能关闭那个页面。
    if (this.leaf.view !== this) return;
    this.marker?.replaceWith(this.contentEl);
    this.leaf.detach();
  }
}

class Probe extends Modal {
  private closed = false;
  private mounted?: Promise<void>;
  private draft?: ScratchView;
  // 只读快照用于验证；关闭后绝不以旧快照覆盖文件或恢复用户的其他编辑。
  private readonly origin;
  constructor(
    private source: MarkdownView,
    private done: () => void,
  ) {
    super(source.app);
    this.origin = {
      text: source.editor.getValue(),
      file: source.file,
      scroll: source.editor.getScrollInfo(),
      cursor: source.editor.getCursor(),
    };
  }
  onOpen() {
    this.setTitle("P5.5 · Lab 0.2.0 · 临时草稿（不保存）");
    const status = this.contentEl.createEl("p", {
      text: "正在载入独立编辑器…",
    });
    const host = this.contentEl.createDiv();
    host.addClass("workspace-leaf-content");
    host.setAttribute("data-type", "markdown");
    host.style.cssText =
      "position:relative;height:45vh;overflow:auto;display:flex;flex-direction:column";
    this.contentEl.createEl("button", { text: "取消并核对原文" }).onclick =
      () => this.close();
    this.mounted = this.start(host, status).catch((error) => {
      status.setText(`实验未通过：${String(error)}`);
      console.error("Moûsa Lab 0.2.0", error);
    });
  }
  private async start(host: HTMLElement, status: HTMLElement) {
    const workspace = this.app.workspace;
    // 先记下现有窗格，防止宿主复用已有标签；拒绝时不得清理用户的标签。
    const previous = new Set<MarkdownView["leaf"]>();
    workspace.iterateAllLeaves((leaf) => {
      previous.add(leaf);
    });
    const leaf = workspace.getLeaf("tab");
    if (leaf === this.source.leaf || previous.has(leaf))
      throw new Error("没有取得新标签页");
    const initial = leaf.view;
    try {
      this.draft = new ScratchView(leaf);
      await this.draft.mount(host, this.source, this.origin.text);
    } catch (error) {
      if (leaf.view === initial) leaf.detach();
      else this.draft?.release();
      this.draft = undefined;
      throw error;
    }
    const draft = this.draft;
    if (this.closed) return;
    draft.editor.setCursor(this.origin.cursor);
    draft.editor.focus();
    status.setText("请试写 [[第、#名、**粗体**，测试撤销，等待几秒后取消。");
  }
  onClose() {
    if (this.closed) return;
    this.closed = true;
    void this.verify()
      .catch((error) => new Notice(`核对失败：${String(error)}`))
      .finally(this.done);
  }
  private async verify() {
    // 即使打开后立刻按 Esc，也等原生初始化结束再释放，避免回调抢回焦点。
    await this.mounted;
    const wasActive =
      this.app.workspace.getActiveViewOfType(MarkdownView) === this.draft &&
      !!this.draft;
    this.draft?.release();
    const { file, text, scroll, cursor } = this.origin;
    const source = this.source;
    if (
      !file ||
      source.leaf.view !== source ||
      source.file !== file ||
      source.editor.getValue() !== text
    )
      throw new Error("源视图或正文已变动，未尝试覆盖");
    if (wasActive)
      this.app.workspace.setActiveLeaf(source.leaf, { focus: true });
    if (this.app.workspace.getActiveViewOfType(MarkdownView) === source) {
      source.editor.focus();
      source.editor.setCursor(cursor);
      source.editor.scrollTo(scroll.left, scroll.top);
    }
    // 给可能的延时自动保存留出时间。只比较，不回滚，避免掩盖实验失败。
    await new Promise((resolve) => window.setTimeout(resolve, 3200));
    const disk = await this.app.vault.read(file);
    if (
      disk.replace(/\r\n/g, "\n") !== text ||
      source.editor.getValue() !== text
    )
      throw new Error("磁盘内容或原文与打开时不一致");
    new Notice(
      this.draft
        ? `原文及磁盘核对一致。草稿拦截保存请求 ${this.draft.saveRequests} 次。`
        : "初始化未通过；原文及磁盘未变化。",
    );
  }
}

export default class WorkspaceLab extends Plugin {
  private probe?: Probe;
  onload() {
    this.register(() => this.probe?.close());
    this.addCommand({
      id: "draft",
      name: "打开隔离草稿",
      editorCallback: () => {
        const source = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (
          !source ||
          source.file?.path !== "试读.md" ||
          source.getMode() !== "source"
        ) {
          new Notice("请先在编辑模式打开隔离库中的试读.md");
          return;
        }
        if (this.probe) return;
        this.probe = new Probe(source, () => {
          this.probe = undefined;
        });
        this.probe.open();
      },
    });
  }
}
