import { parseDocument, isMap } from "yaml";
import type { ReadingContext } from "../../application/document-session";

/** 用本地日历日而不是 UTC 日期；不从其他课文的日期推断学习时间。 */
export function localDay(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

/** 词条级首见只有一个，不能从当前义项或最近一次改格反推。只有第一次绑定
 * 可传入课文；已保存的来源和日期优先。没有真实块号时直接保存原句，不能把
 * 实验库的整行定位键伪装成可点击的 Obsidian 块链接。 */
export function addStudyProperties(
  raw: string,
  at?: ReadingContext,
  day?: string,
) {
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const header =
    /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*(?=\r?$)/m.exec(raw);
  const hasHeader = header?.index === 0;
  if (/^\uFEFF?---[ \t]*\r?\n/.test(raw) && !hasHeader)
    throw Error("词条属性区没有闭合");
  const doc = parseDocument(hasHeader ? header[1] : "");
  if (
    doc.errors.length ||
    doc.warnings.length ||
    (doc.contents && (!isMap(doc.contents) || doc.contents.flow))
  )
    throw Error("请使用逐行书写的 YAML 笔记属性");
  const additions = new Map<string, string>();
  // 不拆分或覆盖已有的一对来源，避免手写的首见单元与另一个单元的例句混配。
  if (at && !doc.get("首见单元") && !doc.get("首见例句")) {
    const path = at.path.replace(/\.md$/i, "");
    const sentence =
      at.blockId && /^lx-[a-z0-9-]+$/.test(at.blockId)
        ? `[[${path}#^${at.blockId}]]`
        : at.sentence;
    additions.set("首见单元", `[[${path}]]`);
    additions.set("首见例句", sentence);
  }
  if (day && !doc.get("学习日期")) additions.set("学习日期", day);
  if (!additions.size) return raw;
  const lines = [...additions].map(
    ([key, value]) => `${key}: ${JSON.stringify(value)}`,
  );
  if (!hasHeader) return `---${nl}${lines.join(nl)}${nl}---${nl}${nl}${raw}`;
  // 只在已有空属性需要填值时使用 YAML 节点编辑。普通情形直接插入，保持
  // 标签、注释、用户设置的引号和整个正文（含机器记录）逐字不变。
  if ([...additions.keys()].some((key) => doc.has(key))) {
    for (const [key, value] of additions) doc.set(key, value);
    return (
      `---${nl}${doc.toString({ lineWidth: 0 }).replace(/\n/g, nl)}---` +
      raw.slice(header[0].length)
    );
  }
  const pos = raw.indexOf("\n") + 1;
  return raw.slice(0, pos) + lines.join(nl) + nl + raw.slice(pos);
}
