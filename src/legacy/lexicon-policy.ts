/** 只用于读取旧 Markdown 的历史占位符。新词条的自由说明即使恰好同名也必须原样显示。 */
const collected = "仅收录";
const placeholders = new Set(["已确认", "词头", collected]);
export function legacyAnalyses(labels: Iterable<string>) {
  return [...new Set(labels)].filter((label) => !placeholders.has(label));
}
/** 旧课文可能只有学习事件，缺少明确格位。保留原句入口，显示文案永不写回新分析。 */
export function legacyFallback(
  events: ReadonlyMap<string, string> | undefined,
  known: boolean,
) {
  const labels = new Map(events);
  if (labels.size > 1) labels.delete(collected);
  return {
    fallback: labels.size ? [...labels.keys()] : known ? [collected] : [],
    origins: new Set(labels.values()),
  };
}

// 录入表单与悬浮卡共用同一个判断。代词与形容词、冠词一样，性只属于具体格位，
// 不给整个词条指定单一的性或变格法；此处不改变变格表和范式关联。
export const hasNominalFields = (kind: string) =>
  ["名词", "数词"].includes(kind);
