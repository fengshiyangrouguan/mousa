import { MarkdownView } from "obsidian";

/**
 * 仅供隔离库使用。测试的是原生 MarkdownView 能否在没有文件的情况下工作，
 * 0.1.0 直接复用原文窗格，实机触发了容器保护。现在让独立窗格管理
 * 原生视图的打开与卸载，弹窗只借用其正文区域，不移动原文或整个窗格。
 */
export class ScratchView extends MarkdownView {
  /** 为每个打开过的候选保留独立视图，防止 Ctrl+Z 撤销到另一个词条。 */
  static async create(host: HTMLElement, source: MarkdownView, text: string) {
    const workspace = source.app.workspace;
    const previous = new Set<MarkdownView["leaf"]>();
    workspace.iterateAllLeaves((leaf) => {
      previous.add(leaf);
    });
    const leaf = workspace.getLeaf("tab");
    if (leaf === source.leaf || previous.has(leaf))
      throw new Error("没有取得新标签页");
    const initial = leaf.view;
    let draft: ScratchView | undefined;
    try {
      draft = new ScratchView(leaf);
      await draft.mount(host, source, text);
      return draft;
    } catch (error) {
      if (leaf.view === initial) leaf.detach();
      else draft?.release();
      throw error;
    }
  }
  private marker?: Comment;
  saveRequests = 0;
  override async save() {
    this.saveRequests++;
  }
  override async onLoadFile() {
    throw new Error("实验视图禁止载入文件");
  }

  private async mount(host: HTMLElement, source: MarkdownView, text: string) {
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
