import type { ExistingChanges } from "../../adapters/markdown/lesson-entry";
import type { StructuredReading } from "../../application/reading-index";
import type { Hit } from "../../languages/ancient-greek/form-index";
import { bindingFields } from "../reading/binding-fields";
import { propertyKey } from "../../domain/schema/property";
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
  const box = new Box(
    app,
    mode.kind === "create" ? "新建结构化词条" : "补充词形",
  );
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
  if (lemma && existing) lemma.readOnly = true;
  const pos =
    mode.kind !== "append"
      ? box.select("词性", registry.partIds.map(name))
      : undefined;
  if (pos && existing) {
    pos.selectedIndex = registry.partIds.indexOf(existing.partOfSpeech);
    pos.disabled = true;
  }
  const properties = root.createEl("div");
  properties.addClass("mousa-fields");
  // 建词时只初始化 01；补写格位不能修改原来的释义，也不会凭空生成首见。
  const zh = existing ? undefined : lemma && box.input("释义");
  const en = existing ? undefined : lemma && box.input("英文释义");
  const binding = edit
    ? bindingFields(
        root.createEl("fieldset", { cls: "mousa-fields" }),
        edit.data,
        edit.hits,
        edit.prior,
      )
    : undefined;
  const current = () => edit?.data.facts.get(binding?.form?.value ?? "");
  // 从词条装入原始表达式，例如 ἐστί(ν)*，不能用原句表层拼写覆盖它。
  const pattern = box.input("填入词形", current()?.cell.pattern ?? initial);
  let removed = "";
  const feedback = edit ? box.note("") : undefined;
  feedback?.addClass("mousa-route");
  feedback?.setAttribute("aria-live", "polite");
  pattern.parentElement!.addClass("mousa-wide");
  if (lemma && !existing) pattern.placeholder = "留空时使用词典形";
  const section = root.createEl("details");
  section.addClass("mousa-grid");
  section.open = true;
  section.createEl("summary", { text: "词形变化" });
  const spacesControl = section.createEl("div");
  const filters = section.createEl("div");
  filters.addClass("mousa-fields");
  const grid = section.createEl("div");
  grid.style.overflowX = "auto";
  const analysis = box.input("分析", "", true);
  analysis.addClass("mousa-analysis");
  pattern.oninput = () => {
    previewSelection(grid, pattern.value);
    describe();
  };
  const selected = new Map<string, Coordinate>();
  const attributes = new Map<string, () => PropertyValue | undefined>();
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
    // 共用一个分析框：开放异形由人说明，其他空间由选中坐标计算。
    // 原型和自动分析仅用于显示，不得把中文标签回写为格位的 note。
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
      pattern.readOnly = !!removed || (!!edit.hits.length && !selected.size);
    }
    const prototype = open && isPrototype();
    const editable = open && !prototype;
    if (editable) {
      if (analysis.readOnly) analysis.value = "";
      analysis.placeholder = "可填写这个词形的使用条件";
    } else {
      analysis.value = prototype
        ? label(
            space.template.initialization!.axis,
            space.template.initialization!.value,
          )
        : [...selected.values()]
            .map((at) => formatCoordinate(space.template, at, labels))
            .join("；");
      if (!open && hit && !removed && !selected.size)
        analysis.value = edit!.data.labels.get(binding!.form!.value) ?? "";
      analysis.placeholder = "点击 ＋ 选择格位，可多选";
    }
    analysis.readOnly = !editable;
    // 已有候选时用格位本身或多解选择器表达分析，不再重复一整行空文本框。
    analysis.parentElement!.hidden =
      !!edit?.hits.length && !open && !selected.size;
  }
  function showSpace(target: MorphologySpace) {
    space = target;
    analysis.value = "";
    selected.clear();
    removed = "";
    const hit = current() ?? edit?.data.facts.get(edit.hits[0]?.ref ?? "");
    if (hit && hit.spaceId === space.id && isOpenList(space))
      analysis.value = hit.cell.note ?? "";
    filters.replaceChildren();
    const { layout, axes, analysisOrder } = space.template;
    const key = (at: Coordinate) =>
      JSON.stringify(analysisOrder.map((id) => at[id]));
    const fixed = [...layout.slices, ...layout.sections];
    const selectors = fixed.map((axis) => {
      const values = axes.find((a) => a.id === axis)!.values.map((v) => v.id);
      const field = dropdown(
        filters,
        label(axis),
        [...values, ...(space.openValues[axis] ?? [])],
        (v) => label(axis, v),
      );
      if (hit?.spaceId === space.id) field.value = hit.coordinate[axis];
      field.onchange = () => paint();
      return field;
    });
    function paint() {
      const focus = Object.fromEntries(
        fixed.map((axis, i) => [axis, selectors[i].value]),
      );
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
                      pattern.value = space.get(at)!.pattern;
                    } else {
                      form.value = ref;
                      removed = "";
                      selected.clear();
                      pattern.value = space.get(at)!.pattern;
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
  function reset() {
    properties.replaceChildren();
    attributes.clear();
    spacesControl.replaceChildren();
    let spaces: readonly MorphologySpace[];
    if (mode.kind !== "append") {
      partId = registry.partIds[pos!.selectedIndex];
      const part = registry.part(partId);
      for (const def of part.properties) {
        const input = dropdown(
          properties,
          label(def.feature),
          ["", ...def.options.map((_, i) => String(i))],
          (id) =>
            id === "" ? "未填写" : label(def.feature, def.options[Number(id)]),
        );
        const value = existing?.properties[def.feature];
        if (value !== undefined)
          input.value = String(
            def.options.findIndex((v) => propertyKey(v) === propertyKey(value)),
          );
        attributes.set(def.feature, () =>
          input.value === "" ? undefined : def.options[Number(input.value)],
        );
      }
      // 空间预览不调用 createLexeme：输入尚未确认，不能把临时词头提前写入原型。
      spaces =
        existing?.morphology ??
        part.morphology.map(
          (template) => new MorphologySpace(template.id, template),
        );
    } else spaces = mode.spaces;
    let picker: HTMLSelectElement | undefined;
    if (spaces.length > 1) {
      const input = dropdown(
        spacesControl,
        "形态空间",
        spaces.map((s) => s.id),
        name,
      );
      picker = input;
      input.onchange = () => showSpace(spaces[input.selectedIndex]);
    }
    const focus = () => {
      const hit = current();
      const target =
        spaces.find(
          (s) =>
            s.id ===
            (hit?.spaceId ??
              edit?.data.facts.get(edit.hits[0]?.ref ?? "")?.spaceId),
        ) ?? spaces[0];
      if (picker) picker.value = target.id;
      pattern.value = hit?.cell.pattern ?? initial;
      showSpace(target);
    };
    if (binding?.form) binding.form.onchange = focus;
    if (edit) focus();
    else showSpace(spaces[0]);
  }
  // 实时预览原型只更新视图。切换词性或取消新建时，未提交的拼写不能泄漏到空间中。
  function previewLemma() {
    if (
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
  if (pos) pos.onchange = reset;
  reset();
  const buttons = root.createEl("div");
  buttons.addClass("mousa-card-actions");
  buttons.append(box.button("取消", async () => {}));
  buttons.append(
    box.button(
      mode.kind === "create"
        ? "创建词条"
        : edit
          ? "保存词条与本次关联"
          : "保存词形",
      async () => {
        const draft: FormDraft = {
          spaceId: space.id,
          coordinates: [...selected.values()],
          pattern: pattern.value.trim() || lemma?.value.trim() || "",
          note:
            isOpenList(space) && !analysis.readOnly
              ? analysis.value
              : undefined,
        };
        if (mode.kind === "append") return mode.save(draft);
        const values: Record<string, PropertyValue> = {};
        for (const [id, get] of attributes) {
          const value = get();
          if (value !== undefined) values[id] = value;
        }
        if (mode.kind === "edit") {
          if (removed && selected.size !== 1)
            throw Error("改格需要选择一个空格，或再点原格恢复");
          const sense = binding!.read();
          const writing = !!selected.size || !mode.hits.length;
          const variantNote =
            !writing &&
            isOpenList(space) &&
            !analysis.readOnly &&
            current() &&
            analysis.value.trim() !== (current()!.cell.note ?? "")
              ? analysis.value.trim()
              : undefined;
          return mode.save({
            sense,
            properties: values,
            draft: writing ? draft : undefined,
            moveFrom: removed || undefined,
            variantNote,
          });
        }
        await mode.save(
          {
            lemma: lemma!.value.trim(),
            partOfSpeech: partId,
            properties: values,
            gloss: { zh: zh!.value.trim(), en: en!.value.trim() },
          },
          draft,
        );
      },
    ),
  );
}
