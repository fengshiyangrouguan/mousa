import type { StructuredReading } from "../../application/reading-index";
import type { Hit } from "../../languages/ancient-greek/form-index";

/** 只保存引用键和义项编号。首次学习由提交动作决定，切换义项只切换本地草稿。 */
export function bindingFields(
  panel: HTMLElement,
  data: StructuredReading,
  hits: Hit[],
  prior?: { label: string; sense?: string },
) {
  const field = (title: string) => panel.createEl("label", { text: title });
  const form = hits.length ? field("本次分析").createEl("select") : undefined;
  if (form) {
    if (hits.length > 1)
      form.createEl("option", {
        text: "仅绑定词条和义项，暂不消歧",
        value: "",
      });
    for (const h of hits)
      form.createEl("option", { text: h.label, value: h.ref! });
    if (prior?.label) form.value = prior.label;
    // 单解直接标在格位表中，不展示永远只有一个选项的下拉框。
    form.parentElement!.hidden = hits.length === 1;
  }
  const sense = field("本次义项").createEl("select");
  const drafts = new Map<string, { zh: string; en: string }>();
  for (const s of data.lexeme.senses) {
    sense.createEl("option", {
      text: `${s.id} ${s.text || s.english || "（尚未填写释义）"}`,
      value: s.id,
    });
    drafts.set(s.id, { zh: s.text, en: s.english ?? "" });
  }
  sense.createEl("option", { value: "new", text: "新增义项" });
  const zh = field("释义").createEl("input"),
    en = field("英文释义").createEl("input");
  sense.value = prior?.sense || "01";
  let current = "";
  const load = () => {
    if (current) drafts.set(current, { zh: zh.value, en: en.value });
    current = sense.value;
    const draft = drafts.get(current);
    zh.value = draft?.zh ?? "";
    en.value = draft?.en ?? "";
  };
  sense.onchange = load;
  load();
  const read = () => {
    if ((form && form.selectedIndex < 0) || !sense.value)
      throw Error("原有关联失效，请重新选择");
    return {
      id: sense.value,
      zh: zh.value,
      en: en.value,
      ref: form?.value ?? "",
    };
  };
  return { read, form };
}
