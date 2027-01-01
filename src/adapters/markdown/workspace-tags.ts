import { isMap, isNode, parseDocument } from "yaml";

/** 未保存的文档尚未进入 Obsidian 元数据缓存。只在这里读取标签，不重排属性或改动正文。 */
export function workspaceTags(text: string, propertiesOnly = false) {
  const tags = new Set<string>();
  let warning = "";
  const header =
    /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m;
  const match = header.exec(text);
  if (match?.index === 0) {
    try {
      const doc = parseDocument(match[1]);
      if (doc.errors.length) throw doc.errors[0];
      const value = doc.toJS({ maxAliasCount: 0 })?.tags;
      const items = Array.isArray(value)
        ? value
        : typeof value === "string"
          ? value.split(/[,，\s]+/)
          : [];
      for (const item of items)
        if (typeof item === "string" && item.trim())
          tags.add(item.trim().replace(/^#/, ""));
      // 已有原生 tags 时，以属性为准。个人笔记里提到的其他词性不应改变录入面板。
      if (propertiesOnly && doc.has("tags")) return { tags, warning };
    } catch {
      warning = "属性格式未完成，暂时只读取正文标签。";
    }
    text = text.slice(match[0].length);
  }
  // 逐行处理围栏和跨行注释。四反引号的示例中可以含三反引号，不能提前结束。
  let fence = "",
    comment = "";
  for (const line of text.split(/\r?\n/)) {
    if (fence) {
      if (new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(line))
        fence = "";
      continue;
    }
    const start = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (!comment && start) {
      fence = start[1];
      continue;
    }
    if (/^(?: {4}|\t)/.test(line) && !comment) continue;
    let visible = "";
    for (let i = 0; i < line.length;) {
      if (comment) {
        const end = line.indexOf(comment, i);
        if (end < 0) break;
        i = end + comment.length;
        comment = "";
        visible += " ";
        continue;
      }
      if (line.startsWith("<!--", i)) {
        comment = "-->";
        i += 4;
        continue;
      }
      if (line.startsWith("%%", i)) {
        comment = "%%";
        i += 2;
        continue;
      }
      if (line.startsWith("[[", i)) {
        const end = line.indexOf("]]", i + 2);
        if (end >= 0) {
          i = end + 2;
          visible += " ";
          continue;
        }
      }
      if (line[i] === "`") {
        let j = i + 1;
        while (line[j] === "`") j++;
        const end = line.indexOf(line.slice(i, j), j);
        if (end >= 0) {
          i = end + (j - i);
          visible += " ";
          continue;
        }
        i = j;
        continue;
      }
      visible += line[i++];
    }
    for (const m of visible.matchAll(
      /(?:^|[\s(（，、])#([\p{L}\p{M}\p{N}_\/-]+)/gu,
    ))
      tags.add(m[1]);
  }
  return { tags, warning };
}

/** 表单只管理原生属性和 0.15 的固定分类行，不在自由正文中全局替换标签。
 * 旧变格法双链保留为知识链接；转入属性后即使移除该标签，也不会从链接反复推导。 */
export function tagFields(text: string, migrateRow = true) {
  const front =
    /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*\r?\n/m.exec(text);
  const header = front?.index === 0 ? front : undefined;
  if (/^---[ \t]*\r?\n/.test(text) && !header)
    throw Error("词条属性区没有闭合");
  const doc = parseDocument(header?.[1] ?? "");
  if (
    doc.errors.length ||
    doc.warnings.length ||
    (doc.contents && !isMap(doc.contents))
  )
    throw Error("请先检查词条属性");
  const value = doc.toJS({ maxAliasCount: 0 })?.tags;
  const items =
    value == null
      ? []
      : typeof value === "string"
        ? value.split(/[,，\s]+/)
        : value;
  if (!Array.isArray(items) || items.some((x) => typeof x !== "string"))
    throw Error("tags 应为文本或标签列表");
  const tags = new Set<string>(
    items.map((x: string) => x.trim().replace(/^#/, "")).filter(Boolean),
  );
  const body = text.slice(header?.[0].length ?? 0);
  const row =
    /^(# [^\r\n]+\r?\n\r?\n)#(名词|动词|形容词|副词|冠词|代词|介词|连词|小品词|数词|感叹词|未分类)(?: #(阳性|阴性|中性|通性))?(?: (\[\[(第[一二三]变格法)\]\]))?[ \t]*(?:\r?\n){2}/m;
  const found = migrateRow ? row.exec(body) : null;
  const match = found && found.index === body.search(/^# /m) ? found : null;
  if (match)
    for (const item of [match[2], match[3], match[5]]) if (item) tags.add(item);
  function write(next: string[]) {
    const nl = text.includes("\r\n") ? "\r\n" : "\n";
    if (
      !match &&
      Array.isArray(value) &&
      JSON.stringify(next) === JSON.stringify(value)
    )
      return text;
    // P5 词条存在历史属性与注释，只插入或替换 tags 本身，避免为了一个标签重排整份 YAML。
    if (!migrateRow && header) {
      const node = doc.get("tags", true);
      const start = text.indexOf("\n") + 1;
      if (!doc.has("tags"))
        return (
          text.slice(0, start) +
          `tags: ${JSON.stringify(next)}` +
          nl +
          text.slice(start)
        );
      if (isNode(node) && node.range) {
        const [from, to] = node.range;
        const tail = header[1].slice(from, to).match(/\r?\n$/)?.[0] ?? "";
        const gap = /\s/.test(text[start + from - 1]) ? "" : " ";
        const candidate =
          text.slice(0, start + from) +
          gap +
          JSON.stringify(next) +
          tail +
          text.slice(start + to);
        if (
          JSON.stringify(tagFields(candidate, false).tags) !==
          JSON.stringify(next)
        )
          throw Error("无法安全修改标签，请检查 tags 属性");
        return candidate;
      }
    }
    doc.set("tags", next);
    const rest = !match
      ? body
      : body.replace(
          row,
          (_, title) => title + (match?.[4] ? match[4] + nl + nl : ""),
        );
    return (
      "---" +
      nl +
      doc.toString({ lineWidth: 0 }).replace(/\n/g, nl) +
      "---" +
      nl +
      rest
    );
  }
  return { tags: [...tags], write };
}
