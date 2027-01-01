import type { StructuredReading } from "../../application/reading-index";
import type { Hit } from "../../languages/ancient-greek/form-index";
import { encodeOrigin } from "./origins";
import { records } from "./word-records";

/** 一次人工消歧只改当前词次。首见是单独的学习事实，改绑不能顺便把原有历史搬走。 */
export function bindReading(
  data: StructuredReading,
  word: { form: string; ordinal: number },
  block: string,
  source: string,
  choice: {
    entry: Hit["entry"];
    ref: string;
    sense: string;
    // 新填的同形格位可以有多个；本次消歧仍然至多一个。
    added?: readonly string[];
  },
) {
  const { entry, ref, sense, added = [] } = choice;
  if (
    entry.structured !== data ||
    (ref && !data.facts.has(ref)) ||
    added.some((r) => !data.facts.has(r))
  )
    throw Error("请选择有效的格位");
  if (!data.lexeme.senses.some((s) => s.id === sense))
    throw Error("请选择有效的义项");
  return writeOccurrence(
    data.raw,
    word,
    block,
    source,
    { ref, sense, added },
    data.origins,
    entry.senseUnits,
  );
}

/** 与 P5 共用注释格式及首见去重规则。调用方先在最终格位快照中验证候选与义项。 */
export function writeOccurrence(
  raw: string,
  word: { form: string; ordinal: number },
  block: string,
  source: string,
  choice: { ref: string; sense: string; added: readonly string[] },
  forms: { has(key: string): boolean },
  meanings: { has(key: string): boolean },
) {
  const { ref, sense, added } = choice;
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const existing = records(raw, "mousa:word").filter(
    (r) => r.id === block && r.ordinal === word.ordinal,
  );
  if (existing.length > 1) throw Error("本词次有多条人工记录，请先清理");
  const line = `<!-- mousa:word ${JSON.stringify([block, word.ordinal, word.form, ref, sense]).replace(/-->/g, "--\\u003e")} -->`;
  const old = existing[0];
  let result = old
    ? raw.slice(0, old.from) + line + nl + raw.slice(old.to)
    : raw + (raw.endsWith("\n") ? "" : nl) + line + nl;
  // 首见由提交推导，重复提交既不搬迁旧来源，也不为尚未消歧的候选伪造学习记录。
  for (const id of new Set([...added, ...(ref ? [ref] : [])]))
    if (!forms.has(id))
      result += encodeOrigin(["form", id, source, block, word.ordinal]) + nl;
  if (!meanings.has(sense))
    result += encodeOrigin(["sense", sense, source, block, word.ordinal]) + nl;
  return result;
}
