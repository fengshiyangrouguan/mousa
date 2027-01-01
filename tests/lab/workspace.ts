import { copyPath } from "./scope";
import { registerReader } from "./reader-ui";
import { resolveWord, type PassageWord } from "./reading";
import type { Analysis } from "../../src/adapters/markdown/workspace-reading";
import { tokens } from "../../src/legacy/core";
import { formKey } from "../../src/languages/ancient-greek/normalization";
import { legacySample } from "./legacy-sample";
import { registerEntryPage } from "./entry-page";
import { LabNotes, isLabEntry } from "./notes";
import { WorkspacePanel } from "../../src/ui/morphology/workspace-panel";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { registerNoteMenu } from "../../src/adapters/obsidian/note-callout";
import { MarkdownView, Modal, Notice, Plugin } from "obsidian";

import { WordForm, type Candidate } from "../../src/ui/lexicon/word-form";
import { DocumentSession } from "../../src/application/document-session";

// 首次打开时用内存样例，明确点击保存后才生成实验文件。
const examples: Candidate[] = [
  {
    id: "field",
    label: "ἀγρός",
    keys: ["ἀγρός", "ἀγρῷ"],
    senseId: "01",
    text: "# ἀγρός\n\n#名词 #阳性 [[第二变格法]]\n\n## 释义\n\n**01**　释义：田地<br>\n英文释义：field ^sense-01\n\n## 个人笔记\n",
  },
  {
    id: "farmer",
    label: "γεωργός",
    keys: ["γεωργός"],
    senseId: "01",
    text: "# γεωργός\n\n#名词 #阳性\n\n## 释义\n\n**01**　释义：农夫<br>\n英文释义：farmer ^sense-01\n",
  },
  { id: "legacy", label: "λόγος", keys: ["λόγος"], text: legacySample },
];
/** 用宿主的确认框代替浏览器 confirm；按 Esc 与返回均不得触发提交。 */
class ConfirmDiscard extends Modal {
  accepted = false;
  constructor(
    app: MarkdownView["app"],
    private done: (value: boolean) => void,
  ) {
    super(app);
  }
  onOpen() {
    this.setTitle("还有其他未保存的候选");
    this.contentEl.createEl("p", {
      text: "继续将只保存当前词条，其他候选的修改会被放弃。",
    });
    this.contentEl.createEl("button", { text: "返回编辑" }).onclick = () =>
      this.close();
    this.contentEl.createEl("button", {
      text: "仅保存当前词条",
      cls: "mod-cta",
    }).onclick = () => {
      this.accepted = true;
      this.close();
    };
  }
  onClose() {
    this.done(this.accepted);
  }
}
/** 只有同一个词条下存在多个已录分析时才询问；关闭对话框则留在编辑器。 */
class PickAnalysis extends Modal {
  private result?: string;
  constructor(
    app: MarkdownView["app"],
    private choices: Analysis[],
    private prior: string | undefined,
    private done: (value: string | undefined) => void,
  ) {
    super(app);
  }
  onOpen() {
    this.setTitle(
      this.choices.length
        ? "本次出现使用哪种分析？"
        : "所填词形与原文不匹配，仍只绑定词条与义项？",
    );
    for (const item of [
      ...this.choices,
      { ref: "", label: "只绑定词条与义项" },
    ]) {
      const button = this.contentEl.createEl("button", { text: item.label });
      button.style.cssText = "display:block;margin:8px 0;width:100%";
      button.classList.toggle("mod-cta", this.prior === item.ref);
      button.onclick = () => {
        this.result = item.ref;
        this.close();
      };
    }
  }
  onClose() {
    this.done(this.result);
  }
}
class WordModal extends Modal {
  private closed = false;
  private readonly entryPath?: string;
  private pane?: WordForm;
  // 只读快照用于验证；关闭后绝不以旧快照覆盖文件或恢复用户的其他编辑。
  private readonly origin;
  constructor(
    private source: MarkdownView,
    private done: () => void,
    private at?: PassageWord,
  ) {
    super(source.app);
    if (!at && isLabEntry(source.file?.path))
      this.entryPath = source.file!.path;
    this.origin = {
      text: source.getViewData(),
      file: source.file,
    };
  }
  onOpen() {
    this.setTitle(
      this.at ? `${this.at.form} · 第 ${this.at.ordinal} 词` : "编辑词条",
    );
    this.modalEl.addClass("mousa-word-modal");
    void this.start().catch((error) =>
      this.contentEl.createEl("p", {
        text: `载入词条失败：${String(error)}`,
      }),
    );
  }
  private async start() {
    const notes = new LabNotes(this.app, this.entryPath);
    const at = this.at;
    const initial =
      at?.form
        .normalize("NFD")
        .replace(/\u0300/g, "\u0301")
        .normalize("NFC") ?? "ἀγρῷ";
    const candidates = await notes.load(copyPath ? [] : examples);
    const fresh = this.entryPath
      ? undefined
      : notes.newCandidate(initial, (message) => new Notice(message));
    if (fresh) candidates.unshift(fresh);
    if (this.closed) return;
    const session = new DocumentSession(at);
    let selected: Candidate | undefined = this.entryPath
      ? candidates[0]
      : candidates.find((c) => c.id === "field");
    if (
      this.entryPath &&
      (!selected ||
        this.source.file?.path !== this.entryPath ||
        this.source.getViewData() !== this.origin.text)
    )
      throw Error("词条已变化，请重新打开");
    if (at) {
      const {
        chosen,
        analysis,
        candidates: hits,
      } = resolveWord(notes.index, at);
      selected = chosen
        ? candidates.find((c) => c.id === chosen.note.id)
        : hits.length
          ? undefined
          : fresh;
      // 明确指定优先；唯一自动命中也可预定位。仅绑定义项或同形未决时不替用户选格。
      if (
        selected &&
        analysis?.cell &&
        (!chosen?.manual || chosen.manual.label)
      )
        selected = { ...selected, initialCell: analysis.cell };
      if (selected && chosen?.manual?.sense)
        selected = { ...selected, senseId: chosen.manual.sense };
      if (!chosen && !hits.length) {
        // 尚无个人事实的样例只能作为检索建议，不自动绑定。
        const suggestions = candidates.filter(
          (c) =>
            !c.isNew && c.keys.some((k) => formKey(k) === formKey(at.form)),
        );
        if (suggestions.length === 1) selected = suggestions[0];
      }
      const token = tokens(at.sentence).find((w) => w.ordinal === at.ordinal)!;
      const line = this.contentEl.createEl("p", { cls: "mw-sentence" });
      line.appendText(at.sentence.slice(0, token.start));
      line.createEl("mark", { text: at.form });
      line.appendText(at.sentence.slice(token.end));
      if (!selected)
        this.contentEl.createEl("p", {
          text: `候选：${hits.map((h) => h.note.label).join("、")}。请选择关联词条或新建。`,
        });
    }
    this.modalEl.style.width = "min(860px, 94vw)";
    const body = this.contentEl.createDiv();
    const panel = new WorkspacePanel(
      this.contentEl,
      { ...greekContext(), formAxis: "mood" },
      this.entryPath ? selected!.label : initial,
    );
    const pane = (this.pane = new WordForm(body, session, candidates, (draft) =>
      panel.update(draft),
    ));
    const actions = this.contentEl.createDiv({ cls: "mw-actions" });
    actions.createEl("button", { text: "取消" }).onclick = () => this.close();
    const save = actions.createEl("button", {
      text: at ? "保存词条与本次关联" : "保存词条",
      cls: "mod-cta",
    });
    save.disabled = true;
    save.onclick = async () => {
      try {
        const draft = pane.snapshot();
        if (session.otherChanges.length) {
          const ok = await new Promise<boolean>((resolve) =>
            new ConfirmDiscard(this.app, resolve).open(),
          );
          if (!ok || this.closed || pane.snapshot() !== draft) return;
        }
        save.disabled = true;
        this.contentEl.inert = true;
        if (
          this.entryPath &&
          (this.source.leaf.view !== this.source ||
            this.source.file !== this.origin.file ||
            this.source.file?.path !== this.entryPath)
        )
          throw Error("原词条已关闭或切换");
        const path = await notes.save(
          draft,
          at
            ? {
                at,
                choose: (items, prior) =>
                  new Promise((resolve) =>
                    new PickAnalysis(this.app, items, prior, resolve).open(),
                  ),
                check: () => {
                  if (
                    this.closed ||
                    this.source.file !== this.origin.file ||
                    this.source.file?.path !== at.path ||
                    this.source.getViewData() !== this.origin.text
                  )
                    throw Error("课文已变化，未写入关联，请重新定位");
                },
              }
            : undefined,
        );
        if (!path) return;
        new Notice(`已保存 ${path}`);
        this.close();
      } catch (error) {
        new Notice(String(error));
      } finally {
        this.contentEl.inert = false;
        save.disabled = false;
      }
    };
    if (selected) await pane.show(selected);
    save.disabled = false;
  }
  onClose() {
    if (this.closed) return;
    this.closed = true;
    this.pane?.release();
    this.done();
  }
}

export default class WorkspaceLab extends Plugin {
  private probe?: WordModal;
  onload() {
    if (copyPath) {
      const actual = (
        this.app.vault.adapter as { getBasePath?: () => string }
      ).getBasePath?.();
      if (actual?.replace(/\\/g, "/").toLowerCase() !== copyPath.toLowerCase())
        throw Error("验收插件只能在指定的迁移副本中启用");
    }
    registerNoteMenu(this);
    const launch = (source: MarkdownView, word?: PassageWord) => {
      if (this.probe) return;
      this.probe = new WordModal(
        source,
        () => {
          this.probe = undefined;
          void reload();
        },
        word,
      );
      this.probe.open();
    };
    const reload = registerReader(this, launch, () => !!this.probe);
    registerEntryPage(this, launch, reload);
    this.register(() => this.probe?.close());
    if (copyPath) return;
    this.addCommand({
      id: "draft",
      name: "打开词条面板",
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
        launch(source);
      },
    });
  }
}
