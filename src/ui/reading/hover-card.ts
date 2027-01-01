import type {
  HoverAction,
  HoverModel,
} from "../../presentation/models/hover-card";
import {
  overlayDocumentFor,
  readerRectInDocument,
} from "./reader-frame-geometry";
import { positionBrowserSelectionPill } from "./selection-position";

interface HoverEvents {
  run: (action: HoverAction) => void;
  enter: () => void;
  leave: () => void;
}

/** 一个阅读会话只有一张卡。异步读文件之前领取展示回调；离开目标、切换选区或卸载
 * 都会使旧回调失效。计时由 ReaderHover 管理，这里只管理节点和它所属的窗口。 */
export class HoverCard {
  private current: HTMLElement | null = null;
  private anchor?: HTMLElement;
  private version = 0;
  get element() {
    return this.current;
  }
  remove() {
    this.version++;
    this.anchor?.classList.remove("mousa-active");
    this.anchor = undefined;
    this.current?.remove();
    this.current = null;
  }
  begin(target: HTMLElement, selection: boolean, anchor?: DOMRect) {
    this.remove();
    const version = this.version;
    return (model: HoverModel, events: HoverEvents) => {
      if (!target.isConnected || version !== this.version || this.current)
        return;
      const doc = overlayDocumentFor(target),
        win = doc.defaultView || window;
      const card = doc.createElement("div");
      card.className = "mousa-hover-card";
      card.dataset.mousaKey = target.dataset.mousaKey || "";
      const line = (kind: string, text: string) => {
        const el = doc.createElement("div");
        el.className = `mousa-hover-${kind}`;
        el.textContent = text;
        card.append(el);
      };
      if (model.hint) line("meta", model.hint);
      if (model.toolbar) {
        const tools = doc.createElement("div");
        tools.className = "mousa-tools";
        tools.setAttribute("role", "toolbar");
        tools.setAttribute("aria-label", model.toolbar.label);
        for (const { action, label } of model.toolbar.items) {
          const button = doc.createElement("button");
          button.type = "button";
          button.textContent = label;
          // 工具栏按下时保留正文选区，点击时不冒泡到课文的跳转逻辑。
          button.onmousedown = (e) => e.preventDefault();
          button.onclick = (e) => {
            e.stopPropagation();
            events.run(action);
          };
          tools.append(button);
        }
        card.append(tools);
      }
      for (const item of model.lines) line(item.kind, item.text);
      if (model.lines.length) {
        card.classList.add("has-entry");
        if (!model.toolbar) card.onclick = () => events.run("open");
      }
      this.current = card;
      if (!selection) {
        this.anchor = target;
        target.classList.add("mousa-active");
      }
      doc.body.append(card);
      card.onmouseenter = events.enter;
      card.onmouseleave = events.leave;
      // 挂载后才有真实尺寸。选区矩形和目标元素都必须先换算到浮层所在文档。
      const rect = readerRectInDocument(
        anchor || target.getBoundingClientRect(),
        target.ownerDocument,
        doc,
      );
      const position = positionBrowserSelectionPill(
        rect,
        card.getBoundingClientRect(),
        { width: win.innerWidth, height: win.innerHeight },
        { x: 0, y: 0 },
      );
      card.style.left = `${position.left}px`;
      card.style.top = `${position.top}px`;
    };
  }
}
