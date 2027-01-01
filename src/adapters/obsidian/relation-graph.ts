import { App, TFile, MarkdownView } from "obsidian";
import {
  roots,
  stems,
  paradigms,
  features,
  relations,
} from "../../legacy/paradigm";

// 只供旧索引清理识别目标文件，不再自动扫描或挂载关系栏。
export const dirs = {
  词条: "02 Lexicon/",
  词根: roots,
  词干: stems,
  范式: paradigms,
  特征: features,
};
export type Kind = keyof typeof dirs;
export const kindOf = (path: string) =>
  (Object.keys(dirs) as Kind[]).find((k) => path.startsWith(dirs[k]));

export class GraphStore {
  constructor(readonly app: App) {}
  file(path: string) {
    const f = this.app.vault.getAbstractFileByPath(path);
    if (!(f instanceof TFile)) throw Error("未找到 " + path);
    return f;
  }
  // 范式命令仍会写关系表，须同时核对编辑缓冲区和磁盘快照。
  async check(raw: string) {
    const table = this.file(relations);
    if (
      this.app.workspace
        .getLeavesOfType?.("markdown")
        .some(
          (l) =>
            l.view instanceof MarkdownView &&
            l.view.file === table &&
            l.view.editor.getValue().replace(/\r\n/g, "\n") !==
              raw.replace(/\r\n/g, "\n"),
        )
    )
      throw Error("请先保存构词关系表");
    if ((await this.app.vault.read(table)) !== raw)
      throw Error("关系表已更新，请重新选择");
    return table;
  }
  async update(raw: string, next: string) {
    if (next === raw) return;
    const table = await this.check(raw);
    await this.app.vault.process(table, (current) => {
      if (current !== raw) throw Error("关系表已更新，请重新选择");
      return next;
    });
  }
}
