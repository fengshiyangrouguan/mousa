import type { ExistingChanges } from "../../adapters/markdown/lesson-entry";
import type { StructuredReading } from "../../application/reading-index";
import type { Hit } from "../../languages/ancient-greek/form-index";
import { bindingFields } from "../reading/binding-fields";
import { tagInput } from "../lexicon/tag-input";
import { tagFields } from "../../adapters/markdown/workspace-tags";
import {
  workspaceSpace,
  workspaceOwner,
} from "../../application/workspace-morphology";
import { referenceKey } from "../../domain/morphology/form-index";
import type { NewEntry } from "../../adapters/markdown/lesson-entry";
import { formatCoordinate } from "../../presentation/formatters/morphology";
import type { App } from "obsidian";
import { Box } from "../components/box";
import { previewSelection, renderMorphology } from "./table-renderer";
import { featureLabel, type Labels } from "../../presentation/localization";
import {
  isOpenList,
  type FormDraft,
} from "../../domain/morphology/record-draft";
import {
  type Coordinate,
  MorphologySpace,
} from "../../domain/morphology/space";
import type { TemplateRegistry } from "../../domain/schema/templates";

import type { PropertyValue } from "../../domain/schema/feature";

interface EditorContext {
  registry: TemplateRegistry;
  labels: Labels;
  name: (id: string) => string;
  spellings: (pattern: string) => ReadonlySet<string>;
}

type Mode =
  | {
      kind: "edit";
      standalone?: boolean;
      data: StructuredReading;
      hits: Hit[];
      prior?: { label: string; sense?: string };
      save: (changes: ExistingChanges) => Promise<void>;
    }
  | {
      kind: "create";
      save: (entry: NewEntry, draft: FormDraft) => Promise<void>;
    }
  | {
      kind: "append";
      spaces: readonly MorphologySpace[];
      save: (draft: FormDraft) => Promise<void>;
    };

/** 组件只产生录入意图。弹窗里的所有选择都在内存中，关闭或切换词性不触及文件。 */
export function openMorphologyEditor(
  app: App,
  context: EditorContext,
  mode: Mode,
) {
  const box = new Box(app, mode.kind === "create" ? "新建词条" : "词条工作台");
  mountMorphologyEditor(box, context, mode);
  box.open();
}

