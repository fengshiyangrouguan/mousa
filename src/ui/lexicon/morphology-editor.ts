import type { App } from "obsidian";
import { Box } from "../components/box";
import { previewSelection, renderMorphology } from "./morphology-view";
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
import type { Properties } from "../../domain/lexicon/properties";
import type { PropertyValue } from "../../domain/schema/feature";

interface EditorContext {
  registry: TemplateRegistry;
  labels: Labels;
  name: (id: string) => string;
}
interface NewEntry {
  lemma: string;
  partOfSpeech: string;
  properties: Properties;
}
type Mode =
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
  const { registry, labels, name } = context;
  const label = (id: string, value?: PropertyValue) =>
    featureLabel(labels, labels, id, value);
  const box = new Box(
    app,
    mode.kind === "create" ? "新建结构化词条" : "补充词形",
  );
  const root = box.contentEl;
  const lemma = mode.kind === "create" ? box.input("词典形") : undefined;
  const pos =
    mode.kind === "create"
      ? box.select("词性", registry.partIds.map(name))
      : undefined;
  const properties = root.createEl("div");
  const spacesControl = root.createEl("div");
  const filters = root.createEl("div");
  const grid = root.createEl("div");
  grid.addClass("mousa-grid");
  grid.style.overflowX = "auto";
  const summary = box.note("");
  summary.setAttribute("aria-live", "polite");
  const pattern = box.input("填入词形");
  pattern.oninput = () => previewSelection(grid, pattern.value);
  const note = box.input("用法说明（可选）", "", true);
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
  function describe() {
    summary.textContent = isOpenList(space)
      ? "原型取自词典形。只有新的拼写才会追加一行。"
      : selected.size
        ? `已选 ${selected.size} 格：` +
          [...selected.values()]
            .map((at) =>
              space.template.analysisOrder
                .map((axis) => label(axis, at[axis]))
                .join(" · "),
            )
            .join("；")
        : "点击 ＋ 选择一个或多个空格位，可跨切片选择。";
  }
  function showSpace(target: MorphologySpace) {
    space = target;
    selected.clear();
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
    if (mode.kind === "create") {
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
        attributes.set(def.feature, () =>
          input.value === "" ? undefined : def.options[Number(input.value)],
        );
      }
      // 空间预览不调用 createLexeme：输入尚未确认，不能把临时词头提前写入原型。
      spaces = part.morphology.map(
        (template) => new MorphologySpace(template.id, template),
      );
    } else spaces = mode.spaces;
    if (spaces.length > 1) {
      const input = dropdown(
        spacesControl,
        "形态空间",
        spaces.map((s) => s.id),
        name,
      );
      input.onchange = () => showSpace(spaces[input.selectedIndex]);
    }
    showSpace(spaces[0]);
  }
  // 实时预览原型只更新视图。切换词性或取消新建时，未提交的拼写不能泄漏到空间中。
  function previewLemma() {
    if (!lemma || !isOpenList(space) || !space.template.initialization) return;
    const cell = grid.querySelector<HTMLElement>("td[data-prototype]");
    if (cell) cell.textContent = lemma.value.trim();
  }
  if (lemma) lemma.oninput = previewLemma;
  if (pos) pos.onchange = reset;
  reset();
  if (mode.kind === "create")
    box.note("实验格式：尚未接入课文索引。词形留空时使用词典形。");
  box.button("取消", async () => {});
  box.button("保存词形", async () => {
    const draft: FormDraft = {
      spaceId: space.id,
      coordinates: [...selected.values()],
      pattern: pattern.value.trim() || lemma?.value.trim() || "",
      note: note.value,
    };
    if (mode.kind === "append") return mode.save(draft);
    const values: Record<string, PropertyValue> = {};
    for (const [id, get] of attributes) {
      const value = get();
      if (value !== undefined) values[id] = value;
    }
    await mode.save(
      { lemma: lemma!.value.trim(), partOfSpeech: partId, properties: values },
      draft,
    );
  });
  box.open();
}
