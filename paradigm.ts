// 范式仅是解释性知识。这里不生成任何新词形，也不把范式表交给词形识别器。
import { key } from "./lesson";
export const stems = "03 Morphology/Stems/",
  paradigms = "03 Morphology/Paradigms/Verbs/",
  relations = "06 Relations/构词关系.md";
export type Node = {
  name: string;
  kind: "verb" | "stem" | "paradigm";
  system?: string;
};
export const systems = [
  "现在系统",
  "将来系统",
  "不定过去系统",
  "完成系统",
  "完成中被动系统",
  "不定过去被动系统",
];
export function rows(raw: string) {
  return raw.split(/\r?\n/).map((line) => {
    const cells = line
      .trim()
      .split("|")
      .map((s) => s.trim());
    const links = [...line.matchAll(/\[\[([^\]|]+)\]\]/g)].map((m) =>
      key(m[1]),
    );
    return {
      line,
      from: links[0],
      to: links[1],
      type: cells[2],
      system: cells[4],
    };
  });
}
// 用「起点、关系、系统」作唯一键。只改动一条记录，保留其他行的顺序和说明。
export function setEdge(
  raw: string,
  name: string,
  system: string,
  dest: string,
) {
  let found = false;
  const line = `| [[${name}]] | follows_paradigm | [[${dest}]] | ${system} |`;
  const lines = rows(raw).flatMap((r) => {
    if (r.from !== name || r.type !== "follows_paradigm" || r.system !== system)
      return [r.line];
    if (found) throw Error("同系统重复指定范式，请先检查构词关系表");
    found = true;
    return dest ? [line] : [];
  });
  if (!found && dest) {
    const i = lines.map((s) => s.trim().startsWith("|")).lastIndexOf(true);
    if (i < 0) throw Error("构词关系缺少表格");
    lines.splice(i + 1, 0, line);
  }
  return lines.join("\n");
}
export function resolve(raw: string, nodes: Node[]) {
  const types = new Map(nodes.map((n) => [n.name, n]));
  const data = rows(raw);
  const views = new Map<string, Set<string>>();
  function put(name: string, item: string) {
    if (!views.has(name)) views.set(name, new Set());
    views.get(name)!.add(item);
  }
  const direct = data.filter((r) => r.type === "follows_paradigm");
  for (const r of direct) {
    const n = types.get(r.from),
      p = types.get(r.to);
    if (!n || n.kind === "paradigm" || p?.kind !== "paradigm" || !r.system)
      throw Error("检查范式关系：" + r.line);
    if (
      (p.system && p.system !== r.system) ||
      (n.kind === "stem" && n.system !== r.system)
    )
      throw Error("范式与形态系统不匹配：" + r.line);
  }
  for (const n of nodes) {
    if (n.kind === "paradigm") continue;
    const parents = new Set(
      data
        .filter((r) => r.type === "has_stem" && r.from === n.name)
        .map((r) => r.to),
    );
    for (const system of new Set(direct.map((d) => d.system))) {
      const own = direct.filter(
        (r) => r.from === n.name && r.system === system,
      );
      if (own.length > 1) throw Error(n.name + " 的 " + system + " 有重复指定");
      // 先查本词直接指定的范式，仅在缺省时沿 has_stem 查同一系统。无论如何不向词根传播。
      const chosen = own.length
        ? own
        : direct.filter(
            (r) =>
              parents.has(r.from) &&
              types.get(r.from)?.kind === "stem" &&
              r.system === system,
          );
      const conflict = new Set(chosen.map((r) => r.to)).size > 1;
      for (const r of chosen) {
        const src = own.length ? "直接指定" : `继承自 [[${r.from}]]`;
        put(
          n.name,
          `- ${system}：[[${r.to}]]（${conflict ? "候选冲突，待指定；" : ""}${src}）`,
        );
        if (!conflict)
          put(
            r.to,
            `- ${n.kind === "stem" ? "词干" : "动词"}：[[${n.name}]] · ${system} · ${src}`,
          );
      }
    }
  }
  return views;
}
export function render(raw: string, items?: Set<string>) {
  const a = "<!-- lexis:paradigm -->",
    b = "<!-- /lexis:paradigm -->";
  const block = items?.size
    ? [a, "", "## 变位范式关联", "", ...[...items].sort(), "", b].join("\n")
    : "";
  if (!raw.includes(a) && !raw.includes(b))
    return block ? raw.trimEnd() + "\n\n" + block + "\n" : raw;
  if (
    raw.split(a).length !== 2 ||
    raw.split(b).length !== 2 ||
    raw.indexOf(a) > raw.indexOf(b)
  )
    throw Error("范式索引标记不完整");
  return (
    raw.slice(0, raw.indexOf(a)) + block + raw.slice(raw.indexOf(b) + b.length)
  );
}