/** 同一套形态控件既能独立打开，也能嵌入课文词次卡片。初值仅供填写，原句仍由调用端定位。 */
export function mountMorphologyEditor(
  box: Box,
  context: EditorContext,
  mode: Mode,
  initial = "",
) {
  const { registry, labels, name } = context;
  const label = (id: string, value?: PropertyValue) =>
    featureLabel(labels, labels, id, value);
  const root = box.contentEl;
  root.addClass("mousa-word-card");
  root.addClass("mousa-structured-card");
  const edit = mode.kind === "edit" ? mode : undefined;
  const existing = edit?.data.lexeme;
  const lemma =
    mode.kind === "append"
      ? undefined
      : box.input("词典形", existing?.lemma ?? initial);
  // 标签是唯一的分类输入。旧文件首次打开时将 P5 已有的枚举显示为标签，
  // 保留用户添加的其他标签；保存后原有的高亮与汇总仍能读到主词性及固有属性。
  const tags = edit ? tagFields(edit.data.raw, false).tags : [];
  const partsOf = (items: string[]) =>
    items
      .map((t) => registry.partIds.find((id) => name(id) === t))
      .filter((id): id is string => !!id);
  if (existing && !partsOf(tags).length) {
    tags.unshift(name(existing.partOfSpeech));
    for (const [key, value] of Object.entries(existing.properties)) {
      const text = label(key, value);
      if (!tags.includes(text)) tags.push(text);
    }
  }
  const tagBox = lemma ? root.createEl("label", { text: "标签" }) : undefined;
  const error = root.createEl("small");
  error.addClass("mousa-tag-error");
  const tagControl = tagBox
    ? tagInput(tagBox, tags, error, () => reset())
    : undefined;
  // 新建和编辑都只有一个义项区。补格入口没有课文上下文，不创建新的义项。
  const binding = lemma
    ? bindingFields(root, edit?.data, edit?.hits ?? [], edit?.prior)
    : undefined;
  const current = () => edit?.data.facts.get(binding?.form?.value ?? "");
  // 从词条装入原始表达式，例如 ἐστί(ν)*，不能用原句表层拼写覆盖它。
  const pattern = box.input("填入词形", current()?.cell.pattern ?? initial);
  let removed = "";
  const analysis = box.input("分析", "", true);
  analysis.addClass("mousa-analysis");
  const feedback = edit ? box.note("") : undefined;
  feedback?.addClass("mousa-route");
  feedback?.setAttribute("aria-live", "polite");
  pattern.parentElement!.addClass("mousa-wide");
  if (lemma && !existing) pattern.placeholder = "留空时使用词典形";
  const section = root.createEl("details");
  section.addClass("mousa-grid");
  section.open = true;
  section.createEl("summary", { text: "词形变化" });
  const layoutBox = section.createEl("div");
  layoutBox.addClass("mousa-space-layout");
  const sidebar = layoutBox.createEl("div");
  sidebar.addClass("mousa-part-tabs");
  const page = layoutBox.createEl("div");
  page.addClass("mousa-space-page");
  const filters = page.createEl("div");
  filters.addClass("mousa-form-tabs");
  const spacesControl = filters.createEl("div");
  spacesControl.addClass("mousa-form-picker");
  const axesBar = filters.createEl("div");
  axesBar.addClass("mousa-axes");
  const grid = page.createEl("div");
  grid.style.overflowX = "auto";
  pattern.oninput = () => {
    previewSelection(grid, pattern.value);
    describe();
  };
  const selected = new Map<string, Coordinate>();
  let activePart = "";
  let formValue = "";
  // 主词性只影响旧版索引。切换侧栏不等于重分类，也不改写已录入的空间。
  let parts: string[] = [];
  let visible = false;
  let space: MorphologySpace;
  let partId = "";
  // 选项文字可以翻译或重名。提交时使用稳定 ID，不通过中文字符串反查坐标。
  function dropdown(
    parent: HTMLElement,
    title: string,
    ids: readonly string[],
    display: (id: string) => string,
  ) {
    const select = parent.createEl("label", { text: title }).createEl("select");
    for (const id of ids)
      select.createEl("option", { text: display(id), value: id });
    return select;
  }
  // 比较键与写入器一致。输入中括号尚未闭合时仅暂停判断，由保存入口作严格校验。
  function isPrototype() {
    if (!lemma || !space.template.initialization) return false;
    const text = pattern.value.trim();
    if (!text) return true;
    try {
      const base = context.spellings(lemma.value);
      return [...context.spellings(text)].every((key) => base.has(key));
    } catch {
      return false;
    }
  }
  function describe() {
    if (!visible) return;
    const open = isOpenList(space);
    const hit = current();
    if (feedback && edit) {
      // 不增加操作模式。用当前草稿和原格的差异解释这次保存会影响哪些记录。
      feedback.textContent = "";
      if (removed) {
        const count = edit.hits[0].entry.occurrences.filter(
          (o) => o.label === removed,
        ).length;
        const before = edit.data.labels.get(removed);
        const after =
          selected.size === 1
            ? formatCoordinate(
                space.template,
                [...selected.values()][0],
                labels,
              )
            : "";
        feedback.textContent = after
          ? `${before} → ${after}。首见和 ${count} 条已指定的词次会一起更新。`
          : "请选择一个空格替换原格，或再点原格恢复。";
      } else if (selected.size && edit.hits.length)
        feedback.textContent = "保留原格，新增同形格位。";
      else if (hit && !open)
        feedback.textContent = "点空格补充同形；改格时先取消原格，再选新格。";
      else if (!hit && edit.hits.length)
        feedback.textContent = "点已填的词形，选择本句的分析。";
      feedback.hidden = !feedback.textContent;
    }
    const prototype = open && isPrototype();
    // 格位名称是坐标的投影，只作为提示；文本框始终属于用户。
    // 这样既能解释原型或具体格位，也不会把派生出的中文标签写入数据。
    const automatic = prototype
      ? label(
          space.template.initialization!.axis,
          space.template.initialization!.value,
        )
      : [...selected.values()]
          .map((at) => formatCoordinate(space.template, at, labels))
          .join("；");
    analysis.placeholder =
      automatic ||
      (open
        ? "可填写这个词形的使用条件"
        : (hit && !removed && edit?.data.labels.get(binding!.form!.value)) ||
          "点击 ＋ 选择格位，可多选");
  }
  function showSpace(target: MorphologySpace) {
    const same = space?.id === target.id;
    space = target;
    if (!same) {
      analysis.value = current()?.cell.note ?? "";
      selected.clear();
      removed = "";
    }
    const hit = current() ?? edit?.data.facts.get(edit.hits[0]?.ref ?? "");

    axesBar.replaceChildren();
    const { layout, axes, analysisOrder } = space.template;
    const key = (at: Coordinate) =>
      JSON.stringify(analysisOrder.map((id) => at[id]));
    const fixed = [...layout.slices, ...layout.sections].filter(
      (axis) => axis !== layout.formAxis,
    );
    const selectors = fixed.map((axis) => {
      const values = axes.find((a) => a.id === axis)!.values.map((v) => v.id);
      const field = dropdown(
        axesBar,
        label(axis),
        [...values, ...(space.openValues[axis] ?? [])],
        (v) => label(axis, v),
      );
      if (hit?.spaceId === space.id) field.value = hit.coordinate[axis];
      field.onchange = () => paint();
      return field;
    });
    function paint() {
      // 优先保留上游选择。每个选项都必须至少能补成一个合法坐标；
      // 切换形式时只重置失效的下游项，不清除已在其他切片勾选的格位。
      const focus: Record<string, string> = layout.formAxis
        ? { [layout.formAxis]: formValue }
        : {};
      fixed.forEach((axis, i) => {
        const field = selectors[i];
        const options = Array.from(field.options);
        for (const option of options)
          option.disabled = !space.template.allows({
            ...focus,
            [axis]: option.value,
          });
        if (!options.some((o) => o.value === field.value && !o.disabled))
          field.value = options.find((o) => !o.disabled)!.value;
        focus[axis] = field.value;
      });
      renderMorphology(
        grid,
        { spaces: [space] },
        labels,
        isOpenList(space)
          ? undefined
          : {
              focus,
              draftPattern: () => pattern.value,
              saved: (at) => {
                if (!existing || !binding?.form) return;
                const ref = referenceKey({
                  lexemeId: existing.id,
                  spaceId: space.id,
                  coordinate: at,
                });
                const form = binding.form;
                if (!edit!.hits.some((h) => h.ref === ref)) return;
                const active = form.value === ref && removed !== ref;
                return {
                  active,
                  removed: removed === ref,
                  choose: () => {
                    // 点击另一处已有分析仅切换本次绑定；原格取消再选择空格才是全词条纠错。
                    if (active) {
                      removed = ref;
                    } else {
                      form.value = ref;
                      removed = "";
                      selected.clear();
                      pattern.value = space.get(at)!.pattern;
                      analysis.value = space.get(at)!.note ?? "";
                    }
                    paint();
                  },
                };
              },
              selected: (at) => selected.has(key(at)),
              toggle: (at) => {
                const id = key(at);
                if (!selected.delete(id)) selected.set(id, at);
                describe();
              },
            },
      );
      previewLemma();
      describe();
    }
    paint();
  }
  /** 从模板提取「形式」导航，语气是限定形式的一个坐标，不改变空间 ID。
   * 时态、语态和其余切片仍由 P5 表格的选择器生成，格位沿用原来的单击逻辑。 */
  function navigate(spaces: readonly MorphologySpace[], focusHit: boolean) {
    spacesControl.replaceChildren();
    const hit = focusHit
      ? (current() ?? edit?.data.facts.get(edit.hits[0]?.ref ?? ""))
      : undefined;
    const options = spaces.flatMap((s) => {
      const axis = s.template.axes.find(
        (a) => a.id === s.template.layout.formAxis,
      );
      return axis
        ? axis.values
            .filter((v) => s.template.allows({ [axis.id]: v.id }))
            .map((v) => ({
              space: s,
              value: v.id,
              title: label(axis.id, v.id),
            }))
        : [{ space: s, value: "", title: name(s.template.id) }];
    });
    const start = options.findIndex(
      (o) =>
        o.space.id === hit?.spaceId &&
        (!o.value ||
          o.value === hit.coordinate[o.space.template.layout.formAxis!]),
    );
    const pick = (index: number) => {
      const o = options[index];
      formValue = o.value;
      showSpace(o.space);
    };
    if (options.length > 1) {
      const picker = dropdown(
        spacesControl,
        "形式",
        options.map((_, i) => String(i)),
        (id) => options[Number(id)].title,
      );
      picker.selectedIndex = Math.max(0, start);
      picker.onchange = () => pick(picker.selectedIndex);
    }
    pick(Math.max(0, start));
  }
  function reset(requested?: string) {
    if (mode.kind === "append") {
      visible = true;
      navigate(mode.spaces, true);
      return;
    }
    const next = partsOf(tagControl!.values());
    // 添加性、变格法或自定义标签时不销毁已经选择的格位。
    if (!requested && visible && parts.join() === next.join()) return;
    parts = next;
    partId = parts[0] ?? "";
    sidebar.replaceChildren();
    visible = !!partId;
    section.hidden = !visible;
    analysis.parentElement!.hidden = !visible;
    if (!visible) {
      selected.clear();
      removed = "";
      activePart = "";
      if (feedback) feedback.hidden = true;
      return;
    }
    const hit = current() ?? edit?.data.facts.get(edit.hits[0]?.ref ?? "");
    const stored = existing?.morphology.find((s) => s.id === hit?.spaceId);
    const owner = stored
      ? (workspaceOwner(registry, stored) ?? existing?.partOfSpeech)
      : undefined;
    activePart =
      requested ??
      (parts.includes(activePart)
        ? activePart
        : owner && parts.includes(owner)
          ? owner
          : partId);
    if (parts.length > 1)
      for (const id of parts) {
        const tab = sidebar.createEl("button", { text: name(id) });
        tab.type = "button";
        tab.setAttribute("aria-current", String(id === activePart));
        tab.onclick = () => {
          if (id !== activePart) reset(id);
        };
      }
    const saved = existing?.morphology ?? [];
    const spaces = registry.part(activePart).morphology.map((template) => {
      const scoped = workspaceSpace(registry, activePart, template.id);
      const explicit = saved.find((s) => s.id === scoped.id);
      if (explicit) return explicit;
      if (
        !existing ||
        /^<!-- mousa:id /m.test(edit!.data.raw) ||
        activePart !== partId
      )
        return scoped;
      return (
        saved.find((s) => s.id === template.id) ??
        new MorphologySpace(template.id, template)
      );
    });
    // P5 允许更正主词性而保留历史格位。原词次仍指向旧模板时，必须能原位改写它。
    if (
      stored &&
      activePart === partId &&
      !spaces.some((s) => s.id === stored.id) &&
      !workspaceOwner(registry, stored)
    )
      spaces.push(stored);
    if (binding?.form)
      binding.form.onchange = () => {
        const item = current();
        pattern.value = item?.cell.pattern ?? initial;
        const addr = saved.find((s) => s.id === item?.spaceId);
        const part = addr && workspaceOwner(registry, addr);
        reset(part && parts.includes(part) ? part : partId);
        analysis.value = item?.cell.note ?? "";
      };
    navigate(spaces, true);
  }
  // 实时预览原型只更新视图。切换词性或取消新建时，未提交的拼写不能泄漏到空间中。
  function previewLemma() {
    if (
      !visible ||
      existing ||
      !lemma ||
      !isOpenList(space) ||
      !space.template.initialization
    )
      return;
    const cell = grid.querySelector<HTMLElement>("td[data-prototype]");
    if (cell) cell.textContent = lemma.value.trim();
  }
  if (lemma)
    lemma.oninput = () => {
      previewLemma();
      describe();
    };

  reset();
  const buttons = root.createEl("div");
  buttons.addClass("mousa-card-actions");
  buttons.append(box.button("取消", async () => {}));
  buttons.append(
    box.button(
      mode.kind === "create"
        ? "创建词条"
        : edit
          ? edit.standalone
            ? "保存词条"
            : "保存词条与本次关联"
          : "保存词形",
      async () => {
        tagControl?.commit();
        if (!visible) throw Error("请添加一个词性标签，例如名词或动词");
        const draft: FormDraft = {
          spaceId: space.id,
          coordinates: [...selected.values()],
          pattern: pattern.value.trim() || lemma?.value.trim() || "",
          note: analysis.value.trim() || undefined,
        };
        if (mode.kind === "append") return mode.save(draft);
        const values: Record<string, PropertyValue> = {};
        const tags = tagControl!.values();
        for (const def of registry.part(partId).properties) {
          const hits = def.options.filter((v) =>
            tags.includes(label(def.feature, v)),
          );
          if (hits.length > 1)
            throw Error(`请为${label(def.feature)}保留一个标签`);
          if (hits.length) values[def.feature] = hits[0];
        }
        if (mode.kind === "edit") {
          if (removed && selected.size !== 1)
            throw Error("改格需要选择一个空格，或再点原格恢复");
          const sense = binding!.read();
          // 单纯浏览侧栏不应产生新原型，更不能覆盖另一个词性下已有的说明。
          const changedPattern =
            pattern.value.trim() !== (current()?.cell.pattern ?? initial);
          const changedNote =
            analysis.value.trim() !== (current()?.cell.note ?? "");
          const otherSpace = current() && current()?.spaceId !== space.id;
          const writing =
            !!selected.size ||
            (!mode.hits.length &&
              (!mode.standalone ||
                (isOpenList(space) && !!pattern.value.trim()))) ||
            !!(
              otherSpace &&
              isOpenList(space) &&
              (changedPattern || changedNote)
            );
          const note =
            !mode.standalone &&
            !writing &&
            (current() || analysis.value.trim()) &&
            analysis.value.trim() !== (current()?.cell.note ?? "")
              ? analysis.value.trim()
              : undefined;
          return mode.save({
            sense,
            lemma: lemma!.value.trim(),
            partOfSpeech: partId,
            // 新增同形只写入新格；没有选新格时，输入框直接编辑当前事实。
            pattern:
              !mode.standalone &&
              !writing &&
              pattern.value.trim() !== (current()?.cell.pattern ?? initial)
                ? pattern.value.trim()
                : undefined,
            tags,
            properties: values,
            draft: writing ? draft : undefined,
            moveFrom: removed || undefined,
            note,
          });
        }
        const sense = binding!.read();
        await mode.save(
          {
            lemma: lemma!.value.trim(),
            partOfSpeech: partId,
            tags,
            properties: values,
            gloss: { zh: sense.first.zh.trim(), en: sense.first.en.trim() },
            sense,
          },
          draft,
        );
      },
    ),
  );
}
