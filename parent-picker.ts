import { rows, setEdge } from "./paradigm";
// 范式沿已有词干边继承；语序和附着特征独立多选，不从某个词次推断整张变位表。
export const features = "03 Morphology/Features/";
export type Parent = { name: string; system?: string };
export function parents(raw: string, name: string) {
  const all = rows(raw),
    direct = all.filter((e) => e.from === name);
  const stems = new Set(
    direct.filter((e) => e.type === "has_stem").map((e) => e.to),
  );
  const own = direct.filter((e) => e.type === "follows_paradigm");
  const inherited = all.filter(
    (e) =>
      stems.has(e.from) &&
      e.type === "follows_paradigm" &&
      !own.some((o) => o.system === e.system),
  );
  return [
    ...own,
    ...inherited,
    ...direct.filter((e) => e.type === "has_feature"),
  ].filter((e) => e.to);
}
export function parentPicker(
  panel: HTMLElement,
  raw: string,
  nodes: Parent[],
  name: string,
  kind: string,
) {
  panel.empty();
  const linked = parents(raw, name);
  const boxes: { node: Parent; box: HTMLInputElement; prior: boolean }[] = [];
  for (const node of nodes) {
    if (node.system && kind !== "动词") continue;
    const edge = linked.find(
      (e) =>
        e.to === node.name &&
        (node.system ? e.system === node.system : e.type === "has_feature"),
    );
    const inherited = edge && edge.from !== name;
    const label = panel.createEl("label");
    const box = label.createEl("input");
    box.type = "checkbox";
    box.dataset.parent = node.name;
    box.checked = !!edge;
    box.disabled = !!inherited;
    label.appendText(node.name + (inherited ? `（继承自 ${edge.from}）` : ""));
    boxes.push({ node, box, prior: box.checked });
    box.onchange = () => {
      if (!node.system) return;
      const group = boxes.filter((x) => x.node.system === node.system);
      if (box.checked)
        for (const item of group)
          if (item.box !== box) item.box.checked = false;

      if (!group.some((x) => !x.box.disabled && x.box.checked))
        for (const item of group)
          if (item.box.disabled) item.box.checked = item.prior;
    };
  }
  panel.hidden = !boxes.length;
  if (boxes.length)
    panel.prepend(panel.createEl("legend", { text: "关联父节点 · 可选" }));
  return (entry: string) => {
    let result = raw;
    // 同一形态系统最多一个直接范式；取消直接关联后，原有词干继承重新生效。
    for (const sys of new Set(
      boxes.map((x) => x.node.system).filter(Boolean),
    )) {
      const choices = boxes.filter(
        (x) => x.node.system === sys && !x.box.disabled,
      );
      if (choices.some((x) => x.prior !== x.box.checked))
        result = setEdge(
          result,
          entry,
          sys!,
          choices.find((x) => x.box.checked)?.node.name || "",
        );
    }
    for (const { node, box, prior } of boxes) {
      if (node.system || box.checked === prior) continue;
      const lines = rows(result);
      if (box.checked) {
        const last = lines
          .map((r) => r.line.trim().startsWith("|"))
          .lastIndexOf(true);
        if (last < 0) throw Error("构词关系表缺少表头");
        const text = lines.map((r) => r.line);
        text.splice(
          last + 1,
          0,
          `| [[${entry}]] | has_feature | [[${node.name}]] | |`,
        );
        result = text.join("\n");
      } else
        result = lines
          .filter(
            (r) =>
              !(
                r.from === entry &&
                r.type === "has_feature" &&
                r.to === node.name
              ),
          )
          .map((r) => r.line)
          .join("\n");
    }
    return result;
  };
}
