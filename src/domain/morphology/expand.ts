/** 组合层只枚举已解析的片段，不校验字母或解释语言标记。可选组数量由解析入口限制。 */
export function expandSegments(
  segments: readonly { text: string; optional: boolean }[],
) {
  let expanded: { surface: string; steps: string[] }[] = [
    { surface: "", steps: [] },
  ];
  for (const { text, optional } of segments) {
    const included = expanded.map(({ surface, steps }) => ({
      surface: surface + text,
      steps: optional ? [...steps, `可选组 ${text}`] : steps,
    }));
    expanded = optional ? [...expanded, ...included] : included;
  }
  return expanded;
}
