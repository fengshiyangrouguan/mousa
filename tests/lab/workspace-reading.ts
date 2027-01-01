import {
  loadWorkspaceNote,
  type WorkspaceRules,
} from "../../src/adapters/markdown/workspace-save";
import { referenceKey } from "../../src/domain/morphology/form-index";
import { formatCoordinate } from "../../src/presentation/formatters/morphology";
import {
  records,
  sameOccurrence,
} from "../../src/adapters/markdown/word-records";
import { originRecords } from "../../src/adapters/markdown/origins";
import { senses } from "../../src/adapters/markdown/senses";
import { writeOccurrence } from "../../src/adapters/markdown/reading-binding";
import { workspaceOwner } from "../../src/application/workspace-morphology";
import type { ReadingContext } from "../../src/application/document-session";

export type Occurrence = ReadingContext & { blockId: string };
export interface Analysis {
  ref: string;
  label: string;
  cell?: import("../../src/domain/morphology/data").CellReference;
}
/** 先读保存后的格位再判断同形。候选来自实际拼写展开，不从词典形或检索转写猜测。 */
export function workspaceFacts(
  raw: string,
  rules: WorkspaceRules,
  identity?: string,
) {
  const note = loadWorkspaceNote(raw, rules.registry, rules);
  const id = note.lexemeId ?? identity;
  const forms = new Map<string, Analysis[]>();
  for (const space of note.morphology?.spaces ?? []) {
    const part =
      note.owners?.get(space.id) ?? workspaceOwner(rules.registry, space);
    for (const cell of space.cells) {
      const ref = id
        ? referenceKey({
            lexemeId: id,
            spaceId: space.id,
            coordinate: cell.coordinate,
          })
        : "";
      const label = [
        part && rules.name(part),
        cell.note ||
          formatCoordinate(space.template, cell.coordinate, rules.labels),
      ]
        .filter(Boolean)
        .join(" · ");
      for (const key of rules.spellings(cell.pattern)) {
        const list = forms.get(key) ?? [];
        list.push({
          ref,
          label,
          cell: { spaceId: space.id, coordinate: cell.coordinate },
        });
        forms.set(key, list);
      }
    }
  }
  return {
    id,
    hasIdentity: !!note.lexemeId,
    forms,
    words: records(raw, "mousa:word"),
    meanings: senses(note.text),
    origins: [...originRecords(raw)].map((r) => r.origin),
  };
}
export type WorkspaceFacts = ReturnType<typeof workspaceFacts>;
export function occurrenceMatch(
  facts: WorkspaceFacts,
  at: Occurrence,
  key: string,
) {
  const rows = facts.words.filter(
    (w) => w.id === at.blockId && w.ordinal === at.ordinal,
  );
  if (rows.length > 1 || rows.some((w) => !sameOccurrence(at.blockId, at)(w)))
    throw Error("该词次已变化或记录重复，请核对原句");
  return {
    manual: rows[0] as (typeof rows)[number] | undefined,
    analyses: facts.forms.get(key) ?? [],
  };
}
/** 选择只影响本词次，未消歧时保存空格位引用而不是候选列表的第一项。 */
export function planOccurrence(
  raw: string,
  at: Occurrence,
  key: string,
  sense: string,
  rules: WorkspaceRules,
  generatedId: string,
) {
  const facts = workspaceFacts(raw, rules, generatedId);
  if (!facts.meanings.some((s) => s.id === sense))
    throw Error("请先在正文中选择或新增有效义项");
  const { manual, analyses } = occurrenceMatch(facts, at, key);
  return {
    analyses,
    prior: manual?.label,
    commit(ref: string) {
      if (ref && !analyses.some((a) => a.ref === ref))
        throw Error("所选分析不能匹配原文词形");
      const nl = raw.includes("\r\n") ? "\r\n" : "\n";
      let result = raw;
      if (!facts.hasIdentity) {
        if (!/^[a-zA-Z0-9-]+$/.test(generatedId))
          throw Error("缺少有效词条 ID");
        result +=
          (result.endsWith("\n") ? "" : nl) +
          `<!-- mousa:id ${generatedId} -->` +
          nl;
      }
      const seen = (kind: string) =>
        new Set(facts.origins.filter((o) => o[0] === kind).map((o) => o[1]));
      result = writeOccurrence(
        result,
        at,
        at.blockId,
        at.path.replace(/\.md$/i, ""),
        { ref, sense, added: [] },
        seen("form"),
        seen("sense"),
      );
      loadWorkspaceNote(result, rules.registry, rules);
      return result;
    },
  };
}
/** 删除范围只有一句的一次人工选择，历史首见和所有词形事实原样保留。 */
export function clearOccurrence(raw: string, at: Occurrence) {
  const hits = records(raw, "mousa:word").filter(
    sameOccurrence(at.blockId, at),
  );
  if (hits.length !== 1) throw Error("未找到唯一的人工关联，未修改词条");
  return raw.slice(0, hits[0].from) + raw.slice(hits[0].to);
}
