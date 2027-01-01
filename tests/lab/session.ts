import {
  DocumentDraft,
  type DocumentTarget,
  type ReadingContext,
} from "../../src/application/document-session";

/** 切换候选不提交也不重置。每次打开弹窗创建一个会话，取消后拒绝迟到的异步回调。 */
export class DocumentSession {
  private readonly drafts = new Map<string, DocumentDraft>();
  private active?: DocumentDraft;
  private closed = false;
  constructor(readonly reading?: ReadingContext) {}
  select(target: DocumentTarget) {
    if (this.closed) throw Error("编辑会话已关闭");
    const draft =
      this.drafts.get(target.id) ?? new DocumentDraft({ ...target });
    this.drafts.set(target.id, draft);
    return (this.active = draft);
  }
  get current() {
    return this.active;
  }
  get otherChanges() {
    return [...this.drafts.values()]
      .filter((d) => d !== this.active && d.dirty)
      .map((d) => d.original.id);
  }
  cancel() {
    this.closed = true;
    this.active = undefined;
    this.drafts.clear();
  }
}
