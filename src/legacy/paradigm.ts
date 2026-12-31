// 范式仅是解释性知识。这里不生成任何新词形，也不把范式表交给词形识别器。
import { key } from "../adapters/markdown/links";
export const stems = "03 Morphology/Stems/",
  paradigms = "03 Morphology/Paradigms/Verbs/",
  relations = "06 Relations/构词关系.md";
export const systems = [
  "现在系统",
  "将来系统",
  "不定过去系统",
  "完成系统",
  "完成中被动系统",
  "不定过去被动系统",
];

export const roots = "03 Morphology/Roots/",
  features = "03 Morphology/Features/";
export type Edge = { from: string; to: string; type: string; system: string };
// 只认关系表的两个端点。备注中可能还包含双链，不能把它误当作目标。
export function rows(raw: string) {
  return raw.split(/\r?\n/).map((line) => {
    const cells = line
      .trim()
      .split("|")
      .map((x) => x.trim());
    const link = (i: number) =>
      key(cells[i]?.match(/^\[\[([^\]|]+)\]\]$/)?.[1] || "");
    return {
      line,
      from: link(1),
      to: link(3),
      type: cells[2] || "",
      system: cells[4] || "",
    };
  });
}
export const same = (a: Edge, b: Edge) =>
  a.from === b.from &&
  a.to === b.to &&
  a.type === b.type &&
  (a.type !== "follows_paradigm" || a.system === b.system);
// 所有入口共享这一份增删规则。只修改命中的行，保留其他边、备注及原换行风格。
export function editEdge(raw: string, edge: Edge, add: boolean) {
  const { from, type, to, system } = edge;
  if (
    !from ||
    from === to ||
    [from, to, system].some((x) => /[\[\]|\r\n]/.test(x))
  )
    throw Error("请核对关系端点与形态系统");
  const data = rows(raw),
    lines = data.map((r) => r.line);
  const match = data.filter(
    (r) =>
      r.from === from &&
      r.type === type &&
      (type === "follows_paradigm" ? r.system === system : r.to === to),
  );
  if (match.length > 1) throw Error("有重复的构词关系，请先核对：" + from);
  const old = match[0];
  if (add && old?.to === to) return raw;
  if (!add && (!old || (to && old.to !== to)))
    throw Error("关联已变化，请刷新后重试");
  if (add && !to) throw Error("缺少关系目标");
  const value = `| [[${from}]] | ${type} | [[${to}]] | ${system} |`;
  if (old) lines.splice(data.indexOf(old), 1, ...(add ? [value] : []));
  else {
    // 优先定位专用表头，不能把边插到笔记末尾的其他表格里。
    let last = lines.findIndex((l) =>
      /^\s*\|\s*起点\s*\|\s*关系\s*\|\s*终点\s*\|/.test(l),
    );
    if (last < 0) last = data.findIndex((r) => r.from && r.to && r.type);
    if (last < 0) throw Error("构词关系缺少表格");
    while (lines[last + 1]?.trim().startsWith("|")) last++;
    lines.splice(last + 1, 0, value);
  }
  return lines.join(raw.includes("\r\n") ? "\r\n" : "\n");
}
export function setEdge(
  raw: string,
  name: string,
  system: string,
  dest: string,
) {
  if (
    !dest &&
    !rows(raw).some(
      (e) =>
        e.from === name && e.type === "follows_paradigm" && e.system === system,
    )
  )
    return raw;
  return editEdge(
    raw,
    { from: name, to: dest, type: "follows_paradigm", system },
    !!dest,
  );
}
// 词条可沿词干继承词根和范式。仅同系统的显式范式覆盖继承，不能反向把范式推给词根。
export type Route = {
  edge: Edge;
  via?: string;
  conflict?: boolean;
  redundant?: boolean;
};
export function routes(edges: Edge[]) {
  const out = new Map<string, Edge[]>();
  for (const e of edges) {
    if (!out.has(e.from)) out.set(e.from, []);
    out.get(e.from)!.push(e);
  }
  const result: Route[] = [];
  for (const [name, own] of out) {
    const available = own
      .filter((e) => e.type === "has_stem")
      .flatMap((s) => out.get(s.to) || [])
      .filter((e) => ["has_root", "follows_paradigm"].includes(e.type));
    const inherited = available.filter(
      (e) =>
        !own.some(
          (o) =>
            o.type === e.type &&
            (e.type === "has_root" ? o.to === e.to : o.system === e.system),
        ),
    );
    const active = [...own, ...inherited];
    for (const e of active) {
      const conflict =
        e.type === "follows_paradigm" &&
        active.some(
          (a) => a.type === e.type && a.system === e.system && a.to !== e.to,
        );
      const redundant =
        e.from === name &&
        available.some((a) => same({ ...a, from: name }, e)) &&
        !available.some(
          (a) =>
            a.type === "follows_paradigm" &&
            e.type === a.type &&
            e.system === a.system &&
            a.to !== e.to,
        );
      result.push({
        edge: { ...e, from: name },
        via: e.from === name ? undefined : e.from,
        conflict,
        redundant,
      });
    }
  }
  return result;
}
export function parents(raw: string, name: string) {
  return routes(rows(raw).filter((r) => r.from && r.to))
    .filter(
      ({ edge }) =>
        edge.from === key(name) &&
        ["follows_paradigm", "has_feature"].includes(edge.type),
    )
    .map(({ edge, via }) => ({ ...edge, from: via || edge.from }));
}
// 旧版把反向索引写进正文。仅允许移除边表能逐行还原的标准区块，拒绝模糊匹配或吞掉手写段落。
export function stripIndexes(raw: string, name: string, table: string) {
  const edges = rows(table).filter((r) => r.from && r.to);
  const allowed = new Set<string>();
  for (const e of edges) {
    if (e.type === "has_stem" || e.type === "has_root") {
      if (e.from === name)
        allowed.add(
          `- ${e.type === "has_stem" ? "词干" : "词根"}：[[${e.to}]]`,
        );
      if (e.to === name)
        allowed.add(
          `- ${e.type === "has_stem" ? "词条" : "词干"}：[[${e.from}]]`,
        );
    }
  }
  for (const { edge: e, via, conflict } of routes(edges)) {
    if (e.type !== "follows_paradigm" || conflict) continue;
    const src = via ? `继承自 [[${via}]]` : "直接指定";
    if (e.from === name) allowed.add(`- ${e.system}：[[${e.to}]]（${src}）`);
    if (e.to === name)
      allowed.add(
        `- ${e.from.startsWith("STEM-") ? "词干" : "动词"}：[[${e.from}]] · ${e.system} · ${src}`,
      );
  }
  return raw.replace(
    /^<!-- (lex-index:start|lexis:paradigm) -->\r?\n([\s\S]*?)^<!-- (lex-index:end|\/lexis:paradigm) -->[ \t]*(?:\r?\n|$)/gm,
    (block, begin, body, end) => {
      const index = begin === "lex-index:start";
      const [heading, ...lines] = body.split(/\r?\n/).filter(Boolean);
      return end === (index ? "lex-index:end" : "/lexis:paradigm") &&
        heading === (index ? "## 关联索引" : "## 变位范式关联") &&
        lines.length &&
        lines.every((s: string) => allowed.has(s))
        ? ""
        : block;
    },
  );
}
