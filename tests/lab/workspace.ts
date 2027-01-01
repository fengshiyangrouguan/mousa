import { legacySample } from "./legacy-sample";
import { LabNotes } from "./notes";
import { WorkspacePanel } from "../../src/ui/morphology/workspace-panel";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { registerNoteMenu } from "../../src/adapters/obsidian/note-callout";
import { MarkdownView, Modal, Notice, Plugin } from "obsidian";

import {
  DocumentPane,
  type Candidate,
} from "../../src/ui/lexicon/document-pane";
import { DocumentSession } from "../../src/application/document-session";

// 首次打开时用内存样例，明确点击保存后才生成实验文件。
const examples: Candidate[] = [
  {
    id: "new",
    label: "新建词条",
    keys: [],
    isNew: true,
    senseId: "01",
    text: "# ἀγρῷ\n\n## 释义\n\n**01**　释义：<br>\n英文释义： ^sense-01\n",
  },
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
class Probe extends Modal {
  private closed = false;
  private pane?: DocumentPane;
  // 只读快照用于验证；关闭后绝不以旧快照覆盖文件或恢复用户的其他编辑。
  private readonly origin;
  constructor(
    private source: MarkdownView,
    private done: () => void,
  ) {
    super(source.app);
    this.origin = {
      text: source.editor.getValue(),
      file: source.file,
      scroll: source.editor.getScrollInfo(),
      cursor: source.editor.getCursor(),
    };
  }
  onOpen() {
    this.setTitle("P5.5 · Lab 0.8.0 · 词条工作台");
    void this.start().catch((error) =>
      this.contentEl.createEl("p", {
        text: `载入实验词条失败：${String(error)}`,
      }),
    );
  }
  private async start() {
    const notes = new LabNotes(this.app);
    const candidates = await notes.load(examples);
    if (this.closed) return;
    const session = new DocumentSession({
      path: this.origin.file!.path,
      sentence:
        this.origin.text.split("\n").find((line) => line.includes("ἀγρῷ")) ??
        "",
      form: "ἀγρῷ",
      ordinal: 5,
    });
    this.contentEl.createEl("p", { text: session.reading!.sentence });
    this.modalEl.style.width = "min(860px, 94vw)";
    const body = this.contentEl.createDiv();
    const panel = new WorkspacePanel(
      this.contentEl,
      { ...greekContext(), formAxis: "mood" },
      session.reading!.form,
    );
    const pane = (this.pane = new DocumentPane(
      body,
      this.source,
      session,
      candidates,
      (draft) => panel.update(draft),
    ));
    this.contentEl.createEl("button", { text: "取消并核对原文" }).onclick =
      () => this.close();
    const save = this.contentEl.createEl("button", {
      text: "保存当前实验词条",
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
        const path = await notes.save(draft);
        new Notice(`已保存 ${path}`);
        this.close();
      } catch (error) {
        new Notice(String(error));
      } finally {
        this.contentEl.inert = false;
        save.disabled = false;
      }
    };
    await pane.show(candidates[1]);
    save.disabled = false;
  }
  refresh() {
    this.pane?.refresh();
  }
  onClose() {
    if (this.closed) return;
    this.closed = true;
    void this.verify()
      .catch((error) => new Notice(`核对失败：${String(error)}`))
      .finally(this.done);
  }
  private async verify() {
    const wasActive = await this.pane?.release();
    const { file, text, scroll, cursor } = this.origin;
    const source = this.source;
    if (
      !file ||
      source.leaf.view !== source ||
      source.file !== file ||
      source.editor.getValue() !== text
    )
      throw new Error("源视图或正文已变动，未尝试覆盖");
    if (wasActive)
      this.app.workspace.setActiveLeaf(source.leaf, { focus: true });
    if (this.app.workspace.getActiveViewOfType(MarkdownView) === source) {
      source.editor.focus();
      source.editor.setCursor(cursor);
      source.editor.scrollTo(scroll.left, scroll.top);
    }
    // 给可能的延时自动保存留出时间。只比较，不回滚，避免掩盖实验失败。
    await new Promise((resolve) => window.setTimeout(resolve, 3200));
    const disk = await this.app.vault.read(file);
    if (
      disk.replace(/\r\n/g, "\n") !== text ||
      source.editor.getValue() !== text
    )
      throw new Error("磁盘内容或原文与打开时不一致");
    new Notice("已关闭草稿，原文及磁盘核对一致。");
  }
}

export default class WorkspaceLab extends Plugin {
  private probe?: Probe;
  onload() {
    registerNoteMenu(this);
    this.register(() => this.probe?.close());
    this.registerEvent(
      this.app.workspace.on("editor-change", () => this.probe?.refresh()),
    );
    this.addCommand({
      id: "draft",
      name: "打开隔离草稿",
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
        if (this.probe) return;
        this.probe = new Probe(source, () => {
          this.probe = undefined;
        });
        this.probe.open();
      },
    });
  }
}
