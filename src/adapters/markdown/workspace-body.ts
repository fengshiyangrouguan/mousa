import { verifyEntryReferences } from "./entry-references";
import { workspaceOwner } from "../../application/workspace-morphology";
import { decodeMorphology } from "./morphology-codec";
import { locateMorphology } from "./morphology-block";
import { originRecords } from "./origins";
import { records } from "./word-records";
import type { TemplateRegistry } from "../../domain/schema/templates";

/** 只收集已经通过格式解析的机器区间。正文保持顺序，机器区之间若只有空白，
 * 连同空白作为一组搬运。已经位于末尾的标准词条必须能逐字往返。 */
export function workspaceBody(raw: string, registry: TemplateRegistry) {
  const range = locateMorphology(raw);
  const morphology =
    range && decodeMorphology(raw.slice(range.from, range.to), registry);
  const newline = raw.includes("\r\n") ? "\r\n" : "\n";
  const spans: { from: number; to: number }[] = [
    ...originRecords(raw),
    ...records(raw),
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
  if (
    spans.length !==
    (raw.match(/^<!-- mousa:(?:id|first|word)\b/gm) ?? []).length +
      Number(!!range)
  )
    throw Error("机器记录损坏，不能自动整理");
  const ordered = spans.sort((a, b) => a.from - b.from);
  // 代码示例、属性和注释中的保留标记不应被误搬。此类歧义拒写而非猜测。
  if (ordered.length) {
    const starts = new Set(ordered.map((x) => x.from));
    let fence = "",
      comment = "",
      header = false;
    for (const line of raw.matchAll(/^([^\r\n]*)(?:\r?\n|$)/gm)) {
      const text = line[1];
      if (starts.has(line.index!) && (fence || comment || header))
        throw Error("围栏或属性遮蔽机器记录，请先核对");
      if (!line.index && /^\uFEFF?---[ \t]*$/.test(text)) {
        header = true;
        continue;
      }
      if (header) {
        if (/^(?:---|\.\.\.)[ \t]*$/.test(text)) header = false;
        continue;
      }
      if (fence) {
        if (new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(text))
          fence = "";
        continue;
      }
      if (comment) {
        if (text.includes(comment)) comment = "";
        continue;
      }
      fence = /^ {0,3}(`{3,}|~{3,})/.exec(text)?.[1] ?? "";
      if (!fence && /^\s*<!--/.test(text) && !text.includes("-->"))
        comment = "-->";
      if (
        !fence &&
        /^\s*%%/.test(text) &&
        !text.trimStart().slice(2).includes("%%")
      )
        comment = "%%";
    }
  }
  let body = "",
    tail = "",
    cursor = 0;
  for (const span of ordered) {
    if (span.from < cursor) throw Error("机器记录区间重叠");
    const gap = raw.slice(cursor, span.from);
    if (tail && !gap.trim()) tail += gap;
    else body += gap;
    tail += raw.slice(span.from, span.to);
    cursor = span.to;
  }
  const rest = raw.slice(cursor);
  if (tail && !rest.trim()) tail += rest;
  else body += rest;
  return {
    body,
    identity: identity?.[1],
    morphology,
    join(edited: string, current: string) {
      if (current !== raw) throw Error("原文已经变化，请保留草稿并重新核对");
      if (edited === body && body + tail === raw) return raw;
      if (
        /^<!-- mousa:id\b/m.test(edited) ||
        locateMorphology(edited) ||
        records(edited).length ||
        [...originRecords(edited)].length
      )
        throw Error("正文中出现额外的机器记录");

      const joined =
        edited +
        (tail && edited && !edited.endsWith("\n") ? newline : "") +
        tail;
      if (range && !locateMorphology(joined))
        throw Error("新正文遮蔽了形态块，请检查围栏和属性");
      if (tail && joined !== raw) {
        const check = workspaceBody(joined, registry);
        if (
          check.body !==
          edited + (edited && !edited.endsWith("\n") ? newline : "")
        )
          throw Error("机器记录整理后正文不一致，未保存");
      }
      return joined;
    },
  };
}

/** 单格编辑和清除词次也在同一次写入内整理尾部，不监听全库文件修改。 */
export function organizeWorkspace(raw: string, registry: TemplateRegistry) {
  const split = workspaceBody(raw, registry);
  return split.join(split.body, raw);
}

/** 索引和单格编辑共享同一条读取边界。草稿可以没有身份，已存档的词条还须由索引要求身份存在。
 * 只检查实际保存的空间，不用标签顺序补全归属，不给尚未学习的格位生成事实。 */
export function checkedEntryBody(raw: string, registry: TemplateRegistry) {
  const split = workspaceBody(raw, registry);
  const { morphology, identity } = split;
  for (const space of morphology?.spaces ?? [])
    if (!workspaceOwner(registry, space))
      throw Error("形态空间缺少词性归属，请先离线迁移");
  if (identity)
    verifyEntryReferences(raw, identity, morphology ?? { spaces: [] });
  return split;
}
