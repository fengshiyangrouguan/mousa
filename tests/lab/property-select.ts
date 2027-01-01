import type { PropertyValue } from "../../src/domain/schema/feature";
import {
  matchOption,
  propertyKey,
  type ResolvedProperty,
} from "../../src/domain/schema/property";
import { featureLabel, type Labels } from "../../src/presentation/localization";

/**
 * 一个选项可以代表多个值，但控件永远单选。显示文本不参与匹配，列表重排和切换语言不影响回显。
 * 空项不等于“所有可能值”；控件的读取结果是 undefined，调用方应省略对应属性。
 */
export function bindPropertySelect(
  select: HTMLSelectElement,
  property: ResolvedProperty,
  initial: PropertyValue | undefined,
  labels: Labels,
  fallback: Labels = labels,
) {
  // 先验证再替换节点。未知的旧数据应交给调用方处理，不能显示成未填写并覆盖。
  const selected =
    initial === undefined ? "" : propertyKey(matchOption(property, initial));
  const values = new Map<string, PropertyValue>();
  const option = (key: string, text: string) => {
    const node = select.ownerDocument.createElement("option");
    node.value = key;
    node.textContent = text;
    return node;
  };
  const nodes = [option("", "—")];
  for (const value of property.options) {
    const key = propertyKey(value);
    values.set(key, value);
    nodes.push(
      option(key, featureLabel(labels, fallback, property.feature, value)),
    );
  }
  select.multiple = false;
  select.required = !!property.required;
  select.replaceChildren(...nodes);
  select.value = selected;
  return () => {
    if (select.selectedIndex < 0)
      throw new Error(`${property.feature}：选项已失效`);
    if (select.value === "" && !property.required) return undefined;
    const value = values.get(select.value);
    if (value === undefined)
      throw new Error(`${property.feature}：请选择有效选项`);
    return value;
  };
}
