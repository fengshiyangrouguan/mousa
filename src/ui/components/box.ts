import { App, Modal, Notice } from "obsidian";

// 只使用 Obsidian 自带对话框；不启动后台服务，不接触其他仓库。
export class Box extends Modal {
  busy = false;
  constructor(app: App, title: string) {
    super(app);
    this.setTitle(title);
    this.contentEl.addClass("lexis-box");
  }
  note(text: string) {
    return this.contentEl.createEl("p", { text });
  }
  input(label: string, value = "", multi = false) {
    const l = this.contentEl.createEl("label", { text: label });
    const e = multi ? l.createEl("textarea") : l.createEl("input");
    e.value = value;
    return e;
  }
  select(label: string, items: string[]) {
    const s = this.contentEl
      .createEl("label", { text: label })
      .createEl("select");
    for (const text of items) s.createEl("option", { text, value: text });
    return s;
  }
  button(label: string, fn: () => Promise<any>, stay = false) {
    const b = this.contentEl.createEl("button", {
      text: label,
      cls: stay ? "" : "mod-cta",
    });
    b.onclick = async () => {
      if (this.busy) return;
      this.busy = true;
      try {
        await fn();
        if (!stay) this.close();
      } catch (e) {
        problem(e);
      } finally {
        this.busy = false;
      }
    };
    return b;
  }
}
export function problem(e: unknown) {
  new Notice("Moûsa · " + (e instanceof Error ? e.message : String(e)), 8000);
}
