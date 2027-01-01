import { parse } from "yaml";
import { list, object } from "../yaml-fields";
import { checkId } from "../../domain/schema/feature";
import type { TemplateRegistry } from "../../domain/schema/templates";
import type { AgreementRule } from "../../domain/morphology/agreement";

/** 规则声明的是角色与共享特征。加载时检查两端至少有一个属性或空间能提供该特征；
 * 实际词条是否已填则留给分析阶段，缺少证据不是语言包错误。 */
export function loadAgreements(
  registry: TemplateRegistry,
  text: string,
): ReadonlyMap<string, AgreementRule> {
  const result = new Map<string, AgreementRule>();
  for (const [i, value] of list(parse(text), "agreement.yaml").entries()) {
    const path = `agreement.yaml[${i}]`;
    const { id, modifier, head, features } = object(value, path, [
      "id",
      "modifier",
      "head",
      "features",
    ]);
    checkId(id, path);
    checkId(modifier, path);
    checkId(head, path);
    const parts = [registry.part(modifier), registry.part(head)];
    const keys = list(features, path).map((key) => {
      checkId(key, path);
      for (const part of parts) {
        if (
          !part.properties.some((p) => p.feature === key) &&
          !part.morphology.some((t) => t.axes.some((a) => a.id === key))
        )
          throw Error(`${path}：${part.id} 无法提供 ${key}`);
      }
      return key;
    });
    if (result.has(id) || !keys.length || new Set(keys).size !== keys.length)
      throw Error(`${path}：重复规则、空特征或重复特征`);
    result.set(
      id,
      Object.freeze({ id, modifier, head, features: Object.freeze(keys) }),
    );
  }
  return result;
}
