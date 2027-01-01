import { records } from "./word-records";
import { originRecords, encodeOrigin } from "./origins";

/** P5 和工作台共用的文本变换。只改格位引用，不重排注释、不改变原句、义项和首次来源。
 * 调用者在同一份内存快照中完成格位变更与本转换，全部通过后才能写盘。 */
export function moveReferences(raw: string, ref: string, next: string) {
  const picks = records(raw, "mousa:word"),
    origins = [...originRecords(raw)];
  if (
    picks.length !== (raw.match(/^<!-- mousa:word\b/gm) ?? []).length ||
    origins.length !== (raw.match(/^<!-- mousa:first\b/gm) ?? []).length
  )
    throw Error("存在损坏的关联，请先核对记录");
  if (next !== ref) {
    if (
      origins.some(
        ({ origin }) => origin[0] === "form" && origin[1] === next,
      ) ||
      picks.some((p) => p.label === next)
    )
      throw Error("目标格位已有历史引用，不能合并");
    const changes: { from: number; to: number; line: string }[] = [];
    for (const p of picks)
      if (p.label === ref)
        changes.push({
          ...p,
          line: `<!-- mousa:word ${JSON.stringify([p.id, p.ordinal, p.form, next, ...(p.sense ? [p.sense] : [])]).replace(/-->/g, "--\\u003e")} -->`,
        });
    for (const p of origins) {
      const [kind, key, unit, id, n] = p.origin;
      if (kind === "form" && key === ref)
        changes.push({ ...p, line: encodeOrigin([kind, next, unit, id, n]) });
    }
    for (const c of changes.sort((a, b) => b.from - a.from))
      raw =
        raw.slice(0, c.from) +
        c.line +
        (raw.slice(c.from, c.to).match(/\r?\n$/)?.[0] ?? "") +
        raw.slice(c.to);
  }
  return raw;
}
