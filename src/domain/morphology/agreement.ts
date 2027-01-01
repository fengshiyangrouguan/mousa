import type { effectiveFeatures } from "./effective-features";

export interface AgreementRule {
  readonly id: string;
  readonly modifier: string;
  readonly head: string;
  readonly features: readonly string[];
}
type Effective = ReturnType<typeof effectiveFeatures>;

/** 这里只接收已经合成的特征，不知道词典、坐标、词性或拼写来自何处。
 * 比较的是每一对候选，而不是先合并多个候选的各轴。后者会凭空制造不存在的组合。
 * 所需特征缺失时宁可返回「缺证」，不把未知当作匹配或冲突。 */
export function checkAgreement(
  rule: AgreementRule,
  modifier: Effective,
  head: Effective,
) {
  const shared = new Map<string, readonly string[]>();
  const conflicts: string[] = [],
    unknown: string[] = [];
  for (const key of rule.features) {
    const left = modifier.values[key],
      right = head.values[key];
    if (
      [modifier, head].some((f) => f.conflicts.some((c) => c.feature === key))
    )
      conflicts.push(key);
    else if (
      !Object.hasOwn(modifier.values, key) ||
      !Object.hasOwn(head.values, key) ||
      !left.length ||
      !right.length
    )
      unknown.push(key);
    else {
      const common = left.filter((v) => right.includes(v));
      if (!common.length) conflicts.push(key);
      else shared.set(key, common);
    }
  }
  const status: "conflict" | "unknown" | "compatible" = conflicts.length
    ? "conflict"
    : unknown.length
      ? "unknown"
      : "compatible";
  return { status, shared: Object.fromEntries(shared), conflicts, unknown };
}

/** 调用者先按规则的角色选定两组候选。结果只携带输入下标和证据，
 * 不输出可持久化的绑定，也不改写原始词条。即使只余一对，也仍是建议。 */
export function agreementCandidates(
  rule: AgreementRule,
  modifiers: readonly Effective[],
  heads: readonly Effective[],
) {
  return modifiers.flatMap((left, modifier) =>
    heads.map((right, head) => ({
      kind: "suggestion" as const,
      modifier,
      head,
      ...checkAgreement(rule, left, right),
    })),
  );
}
