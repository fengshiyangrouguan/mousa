import {
  DocumentSession,
  type DocumentDraft,
  type DocumentTarget,
} from "../../application/document-session";
import { tagFields } from "../../adapters/markdown/workspace-tags";
import {
  planBlankSense,
  saveSense,
} from "../../adapters/markdown/sense-editor";
import { senses } from "../../adapters/markdown/senses";
import { searchKey } from "../../adapters/markdown/supplements";
import { lexemeQuery } from "./search";

export interface Candidate extends DocumentTarget {
  path?: string;
  label: string;
  keys: string[];
  isNew?: boolean;
  /** 只在第一次进入新建项时加载个人模板。 */
  prepare?: () => Promise<Candidate>;
}

/** 面板不持有宿主编辑器。每次切换候选只切换内存草稿，真正的写盘仍由调用方统一校验。 */
export class WordForm {
  private readonly list: HTMLSelectElement;
  private readonly fields: HTMLElement;
  private readonly message: HTMLElement;
  private busy = false;
  private closed = false;
  private flush = () => {};
  constructor(
    root: HTMLElement,
    private session: DocumentSession,
    candidates: Candidate[],
    private update: (draft: DocumentDraft) => void,
  ) {
    root.createEl("style", { text: styles });
    const toolbar = root.createDiv();
    toolbar.className = "mw-fields";
    const search = toolbar
      .createEl("label", { text: "检索词条" })
      .createEl("input", {
        type: "search",
        placeholder: "输入词典形、已录入词形或拉丁转写",
      });
    const list = (this.list = toolbar
      .createEl("label", { text: "关联词条" })
      .createEl("select"));
    if (!session.reading && candidates.length === 1) toolbar.hidden = true;
    this.message = root.createDiv();
    this.message.setAttribute("role", "alert");
    this.fields = root.createDiv();
    this.fields.className = "mw-fields";
    const filter = () => {
      const { matches } = lexemeQuery(search.value);
      list.replaceChildren();
      for (const c of candidates)
        if (c.isNew || c.keys.some((k) => matches(searchKey(k))))
          list.createEl("option", { text: c.label, value: c.id });
      list.value = session.current?.original.id ?? "";
    };
    filter();
    search.oninput = filter;
    list.onchange = () => {
      const target = candidates.find((t) => t.id === list.value);
      if (target)
        void this.show(target).catch((e) => {
          this.message.textContent = String(e);
          list.value = session.current?.original.id ?? "";
        });
    };
  }
  async show(target: Candidate) {
    if (this.busy || this.closed) return;
    this.flush();
    this.busy = this.list.disabled = this.fields.inert = true;
    try {
      const ready = target.prepare ? await target.prepare() : target;
      if (this.closed) return;
      tagFields(ready.text); // 属性异常时保留当前候选和未提交的输入。
      const draft = this.session.select(ready);
      this.list.value = ready.id;
      this.render(draft);
    } finally {
      this.busy = this.list.disabled = this.fields.inert = false;
    }
  }
  private render(draft: DocumentDraft) {
    const root = this.fields;
    root.replaceChildren();
    this.message.textContent = "";
    const field = (name: string) => root.createEl("label", { text: name });
    const lemma = field("词典形").createEl("input", { type: "text" });
    lemma.value = /^#[ \t]+([^\r\n]*)/m.exec(draft.text)?.[1].trim() ?? "";
    lemma.oninput = () => {
      draft.text = draft.text.replace(
        /^#[ \t]+[^\r\n]*/m,
        () => `# ${lemma.value}`,
      );
    };
    const tagBox = root.createDiv();
    tagBox.createEl("span", { text: "标签" });
    const chips = tagBox.createDiv();
    chips.className = "mw-tags";
    const input = chips.createEl("input", {
      type: "text",
      placeholder: "输入标签，按 Enter 确认",
    });
    input.setAttribute("aria-label", "标签");
    input.autocomplete = "off";
    const legacy = draft.original.inheritedTags;
    let tags = legacy ? [...legacy] : tagFields(draft.text).tags;
    const draw = () => {
      chips.replaceChildren();
      for (const tag of tags) {
        const chip = chips.createEl("button", {
          text: tag + (legacy ? "" : " ×"),
        });
        chip.type = "button";
        chip.disabled = !!legacy;
        chip.setAttribute("aria-label", `移除标签 ${tag}`);
        chip.onclick = () => change(tags.filter((t) => t !== tag));
      }
      if (!legacy) chips.append(input);
    };
    const change = (next: string[]) => {
      draft.text = tagFields(draft.text).write(next);
      tags = next;
      draw();
      input.focus();
      this.update(draft);
    };
    const commit = () => {
      const tag = input.value.trim().replace(/^#/, "").normalize("NFC");
      if (!input.value.trim()) return;
      if (
        !/^[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u.test(tag) ||
        /^\p{N}+$/u.test(tag)
      ) {
        input.focus();
        throw Error("每次输入一个标签，不使用空格或纯数字。");
      }
      if (
        !tags.some(
          (t) => t.normalize("NFC").toLowerCase() === tag.toLowerCase(),
        )
      )
        change([...tags, tag]);
      input.value = "";
      this.message.textContent = "";
    };
    input.onkeydown = (e) => {
      // 中文输入法用回车确认候选时不能提前建标签，也不能把事件交给宿主关闭弹窗。
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        try {
          commit();
        } catch (error) {
          this.message.textContent = String(error);
        }
      } else if (e.key === "Backspace" && !input.value && tags.length) {
        e.preventDefault();
        if (!e.repeat) change(tags.slice(0, -1));
      }
    };
    chips.onclick = (e) => {
      if (e.target === chips) input.focus();
    };
    draw();
    const select = field(this.session.reading ? "本次义项" : "义项").createEl(
      "select",
    );
    const add = root.createEl("button", { text: "新增义项" });
    const zh = field("释义").createEl("input", { type: "text" });
    const en = field("英文释义").createEl("input", { type: "text" });
    const display = () => {
      const list = senses(draft.text);
      select.replaceChildren();
      for (const s of list)
        select.createEl("option", {
          text: `${s.id} · ${s.zh || s.en}`,
          value: s.id,
        });
      const current = list.find((s) => s.id === draft.senseId);
      select.value = current?.id ?? "";
      zh.value = current?.zh ?? "";
      en.value = current?.en ?? "";
      zh.disabled = en.disabled = !current;
    };
    // 输入过程中允许暂时清空译文；离开当前义项时才校验，并按稳定块号局部替换。
    const syncSense = () => {
      if (draft.senseId)
        draft.text = saveSense(
          draft.text,
          draft.senseId,
          zh.value,
          en.value,
        ).raw;
    };
    select.onchange = () => {
      try {
        syncSense();
        draft.senseId = select.value;
        display();
        this.message.textContent = "";
      } catch (e) {
        select.value = draft.senseId ?? "";
        this.message.textContent = String(e);
      }
    };
    add.onclick = () => {
      try {
        syncSense();
        const p = planBlankSense(draft.text);
        draft.text =
          draft.text.slice(0, p.at) + p.insert + draft.text.slice(p.at);
        draft.senseId = p.id;
        display();
        zh.focus();
        this.message.textContent = "";
      } catch (e) {
        this.message.textContent = String(e);
      }
    };
    display();
    this.flush = () => {
      commit();
      syncSense();
    };
    this.update(draft);
  }
  snapshot() {
    const draft = this.session.current;
    if (this.busy || this.closed || !draft)
      throw Error("请选择关联词条或新建词条");
    this.flush();
    // 仅在明确保存时归并旧分类行，单纯浏览候选不产生待保存变动。
    if (!draft.original.inheritedTags) {
      const f = tagFields(draft.text);
      draft.text = f.write(f.tags);
    }
    return draft;
  }
  release() {
    this.closed = true;
    this.session.cancel();
  }
}

// 仅在弹窗存活期间生效，继承当前主题的字体与配色，不污染词条页面的独立表格。
const styles = `
.mousa-word-modal .mw-sentence{padding:12px 16px;background:var(--background-secondary);border-radius:10px;margin:0 0 12px}
.mousa-word-modal .mw-fields:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px;align-items:end;margin-bottom:12px}
.mousa-word-modal .mw-fields :is(label,span),.mousa-word-modal details summary{color:var(--text-muted)}
.mousa-word-modal .mw-fields label>:is(input,select),.mousa-word-modal .mw-tags{display:block;width:100%;margin-top:5px;color:var(--text-normal)}
.mousa-word-modal .mw-fields>button{justify-self:start}
.mousa-word-modal .mw-fields .mw-tags{display:flex;gap:4px;flex-wrap:wrap;align-items:center;padding:3px 5px;background:var(--background-modifier-form-field);border:1px solid var(--background-modifier-border);border-radius:var(--input-radius)}
.mousa-word-modal .mw-tags:focus-within{border-color:var(--interactive-accent)}
.mousa-word-modal .mw-tags button{border-radius:1em;background:var(--tag-background);color:var(--tag-color);height:1.7em;padding:0 8px;box-shadow:none}
.mousa-word-modal .mw-tags input{flex:1 1 6em;min-width:4em;height:1.7em;border:none;background:transparent;box-shadow:none;padding:0 3px}
.mousa-word-modal [role=alert]{color:var(--text-error)}
.mousa-word-modal details summary{cursor:pointer;color:var(--text-accent)}
.mousa-word-modal details table{width:100%;border-collapse:collapse;margin-top:8px}
.mousa-word-modal details :is(td,th){border:1px solid var(--background-modifier-border);padding:3px 6px;text-align:center}
.mousa-word-modal details td button{width:100%;box-shadow:none}
.mousa-word-modal details td button:not(.mod-cta){background:transparent}
.mousa-word-modal .mw-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:16px}
@media(max-width:600px){.mousa-word-modal .mw-fields:not([hidden]){grid-template-columns:1fr}}
`;
