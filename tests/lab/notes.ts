import type { App, TFile } from "obsidian";
import type { DocumentDraft } from "../../src/application/document-session";
import type { Candidate } from "../../src/ui/lexicon/document-pane";
import {
  loadWorkspaceNote,
  saveWorkspaceNote,
} from "../../src/adapters/markdown/workspace-save";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import { senses } from "../../src/adapters/markdown/senses";

/** 实验目录与正式词典没有共同的查找路径。仅处理由实验插件创建、带专用前缀的文件。 */
const folder = "Moûsa Lab 词条";
const prefix = "Lab - ";
interface Snapshot {
  raw: string;
  file?: TFile;
  path?: string;
}
function lemmaOf(text: string) {
  const lemma = /^#[ \t]+([^\r\n]+)/m.exec(text)?.[1].trim();
  if (!lemma || !/^[\p{L}\p{M}’'ʼ -]+$/u.test(lemma))
    throw Error("请用一级标题填写词典形（例如 # ἀγρός）");
  return lemma.normalize("NFC");
}
const pathFor = (lemma: string) => `${folder}/${prefix}${lemma}.md`;
export class LabNotes {
  private snapshots = new Map<string, Snapshot>();
  constructor(private app: App) {}
  async load(seeds: Candidate[]) {
    const { vault } = this.app;
    const list: Candidate[] = [];
    const files = vault
      .getMarkdownFiles()
      .filter(
        (f) => f.parent?.path === folder && f.basename.startsWith(prefix),
      );
    const loadOne = async (seed: Candidate, file?: TFile) => {
      const path = file?.path ?? (seed.isNew ? undefined : pathFor(seed.label));
      const raw = file ? await vault.read(file) : seed.text;
      const note = loadWorkspaceNote(
        raw,
        greekContext().registry,
        greekContext(),
      );
      const label = file ? lemmaOf(note.text) : seed.label;
      const keys = [...seed.keys, label];
      for (const space of note.morphology?.spaces ?? [])
        for (const cell of space.cells)
          keys.push(...greekSpellings(cell.pattern));
      this.snapshots.set(seed.id, { raw, file, path });
      list.push({
        ...seed,
        ...note,
        path,
        label,
        keys,
        senseId: senses(note.text)[0]?.id,
      });
    };
    for (const seed of seeds)
      await loadOne(
        seed,
        seed.isNew
          ? undefined
          : files.find((f) => f.path === pathFor(seed.label)),
      );
    for (const file of files)
      if (!list.some((c) => c.path === file.path))
        await loadOne(
          { id: file.path, label: file.basename, keys: [], text: "" },
          file,
        );
    return list;
  }
  async save(draft: DocumentDraft) {
    const entry = this.snapshots.get(draft.original.id);
    if (!entry) throw Error("候选已失效");
    const { vault, workspace } = this.app;
    const path = entry.path ?? pathFor(lemmaOf(draft.text));
    const result = saveWorkspaceNote(entry.raw, entry.raw, draft, {
      ...greekContext(),
      spellings: greekSpellings,
    });
    lemmaOf(draft.text);
    if (entry.file) {
      const file = entry.file;
      if (file.path !== path || vault.getFileByPath(path) !== file)
        throw Error("词条已改名或被替换，停止保存");
      // 外部编辑器可能还在等待防抖写盘，不能只比较磁盘内容。
      if (
        workspace
          .getLeavesOfType("markdown")
          .some((leaf) => (leaf.view as { file?: TFile }).file === file)
      )
        throw Error("请先关闭单独打开的实验词条，再保存草稿");
      await vault.process(file, (current) => {
        if (file.path !== path || current !== entry.raw)
          throw Error("原文已变化，未覆盖文件，草稿仍在");
        return result;
      });
    } else {
      if (vault.getAbstractFileByPath(path))
        throw Error("目标文件已存在，请选择已有词条");
      if (!vault.getAbstractFileByPath(folder))
        await vault.createFolder(folder);
      await vault.create(path, result);
    }
    return path;
  }
}
