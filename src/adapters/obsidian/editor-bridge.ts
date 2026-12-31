import { markDual } from "../../ui/lexicon/form-table";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { StateEffect, type Range, type Text } from "@codemirror/state";
import { editorInfoField, type MarkdownFileInfo } from "obsidian";
import { sentences } from "../../legacy/core";
import { plan } from "../../ui/reading/reading-renderer";
import { pickWord, type PickRange } from "../../ui/reading/interaction";
import { lessonForms, type Relations } from "../../legacy/lesson";

// 课文和例句共享装饰计划，源码只标记链接的显示部分。编辑器的 DOM 由 CodeMirror 管理，不能用阅读模式的替换节点操作。
function readLine(doc: Text, at: number, corpus = false) {
  const line = doc.lineAt(at);
  if (corpus) {
    if (/^(#|---|<!--|```|~~~|\s*[-*] \[\[.*#\^lx-)/.test(line.text)) return;
    return { id: "", line: line.text, offset: line.from };
  }
  const row = sentences(line.text)[0];
  if (!row) return;
  return { ...row, offset: line.from };
}
const skipped = new WeakMap<Text, Set<number>>();
function excludedLines(doc: Text) {
  const cached = skipped.get(doc);
  if (cached) return cached;
  const lines = new Set<number>();
  let fence = "",
    yaml = false,
    comment = false;
  for (let i = 1; i <= doc.lines; i++) {
    const s = doc.line(i).text.trim();
    if (i === 1 && s === "---") yaml = true;
    if (yaml) {
      lines.add(i);
      if (i > 1 && s === "---") yaml = false;
      continue;
    }
    if (fence) {
      lines.add(i);
      if (s.startsWith(fence)) fence = "";
      continue;
    }
    if (comment || s.includes("<!--")) {
      lines.add(i);
      comment = !s.includes("-->");
      continue;
    }
    fence = s.match(/^(?:`{3,}|~{3,})/)?.[0] || "";
    if (fence) lines.add(i);
  }
  skipped.set(doc, lines);
  return lines;
}
export function editorBridge(host: {
  db: () => Relations | undefined;
  hover: (node: HTMLElement, pick: PickRange, info: MarkdownFileInfo) => void;
  leave: (node: HTMLElement) => void;
  selection: (
    node: HTMLElement,
    pick: PickRange,
    rect: DOMRect,
    info: MarkdownFileInfo,
  ) => void;
  close: () => void;
  jump: (path: string, source: string) => void;
}) {
  const refresh = StateEffect.define<void>();
  const views = new Set<EditorView>();
  const infoFor = (view: EditorView) =>
    view.state.field(editorInfoField, false);
  // 实时预览优先读取尚未落盘的编辑器快照；滚动时复用，文档或词库变化时重新解析。
  const snapshots = new WeakMap<Text, { db: Relations; forms: Set<string> }>();
  function decorate(view: EditorView) {
    const source = infoFor(view)?.file?.path,
      db = host.db();
    const corpus = source?.startsWith("07 Corpus/Sentences/");
    if (!source || (!source.startsWith("01 Reading/") && !corpus) || !db)
      return Decoration.none;
    // 语料只装饰可读文本，排除 YAML、围栏代码和注释。按不可变文档缓存，滚动时复用。
    const excluded = corpus ? excludedLines(view.state.doc) : undefined;
    const doc = view.state.doc;
    if (!corpus && snapshots.get(doc)?.db !== db)
      snapshots.set(doc, { db, forms: lessonForms(doc.toString(), db.index) });
    const learned = corpus ? undefined : snapshots.get(doc)?.forms;
    const marks: Range<Decoration>[] = [];
    let last = -1;
    for (const visible of view.visibleRanges) {
      for (let p = visible.from; p <= visible.to;) {
        const line = view.state.doc.lineAt(p);
        p = line.to + 1;
        if (line.number <= last) continue;
        last = line.number;
        if (excluded?.has(last)) continue;
        const row = readLine(view.state.doc, line.from, corpus);
        if (!row) continue;
        const model = plan(db.index, source, row, db, learned);
        for (const { word, raw, attrs } of model.words) {
          if ((corpus || word.target) && !attrs["data-mousa-file"]) continue;
          const { class: cls, ...attributes } = attrs;
          marks.push(
            Decoration.mark({ class: cls, attributes }).range(
              line.from + raw,
              line.from + raw + word.form.length,
            ),
          );
        }
        for (const span of model.spans) {
          const from = model.positions[span.from],
            to = model.positions[Math.min(span.to, model.positions.length) - 1];
          if (from !== undefined && to !== undefined && from <= to)
            marks.push(
              Decoration.mark({ class: "mousa-example" }).range(
                line.from + from,
                line.from + to + 1,
              ),
            );
        }
      }
    }
    return Decoration.set(marks, true);
  }
  const hit = (event: MouseEvent) =>
    (event.target as Element)?.closest<HTMLElement>(".mousa-form-highlight");
  const extension = ViewPlugin.fromClass(
    class {
      decorations = Decoration.none;
      timer?: number;
      dragging = false;
      // 实时预览的表格是异步生成的组件。只在词条编辑器观察其结构和文本变化，
      // 不监听 class，避免我们自己添加的展示类再次触发观察器。
      private tableObserver?: MutationObserver;
      private syncTables() {
        const root = this.view.contentDOM;
        if (!infoFor(this.view)?.file?.path.startsWith("02 Lexicon/")) {
          this.tableObserver?.disconnect();
          this.tableObserver = undefined;
          return;
        }
        if (this.tableObserver) return;
        const Observer = root.ownerDocument.defaultView!.MutationObserver;
        this.tableObserver = new Observer(() => markDual(root));
        this.tableObserver.observe(root, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        markDual(root);
      }
      constructor(readonly view: EditorView) {
        this.syncTables();
        views.add(view);
        this.decorations = decorate(view);
      }
      destroy() {
        this.tableObserver?.disconnect();
        views.delete(this.view);
        this.view.dom.ownerDocument.defaultView!.clearTimeout(this.timer);
      }
      update(u: ViewUpdate) {
        this.syncTables();
        if (
          u.docChanged ||
          u.viewportChanged ||
          infoFor(u.view)?.file?.path !==
            u.startState.field(editorInfoField, false)?.file?.path ||
          u.transactions.some((t) => t.effects.some((e) => e.is(refresh)))
        )
          this.decorations = decorate(this.view);
        if (u.docChanged || u.selectionSet) {
          this.view.dom.ownerDocument.defaultView!.clearTimeout(this.timer);
          if (
            !this.dragging &&
            !u.docChanged &&
            !this.view.state.selection.main.empty
          )
            this.schedule();
          else if (this.view.hasFocus) host.close();
        }
      }
      // 等编辑器提交选区后再读取，工具栏鼠标按下时不夺走编辑焦点。
      schedule() {
        const v = this.view;
        v.dom.ownerDocument.defaultView!.clearTimeout(this.timer);
        this.timer = v.dom.ownerDocument.defaultView!.setTimeout(() => {
          const info = infoFor(v),
            source = info?.file?.path;
          const { main, ranges } = v.state.selection;
          if (
            !v.hasFocus ||
            !info?.editor ||
            !source?.startsWith("01 Reading/") ||
            ranges.length !== 1 ||
            main.empty
          )
            return;
          const a = readLine(v.state.doc, main.from),
            z = readLine(v.state.doc, main.to);
          const rect = v.coordsAtPos(main.head);
          if (!a || !z || !rect) return;
          host.selection(
            v.dom,
            {
              source,
              first: {
                ...a,
                at: Math.min(a.line.length, main.from - a.offset),
              },
              last: { ...z, at: Math.min(z.line.length, main.to - z.offset) },
            },
            new v.dom.ownerDocument.defaultView!.DOMRect(
              rect.left,
              rect.top,
              rect.right - rect.left,
              rect.bottom - rect.top,
            ),
            info,
          );
        }, 90);
      }
    },
    {
      decorations: (p) => p.decorations,
      eventHandlers: {
        mousedown() {
          this.dragging = true;
          host.close();
        },
        mouseup() {
          this.dragging = false;
          this.schedule();
        },
        mouseover(e, v) {
          const el = hit(e),
            info = infoFor(v),
            source = info?.file?.path;
          if (
            !el ||
            !info?.editor ||
            !source ||
            e.buttons ||
            !v.state.selection.main.empty
          )
            return;
          const row = readLine(
            v.state.doc,
            v.posAtDOM(el),
            source.startsWith("07 Corpus/Sentences/"),
          );
          if (row && row.id === el.dataset.mousaId)
            host.hover(el, pickWord(source, row, el), info);
        },
        mouseout(e) {
          const el = hit(e);
          if (el && !el.contains(e.relatedTarget as Node | null))
            host.leave(el);
        },
        click(e, v) {
          const file = hit(e)?.dataset.mousaFile,
            source = infoFor(v)?.file?.path;
          if (
            !file ||
            !source ||
            !(e.ctrlKey || e.metaKey) ||
            !v.state.selection.main.empty
          )
            return false;
          e.preventDefault();
          host.jump(file + (hit(e)?.dataset.mousaAnchor || ""), source);
          return true;
        },
      },
    },
  );
  return {
    extension,
    refresh: () => {
      for (const v of views) v.dispatch({ effects: refresh.of() });
    },
  };
}
