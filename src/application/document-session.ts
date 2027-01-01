import type { Coordinate } from "../domain/morphology/space";
import type { CellReference, MorphologyData } from "../domain/morphology/data";
import type { FormDraft } from "../domain/morphology/record-draft";

/** 没有原句表示从独立词条进入，不得凭空补造课文事件。 */
export interface ReadingContext {
  readonly path: string;
  readonly sentence: string;
  readonly form: string;
  readonly ordinal: number;
  readonly blockId?: string;
}
export interface DocumentTarget {
  /** 由调用方提供稳定身份，而不是下拉框的位置或可修改的词典形。 */
  readonly id: string;
  readonly text: string;
  readonly senseId?: string;
  readonly morphology?: MorphologyData;
  /** 仅用于课文入口的初始焦点，不是草稿变更，也不单独持久化。 */
  readonly initialCell?: CellReference;
  /** 旧版属性只投影为界面标签，不把同一信息再写一遍到笔记。 */
  readonly inheritedTags?: readonly string[];
  readonly owners?: ReadonlyMap<string, string>;
}

/** 原格与新选空格分开存储。只取消原格并不表示删除，保存时必须有唯一落点。 */
export interface WorkspaceForm extends FormDraft {
  source?: { at: Coordinate; move: boolean };
}

/** 每一个候选独占自己的正文和格位。面板只对草稿做局部修改，关闭时不回写原文。 */
export class DocumentDraft {
  text: string;
  senseId?: string;
  private readonly pages = new Map<string, Map<string, WorkspaceForm>>();
  constructor(readonly original: DocumentTarget) {
    this.text = original.text;
    this.senseId = original.senseId;
  }
  /** 只用于提示已移除标签的草稿，不能用来自动恢复标签或推断本次分析。 */
  get editedParts() {
    return [...this.pages.keys()];
  }
  // 词性不同但模板相同的两个页面也不能共用输入。仅浏览页面不会建立任何记录。
  form(tag: string, spaceId: string) {
    return this.pages.get(tag)?.get(spaceId);
  }
  setForm(tag: string, form: WorkspaceForm) {
    const page = this.pages.get(tag) ?? new Map<string, WorkspaceForm>();
    page.set(form.spaceId, structuredClone(form));
    this.pages.set(tag, page);
  }
  clearForm(tag: string, spaceId: string) {
    const page = this.pages.get(tag);
    page?.delete(spaceId);
    if (!page?.size) this.pages.delete(tag);
  }
  /** 提交只枚举实际输入，不遍历用户曾经打开的所有表格。 */
  *edits() {
    for (const [part, page] of this.pages)
      for (const form of page.values()) yield { part, form };
  }
  get dirty() {
    return (
      this.text !== this.original.text ||
      this.senseId !== this.original.senseId ||
      this.pages.size > 0
    );
  }
}
