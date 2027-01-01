import type { Properties } from "../lexicon/properties";
import type { Coordinate } from "./space";

/** 特征交集只对一个候选成立。冲突保留双方证据，不能把两个格位拼成一个虚构的分析。 */
export interface FeatureConflict {
  feature: string;
  source: "coordinate" | "context";
  known: readonly string[];
  requested: string;
}
export function effectiveFeatures(
  properties: Properties,
  coordinate: Coordinate,
  context: Coordinate = {},
) {
  const values = new Map<string, readonly string[]>();
  const conflicts: FeatureConflict[] = [];
  const unknown: string[] = [];
  for (const [id, value] of Object.entries(properties))
    values.set(id, typeof value === "string" ? [value] : [...value]);
  // 坐标是已学事实，可以增加新特征；上下文只是筛选条件，没有证据时不能补造性、格等属性。
  for (const source of ["coordinate", "context"] as const) {
    for (const [feature, requested] of Object.entries(
      source === "coordinate" ? coordinate : context,
    )) {
      const known = values.get(feature);
      if (!known && source === "context") unknown.push(feature);
      else if (known && !known.includes(requested))
        conflicts.push({ feature, source, known, requested });
      else values.set(feature, [requested]);
    }
  }
  return {
    values: Object.fromEntries(values),
    conflicts,
    unknown,
    compatible: !conflicts.length && !unknown.length,
  };
}
