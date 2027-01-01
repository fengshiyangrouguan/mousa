import { parseYaml, type TFile } from "obsidian";
import { readingIndex } from "../../application/reading-index";

/** 始终从传入快照读取 YAML。不能让宿主缓存里的上一版属性混入本次保存。 */
export const meta = (raw: string) =>
  parseYaml(raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};

/** 仅限必须操作一个完整结构化词条的入口。全库索引仍须跨文件检查重复身份，
 * 悬浮查询可复用已发布的阅读索引，不必每次悬停都重新解析。 */
export function indexEntry(file: TFile, raw: string) {
  const index = readingIndex([{ name: file.basename, raw, meta: meta(raw) }]);
  const data = index.entries[0]?.structured;
  if (!data || index.issues.length)
    throw Error(
      index.issues.join("；") || "当前文件不是结构化词条，旧格式只读，请先迁移",
    );
  return data;
}
