import type { DocumentDraft } from "../../src/application/document-session";
import {
  workspaceOwner,
  workspaceSpace,
} from "../../src/application/workspace-morphology";
import { workspaceTags } from "../../src/adapters/markdown/workspace-tags";
import {
  coordinateKey,
  type Coordinate,
} from "../../src/domain/morphology/space";
import { isOpenList } from "../../src/domain/morphology/record-draft";
import { featureLabel, type Labels } from "../../src/presentation/localization";
import type { TemplateRegistry } from "../../src/domain/schema/templates";
import {
  previewSelection,
  renderMorphology,
} from "../../src/ui/morphology/table-renderer";

interface PanelContext {
  registry: TemplateRegistry;
  name: (id: string) => string;
  labels: Labels;
}
interface Navigation {
  // 点中已存格只是浏览；没有实际修改时，不注册编辑事件，也不令候选变脏。
  inspected: Map<string, Coordinate>;
  part?: string;
  forms: Map<string, string>;
  focus: Map<string, Record<string, string>>;
}

/** 只把视觉导航存在视图里，真实输入由会话持有。浏览空表不调用 setForm。 */
export class WorkspacePanel {
  private nav = new WeakMap<DocumentDraft, Navigation>();
  private last?: DocumentDraft;
  private signature = "";
  private readonly content: HTMLElement;
  private readonly warning: HTMLElement;
  constructor(
    root: HTMLElement,
    private context: PanelContext,
    private initial: string,
  ) {
    const details = root.createEl("details");
    details.open = true;
    details.createEl("summary", { text: "词形变化" });
    this.warning = details.createDiv();
    this.content = details.createDiv();
    this.content.style.cssText = "display:flex;gap:12px;margin:8px 0";
  }
  update(draft: DocumentDraft) {
    const { tags, warning } = workspaceTags(draft.text, true);
    const { registry, name } = this.context;
    for (const tag of draft.original.inheritedTags ?? []) tags.add(tag);
    const parts = registry.partIds.filter((id) => tags.has(name(id)));
    const owners = new Set(draft.editedParts);
    for (const space of draft.original.morphology?.spaces ?? []) {
      const owner =
        draft.original.owners?.get(space.id) ?? workspaceOwner(registry, space);
      if (owner) owners.add(owner);
    }
    const hidden = [...owners].filter((id) => !parts.includes(id));
    this.warning.setText(
      [
        draft.original.inheritedTags?.length
          ? "继承自原属性：" +
            draft.original.inheritedTags.map((tag) => "#" + tag).join(" ")
          : "",
        warning,
        hidden.length
          ? `已保留 ${hidden.map((id) => "#" + name(id)).join("、")} 的记录，重新添加标签即可恢复。`
          : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
    const key = JSON.stringify(parts);
    // 用户每次按键都会触发刷新，但不应反复销毁表格、改变选中状态或抢走光标。
    if (this.last === draft && this.signature === key) return;
    this.last = draft;
    this.signature = key;
    const state: Navigation = this.nav.get(draft) ?? {
      inspected: new Map(),
      part: undefined,
      forms: new Map(),
      focus: new Map(),
    };
    // 只在首次建立导航时定位。切换标签或输入正文不会重置用户手动取消的选择。
    const initial = draft.original.initialCell;
    if (initial && !this.nav.has(draft)) {
      const space = draft.original.morphology?.spaces.find(
        (s) => s.id === initial.spaceId,
      );
      if (space && space.get(initial.coordinate)) {
        const part =
          draft.original.owners?.get(space.id) ??
          workspaceOwner(registry, space);
        if (part && parts.includes(part)) {
          const { layout, id } = space.template;
          const at = initial.coordinate;
          state.part = part;
          state.forms.set(
            part,
            layout.formAxis ? id + ":" + at[layout.formAxis] : id,
          );
          state.focus.set(
            space.id,
            Object.fromEntries(
              [...layout.slices, ...layout.sections].map((axis) => [
                axis,
                at[axis],
              ]),
            ),
          );
          state.inspected.set(space.id, at);
        }
      }
    }
    this.nav.set(draft, state);
    this.draw(draft, parts, state);
  }
  private draw(draft: DocumentDraft, parts: string[], state: Navigation) {
    const { registry, labels, name } = this.context;
    const label = (axis: string, value?: string) =>
      featureLabel(labels, labels, axis, value);
    const redraw = () => this.draw(draft, parts, state);
    this.content.empty();
    if (!parts.length) {
      this.content.setText(
        "输入词性标签并按 Enter，例如「名词」或「动词」，即可展开对应的表。",
      );
      return;
    }
    const part =
      state.part && parts.includes(state.part) ? state.part : parts[0];
    if (parts.length > 1) {
      const side = this.content.createDiv();
      side.style.cssText = "display:flex;flex-direction:column;gap:6px";
      for (const id of parts) {
        const button = side.createEl("button", { text: "#" + name(id) });
        button.classList.toggle("mod-cta", part === id);
        button.setAttribute("aria-pressed", String(part === id));
        button.onclick = () => {
          state.part = id;
          redraw();
        };
      }
    }
    const body = this.content.createDiv();
    body.style.cssText = "flex:1;min-width:0";
    const bar = body.createDiv();
    bar.style.cssText =
      "display:flex;align-items:center;gap:10px;overflow-x:auto;white-space:nowrap;padding:3px";
    function chooser(
      title: string,
      options: [string, string][],
      current: string,
      change: (value: string) => void,
    ) {
      const wrap = bar.createEl("label", { text: title + " " });
      const select = wrap.createEl("select");
      for (const [value, text] of options)
        select.createEl("option", { value, text });
      select.value = current;
      select.onchange = () => {
        change(select.value);
        redraw();
      };
    }
    // 形式只是一层导航：限定动词按语气列出，其他空间直接按模板名列出。
    const forms = registry.part(part).morphology.flatMap((t) => {
      const axis = t.axes.find((a) => a.id === t.layout.formAxis);
      return axis
        ? axis.values
            .filter((v) => t.allows({ [axis.id]: v.id }))
            .map((v) => ({
              key: t.id + ":" + v.id,
              title: label(axis.id, v.id),
              template: t,
              value: v.id,
            }))
        : [{ key: t.id, title: name(t.id), template: t, value: "" }];
    });
    const current =
      forms.find((f) => f.key === state.forms.get(part)) ?? forms[0];
    if (!current) return;
    if (forms.length > 1)
      chooser(
        "形式",
        forms.map((f) => [f.key, f.title]),
        current.key,
        (key) => state.forms.set(part, key),
      );
    const preview = workspaceSpace(registry, part, current.template.id);
    const space =
      draft.original.morphology?.spaces.find(
        (s) =>
          s.id === preview.id ||
          (s.template.id === current.template.id &&
            draft.original.owners?.get(s.id) === part),
      ) ?? preview;
    const { layout, axes } = current.template;
    const focus = state.focus.get(space.id) ?? {};
    state.focus.set(space.id, focus);
    const prefix: Record<string, string> = layout.formAxis
      ? { [layout.formAxis]: current.value }
      : {};
    for (const id of [...layout.slices, ...layout.sections]) {
      if (current.value && id === layout.formAxis) {
        focus[id] = current.value;
        continue;
      }
      const axis = axes.find((a) => a.id === id)!;
      // 验收面板也沿用模板约束，不能让旧的选择残留到新切片中。
      const valid = axis.values.filter((v) =>
        current.template.allows({ ...prefix, [id]: v.id }),
      );
      if (!valid.some((v) => v.id === focus[id])) focus[id] = valid[0].id;
      prefix[id] = focus[id];
      chooser(
        label(id),
        valid.map((v) => [v.id, label(id, v.id)]),
        focus[id],
        (value) => (focus[id] = value),
      );
    }
    const previous = draft.form(part, space.id);
    const field = body.createEl("label", { text: "填入词形 " });
    const pattern = field.createEl("input", { type: "text" });
    const open = isOpenList(space);
    // 无坐标的开放表以实际输入作为录入信号；浏览时只给占位提示。
    const initial = open ? "" : this.initial;
    const source = previous?.source?.at ?? state.inspected.get(space.id);
    const original = source && space.get(source);
    let moving = previous?.source?.move ?? false;
    pattern.value = previous?.pattern ?? original?.pattern ?? initial;
    pattern.placeholder = this.initial;
    const note = open
      ? body
          .createEl("label", { text: " 分析 " })
          .createEl("input", { type: "text" })
      : undefined;
    if (note) note.value = previous?.note ?? original?.note ?? "";
    const selected = new Map<string, Coordinate>(
      (previous?.coordinates ?? []).map((c) => [coordinateKey(c), c]),
    );
    const hint = body.createEl("small");
    hint.style.display = "block";
    if (original) {
      // 已存格处于选择状态时给出退出路径，避免把随后录入的另一种拼写误写回原格。
      const reset = body.createEl("button", { text: "取消本表选择" });
      reset.onclick = () => {
        state.inspected.delete(space.id);
        draft.clearForm(part, space.id);
        redraw();
      };
    }
    const grid = body.createDiv();
    grid.style.cssText = "overflow:auto;max-height:26vh";
    const explain = () => {
      hint.setText(
        !original
          ? space.cells.length
            ? "点已存词形可修改。"
            : ""
          : moving
            ? selected.size === 1
              ? "保存时将原词形移到所选位置。"
              : "请选择一个空格作为新位置，或点回原格恢复。"
            : open
              ? "正在编辑已存词形，再点一次退出。"
              : selected.size
                ? "保留原格，另存所选同形格位。"
                : "修改拼写，或点原格取消后选择新格。",
      );
    };
    const previewSaved = () => {
      const active = grid.querySelector<HTMLButtonElement>(
        'button[data-saved][aria-pressed="true"]',
      );
      if (active) active.textContent = pattern.value.trim() || "✓";
    };
    const update = () => {
      if (
        !moving &&
        !selected.size &&
        pattern.value === (original?.pattern ?? initial) &&
        (note?.value ?? "") === (original?.note ?? "")
      )
        draft.clearForm(part, space.id);
      else
        draft.setForm(part, {
          spaceId: space.id,
          pattern: pattern.value,
          coordinates: [...selected.values()],
          note: note?.value,
          source: source ? { at: source, move: moving } : undefined,
        });
      previewSelection(grid, pattern.value);
      previewSaved();
      explain();
    };
    pattern.oninput = update;
    if (note) note.oninput = update;
    explain();
    if (open && !space.cells.length) return;
    renderMorphology(grid, { spaces: [space] }, labels, {
      saved: (at) => {
        const same = !!source && coordinateKey(source) === coordinateKey(at);
        return {
          active: same && !moving,
          removed: same && moving,
          choose: () => {
            if (same && !open) {
              moving = !moving;
              update();
            } else {
              if (draft.form(part, space.id)) {
                hint.setText(
                  "当前表还有修改，请先保存或还原输入，再选择其他已存词形。",
                );
                return;
              }
              if (same) state.inspected.delete(space.id);
              else state.inspected.set(space.id, at);
            }
            redraw();
          },
        };
      },
      focus,
      draftPattern: () => pattern.value,
      selected: (c) => selected.has(coordinateKey(c)),
      toggle: (c) => {
        const key = coordinateKey(c);
        if (!selected.delete(key)) selected.set(key, c);
        update();
      },
    });
    previewSaved();
    // 紧凑表的切片信息已在上方控件里，不重复显示标题。双数只是隐藏，不改坐标。
    grid.querySelector("caption")?.remove();
    if (!body.ownerDocument.body.classList.contains("mousa-show-dual"))
      grid
        .querySelectorAll<HTMLElement>(".mousa-dual-cell")
        .forEach((cell) => (cell.hidden = true));
    const table = grid.querySelector("table");
    if (table) table.style.width = "100%";
  }
}
