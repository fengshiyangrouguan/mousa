import {
  Decoration,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { StateEffect, type Range, type Text } from "@codemirror/state";
import { editorInfoField, type MarkdownFileInfo } from "obsidian";
import { sentences, tokens } from "./core";
import { pickWord, waves, wordData, type PickRange } from "./interaction";
import type { Relations } from "./lesson";

// 只装饰带 lx 句块 ID 的普通课文行。编辑器的 DOM 由 CodeMirror 管理，不能用阅读模式的替换节点操作。
function readLine(doc: Text, at: number) {
  const line = doc.lineAt(at);
  const row = sentences(line.text)[0];
  if (!row || row.line.includes("[[")) return;
  return { ...row, offset: line.from };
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
  function decorate(view: EditorView) {
    const source = infoFor(view)?.file?.path,
      db = host.db();
    if (!source?.startsWith("01 Reading/") || !db) return Decoration.none;
    const marks: Range<Decoration>[] = [];
    let last = -1;
    for (const visible of view.visibleRanges) {
      for (let p = visible.from; p <= visible.to;) {
        const line = view.state.doc.lineAt(p);
        p = line.to + 1;
        if (line.number <= last) continue;
        last = line.number;
        const row = readLine(view.state.doc, line.from);
        if (!row) continue;
        for (const word of tokens(row.line)) {
          const { class: cls, ...attributes } = wordData(
            db.index,
            source,
            row.id,
            word,
          );
          marks.push(
            Decoration.mark({ class: cls, attributes }).range(
              line.from + word.start,
              line.from + word.end,
            ),
          );
        }
        for (const r of waves(db, source, row))
          marks.push(
            Decoration.mark({ class: "mousa-example" }).range(
              line.from + r.from,
              line.from + r.to,
            ),
          );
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
      constructor(readonly view: EditorView) {
        views.add(view);
        this.decorations = decorate(view);
      }
      destroy() {
        views.delete(this.view);
        this.view.dom.ownerDocument.defaultView!.clearTimeout(this.timer);
      }
      update(u: ViewUpdate) {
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
          const row = readLine(v.state.doc, v.posAtDOM(el));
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
          host.jump(file, source);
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
