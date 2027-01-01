import { locateMorphology, readMorphology } from "./morphology-block";
import { originRecords } from "./origins";
import { records } from "./word-records";
import type { TemplateRegistry } from "../../domain/schema/templates";

/** 先验证 P5 标准尾部的隔离往返。机器块夹在个人章节之间时不能靠猜测重新定位，
 * 因此拒绝这种布局；不把人工段落一起藏起来，也不把未知记录重排到文件末尾。 */
export function workspaceBody(raw: string, registry: TemplateRegistry) {
  const range = locateMorphology(raw);
  const morphology = readMorphology(raw, registry);
  let start = raw.length;
  const spans: { from: number; to: number }[] = [
    ...originRecords(raw),
    ...records(raw, "mousa:word"),
  ];
  // 即使还没有任何形态事实，手工绑定也需要稳定的词条身份。只在首次绑定时生成。
  const identities = [
    ...raw.matchAll(/^<!-- mousa:id ([a-zA-Z0-9-]+) -->(?:\r?\n|$)/gm),
  ];
  if (
    identities.length > 1 ||
    identities.length !== (raw.match(/^<!-- mousa:id\b/gm) ?? []).length
  )
    throw Error("工作台词条 ID 损坏或重复");
  const identity = identities[0];
  if (identity)
    spans.push({
      from: identity.index!,
      to: identity.index! + identity[0].length,
    });
  if (range) {
    const from =
      raw.lastIndexOf("\n", range.from - range.newline.length - 1) + 1;
    const eol = raw.indexOf("\n", range.to);
    spans.push({ from, to: eol < 0 ? raw.length : eol + 1 });
  }
  for (const span of spans.sort((a, b) => b.from - a.from)) {
    if (raw.slice(span.to, start).trim() || span.to > start)
      throw Error("机器记录不在连续尾部，保留原文，不能自动拆分");
    start = span.from;
  }
  const body = raw.slice(0, start),
    tail = raw.slice(start);
  return {
    body,
    identity: identity?.[1],
    morphology,
    join(edited: string, current: string) {
      if (current !== raw) throw Error("原文已经变化，请保留草稿并重新核对");
      if (edited === body) return raw;
      if (
        /^<!-- mousa:id\b/m.test(edited) ||
        locateMorphology(edited) ||
        records(edited, "mousa:word").length ||
        [...originRecords(edited)].length
      )
        throw Error("正文中出现额外的机器记录");
      const newline = raw.includes("\r\n") ? "\r\n" : "\n";
      const joined =
        edited +
        (tail && edited && !edited.endsWith("\n") ? newline : "") +
        tail;
      if (range && !locateMorphology(joined))
        throw Error("新正文遮蔽了形态块，请检查围栏和属性");
      return joined;
    },
  };
}
