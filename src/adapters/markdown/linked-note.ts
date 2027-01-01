import { parse, stringify } from "yaml";
import { localDay } from "./study-properties";

export interface NoteTarget {
  label: string;
  folder: string;
  tags: string[];
}

// 每一段既要是可见文件名，又要能原样放进双链。禁止路径穿越和链接锚点。
function validSegment(s: string) {
  return (
    !!s &&
    s === s.trim() &&
    !/^[.]|[.]$|[\\/:*?"<>|#\[\]^\x00-\x1f]|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(
      s,
    )
  );
}

/** 先校验整张表，再注册菜单。配置错误时不能悄悄把笔记写到另一目录。 */
export function parseTargets(raw: string): NoteTarget[] {
  const rows = parse(raw);
  if (!Array.isArray(rows) || !rows.length) throw Error("需要非空的菜单列表");
  const labels = new Set<string>();
  return rows.map((row, i) => {
    const { label, folder, tags } = row ?? {};
    if (
      typeof label !== "string" ||
      !label.trim() ||
      labels.has(label.trim()) ||
      typeof folder !== "string" ||
      !folder.split("/").every(validSegment) ||
      !Array.isArray(tags) ||
      !tags.length ||
      tags.some(
        (t) =>
          typeof t !== "string" ||
          !/^[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u.test(t),
      )
    )
      throw Error(`第 ${i + 1} 项的菜单名、目录或标签无效，请检查是否重名`);
    labels.add(label.trim());
    return { label: label.trim(), folder, tags };
  });
}

export function linkedPath(target: NoteTarget, input: string) {
  const name = input.trim().replace(/\.md$/i, "");
  if (!validSegment(name))
    throw Error("请输入有效的笔记名，不含目录或双链符号");
  return `${target.folder}/${name}.md`;
}

export function linkedContent(target: NoteTarget) {
  return `---\n${stringify({ 学习日期: localDay(new Date()), tags: target.tags })}---\n`;
}

/** 只替换右键命中的单行纯文本；保留两侧空白，避免吞掉相邻单词的间隔。 */
export function linkRange(
  raw: string,
  from: number,
  to: number,
  hit: number | undefined,
) {
  const selected = raw.slice(from, to);
  const name = selected.trim();
  if (
    name &&
    !/[\r\n|\[\]]/.test(selected) &&
    (hit == null || (from <= hit && hit <= to))
  ) {
    const start = from + selected.indexOf(name);
    return { start, end: start + name.length, name };
  }
  const start = hit ?? to;
  return { start, end: start, name: "" };
}
