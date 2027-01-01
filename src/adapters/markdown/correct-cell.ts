import { parse, parseDocument, isMap, visit } from "yaml";
import {
  normalizeProperties,
  type Properties,
} from "../../domain/lexicon/properties";
import { referenceKey } from "../../domain/morphology/form-index";
import type { Coordinate } from "../../domain/morphology/space";
import type { StructuredReading } from "../../application/reading-index";
import { greekContext } from "../../languages/ancient-greek/pack";
import { editMorphology } from "./morphology-block";
import { records } from "./word-records";
import { originRecords, encodeOrigin } from "./origins";

/** 仅更新 properties 值，其他 YAML、日期、用户注释和正文均不参与序列化。 */
export function updateProperties(
  raw: string,
  data: StructuredReading,
  input: Properties,
  partId = data.lexeme.partOfSpeech,
) {
  const defs = greekContext().registry.part(partId).properties;
  const values = normalizeProperties(defs, input);
  if (JSON.stringify(values) === JSON.stringify(data.lexeme.properties))
    return raw;
  const head = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!head) throw Error("缺少词条属性");
  const yaml = head[1],
    doc = parseDocument(yaml),
    node = doc.get("properties", true);
  const start = raw.indexOf("\n") + 1;
  const value = JSON.stringify(values);
  if (node === undefined)
    return (
      raw.slice(0, start) +
      "properties: " +
      value +
      (raw.includes("\r\n") ? "\r\n" : "\n") +
      raw.slice(start)
    );
  if (!isMap(node) || !node.range) throw Error("属性区不是可编辑的映射");
  let annotated = false;
  visit(node, {
    Node(_, n) {
      if (n.comment || n.commentBefore) annotated = true;
    },
  });
  if (annotated) throw Error("属性映射内有注释，请先移至正文");
  const [a, b] = node.range;
  const replacement = value + (yaml.slice(a, b).match(/\r?\n$/)?.[0] ?? "");
  const next = yaml.slice(0, a) + replacement + yaml.slice(b);
  const expected = { ...parse(yaml), properties: values };
  if (JSON.stringify(parse(next)) !== JSON.stringify(expected))
    throw Error("无法安全修改属性");
  return raw.slice(0, start) + next + raw.slice(start + yaml.length);
}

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
  const picks = records(raw, "mousa:word"),
    origins = [...originRecords(raw)];
  if (
    picks.length !== (raw.match(/^<!-- mousa:word\b/gm) ?? []).length ||
    origins.length !== (raw.match(/^<!-- mousa:first\b/gm) ?? []).length
  )
    throw Error("存在损坏的关联，请先核对记录");
  if (next !== ref) {
    if (data.origins.has(next) || picks.some((p) => p.label === next))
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
