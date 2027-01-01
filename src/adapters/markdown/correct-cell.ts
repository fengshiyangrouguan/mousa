import { referenceKey } from "../../domain/morphology/form-index";
import type { Coordinate } from "../../domain/morphology/space";
import type { StructuredReading } from "../../application/reading-index";
import { greekContext } from "../../languages/ancient-greek/pack";
import { editMorphology } from "./morphology-block";
import { moveReferences } from "./move-references";

/** 纠错是同一条知识改变地址，不是学习新形式。先在草稿中修改，再按稳定引用精确迁移原有词次和首见。 */
export function correctCell(
  raw: string,
  data: StructuredReading,
  ref: string,
  to: Coordinate,
  note?: string,
  pattern?: string,
) {
  const fact = data.facts.get(ref);
  if (!fact) throw Error("请选择需要纠正的分析");
  const next = referenceKey({ ...fact, coordinate: to });
  if (next !== ref && data.origins.has(next))
    throw Error("目标格位已有历史引用，不能合并");
  raw = moveReferences(raw, ref, next);
  return editMorphology(raw, raw, greekContext().registry, (d) => {
    const space = d.spaces.find((s) => s.id === fact.spaceId);
    if (!space) throw Error("原空间已失效");
    space.correct(fact.coordinate, to, note, pattern);
    // 视图引用的是格位，不能因更正拼写而改变主要形式的语法定义。
    if (
      next !== ref &&
      Object.values(d.views ?? {})
        .flat()
        .some((r) => referenceKey({ ...r, lexemeId: fact.lexemeId }) === ref)
    )
      throw Error("原格位被形态视图引用，请先核对视图");
  });
}
