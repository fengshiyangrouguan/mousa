import { tokens } from "../../src/legacy/core";
import { formKey } from "../../src/languages/ancient-greek/normalization";
import {
  occurrenceMatch,
  type Occurrence,
  type WorkspaceFacts,
} from "../../src/adapters/markdown/workspace-reading";

export const lesson = "试读.md";
export type PassageWord = Occurrence & { start: number; end: number };
/** 已转换的句块沿用 lx ID。实验库没有块号的纯文本按整行定位，不改写课文。
 * 相同的行不能安全区分时要求用户加块号，不能把词序或行号当永久身份。 */
export function passage(raw: string, path = lesson) {
  const rows: { id: string; text: string; at: number }[] = [];
  const count = new Map<string, number>();
  let fence = "",
    yaml = false,
    comment = false;
  for (const match of raw.matchAll(/^([^\r\n]*)/gm)) {
    const line = match[1];
    if (!match.index && line.trim() === "---") {
      yaml = true;
      continue;
    }
    if (yaml) {
      if (line.trim() === "---") yaml = false;
      continue;
    }
    if (fence) {
      if (line.trim().startsWith(fence)) fence = "";
      continue;
    }
    if (comment || line.includes("<!--")) {
      comment = !line.includes("-->");
      continue;
    }
    fence = line.match(/^\s*(`{3,}|~{3,})/)?.[1] ?? "";
    if (fence || !line.trim() || /^\s*#/.test(line) || line.includes("`"))
      continue;
    const block = / +\^(lx-[a-z0-9-]+) *$/.exec(line);
    if (path !== lesson && !block) continue; // 验收课文只处理有真实块号的原句，排除汇总和个人笔记。
    const text = block ? line.slice(0, block.index) : line;
    const id = block?.[1] ?? `lab:${path}:${text.normalize("NFC")}`;
    count.set(id, (count.get(id) ?? 0) + 1);
    rows.push({ id, text, at: match.index! });
  }
  const result: PassageWord[] = [];
  for (const row of rows)
    if (count.get(row.id) === 1)
      for (const w of tokens(row.text)) {
        if (w.target) continue;
        result.push({
          path,
          blockId: row.id,
          sentence: row.text,
          start: row.at + w.start,
          end: row.at + w.end,
          ordinal: w.ordinal,
          form: w.form,
        });
      }
  return result;
}
export interface NoteHit {
  id: string;
  label: string;
  path: string;
  facts: WorkspaceFacts;
}
export function resolveWord(notes: NoteHit[], word: Occurrence) {
  const hits = notes.map((note) => ({
    note,
    ...occurrenceMatch(note.facts, word, formKey(word.form)),
  }));
  const manual = hits.filter((h) => h.manual);
  if (manual.length > 1)
    throw Error("同一位置在多个词条中被指定，请先核对记录");
  const candidates = hits.filter((h) => h.analyses.length > 0);
  const chosen =
    manual[0] ?? (candidates.length === 1 ? candidates[0] : undefined);
  const sense = chosen?.manual?.sense || "01";
  const gloss = chosen?.note.facts.meanings.find((s) => s.id === sense);
  const analysis = chosen?.manual?.label
    ? chosen.analyses.find((a) => a.ref === chosen.manual?.label)
    : chosen?.analyses.length === 1
      ? chosen.analyses[0]
      : undefined;
  return { chosen, candidates, gloss, analysis };
}
