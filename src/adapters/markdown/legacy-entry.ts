// 兼容层：只有旧笔记需要反推表头和中文标签。新形态空间不消费这些字符串。
import { skipLegacyProcessing } from "./morphology-block";
import { parseOrigin } from "./origins";
import { records } from "./word-records";
import { formKey } from "../../languages/ancient-greek/normalization";
import { compile, type Variant } from "../../languages/ancient-greek/pattern-compiler";

export type Entry = {
  structured?: import("../../application/reading-index").StructuredReading;
  name: string;
  // 只在词条侧记录首见位置或人工消歧。词序与原词必须同时吻合，避免改句后错配。
  occurrences: {
    id: string;
    ordinal: number;
    form: string;
    label: string;
    sense?: string;
  }[];
  firstUnit: string;
  senseUnits: Map<string, string>;
  pos: string;
  pending: boolean;
  // 记住声明顺序而不是展开后各拼写的索引顺序。词典形优先，补充表最后处理。
  formOrder: Map<string, number>;
  forms: Map<string, Map<string, Variant[]>>;
};
export function parseEntry(name: string, raw: string, meta: any): Entry | null {
  if (/^#结构示例\s*$/m.test(raw) || meta.示例 === true) return null;
  // 旧解析器不能把新格式当成只有 lemma 的旧词条。损坏的围栏由代码块视图报告，
  // 单篇笔记的问题不能让其余旧词条的索引一起失效。
  if (skipLegacyProcessing(raw)) return null;
  // 同一表面形式可有不同格位；同格位的多条推导保留证据但只展示一次。
  const forms: Entry["forms"] = new Map();
  const formOrder = new Map<string, number>();
  const lemmaKey = formKey(String(meta.lemma || ""));
  function add(v: string, label: string) {
    for (const variant of compile(v)) {
      const k = formKey(variant.surface);
      const patternKey = formKey(variant.pattern);
      if (!formOrder.has(patternKey)) formOrder.set(patternKey, formOrder.size);
      if (k === lemmaKey || patternKey === lemmaKey)
        formOrder.set(patternKey, -1);
      if (!forms.has(k)) forms.set(k, new Map());
      const slots = forms.get(k)!;
      if (!slots.has(label)) slots.set(label, []);
      slots.get(label)!.push(variant);
    }
  }
  // 只从有明确词形含义的表格中取值，不将说明、义项、例句或搭配误作已学词。
  let section = "",
    head: string[] = [];
  const supplemental: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    if (/^#{2,4} /.test(line)) {
      section = line.replace(/^#+ /, "");
      head = [];
      continue;
    }
    if (!line.startsWith("|")) {
      head = [];
      continue;
    }
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((x) => x.trim());
    if (!head.length) {
      head = cells;
      continue;
    }
    if (
      !["格", "人称", "系统", "词形", "形态"].includes(head[0]) ||
      !cells[0] ||
      /^[-:]+$/.test(cells[0])
    )
      continue;
    if (head[0] == "词形") {
      if (head[1] === "使用说明") supplemental.push(cells[0]);
      else add(cells[0], cells[1] || "已确认");
      continue;
    }
    cells
      .slice(1)
      .forEach((v, i) =>
        add(v, [section, cells[0], head[i + 1]].filter(Boolean).join(" · ")),
      );
  }
  // 说明不能产生额外候选；已填变格或变位时，直接采用格位分析。
  for (const form of supplemental)
    if (!forms.has(formKey(form))) add(form, "已确认");
  // 只认词头和手动填写的形态；原文显示形式不会自动进入已学词形库。
  if (typeof meta.lemma === "string" && !forms.has(formKey(meta.lemma)))
    add(meta.lemma, "词头");
  // 义项首见记录只读入词条索引；不把普通的词次绑定当作新增义项。
  const senseUnits = new Map<string, string>();
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->$/gm)) {
    const origin = parseOrigin(m[1]);
    if (origin?.[0] === "sense" && !senseUnits.has(origin[1]))
      senseUnits.set(origin[1], origin[2]);
  }
  return {
    name,
    senseUnits,
    occurrences: records(raw, "mousa:word"),
    firstUnit: String(meta.首见单元 || meta.首见例句 || ""),
    pos: meta.词性 || "",
    pending: !meta.lemma || ["待补 lemma", "待确认"].includes(meta.状态),
    formOrder,
    forms,
  };
}
