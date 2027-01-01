import { copyPath } from "./scope";
import { organizeWorkspace } from "../../src/adapters/markdown/workspace-body";
import {
  addStudyProperties,
  localDay,
} from "../../src/adapters/markdown/study-properties";
import {
  newEntryText,
  templatePath,
} from "../../src/adapters/markdown/workspace-template";
import type { CellReference } from "../../src/domain/morphology/data";
import {
  editWorkspaceCell,
  cellSource,
} from "../../src/adapters/markdown/workspace-cell";
import {
  clearOccurrence,
  planOccurrence,
  workspaceFacts,
  type Analysis,
  type Occurrence,
} from "../../src/adapters/markdown/workspace-reading";
import { formKey } from "../../src/languages/ancient-greek/normalization";
import { resolveWord, type NoteHit } from "./reading";
export interface BindingRequest {
  at: Occurrence;
  choose: (items: Analysis[], prior?: string) => Promise<string | undefined>;
  check: () => void;
}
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
const folder = copyPath ? "02 Lexicon" : "Moûsa Lab 词条";
const prefix = copyPath ? "" : "Lab - ";
export function isLabEntry(path?: string) {
  if (!path?.startsWith(`${folder}/${prefix}`)) return false;
  return path.endsWith(".md") && path.split("/").length === 2;
}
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
  readonly index: NoteHit[] = [];
  private snapshots = new Map<string, Snapshot>();
  constructor(
    private app: App,
    private readonly entryPath?: string,
  ) {}
  // 页内打开时，所有可见副本都必须与读取的磁盘快照一致。不能仅因为当前
  // 窗格是调用者就忽略另一个还在等待自动保存的编辑器。
  private checkBuffers(file: TFile, raw: string) {
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const view = leaf.view as { file?: TFile; getViewData?: () => string };
      if (view.file !== file) continue;
      if (
        view.getViewData?.().replace(/\r\n/g, "\n") !==
        raw.replace(/\r\n/g, "\n")
      )
        throw Error("词条有尚未同步的修改，请先保存并重新打开工作台");
    }
  }
  /** 草稿原文和保存校验的快照必须来自同一次展开。新会话再读取最新文件，
   * 当前会话即使切换词条或修改模板也不重建已经写过的草稿。 */
  newCandidate(lemma: string, warn: (message: string) => void): Candidate {
    const seed = {
      id: "new",
      label: "新建词条",
      keys: [],
      isNew: true,
      text: "",
      senseId: "01",
    };
    let prepared: Promise<Candidate> | undefined;
    const prepare = async () => {
      const { vault } = this.app;
      const raw = await newEntryText(
        async () => {
          const file = vault.getFileByPath(templatePath);
          return file ? vault.read(file) : undefined;
        },
        lemma,
        warn,
      );
      this.snapshots.set(seed.id, { raw });
      return { ...seed, text: raw };
    };
    return { ...seed, prepare: () => (prepared ??= prepare()) };
  }
  async load(seeds: Candidate[]) {
    this.index.length = 0;
    this.snapshots.clear();
    const { vault } = this.app;
    const list: Candidate[] = [];
    const files = vault
      .getMarkdownFiles()
      .filter(
        (f) =>
          isLabEntry(f.path) && (!this.entryPath || this.entryPath === f.path),
      );
    const loadOne = async (seed: Candidate, file?: TFile) => {
      const path = file?.path ?? (seed.isNew ? undefined : pathFor(seed.label));
      const raw = file ? await vault.read(file) : seed.text;
      if (file && this.entryPath) this.checkBuffers(file, raw);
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
      if (file) {
        if (
          note.lexemeId &&
          this.index.some((n) => n.facts.id === note.lexemeId)
        )
          throw Error("发现重复词条 ID，请检查实验词典");
        this.index.push({
          id: seed.id,
          path: file.path,
          label,
          facts: workspaceFacts(raw, {
            ...greekContext(),
            spellings: greekSpellings,
          }),
        });
      }
      this.snapshots.set(seed.id, { raw, file, path });
      list.push({
        ...seed,
        ...note,
        path,
        label,
        keys,
        senseId:
          senses(note.text).find((s) => s.id === "01")?.id ??
          senses(note.text)[0]?.id,
      });
    };
    for (const seed of this.entryPath ? [] : seeds)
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
  /** 与工作台共用写前缓冲区核对和 vault.process，绝不根据 DOM 文本拼装笔记。 */
  async saveCell(
    file: TFile,
    source: string,
    ref: CellReference,
    value: string,
  ) {
    const path = this.entryPath;
    if (!path || !isLabEntry(path) || file.path !== path)
      throw Error("词条已切换，不能保存");
    const raw = await this.app.vault.read(file);
    const result = editWorkspaceCell(raw, source, ref, value, {
      ...greekContext(),
      spellings: greekSpellings,
    });
    if (result !== raw) await this.write({ file, path, raw }, path, result);
    return cellSource(result);
  }
  /** Obsidian 原生编辑器写盘后，只有确实夹杂了个人正文才整理。再次触发
   * modify 时已是标准尾部，直接返回；文件或缓冲区变更仍走同一套保护。 */
  async organize(file: TFile) {
    const path = file.path;
    if (!isLabEntry(path) || this.entryPath !== path) return false;
    const raw = await this.app.vault.read(file);
    const result = organizeWorkspace(raw, greekContext().registry);
    if (result === raw) return false;
    loadWorkspaceNote(result, greekContext().registry, greekContext());
    await this.write({ file, path, raw }, path, result);
    return true;
  }
  async clear(at: Occurrence) {
    const match = resolveWord(this.index, at).chosen;
    if (!match?.manual) throw Error("没有人工指定的关联");
    const entry = this.snapshots.get(match.note.id)!;
    return this.write(entry, match.note.path, clearOccurrence(entry.raw, at));
  }
  async save(draft: DocumentDraft, binding?: BindingRequest) {
    if (this.entryPath && (binding || this.entryPath !== draft.original.id))
      throw Error("独立词条不能写入其他目标或创建课文关联");
    const entry = this.snapshots.get(draft.original.id);
    if (!entry) throw Error("候选已失效");
    const path = entry.path ?? pathFor(lemmaOf(draft.text));
    let result = saveWorkspaceNote(entry.raw, entry.raw, draft, {
      ...greekContext(),
      spellings: greekSpellings,
    });
    lemmaOf(draft.text);
    if (binding) {
      const { at, choose, check } = binding;
      const current = resolveWord(this.index, at).chosen;
      if (current?.manual && current.note.id !== draft.original.id)
        throw Error("请先在原词条清除本次关联，再改绑其他词条");
      const plan = planOccurrence(
        result,
        at,
        formKey(at.form),
        draft.senseId ?? "",
        { ...greekContext(), spellings: greekSpellings },
        crypto.randomUUID(),
      );
      // 用户可能顺手填写了其他词形。允许保存这些知识，但不能把它们
      // 误当成本句分析，也不能悄悄降级为只绑定义项。
      const mismatch = !plan.analyses.length && draft.editedParts.length > 0;
      const ref =
        plan.analyses.length > 1 || mismatch
          ? await choose(plan.analyses, plan.prior)
          : (plan.analyses[0]?.ref ?? "");
      if (ref === undefined) return;
      check();
      result = plan.commit(ref);
    }
    // 独立建档仅记日期。已经有隐藏历史的旧笔记即使没有公开属性，也不能
    // 拿今天的重绑覆盖真实首见；旧库回填属于后续迁移，不在这里猜测。
    const first =
      binding &&
      !/^<!-- (?:mousa:(?:first|word)|lexis:form)\b/m.test(entry.raw);
    if (!entry.file || first)
      result = addStudyProperties(
        result,
        first ? binding.at : undefined,
        entry.file ? undefined : localDay(new Date()),
      );
    return this.write(entry, path, result, binding?.check);
  }
  private async write(
    entry: Snapshot,
    path: string,
    result: string,
    check?: () => void,
  ) {
    const { vault } = this.app;
    result = organizeWorkspace(result, greekContext().registry);
    if (entry.file) {
      const file = entry.file;
      if (file.path !== path || vault.getFileByPath(path) !== file)
        throw Error("词条已改名或被替换，停止保存");
      this.checkBuffers(file, entry.raw);
      await vault.process(file, (current) => {
        this.checkBuffers(file, entry.raw);
        check?.();
        if (file.path !== path || current !== entry.raw)
          throw Error("原文已变化，未覆盖文件，草稿仍在");
        return result;
      });
    } else {
      if (vault.getAbstractFileByPath(path))
        throw Error("目标文件已存在，请选择已有词条");
      if (!vault.getAbstractFileByPath(folder))
        await vault.createFolder(folder);
      check?.();
      await vault.create(path, result);
    }
    return path;
  }
}
