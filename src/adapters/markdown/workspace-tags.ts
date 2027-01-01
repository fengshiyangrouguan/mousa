import { parseDocument } from "yaml";

/** 未保存的文档尚未进入 Obsidian 元数据缓存。只在这里读取标签，不重排属性或改动正文。 */
export function workspaceTags(text: string) {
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
