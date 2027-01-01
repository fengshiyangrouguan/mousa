import type { DocumentDraft } from "../../application/document-session";
import { attachDraftPreview } from "../../adapters/obsidian/draft-preview";
import { MarkdownView } from "obsidian";
import { ScratchView } from "../../adapters/obsidian/scratch-view";
import {
  DocumentSession,
  type DocumentTarget,
} from "../../application/document-session";
import { planBlankSense } from "../../adapters/markdown/sense-editor";
import { senses } from "../../adapters/markdown/senses";
import { searchKey } from "../../adapters/markdown/supplements";
import { lexemeQuery } from "./search";

export interface Candidate extends DocumentTarget {
  path?: string;
  label: string;
  keys: string[];
  isNew?: boolean;
  /** 延迟到第一次真正打开候选时再创建草稿，避免编辑旧笔记时访问新建模板。 */
  prepare?: () => Promise<Candidate>;
}

/** 只负责工作台正文区，不打开文件、不提交词次。候选由外层提供，实验数据不会进入正式词典。 */
export class DocumentPane {
  private readonly views = new Map<
    string,
    { host: HTMLElement; view: ScratchView }
  >();
  private readonly list: HTMLSelectElement;
  private readonly selectSense: HTMLSelectElement;
  private readonly add: HTMLButtonElement;
  private readonly message: HTMLElement;
  private readonly container: HTMLElement;
  private pending?: Promise<ScratchView>;
  private busy = false;
  private closed = false;
  constructor(
    root: HTMLElement,
    private source: MarkdownView,
    private session: DocumentSession,
    candidates: Candidate[],
    private readonly onDraft?: (draft: DocumentDraft) => void,
  ) {
    const toolbar = root.createDiv();
    toolbar.style.cssText =
      "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px";
    const search = toolbar.createEl("input", {
      type: "search",
      placeholder: "检索词条",
    });
    const list = (this.list = toolbar.createEl("select"));
    list.setAttribute("aria-label", "关联词条");
    const choice = (this.selectSense = toolbar.createEl("select"));
    choice.setAttribute(
      "aria-label",
      session.reading ? "本次义项" : "定位义项",
    );
    // 独立词条没有关联目标。保留义项导航和新增按钮，共用后面的正文编辑会话。
    if (!session.reading && candidates.length === 1)
      search.hidden = list.hidden = true;
    this.add = toolbar.createEl("button", { text: "新增义项" });
    this.message = root.createDiv();
    this.container = root.createDiv();
    // 无文件视图不一定收到宿主文件事件，原生输入完成后也核对正文。
    this.container.addEventListener("input", () =>
      queueMicrotask(() => this.refresh()),
    );
    // 筛选只改变可选项，绝不自动改绑当前目标。没有匹配时也保留新建入口。
    const filter = () => {
      const { matches } = lexemeQuery(search.value);
      list.empty();
      for (const c of candidates)
        if (c.isNew || c.keys.some((k) => matches(searchKey(k))))
          list.createEl("option", { text: c.label, value: c.id });
      list.value = session.current?.original.id ?? "";
    };
    filter();
    search.oninput = filter;
    list.onchange = () => {
      const target = candidates.find((t) => t.id === list.value);
      if (target) void this.show(target);
    };
    choice.onchange = () => {
      const draft = session.current,
        editor = this.active?.view.editor;
      if (!draft || !editor) return;
      const item = senses(editor.getValue()).find((s) => s.id === choice.value);
      if (!item) return;
      draft.senseId = item.id;
      editor.setCursor(editor.offsetToPos(item.from));
      editor.focus();
    };
    this.add.onclick = () => {
      const draft = session.current,
        editor = this.active?.view.editor;
      if (!draft || !editor) return;
      try {
        const plan = planBlankSense(editor.getValue());
        editor.replaceRange(plan.insert, editor.offsetToPos(plan.at));
        draft.senseId = plan.id;
        this.refresh();
        editor.setCursor(editor.offsetToPos(plan.cursor));
        editor.focus();
      } catch (error) {
        this.message.setText(String(error));
      }
    };
  }
  /** 保存前同步读取编辑器，不能依赖尚在队列中的输入事件。 */
  snapshot() {
    if (this.busy || this.closed || !this.active)
      throw Error("请等待词条载入完成");
    if (this.list.value !== this.session.current?.original.id)
      throw Error("请清空检索或明确选择要保存的词条");
    this.refresh();
    return this.session.current!;
  }
  private get active() {
    const target = this.session.current;
    return target && this.views.get(target.original.id);
  }
  /** 原生撤销、粘贴和键盘输入都从同一事件回读。未找到已选编号时不擅自改为第一义。 */
  refresh() {
    const draft = this.session.current,
      page = this.active;
    if (this.closed || !draft || !page) return;
    draft.text = page.view.editor.getValue();
    this.onDraft?.(draft);
    const items = senses(draft.text);
    const duplicate = new Set(items.map((s) => s.id)).size !== items.length;
    this.selectSense.empty();
    for (const item of items)
      this.selectSense.createEl("option", {
        value: item.id,
        text: `${item.id} · ${item.zh || item.en || "待填写"}`,
      });
    this.selectSense.value = draft.senseId ?? "";
    this.selectSense.disabled = duplicate || !items.length;
    this.add.disabled = duplicate;
    this.message.setText(
      duplicate
        ? "义项编号重复，请修正正文"
        : draft.senseId && !this.selectSense.value
          ? `未找到义项 ${draft.senseId}，请撤销或重新选择`
          : "",
    );
  }
  async show(target: Candidate) {
    if (this.closed || this.busy) return;
    this.busy = this.list.disabled = true;
    this.refresh();
    const old = this.active;
    try {
      let page = this.views.get(target.id);
      if (!page) {
        if (target.prepare) target = await target.prepare();
        if (this.closed) return;
        const host = this.container.createDiv({
          cls: "workspace-leaf-content",
        });
        host.setAttribute("data-type", "markdown");
        host.style.cssText =
          "position:relative;height:33vh;overflow:auto;display:flex;flex-direction:column";
        try {
          this.pending = ScratchView.create(host, this.source, target.text);
          const view = await this.pending;
          if (this.closed) {
            view.release();
            return;
          }
          view.register(
            attachDraftPreview(
              host,
              this.source.app,
              target.path ?? this.source.file?.path ?? "",
              () => {
                if (!this.closed && this.active?.view === view)
                  view.editor.focus();
              },
            ),
          );
          page = { host, view };
          this.views.set(target.id, page);
        } catch (error) {
          host.remove();
          throw error;
        }
      }
      if (old) old.host.style.display = "none";
      page.host.style.display = "flex";
      this.session.select(target);
      this.refresh();
      page.view.leaf.onResize();
      page.view.editor.focus();
    } catch (error) {
      this.message.setText(`无法打开草稿：${String(error)}`);
    } finally {
      this.pending = undefined;
      this.list.value = this.session.current?.original.id ?? "";
      this.busy = this.list.disabled = false;
    }
  }
  async release() {
    this.closed = true;
    // 快速关闭时等待正在挂载的窗格自行退出，再恢复原文焦点。
    await this.pending?.catch(() => undefined);
    const active = this.source.app.workspace.getActiveViewOfType(MarkdownView);
    const restore = [...this.views.values()].some((p) => p.view === active);
    for (const page of this.views.values()) page.view.release();
    this.views.clear();
    this.session.cancel();
    return restore;
  }
}
