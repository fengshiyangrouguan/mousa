import { MarkdownView, Modal, Notice, Plugin } from "obsidian";

/**
 * 仅供隔离库使用。测试的是原生 MarkdownView 能否在没有文件的情况下工作，
 * 而非把当前笔记的编辑器移进弹窗。构造时借用宿主 leaf，但不替换其 view，
 * 不调用 openFile，也不把源文件赋给草稿。若宿主不支持此用法，直接报告失败。
 */
class ScratchView extends MarkdownView {
  private ownsContainer = false;
  saveRequests = 0;
  override async save() {
    this.saveRequests++;
  }
  override async onLoadFile() {
    throw new Error("实验视图禁止载入文件");
  }

  async mount(host: HTMLElement, text: string) {
    if (
      this.containerEl.isConnected ||
      this.containerEl === this.leaf.view.containerEl
    )
      throw new Error("宿主没有分配独立容器");
    this.requestSave = () => {
      this.saveRequests++;
    };
    host.appendChild(this.containerEl);
    this.ownsContainer = true;
    this.load();
    await this.onOpen();
    if (this.file || this.getMode() !== "source")
      throw new Error("未获得无文件的编辑视图，请在编辑模式下重试");
    this.setViewData(text, true);
    if (this.editor.getValue() !== text) throw new Error("草稿载入不完整");
  }

  async release() {
    if (!this.ownsContainer) return;
    this.ownsContainer = false;
    try {
      await this.onClose();
    } finally {
      this.unload();
      this.containerEl.remove();
    }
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
    this.setTitle("P5.5 · 临时草稿（不保存）");
    const status = this.contentEl.createEl("p", {
      text: "正在载入独立编辑器…",
    });
    const host = this.contentEl.createDiv();
    host.style.cssText = "position:relative;height:45vh;overflow:auto";
    this.contentEl.createEl("button", { text: "取消并核对原文" }).onclick =
      () => this.close();
    this.mounted = this.start(host, status).catch((error) => {
      status.setText(`实验未通过：${String(error)}`);
    });
  }
  private async start(host: HTMLElement, status: HTMLElement) {
    const draft = (this.draft = new ScratchView(this.source.leaf));
    await draft.mount(host, this.origin.text);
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
    await this.draft?.release();
    const { file, text, scroll, cursor } = this.origin;
    const source = this.source;
    if (
      !file ||
      source.leaf.view !== source ||
      source.file !== file ||
      source.editor.getValue() !== text
    )
      throw new Error("源视图或正文已变动，未尝试覆盖");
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
      `原文及磁盘核对一致。草稿拦截保存请求 ${this.draft?.saveRequests ?? 0} 次。`,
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
