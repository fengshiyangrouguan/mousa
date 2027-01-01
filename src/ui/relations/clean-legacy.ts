import { App, Modal, MarkdownView, Notice, type TFile } from "obsidian";
import { GraphStore, kindOf } from "../../adapters/obsidian/relation-graph";
import { relations, stripIndexes } from "../../adapters/markdown/paradigm";
import { key } from "../../adapters/markdown/links";

const fail = (err: unknown) =>
  new Notice(
    "Moûsa · " + (err instanceof Error ? err.message : String(err)),
    7500,
  );
function button(
  el: HTMLElement,
  label: string,
  action: () => void,
  description = label,
) {
  const b = el.createEl("button", { text: label });
  b.type = "button";
  b.title = description;
  b.setAttribute("aria-label", description);
  b.onclick = action;
  return b;
}
function confirmChange(
  app: App,
  title: string,
  note: string,
  label: string,
  action: () => Promise<void>,
) {
  const modal = new Modal(app);
  modal.setTitle(title);
  modal.contentEl.createEl("p", { text: note });
  const row = modal.contentEl.createEl("div");
  row.addClass("mousa-rel-actions");
  button(row, "取消", () => modal.close());
  const ok = button(row, label, async () => {
    ok.disabled = true;
    try {
      await action();
      modal.close();
    } catch (err) {
      fail(err);
      ok.disabled = false;
    }
  });
  ok.addClass("mod-cta");
  modal.open();
}
// 手动迁移：不在启动、同步或查看词条时写入旧笔记。先列出数量，确认后逐份检查快照。
export async function cleanLegacy(app: App) {
  const store = new GraphStore(app),
    table = store.file(relations),
    v = app.vault,
    edges = await v.read(table);
  const plans: { f: TFile; raw: string; next: string }[] = [];
  for (const f of v.getMarkdownFiles().filter((f) => kindOf(f.path))) {
    const raw = await v.read(f);
    if (!/<!-- (lex-index:start|lexis:paradigm) -->/.test(raw)) continue;
    const next = stripIndexes(raw, key(f.basename), edges);
    if (raw !== next) plans.push({ f, raw, next });
  }
  if (!plans.length) {
    new Notice("没有可安全清理的旧索引");
    return;
  }
  confirmChange(
    app,
    "清理旧版自动索引？",
    `共 ${plans.length} 份笔记。仅移除可由当前关系表还原的「关联索引」和「变位范式关联」区块。含额外文字、未保存或已变化的内容会保留。`,
    "清理旧索引",
    async () => {
      let count = 0;
      for (const { f, raw, next } of plans) {
        if ((await v.read(table)) !== edges) break;
        if (
          app.workspace
            .getLeavesOfType("markdown")
            .some(
              (l) =>
                l.view instanceof MarkdownView &&
                l.view.file === f &&
                l.view.editor.getValue() !== raw,
            )
        )
          continue;
        await v.process(f, (now) => {
          if (now !== raw) return now;
          count++;
          return next;
        });
      }
      new Notice(`已清理 ${count} 份笔记，跳过 ${plans.length - count} 份`);
    },
  );
}
