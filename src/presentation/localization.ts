/** 显示字典不定义合法语法值。缺少译名也不能使已学事实失效。 */
export type Labels = ReadonlyMap<
  string,
  { readonly name: string; readonly short?: string }
>;

/**
 * 形态表可以请求完整名称，悬浮卡请求短名。先保留用户的语言选择，再回退到默认语言。
 * 本方法只格式化单个 ID；组合顺序应由形态模板的 analysisOrder 决定。
 */
export function featureLabel(
  current: Labels,
  fallback: Labels,
  feature: string,
  value?: string,
  compact = false,
): string {
  const key = value === undefined ? feature : `${feature}.${value}`;
  const label = current.get(key) ?? fallback.get(key);
  if (!label) return value ?? feature;
  return compact ? (label.short ?? label.name) : label.name;
}
