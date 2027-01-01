import {
  Decoration,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { StateEffect } from "@codemirror/state";
import { editorInfoField, MarkdownView, Modal, Notice, Plugin } from "obsidian";
import { HoverCard } from "../../src/ui/reading/hover-card";
import type { HoverModel } from "../../src/presentation/models/hover-card";
import {
  lesson,
  passage,
  resolveWord,
  type PassageWord,
  type NoteHit,
} from "./reading";
import { LabNotes } from "./notes";

/** 编辑器装饰只针对试读文件。缓存一次读词典的结果，鼠标移动不触发文件 I/O。 */
export function registerReader(
  plugin: Plugin,
  launch: (source: MarkdownView, word: PassageWord) => void,
  blocked: () => boolean,
) {
  const { app } = plugin;
  let index: NoteHit[] = [];
  let generation = 0,
    stopped = false;
  const views = new Set<EditorView>();
  const refresh = StateEffect.define<void>();
  const card = new HoverCard();
  let timer: number | undefined;
  function stop() {
    window.clearTimeout(timer);
    card.remove();
  }
  function leave() {
    window.clearTimeout(timer);
    timer = window.setTimeout(stop, 220);
  }
  async function reload() {
    const turn = ++generation;
    const notes = new LabNotes(app);
    try {
      await notes.load([]);
    } catch (error) {
      if (!stopped && turn === generation) new Notice(String(error));
      return;
    }
    if (stopped || turn !== generation) return;
    index = notes.index;
    stop();
    for (const view of views)
      if (view.state.field(editorInfoField, false)?.file?.path === lesson)
        view.dispatch({ effects: refresh.of() });
  }
  const style = document.createElement("style");
  style.textContent = `.mousa-lab-word:hover{background:var(--text-selection)}
  .mousa-lab-bound{background:rgba(60,170,150,.26);border-bottom:2px solid var(--text-accent)}
  .mousa-lab-auto{border-bottom:1px dotted var(--text-accent)}
  .mousa-lab-ambiguous{text-decoration:underline wavy var(--text-muted)}
  .mousa-hover-card{position:fixed;z-index:var(--layer-popover,999);padding:12px;background:var(--background-primary);border:1px solid var(--background-modifier-border);border-radius:10px;box-shadow:var(--shadow-s);max-width:95vw}
  .mousa-hover-card .mousa-tools{display:flex;gap:6px;margin-bottom:5px;flex-wrap:wrap}
  .mousa-hover-card .mousa-hover-form{font-weight:bold;font-size:1.1em}`;
  document.head.append(style);
  plugin.register(() => {
    stopped = true;
    style.remove();
    stop();
  });
  function show(el: HTMLElement, word: PassageWord, source: MarkdownView) {
    if (blocked() || !el.isConnected) return;
    const { chosen, candidates, gloss, analysis } = resolveWord(index, word);
    const items: NonNullable<HoverModel["toolbar"]>["items"] = chosen
      ? [
          { action: "open", label: "打开词条" },
          { action: "edit", label: "编辑词条" },
        ]
      : [{ action: "word", label: "新建或关联词条" }];
    if (chosen?.manual) items.push({ action: "manage", label: "清除关联" });
    const model: HoverModel = {
      toolbar: { label: "词汇操作", items },
      lines: [],
    };
    if (chosen) {
      model.lines.push({
        kind: "form",
        text: `${word.form} → ${chosen.note.label}`,
      });
      if (gloss)
        model.lines.push({
          kind: "gloss",
          text: [gloss.zh, gloss.en].filter(Boolean).join(" · "),
        });
      if (analysis)
        model.lines.push({ kind: "analysis", text: analysis.label });
      else if (chosen.analyses.length > 1)
        model.lines.push({
          kind: "meta",
          text: `${chosen.analyses.length} 种可能分析`,
        });
    } else if (candidates.length)
      model.hint = "候选：" + candidates.map((c) => c.note.label).join(" / ");
    const text = source.editor.getValue();
    card.begin(el, false)(model, {
      enter: () => window.clearTimeout(timer),
      leave,
      run: (action) => {
        stop();
        if (source.file?.path !== lesson || source.editor.getValue() !== text) {
          new Notice("原句已变化，请重新选择");
          return;
        }
        if (action === "open" && chosen) {
          void app.workspace.openLinkText(chosen.note.path, lesson, true);
          return;
        }
        if (action === "manage" && chosen) {
          void (async () => {
            const notes = new LabNotes(app);
            await notes.load([]);
            if (
              source.file?.path !== lesson ||
              source.editor.getValue() !== text ||
              resolveWord(notes.index, word).chosen?.note.path !==
                chosen.note.path
            )
              throw Error("原句或绑定已变化，请重试");
            await notes.clear(word);
            new Notice("已清除本次指定；词形和首见保留");
            await reload();
          })().catch((error) => new Notice(String(error)));
          return;
        }
        launch(source, word);
      },
    });
  }
  plugin.registerEditorExtension(
    ViewPlugin.fromClass(
      class {
        decorations = Decoration.none;
        words: PassageWord[] = [];
        path?: string;
        constructor(readonly view: EditorView) {
          views.add(view);
          this.draw();
        }
        draw() {
          this.path = this.view.state.field(editorInfoField, false)?.file?.path;
          this.words =
            this.path === lesson ? passage(this.view.state.doc.toString()) : [];
          this.decorations = Decoration.set(
            this.words.map((word, i) => {
              let kind = "";
              try {
                const { chosen, candidates } = resolveWord(index, word);
                kind = chosen?.manual
                  ? "bound"
                  : chosen
                    ? "auto"
                    : candidates.length
                      ? "ambiguous"
                      : "";
              } catch {
                kind = "ambiguous";
              }
              return Decoration.mark({
                class: `mousa-lab-word mousa-lab-${kind}`,
                attributes: { "data-lab-index": String(i) },
              }).range(word.start, word.end);
            }),
          );
        }
        update(u: ViewUpdate) {
          if (
            u.docChanged ||
            this.path !== u.state.field(editorInfoField, false)?.file?.path ||
            u.transactions.some((t) => t.effects.some((e) => e.is(refresh)))
          )
            this.draw();
        }
        destroy() {
          views.delete(this.view);
        }
      },
      {
        decorations: (v) => v.decorations,
        eventHandlers: {
          mouseover(event) {
            const el = (event.target as Element)?.closest<HTMLElement>(
              "[data-lab-index]",
            );
            const source = app.workspace.getActiveViewOfType(MarkdownView);
            if (
              !el ||
              !source ||
              !source.containerEl.contains(el) ||
              source.file?.path !== lesson ||
              blocked()
            )
              return;
            const word = this.words[Number(el.dataset.labIndex)];
            if (!word) return;
            stop();
            timer = window.setTimeout(() => {
              try {
                if (this.words.includes(word)) show(el, word, source);
              } catch (error) {
                new Notice(String(error));
              }
            }, 320);
          },
          mouseout(event) {
            if ((event.target as Element)?.closest("[data-lab-index]")) leave();
          },
          keydown() {
            if (this.path === lesson) stop();
          },
        },
      },
    ),
  );
  plugin.addCommand({
    id: "reading-word",
    name: "编辑光标处的课文词汇",
    editorCallback: (editor) => {
      const source = app.workspace.getActiveViewOfType(MarkdownView);
      if (!source || source.file?.path !== lesson) return;
      const offset = editor.posToOffset(editor.getCursor());
      const word = passage(editor.getValue()).find(
        (w) => offset >= w.start && offset <= w.end,
      );
      if (!word) {
        new Notice(
          "请将光标放在试读课文的希腊语单词上。重复段落需要不同的 ^lx- 块号。",
        );
        return;
      }
      stop();
      launch(source, word);
    },
  });
  plugin.addCommand({
    id: "reading-summary",
    name: "查看试读词汇汇总",
    editorCallback: async (editor) => {
      if (app.workspace.getActiveFile()?.path !== lesson) return;
      try {
        const words = passage(editor.getValue());
        await reload();
        const modal = new Modal(app);
        modal.setTitle("试读 · 已关联词汇");
        const table = modal.contentEl.createEl("table");
        table.style.width = "100%";
        const row = (values: string[]) => {
          const tr = table.createEl("tr");
          for (const text of values) tr.createEl("td", { text });
        };
        row(["词条", "词形", "本次义项", "分析", "来源"]);
        for (const word of words) {
          const { chosen, gloss, analysis } = resolveWord(index, word);
          if (!chosen) continue;
          row([
            chosen.note.label,
            word.form,
            gloss?.zh || gloss?.en || "—",
            analysis?.label || "—",
            chosen.manual ? "指定" : "自动",
          ]);
        }
        modal.open();
      } catch (error) {
        new Notice(String(error));
      }
    },
  });
  app.workspace.onLayoutReady(() => {
    if (!stopped) void reload();
  });
  return reload;
}
