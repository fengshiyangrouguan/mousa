/** 显示字典不定义合法语法值。缺少译名也不能使已学事实失效。 */
export type Labels = ReadonlyMap<
  string,
  { readonly name: string; readonly short?: string }
>;

/** 只对副本排序，不能改动词条数据或表格的展示顺序。 */
export function labelKey(feature: string, values: readonly string[]): string {
  return values.length === 0
    ? feature
    : `${feature}.${[...values].sort().join("+")}`;
}

/**
 * 形态表可以请求完整名称，悬浮卡请求短名。先保留用户的语言选择，再回退到默认语言。
 * 本方法只格式化单个 ID；组合顺序应由形态模板的 analysisOrder 决定。
 */
export function featureLabel(
  current: Labels,
  fallback: Labels,
  feature: string,
  value?: string | readonly string[],
  compact = false,
): string {
  const values =
    value === undefined ? [] : typeof value === "string" ? [value] : value;
  // 省略参数表示查询特征名；显式空数组表示属性未填。只匹配完整集合，不做子集推断。
  if (value !== undefined && !values.length) return "";
  const key = labelKey(feature, values);
  const label = current.get(key) ?? fallback.get(key);
  if (label) return compact ? (label.short ?? label.name) : label.name;
  if (values.length <= 1) return values[0] ?? feature;
  return values
    .map((id) => featureLabel(current, fallback, feature, id, compact))
    .join(" / ");
}
