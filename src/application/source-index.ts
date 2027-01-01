import { encodeOrigin, parseOrigin } from "../adapters/markdown/origins";
import { sentences } from "../adapters/markdown/reading-text";
import { key } from "../adapters/markdown/links";
import { start } from "./lesson";

// 文件名只是可变的显示地址。先收集所有课文块，再反查来源；复制课文造成的重复编号必须视为歧义。
export class SourceIndex {
  private blocks = new Map<string, string | null>();
  private counts = new Map<string, number>();
  private readings = new Map<string, number>();
  constructor(paths: string[]) {
    for (const path of paths) {
      const name = key(path).toLowerCase();
      this.counts.set(name, (this.counts.get(name) ?? 0) + 1);
    }
  }
  add(path: string, raw: string) {
    const name = key(path).toLowerCase();
    this.readings.set(name, (this.readings.get(name) ?? 0) + 1);
    if (!raw.includes(start)) return;
    for (const { id } of sentences(raw.split(start)[0]))
      this.blocks.set(id, this.blocks.has(id) ? null : path);
  }

  // 只处理 Moûsa 写入的单行属性和「原文位置」，不碰译文、正文链接、个人笔记及词形分析。
  // 返回 null 表示有锚点但无法安全决定来源；跨句例句必须全部指向同一篇课文。
  repair(raw: string, example: boolean, originsOnly = false): string | null {
    const head = raw.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0];
    if (!head) return raw;
    // 不同义项、异形可能来自不同课文。每一行单独按稳定句块查找，不能统一套用词条首见单元。
    if (!example)
      raw = raw.replace(/^<!-- mousa:first (.+) -->$/gm, (line, text) => {
        const data = parseOrigin(text);
        if (!data) return line;
        const [kind, ref, prev, id, ordinal] = data;
        const path = this.blocks.get(id);
        if (!path || /[#|\[\]"']/.test(path)) return line;
        const name = key(path).toLowerCase();
        if (this.readings.get(name) !== 1) return line;
        const dest =
          prev.includes("/") || this.counts.get(name) !== 1
            ? path.slice(0, -3)
            : path.split("/").pop()!.slice(0, -3);
        return encodeOrigin([kind, ref, dest, id, ordinal]);
      });
    if (originsOnly) return raw;
    const area = example
      ? raw.match(/^## 原文位置[ \t]*\r?\n[\s\S]*?(?=^## |(?![\s\S]))/m)?.[0]
      : head.match(/^首见例句:[^\r\n]*/m)?.[0];
    if (!area) return raw;
    const link = /\[\[([^\]#|\r\n]+)#\^(lx-[\w-]+)(?=\||\]\])/g;
    const hits = [...area.matchAll(link)];
    if (!hits.length) return raw;
    const path = this.blocks.get(hits[0][2]);
    if (!path || hits.some((m) => this.blocks.get(m[2]) !== path)) return null;
    const name = key(path);
    if (this.readings.get(name.toLowerCase()) !== 1 || /[#|\[\]"']/.test(path))
      return null;
    // 如果已经是可用的完整路径则原样保留。旧地址带目录时仍使用完整路径。
    const redirect = (old: string) => {
      const full =
        old.includes("/") || this.counts.get(name.toLowerCase()) !== 1
          ? path.slice(0, -3)
          : path.split("/").pop()!.slice(0, -3);
      return full + (old.endsWith(".md") ? ".md" : "");
    };
    const unit = example ? "来源单元" : "首见单元";
    const field = new RegExp(
      `^(${unit}:[ \\t]*["']?\\[\\[)([^#|\\]\\r\\n]+)(?=\\||\\]\\])`,
      "m",
    );
    const prev = head.match(field)?.[2];
    // 不擅自合并手工指定的另一篇单元。
    if (
      prev &&
      key(prev) !== name &&
      !hits.some((m) => key(m[1]) === key(prev))
    )
      return null;
    const fixed = area.replace(
      link,
      (_, old, id) => `[[${redirect(old)}#^${id}`,
    );
    const body = example
      ? raw.slice(head.length).replace(area, () => fixed)
      : raw.slice(head.length);
    const header = example ? head : head.replace(area, () => fixed);
    return (
      header.replace(field, (_, prefix, old) => prefix + redirect(old)) + body
    );
  }
}
