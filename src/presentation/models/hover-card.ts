/** 卡片只接收展示所需的证据。它不知道这些数据来自旧表、结构化索引还是测试用例。 */
export interface HoverEntry {
  form?: string;
  lemma: string;
  attributes: readonly string[];
  parents: readonly string[];
  senses: readonly { id: string; zh: string; en: string }[];
  bound?: string;
  fallback: { zh: string; en: string };
  explanation?: string;
  labels: readonly string[];
  chosen?: string;
  evidence: readonly {
    label: string;
    candidateOnly?: boolean;
    host?: string;
    variants: readonly { enclitic: boolean; steps: readonly string[] }[];
  }[];
}
export type HoverAction =
  "open" | "word" | "edit" | "extract" | "related" | "manage";
export interface HoverModel {
  hint?: string;
  toolbar?: { label: string; items: { action: HoverAction; label: string }[] };
  lines: { kind: "form" | "meta" | "gloss" | "analysis"; text: string }[];
}
/** 为选区或悬停词次准备同一个展示模型。动作只有标识，不能在展示层里执行文件操作。 */
export function presentHover(input: {
  mode: "passive" | "sentence" | "word";
  candidates: readonly string[];
  canManage: boolean;
  entry?: HoverEntry;
}): HoverModel {
  const { mode, entry } = input;
  const result: HoverModel = { lines: [] };
  if (mode !== "passive") {
    const items: NonNullable<HoverModel["toolbar"]>["items"] = [];
    result.toolbar = {
      label: mode === "sentence" ? "例句操作" : "词汇操作",
      items,
    };
    if (mode === "sentence")
      items.push(
        { action: "extract", label: "摘录例句" },
        { action: "related", label: "查看关联例句" },
      );
    else {
      if (entry)
        items.push(
          { action: "open", label: "打开词条" },
          {
            action: "edit",
            label:
              entry.evidence.length && entry.labels.length > 1
                ? "词形消歧与义项"
                : "编辑词条",
          },
        );
      else {
        const names = [...new Set(input.candidates)];
        if (names.length > 1)
          result.hint = "候选：" + names.join(" / ") + " · 或新建词条";
        items.push({
          action: "word",
          label: names.length > 1 ? "选择词条" : "新建或关联词条",
        });
      }
      if (input.canManage) items.push({ action: "manage", label: "管理关联" });
    }
  }
  if (!entry) return result;
  const { form, lemma, senses, labels, chosen, evidence } = entry;
  const line = (kind: HoverModel["lines"][number]["kind"], text: string) =>
    result.lines.push({ kind, text });
  line("form", form && form !== lemma ? `${form} → ${lemma}` : lemma);
  // 已编号但目标不存在时不借用其他义项；只有完全未编号的历史词条使用旧释义。
  const sense = senses.find((s) => s.id === (entry.bound || "01"));
  const info = [
    ...entry.attributes,
    ...new Set(entry.parents),
    sense ? `义项 ${sense.id}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  if (info) line("meta", info);
  const { zh, en } =
    sense ?? (senses.length ? { zh: "", en: "" } : entry.fallback);
  if (zh || !en) line("gloss", zh || "（尚未填写释义）");
  if (en) line("meta", en);
  if (entry.explanation) line("meta", "使用说明：" + entry.explanation);
  const confirmed = chosen && labels.includes(chosen) ? chosen : undefined;
  const shown = confirmed ? [confirmed] : labels;
  if (shown.length)
    line("analysis", (shown.length > 1 ? "候选：" : "") + shown.join(" / "));
  // 候选不是判断后附的证据。仅当所有有效展开路径一致时才显示规则说明。
  const relevant = evidence.filter(
    (h) => !h.candidateOnly && (!confirmed || h.label === confirmed),
  );
  const paths = relevant.flatMap((h) => h.variants);
  if (paths.length && paths.every((v) => v.enclitic))
    line(
      "meta",
      "后附词 · Enclitic" +
        (paths.every((v) => v.steps.includes("后附失重音")) ? " · 失重音" : ""),
    );
  if (relevant.length && relevant.every((h) => h.host))
    line("meta", "附加锐音 · 后接 " + relevant[0].host);
  return result;
}
