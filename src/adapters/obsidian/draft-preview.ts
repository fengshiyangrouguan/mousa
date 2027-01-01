import {
  App,
  Component,
  MarkdownRenderer,
  Modal,
  parseLinktext,
} from "obsidian";
import { EditorView } from "@codemirror/view";
import { interceptDraftLinks, wikiTarget } from "./draft-links";

/** 查阅笔记不能调用临时窗格的 openFile：宿主会替换正在编辑的无文件视图。
 * 每次深入双链都使用独立的只读弹窗，Esc 只关闭最上层，底层编辑器无需重新载入。
 */
class DraftPreview extends Modal {
  private readonly component = new Component();
  private closed = false;
  constructor(
    app: App,
    private link: string,
    private from: string,
    private back: () => void,
    private nested = false,
  ) {
    super(app);
  }
  onOpen() {
    this.component.load();
    this.setTitle(this.link);
    const button = this.contentEl.createEl("button", {
      text: this.nested ? "← 返回上页" : "← 返回词条",
    });
    button.onclick = () => this.close();
    const body = this.contentEl.createDiv({ cls: "markdown-rendered" });
    void this.renderNote(body).catch((error) => {
      if (!this.closed) body.setText(`无法预览：${String(error)}`);
    });
  }
  private async renderNote(body: HTMLElement) {
    const { path, subpath } = parseLinktext(this.link);
    const file =
      path && this.app.metadataCache.getFirstLinkpathDest(path, this.from);
    if (!file || file.extension !== "md") {
      body.setText("没有找到可预览的笔记。未新建文件，草稿仍在原处。");
      return;
    }
    const raw = await this.app.vault.cachedRead(file);
    if (this.closed) return;
    // 预览中继续点链接仍按当前笔记路径解析，避免第二次点击绕回工作区导航。
    this.component.register(
      interceptDraftLinks(
        body,
        (el) => el.dataset.href,
        (link) => {
          new DraftPreview(this.app, link, file.path, () => {}, true).open();
        },
      ),
    );
    await MarkdownRenderer.render(
      this.app,
      raw,
      body,
      file.path,
      this.component,
    );
    if (this.closed || !subpath) return;
    const heading = Array.from(body.querySelectorAll("h1,h2,h3,h4,h5,h6")).find(
      (h) => h.textContent?.trim() === subpath.slice(1),
    );
    heading?.scrollIntoView({ block: "nearest" });
  }
  onClose() {
    this.closed = true;
    this.component.unload();
    window.requestAnimationFrame(this.back);
  }
}

export function attachDraftPreview(
  root: HTMLElement,
  app: App,
  sourcePath: string,
  focus: () => void,
) {
  return interceptDraftLinks(
    root,
    (el) => {
      const view = EditorView.findFromDOM?.(el);
      if (!view) return;
      const pos = view.posAtDOM(el);
      const line = view.state.doc.lineAt(pos);
      return wikiTarget(line.text, pos - line.from);
    },
    (link) => new DraftPreview(app, link, sourcePath, focus).open(),
  );
}
