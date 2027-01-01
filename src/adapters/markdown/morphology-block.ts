import type { MorphologyData } from "../../domain/morphology/data";
import type { TemplateRegistry } from "../../domain/schema/templates";
import { decodeMorphology, encodeMorphology } from "./morphology-codec";
import { parseDocument, visit } from "yaml";

export const morphologyLanguage = "mousa-morphology";
interface BlockRange {
  from: number;
  to: number;
  newline: string;
}

/**
 * 只接受独立的顶层围栏，不用全局正则替换。四反引号里的三反引号示例、前置属性和
 * 独立注释块都不是实际数据。偏移基于原字符串，不对正文做 trim、换行替换或 Unicode 归一化。
 */
export function locateMorphology(raw: string): BlockRange | undefined {
  if (!raw.includes(morphologyLanguage)) return;
  let active:
    | {
        char: string;
        length: number;
        data: boolean;
        from: number;
        newline: string;
      }
    | undefined;
  let result: BlockRange | undefined;
  let header = false,
    comment = "";
  for (const match of raw.matchAll(/^([^\r\n]*)(\r\n|\n|$)/gm)) {
    const pos = match.index!;
    const line = pos === 0 ? match[1].replace(/^\uFEFF/, "") : match[1];
    if (active) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (
        close &&
        close[1][0] === active.char &&
        close[1].length >= active.length
      ) {
        if (active.data)
          result = { from: active.from, to: pos, newline: active.newline };
        active = undefined;
      }
      continue;
    }
    if (pos === 0 && /^---\s*$/.test(line)) {
      header = true;
      continue;
    }
    if (header) {
      if (/^(---|\.\.\.)\s*$/.test(line)) header = false;
      continue;
    }
    if (comment) {
      if (line.includes(comment)) comment = "";
      continue;
    }
    const trimmed = line.trimStart();
    const end = trimmed.startsWith("<!--")
      ? "-->"
      : trimmed.startsWith("%%")
        ? "%%"
        : "";
    if (end) {
      if (!trimmed.slice(2).includes(end)) comment = end;
      continue;
    }
    const open = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line);
    if (!open || (open[2][0] === "`" && open[3].includes("`"))) continue;
    const info = open[3].trim();
    const data = info.split(/\s+/)[0] === morphologyLanguage;
    if (data && (open[1] || info !== morphologyLanguage))
      throw Error("形态块须顶格，围栏后仅写 mousa-morphology");
    if (data && result) throw Error("存在多个形态块，拒绝选择其中一个写入");
    active = {
      char: open[2][0],
      length: open[2].length,
      data,
      from: pos + match[0].length,
      newline: match[2],
    };
  }
  if (active?.data) throw Error("形态块没有闭合");
  return result;
}

/** 无块时返回 undefined，供兼容层识别旧格式。坏块必须报错，不能回退成旧格式。 */
export function readMorphology(
  raw: string,
  registry: TemplateRegistry,
): MorphologyData | undefined {
  const block = locateMorphology(raw);
  return block && decodeMorphology(raw.slice(block.from, block.to), registry);
}

/** 新建笔记时只返回独立区块，由模板决定放置位置。此入口绝不会接收并转换旧笔记。 */
export function createMorphologyBlock(
  data: MorphologyData,
  registry: TemplateRegistry,
  newline: "\n" | "\r\n" = "\n",
): string {
  const source = encodeMorphology(data, registry).replace(/\n/g, newline);
  return "```" + morphologyLanguage + newline + source + "```";
}

/** 在 Vault.process 回调内传入最新文本。只替换 YAML 正文，保留围栏、块外内容及原文件尾换行。 */
export function editMorphology(
  snapshot: string,
  current: string,
  registry: TemplateRegistry,
  edit: (draft: {
    spaces: MorphologyData["spaces"][number][];
    views?: MorphologyData["views"];
  }) => void,
): string {
  if (snapshot !== current) throw Error("笔记已变化，请重新打开后再保存");
  const block = locateMorphology(current);
  if (!block) throw Error("找不到形态块，不能自动转换旧笔记或重建丢失的数据");
  const old = current.slice(block.from, block.to);
  const decoded = decodeMorphology(old, registry);
  // 只允许事务回调在副本上追加空间，快照仍保持只读契约。
  const draft = { ...decoded, spaces: [...decoded.spaces] };
  const before = encodeMorphology(draft, registry);
  const outcome: unknown = edit(draft);
  if (outcome instanceof Promise) throw Error("形态编辑必须同步完成");
  const after = encodeMorphology(draft, registry);
  if (before === after) return current;
  // 第一个版本只重新生成事实区。拒绝有注释的重排，不能无提示抹去用户对数据的手写解释。
  const doc = parseDocument(old);
  let annotated = !!(doc.comment || doc.commentBefore);
  visit(doc, (_, node) => {
    if (
      node &&
      typeof node === "object" &&
      (("comment" in node && node.comment) ||
        ("commentBefore" in node && node.commentBefore))
    )
      annotated = true;
  });
  if (annotated)
    throw Error("形态块内有 YAML 注释，请先移入 note 或正文，未改写原文");
  return (
    current.slice(0, block.from) +
    after.replace(/\n/g, block.newline) +
    current.slice(block.to)
  );
}

export const hasEntryIdentity = (raw: string) => /^<!-- mousa:id\b/m.test(raw);

/** 旧索引与批量修复按文件跳过，不能因为一篇新格式笔记损坏而中断整个库。 */
export function skipLegacyProcessing(raw: string): boolean {
  // 紧凑词条可能只有义项、尚无形态围栏。即使身份标记损坏，也必须交给结构化读取器报错。
  if (hasEntryIdentity(raw)) return true;
  try {
    return !!locateMorphology(raw);
  } catch {
    return true;
  }
}
