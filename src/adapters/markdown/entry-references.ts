import type { MorphologyData } from "../../domain/morphology/data";
import { records } from "./word-records";
import { originRecords } from "./origins";
import { referenceKey } from "../../domain/morphology/form-index";
import { senses } from "./senses";

/** 移格前后分别校验，防止未知记录或失效引用在保存时悄悄变成另一条知识。 */
export function verifyEntryReferences(
  raw: string,
  id: string,
  data: MorphologyData,
) {
  const refs = new Set(
    data.spaces.flatMap((space) =>
      space.cells.map((cell) =>
        referenceKey({
          lexemeId: id,
          spaceId: space.id,
          coordinate: cell.coordinate,
        }),
      ),
    ),
  );
  const known = new Set(senses(raw).map((s) => s.id));
  const words = records(raw, "mousa:word"),
    origins = [...originRecords(raw)];
  if (
    words.length !== (raw.match(/^<!-- mousa:word\b/gm) ?? []).length ||
    origins.length !== (raw.match(/^<!-- mousa:first\b/gm) ?? []).length
  )
    throw Error("存在损坏的历史记录");
  for (const word of words)
    if (
      (word.label && !refs.has(word.label)) ||
      (word.sense && !known.has(word.sense))
    )
      throw Error("历史词次引用失效");
  for (const {
    origin: [kind, key],
  } of origins)
    if (!(kind === "form" ? refs : known).has(key))
      throw Error("首见记录引用失效");
}
