import { isLesson } from "./scope";
import { markPreview, releasePreview } from "./preview";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { StateEffect } from "@codemirror/state";
import {
  editorInfoField,
  MarkdownRenderChild,
  MarkdownView,
  Modal,
  Notice,
  Plugin,
} from "obsidian";
import { HoverCard } from "../../src/ui/reading/hover-card";
import type { HoverModel } from "../../src/presentation/models/hover-card";
import {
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
  const previews = new Set<MarkdownRenderChild>();
  const paints = new Set<() => void>();
  // 两个视图共享命中规则，只有装饰的载体不同。
  function wordClass(word: PassageWord) {
    try {
      const { chosen, candidates } = resolveWord(index, word);
      const kind = chosen?.manual
        ? "bound"
        : chosen
          ? "auto"
          : candidates.length
            ? "ambiguous"
            : "";
      return kind ? `mousa-lab-word mousa-lab-${kind}` : "mousa-lab-word";
    } catch {
      return "mousa-lab-word mousa-lab-ambiguous";
    }
  }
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
    for (const paint of paints) paint();
    for (const view of views)
      if (isLesson(view.state.field(editorInfoField, false)?.file?.path))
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
    for (const child of previews) child.unload();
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
    const text = source.getViewData();
    card.begin(el, false)(model, {
      enter: () => window.clearTimeout(timer),
      leave,
      run: (action) => {
        stop();
        if (source.file?.path !== word.path || source.getViewData() !== text) {
          new Notice("原句已变化，请重新选择");
          return;
        }
        if (action === "open" && chosen) {
          void app.workspace.openLinkText(chosen.note.path, word.path, true);
          return;
        }
        if (action === "manage" && chosen) {
          void (async () => {
            const notes = new LabNotes(app);
            await notes.load([]);
            if (
              source.file?.path !== word.path ||
              source.getViewData() !== text ||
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
  // 阅读模式使用宿主片段生命周期。保存后只刷新现存标记的样式，避免整页重排和滚动跳动。
  plugin.registerMarkdownPostProcessor(async (root, ctx) => {
    if (
      !isLesson(ctx.sourcePath) ||
      root.closest(".markdown-source-view,.internal-embed")
    )
      return;
    const info = ctx.getSectionInfo(root);
    const file = app.vault.getFileByPath(ctx.sourcePath);
    if (!info || !file) return;
    const child = new MarkdownRenderChild(root);
    let disposed = false;
    child.register(() => {
      disposed = true;
      previews.delete(child);
    });
    previews.add(child);
    ctx.addChild(child);
    const raw = (await app.vault.cachedRead(file)).replace(/\r\n/g, "\n");
    if (disposed || stopped) return;
    const marks = markPreview(
      root,
      raw,
      info.lineStart,
      info.lineEnd,
      ctx.sourcePath,
    );
    if (!marks.length) return;
    const paint = () => {
      for (const { el, word } of marks) el.className = wordClass(word);
    };
    paint();
    paints.add(paint);
    child.register(() => {
      paints.delete(paint);
      releasePreview(marks);
    });
    for (const { el, word } of marks) {
      child.registerDomEvent(el, "mouseenter", () => {
        stop();
        timer = window.setTimeout(() => {
          const source = app.workspace.getActiveViewOfType(MarkdownView);
          if (
            disposed ||
            !source ||
            source.getMode() !== "preview" ||
            source.file !== file ||
            !source.containerEl.contains(el)
          )
            return;
          // 宿主可能保留没有改动的旧片段。按块号与词序回查，允许前面插入新行，
          // 但不能用旧片段去写已经改过的句子。
          const current = passage(source.getViewData(), source.file?.path).find(
            (w) =>
              w.blockId === word.blockId &&
              w.ordinal === word.ordinal &&
              w.sentence === word.sentence &&
              w.form === word.form,
          );
          if (!current) return;
          try {
            show(el, current, source);
          } catch (error) {
            new Notice(String(error));
          }
        }, 320);
      });
      child.registerDomEvent(el, "mouseleave", leave);
    }
  });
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
          this.words = isLesson(this.path)
            ? passage(this.view.state.doc.toString(), this.path)
            : [];
          this.decorations = Decoration.set(
            this.words.map((word, i) => {
              return Decoration.mark({
                class: wordClass(word),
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
              source.file?.path !== this.path ||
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
            if (isLesson(this.path)) stop();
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
      if (!source || !isLesson(source.file?.path)) return;
      const offset = editor.posToOffset(editor.getCursor());
      const word = passage(editor.getValue(), source.file.path).find(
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
    callback: async () => {
      const source = app.workspace.getActiveViewOfType(MarkdownView);
      if (!source || !isLesson(source.file?.path)) return;
      try {
        const words = passage(source.getViewData(), source.file?.path);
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
