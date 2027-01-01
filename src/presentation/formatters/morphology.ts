import type { Coordinate } from "../../domain/morphology/space";
import type { ResolvedTemplate } from "../../domain/schema/templates";
import { featureLabel, type Labels } from "../localization";

/** 只接收已校验的完整坐标。描述顺序来自模板，不依赖行列、对象键顺序或 DOM。
 * 长短描述共用同一份译名；既不写回坐标，也不使用译文作为持久化或选择的身份。 */
export function formatCoordinate(
  template: ResolvedTemplate,
  at: Coordinate,
  labels: Labels,
  compact = false,
) {
  return template.analysisOrder
    .map((axis) => featureLabel(labels, labels, axis, at[axis], compact))
    .join(compact ? "" : " · ");
}
