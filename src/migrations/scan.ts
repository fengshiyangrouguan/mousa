import { readdirSync, readFileSync, lstatSync } from "node:fs";
import { join, basename } from "node:path";
import { parse } from "yaml";
import type { Source } from "./preflight";
export function scan(root: string, dir: string): Source[] {
  const folder = join(root, dir);
  if (lstatSync(folder).isSymbolicLink())
    throw Error(`请先核实目录链接：${dir}`);
  const files: Source[] = [];
  for (const f of readdirSync(folder, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  )) {
    const path = dir + "/" + f.name;
    if (f.isSymbolicLink()) throw Error(`请先核实文件链接：${path}`);
    if (f.isDirectory()) {
      files.push(...scan(root, path));
      continue;
    }
    if (!f.isFile() || !path.toLowerCase().endsWith(".md")) continue;
    const doc: Source = {
      path,
      name: basename(path).slice(0, -3),
      raw: "",
      meta: {},
    };
    files.push(doc);
    try {
      doc.raw = new TextDecoder("utf-8", { fatal: true }).decode(
        readFileSync(join(root, path)),
      );
      if (/^---[ \t]*\r?\n/.test(doc.raw)) {
        const head = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(doc.raw);
        if (!head) throw Error("属性区未闭合");
        const meta = parse(head[1]) ?? {};
        if (typeof meta !== "object" || Array.isArray(meta))
          throw Error("属性区不是映射");
        doc.meta = meta;
      }
    } catch (e) {
      doc.error = String(e);
    }
  }
  return files;
}
