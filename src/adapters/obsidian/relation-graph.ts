import { App, TFile, parseYaml, MarkdownView } from "obsidian";
import { key } from "../../adapters/markdown/links";
import { meaning } from "../../legacy/lesson";
import {
  roots,
  stems,
  paradigms,
  features,
  relations,
  systems,
  rows,
  editEdge,
  same,
  routes,
  type Edge,
} from "../../legacy/paradigm";

// 文件路径决定节点类别，只有显示名用词干形式等属性；写边始终使用原始文件名。
export const dirs = {
  词条: "02 Lexicon/",
  词根: roots,
  词干: stems,
  范式: paradigms,
  特征: features,
};
export type Kind = keyof typeof dirs;
export const kindOf = (path: string) =>
  (Object.keys(dirs) as Kind[]).find((k) => path.startsWith(dirs[k]));
export type Item = {
  kind: Kind;
  name: string;
  label: string;
  path: string;
  detail: string;
  pos: string;
  system: string;
};
const types = {
  词根: "has_root",
  词干: "has_stem",
  范式: "follows_paradigm",
  特征: "has_feature",
};
export function describe(path: string, raw: string): Item {
  const kind = kindOf(path)!,
    name = key(path),
    meta = parseYaml(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};
  const pos = String(meta.词性 || meta.词干类型?.replace(/词干$/, "") || "");
  const system = String(meta.形态系统 || "");
  const label = String(meta.词根形式 || meta.词干形式 || meta.lemma || name);
  const gloss =
    kind === "词条"
      ? meaning({ name, meta, raw })
      : meta.核心含义 ||
        raw
          .split(/\r?\n---\r?\n/)
          .pop()
          ?.split(/\r?\n/)
          .find((x) => /^[\p{L}]/u.test(x));
  return {
    kind,
    name,
    path,
    label,
    pos,
    system,
    detail: [meta.词干类型 || pos, system, gloss]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 140),
  };
}
export type Slot = { kind: Kind; reverse: boolean };
// 反向添加复用正向约束，避免从范式页绕过动词、形态系统等限制。
export function slots(n: Item): Slot[] {
  const forward: Kind[] =
    n.kind === "词条"
      ? ["词根", "词干", "特征"]
      : n.kind === "词干"
        ? ["词根"]
        : [];
  if (
    (n.kind === "词条" && n.pos === "动词") ||
    (n.kind === "词干" && systems.includes(n.system))
  )
    forward.push("范式");
  const back: Kind[] = n.kind === "词条" ? [] : ["词条"];
  if (n.kind === "词根" || n.kind === "范式") back.unshift("词干");
  return [
    ...forward.map((kind) => ({ kind, reverse: false })),
    ...back.map((kind) => ({ kind, reverse: true })),
  ];
}
export function connect(a: Item, b: Item): Edge | undefined {
  if (
    b.kind === "词条" ||
    !slots(a).some((s) => !s.reverse && s.kind === b.kind)
  )
    return;
  if (
    b.kind === "词干" &&
    a.pos &&
    a.pos !== "未分类" &&
    b.pos &&
    b.pos !== a.pos
  )
    return;
  if (
    b.kind === "范式" &&
    (!systems.includes(b.system) ||
      (a.kind === "词干" && a.system !== b.system))
  )
    return;
  return {
    from: a.name,
    to: b.name,
    type: types[b.kind],
    system: ["范式", "词干"].includes(b.kind) ? b.system : "",
  };
}
export function graph(raw: string, all: Item[]) {
  const items = new Map<string, Item>();
  for (const n of all) {
    if (items.has(n.name)) throw Error("存在同名节点，无法安全写入：" + n.name);
    items.set(n.name, n);
  }
  // 已删除的教学示例可能残留在表中；不猜测其身份，也不把它们计入已学词条。
  const edges = rows(raw).filter(
    (r) =>
      items.has(r.from) &&
      items.has(r.to) &&
      Object.values(types).includes(r.type),
  );
  return { raw, items, links: routes(edges) };
}
export type Graph = ReturnType<typeof graph>;
export type Draft = { item: Item; body: string };
// 只创建结构，不猜词源、词干或释义。现有模板里已填写的其他属性及说明原样保留。
export function draft(
  kind: Kind,
  value: string,
  pos: string,
  system: string,
  template: string,
): Draft {
  let text = value.trim().normalize("NFC");
  if (kind === "词干" || kind === "词根") text = text.replace(/-+$/, "");
  if (
    !text ||
    text.length > 90 ||
    !/^([\p{L}\p{M}\d][\p{L}\p{M}\d ·()._-]*)$/u.test(text) ||
    text.endsWith(".") ||
    (kind === "词干" && !/^[\p{L}]{1,16}$/u.test(pos)) ||
    ["词条", "特征"].includes(kind)
  )
    throw Error("请输入有效的词根、词干或范式名称");
  const stem = kind === "词干",
    root = kind === "词根",
    form = text + "-";
  if (
    (kind === "范式" || (stem && pos === "动词")) &&
    !systems.includes(system)
  )
    throw Error("请选择动词的形态系统");
  const name = root
    ? "ROOT-" + text
    : stem
      ? `STEM-${text}-${pos}` +
        (pos === "动词" && system !== systems[0] ? "-" + system : "")
      : text;
  const title = root ? `${form} · 词根` : stem ? `${form} · ${pos}词干` : text;
  const fields: Record<string, string> = root
    ? { 词根形式: form }
    : stem
      ? { 词干形式: form, 词干类型: pos + "词干", 形态系统: system }
      : { 形态系统: system };
  let body = template
    .replaceAll("{{title}}", title)
    .replace(
      "确认后再去构词关系表添加链接。",
      "确认后在关系栏关联词根或范式。",
    );
  for (const [k, v] of Object.entries(fields)) {
    const field = new RegExp("^" + k + ":[^\\r\\n]*", "m");
    if (!field.test(body)) throw Error("请检查模板字段：" + k);
    body = body.replace(field, k + ": " + JSON.stringify(v));
  }
  const item = describe(dirs[kind] + name + ".md", body);
  return { item, body };
}
export class GraphStore {
  constructor(readonly app: App) {}
  file(path: string) {
    const f = this.app.vault.getAbstractFileByPath(path);
    if (!(f instanceof TFile)) throw Error("未找到 " + path);
    return f;
  }
  async load() {
    const v = this.app.vault;
    const notes = v.getMarkdownFiles().filter((f) => kindOf(f.path));
    const raw = await v.read(this.file(relations));
    return graph(
      raw,
      await Promise.all(
        notes.map(async (f) => describe(f.path, await v.cachedRead(f))),
      ),
    );
  }
  async template(kind: Kind) {
    if (kind === "范式")
      return "---\ntype: paradigm\n形态系统:\n---\n\n# {{title}}\n\n## 我学过的规律\n";
    return this.app.vault.read(this.file(`90 Templates/${kind}模板.md`));
  }
  // 三个入口（关系栏、词条卡片、范式命令）都先检查编辑器缓冲区，再以磁盘快照为准提交。
  async check(raw: string) {
    const table = this.file(relations);
    if (
      this.app.workspace
        .getLeavesOfType?.("markdown")
        .some(
          (l) =>
            l.view instanceof MarkdownView &&
            l.view.file === table &&
            l.view.editor.getValue().replace(/\r\n/g, "\n") !==
              raw.replace(/\r\n/g, "\n"),
        )
    )
      throw Error("请先保存构词关系表");
    if ((await this.app.vault.read(table)) !== raw)
      throw Error("关系表已更新，请重新选择");
    return table;
  }
  async update(raw: string, next: string) {
    if (next === raw) return;
    const table = await this.check(raw);
    await this.app.vault.process(table, (current) => {
      if (current !== raw) throw Error("关系表已更新，请重新选择");
      return next;
    });
  }
  async commit(g: Graph, e: Edge, add: boolean, create?: Draft) {
    const v = this.app.vault;
    if (create) await this.check(g.raw);
    const next = editEdge(g.raw, e, add);
    const endpoints = [];
    for (const id of [e.from, e.to]) {
      if (create?.item.name === id) {
        if (g.items.has(id) || v.getAbstractFileByPath(create.item.path))
          throw Error("已存在同名节点，请选择已有节点");
        endpoints.push(create.item);
        continue;
      }
      const n = g.items.get(id);
      if (!n) throw Error("节点已不存在");
      endpoints.push(describe(n.path, await v.read(this.file(n.path))));
    }
    const expected = connect(endpoints[0], endpoints[1]);
    if (
      add &&
      (!expected || !same(expected, e) || expected.system !== e.system)
    )
      throw Error("类型或形态系统已变化，请重新选择");
    if (create) await v.create(create.item.path, create.body);
    try {
      await this.update(g.raw, next);
    } catch (error) {
      if (create)
        throw Error(
          "已创建 " +
            create.item.name +
            "，但写入关联失败，请从已有节点重新关联。" +
            String(error),
        );
      throw error;
    }
  }
}
