import type { CellEditTarget } from "../../application/workspace-morphology";
import { coordinateKey } from "../../domain/morphology/space";

/** 同一地址可能同时出现在命名视图和主表；序号只用于找回焦点，不参与写回。 */
export type CellStop = { key: string; index: number };
interface Target {
  td: HTMLTableCellElement;
  ref: CellEditTarget;
  stop: CellStop;
  value: string;
}
interface Actions {
  save: (ref: CellEditTarget, value: string, next?: CellStop) => Promise<void>;
  warn: (message: string) => void;
}
/** 表格只维护一个临时输入框。失焦不保存；验证失败保留输入，让学习者原地修正。 */
export class InlineCells {
  private targets: Target[] = [];
  private counts = new Map<string, number>();
  private active?: {
    input: HTMLInputElement;
    cancel: () => void;
    initial: string;
  };
  get editing() {
    return !!this.active;
  }
  constructor(private actions: Actions) {}
  bind = (td: HTMLTableCellElement, ref: CellEditTarget) => {
    const key = JSON.stringify([
      ref.spaceId,
      coordinateKey(ref.coordinate),
      ref.field ?? "pattern",
    ]);
    const index = this.counts.get(key) ?? 0;
    this.counts.set(key, index + 1);
    const target = {
      td,
      ref,
      stop: { key, index },
      value: td.dataset.value ?? td.textContent ?? "",
    };
    this.targets.push(target);
    td.tabIndex = 0;
    td.style.cursor = "text";
    td.setAttribute(
      "aria-label",
      target.value || (ref.field === "note" ? "填写分析" : "填写词形"),
    );
    td.onmousedown = (e) => e.stopPropagation();
    td.onclick = (e) => {
      e.stopPropagation();
      if (e.target === td) this.begin(target);
    };
    td.onkeydown = (e) => {
      if (e.target === td && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        e.stopPropagation();
        this.begin(target);
      }
    };
  };
  focus(stop: CellStop) {
    const target = this.targets.find(
      (t) => t.stop.key === stop.key && t.stop.index === stop.index,
    );
    if (target) this.begin(target);
  }
  private begin(target: Target) {
    if (this.active) {
      const { input, initial, cancel } = this.active;
      if (input.readOnly || input.value !== initial) {
        input.focus();
        this.actions.warn("请先按 Enter 保存或 Esc 取消本格修改");
        return;
      }
      cancel();
    }
    const { td, value: initial, ref } = target;
    const analysis = ref.field === "note";
    const input = td.ownerDocument.createElement("input");
    input.type = "text";
    input.value = initial;
    input.spellcheck = false;
    input.size = Math.max(analysis ? 14 : 6, Array.from(initial).length + 1);
    input.style.cssText = "font:inherit;min-width:5em;max-width:18em";
    input.setAttribute(
      "aria-label",
      `${analysis ? "分析" : "词形表达式"}，回车保存，Esc 取消`,
    );
    td.replaceChildren(input);
    let busy = false,
      confirm = false;
    const cancel = () => {
      td.textContent = initial || td.dataset.fallback || "";
      this.active = undefined;
    };
    this.active = { input, cancel, initial };
    input.oninput = () => {
      confirm = false;
      input.placeholder = "";
    };
    input.onkeydown = async (event) => {
      event.stopPropagation();
      if (event.isComposing || !["Enter", "Tab", "Escape"].includes(event.key))
        return;
      event.preventDefault();
      if (busy || event.repeat) return;
      if (event.key === "Escape") {
        cancel();
        td.focus();
        return;
      }
      const value = input.value.trim();
      const next =
        event.key === "Tab"
          ? this.targets[
              this.targets.indexOf(target) + (event.shiftKey ? -1 : 1)
            ]
          : undefined;
      if (value === initial) {
        cancel();
        if (next) this.begin(next);
        else td.focus();
        return;
      }
      if (!analysis && !value && (!confirm || event.key !== "Enter")) {
        confirm = true;
        input.placeholder = "再次回车删除";
        this.actions.warn(
          `清空「${initial}」也会删除本格说明。再按 Enter 确认，Esc 取消。`,
        );
        return;
      }
      busy = true;
      input.readOnly = true;
      try {
        await this.actions.save(ref, value, next?.stop);
        this.active = undefined;
        // 宿主可能已经替换整个围栏；仅在旧节点仍持有输入框时更新它。
        if (td.contains(input))
          td.textContent = value || td.dataset.fallback || "";
        target.value = value;
        if (analysis) td.dataset.value = value;
        td.setAttribute(
          "aria-label",
          value || (analysis ? "填写分析" : "填写词形"),
        );
      } catch (error) {
        busy = false;
        confirm = false;
        input.readOnly = false;
        input.focus();
        this.actions.warn(
          error instanceof Error ? error.message : String(error),
        );
      }
    };
    input.focus();
    input.select();
  }
}
