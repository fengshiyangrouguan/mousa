import type { StructuredReading } from "../../application/reading-index";
import type { Hit } from "../../languages/ancient-greek/form-index";

/** 只让用户在本词次的真实候选里选择，选项文本只用于阅读，不参与回查。 */
export function bindingFields(
  panel: HTMLElement,
  data: StructuredReading,
  hits: Hit[],
  prior?: { label: string; sense?: string },
) {
  const field = (title: string) => panel.createEl("label", { text: title });
  const form = field("本次格位").createEl("select");
  if (hits.length > 1)
    form.createEl("option", { text: "仅绑定词条和义项，暂不消歧", value: "" });
  for (const hit of hits)
    form.createEl("option", { text: hit.label, value: hit.ref! });
  form.selectedIndex = 0;
  if (prior) form.value = prior.label;
  const sense = field("本次义项").createEl("select");
  for (const s of data.lexeme.senses)
    sense.createEl("option", {
      text: `${s.id} ${s.text || s.english || "（尚未填写释义）"}`,
      value: s.id,
    });
  sense.value = prior?.sense || "01";
  const mark = (text: string) => {
    const input = field(text).createEl("input");
    input.type = "checkbox";
    return input;
  };
  const learnForm = mark("本课首次学习这个格位"),
    learnSense = mark("本课首次学习这个义项");
  // 切换候选时不沿用之前的勾选。已经有来源的记录只能在关联管理中主动撤销。
  const resetForm = () => {
    learnForm.checked = false;
    learnForm.disabled = !form.value || data.origins.has(form.value);
  };
  const resetSense = () => {
    learnSense.checked = false;
    learnSense.disabled =
      !sense.value || hits[0]?.entry.senseUnits.has(sense.value);
  };
  form.onchange = resetForm;
  sense.onchange = resetSense;
  resetForm();
  resetSense();
  return () => {
    const hit = hits.find((h) => h.ref === form.value);
    if (form.selectedIndex < 0) throw Error("原有格位已失效，请重新选择");
    return {
      entry: hits[0].entry,
      ref: hit?.ref ?? "",
      sense: sense.value,
      learnForm: learnForm.checked,
      learnSense: learnSense.checked,
    };
  };
}
