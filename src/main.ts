import { isOpenList } from "./domain/morphology/record-draft";
import { readingIndex } from "./application/reading-index";
import { bindingFields } from "./ui/reading/binding-fields";
import { lessonEntry } from "./adapters/markdown/lesson-entry";
import { mountMorphologyEditor } from "./ui/morphology/table-editor";
import { greekContext } from "./languages/ancient-greek/pack";
import { greekSpellings } from "./languages/ancient-greek/input";
import { registerMorphology } from "./adapters/obsidian/morphology";
import { skipLegacyProcessing } from "./adapters/markdown/morphology-block";
import { Box, problem } from "./ui/components/box";
import { field, append } from "./adapters/markdown/metadata-field";
import { mountCoverage } from "./ui/reading/coverage";

import { GraphStore } from "./adapters/obsidian/relation-graph";
import { mountRelations, cleanLegacy } from "./ui/relations/relation-bar";
import { originRecords } from "./adapters/markdown/origins";
import { usage, searchKey } from "./adapters/markdown/supplements";
import {
  records,
  sameOccurrence,
  type WordRecord,
} from "./adapters/markdown/word-records";
import { collectOnly, hasNominalFields } from "./legacy/lexicon-policy";
import { senses } from "./adapters/markdown/senses";
import { markDual } from "./ui/lexicon/form-table";
import { projection, renderBlock } from "./ui/reading/reading-renderer";
import { SourceIndex } from "./application/source-index";
import { editorBridge } from "./adapters/obsidian/editor-bridge";
import {
  markers,
  locate,
  selectedWord,
  selectionFromDOM,
  type Row,
  type PickRange,
} from "./ui/reading/interaction";
import { HoverCard } from "./ui/reading/hover-card";
import {
  presentHover,
  type HoverEntry,
} from "./presentation/models/hover-card";
import type { MarkdownFileInfo } from "obsidian";
import type { Word } from "./legacy/core";
type Intent = { pick: PickRange; editor?: MarkdownFileInfo };
type TaskContext = {
  raw: string;
  f: TFile;
  a: number;
  z: number;
  row?: Row;
  unit: string;
  check: () => void | Promise<void>;
};
import { ReaderHover } from "./ui/reading/reader-hover";
import {
  stems,
  paradigms,
  relations,
  systems,
  setEdge,
  rows,
  parents,
} from "./legacy/paradigm";
import {
  key,
  lessonForms,
  lessonFormKey,
  target as sourceTarget,
  meaning,
  Relations,
  Doc,
  page,
  summarize,
  start,
} from "./legacy/lesson";
import {
  Plugin,
  Notice,
  TFile,
  MarkdownRenderChild,
  MarkdownView,
  parseYaml,
  normalizePath,
} from "obsidian";
import {
  Index,
  cut,
  tokens,
  sentences,
  excerpt,
  simple,
  norm,
  strip,
} from "./legacy/core";
const lex = "02 Lexicon/",
  texts = "01 Reading/",
  examples = "07 Corpus/Sentences/",
  courses = "01 Reading/Athenaze/",
  grammar = "04 Grammar/";
const day = () => {
  const t = new Date();
  return new Date(t.valueOf() - t.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const uid = () => crypto.randomUUID().slice(0, 12);
const meta = (raw: string) =>
  parseYaml(raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};
const safe = (s: string) => {
  s = norm(s);
  if (!s || /[\\/:*?"<>|#^[\]\r\n]/.test(s) || s.endsWith("."))
    throw Error("请使用不含路径、换行和特殊符号的名称");
  return s;
};
// 状态仅表示词头核对进度，不代表记忆熟练度。旧版占位和未填写状态按待确认显示。
const states = ["待确认", "已确认"] as const;
// 索引中“词头”和“已确认”是识别依据，不是可供消歧的格位。
function analyses(labels: Iterable<string>) {
  return [...new Set(labels)].filter(
    (label) => !["词头", "已确认", collectOnly].includes(label),
  );
}
export default class Mousa extends Plugin {
  // 阅读模式中只添加临时 DOM 装饰，不写回课文 Markdown。
  private readonly hoverCard = new HoverCard();
  get _popover() {
    return this.hoverCard.element;
  }
  private hover!: ReaderHover;

  // 两种视图只负责采集位置；以下操作不依赖活动标签页、全局光标或当前 DOM 选区。
  private blocks = new WeakMap<
    Element,
    { source: string; row: Row; positions?: number[] }
  >();
  private intents = new WeakMap<HTMLElement, Intent>();
  private readingDB?: Relations;
  private refreshEditor?: () => void;
  private sections = new Set<(db: Relations) => void>();
  private dataVersion = 0;
  private closeTools = () => {
    this.hover.dispose();
    this.removePopover();
  };
  private async loadReading() {
    const version = ++this.dataVersion;
    const db = await this.relations();
    // 阅读模式的单个渲染片段拿不到课末学习事件。每次索引更新只解析一次每篇课文。
    await Promise.all(
      this.files(texts).map(async (file) => {
        db.learned.set(
          file.path,
          lessonForms(await this.v().cachedRead(file), db.index),
        );
      }),
    );
    if (this.readingStopped || version !== this.dataVersion) return;
    this.closeTools();
    this.readingDB = db;
    for (const draw of this.sections) draw(db);
    this.refreshEditor?.();
  }
  private enterWord(
    node: HTMLElement,
    pick: PickRange,
    editor?: MarkdownFileInfo,
  ) {
    if (node.ownerDocument.getSelection()?.isCollapsed === false) return;
    if (pick.first.id) this.intents.set(node, { pick, editor });
    this.hover.enter(node, 360);
  }
  private selectTools(
    node: HTMLElement,
    pick: PickRange,
    rect: DOMRect,
    editor?: MarkdownFileInfo,
  ) {
    this.closeTools();
    if (pick.first.id === pick.last.id && pick.last.at <= pick.first.at) return;
    const word = selectedWord(pick);
    if (
      !word &&
      pick.first.id === pick.last.id &&
      tokens(pick.first.line.slice(pick.first.at, pick.last.at)).length < 2
    )
      return;
    const hit = word && this.readingDB?.index.resolveWord(word, pick.first.id);
    if (
      word?.target &&
      !this.readingDB?.index.entries.some(
        (e) => key(e.name) === sourceTarget(word.target),
      )
    )
      return;
    const intent = { pick, editor };
    void this.showPopover(node, intent, rect, word, hit).catch(problem);
  }
  private async intentContext(intent: Intent) {
    const { pick, editor } = intent,
      f = this.file(pick.source);
    if (!f.path.startsWith(texts)) throw Error("请在课文中选择");
    const ed = editor?.editor;
    if (editor && (!ed || editor.file !== f)) throw Error("原文已切换，请重选");
    const raw = ed ? ed.getValue() : await this.v().read(f);
    const located = locate(raw, pick);
    const check = async () => {
      if (
        this.readingStopped ||
        f.path !== pick.source ||
        this.v().getAbstractFileByPath(f.path) !== f
      )
        throw Error("原文已关闭或改名，请重选");
      if (ed && (editor?.file !== f || ed.getValue() !== raw))
        throw Error("课文已改变，请重新选择");
      if (!ed) {
        const dirty = this.hasPendingEdits(f, raw);
        if (dirty || (await this.v().read(f)) !== raw)
          throw Error("课文已改变，请保存后重新选择");
      }
    };
    await check();
    return { ...located, raw, f, unit: `[[${f.basename}]]`, check };
  }
  private async runTool(
    intent: Intent,
    action: "word" | "edit" | "extract" | "related",
  ) {
    const context = await this.intentContext(intent);
    if (action === "extract") return this.extractAt(context);
    if (action === "related") return this.relatedAt(context);
    return this.wordAt(context, action === "edit");
  }
  // 关联管理以单个词次为边界。即使同一句中重复出现相同词形，也不批量操作。
  private async manageWord(intent: Intent) {
    const ctx = await this.intentContext(intent);
    const w = selectedWord(intent.pick);
    if (!ctx.row || !w) throw Error("请重新选择一个词");
    const id = ctx.row.id;
    const match = sameOccurrence(id, w);
    const index = await this.index();
    const manual = index.entries.filter((e) => e.occurrences.some(match));
    const events = records(ctx.raw, "lexis:form").filter(match);
    const current =
      sourceTarget(w.target) || index.resolveWord(w, id)?.entry.name;
    const b = new Box(this.app, `管理关联 · ${w.form} · 第 ${w.ordinal} 词`);
    b.note(strip(ctx.row.line));
    b.note(current ? `当前词条：${current}` : "当前没有唯一匹配的词条");
    // 打开确认框时不写文件，确认时再验证原句、文件身份和完整快照，避免删错位置。
    const patch = async (
      file: TFile,
      snapshot: string,
      rec: Pick<WordRecord, "from" | "to" | "label">,
    ) => {
      await ctx.check();
      if (
        this.hasPendingEdits(file, snapshot) ||
        this.v().getAbstractFileByPath(file.path) !== file
      )
        throw Error("笔记已变更，请保存后重新选择");
      await this.v().process(file, (now) => {
        if (now !== snapshot) throw Error("笔记已变更，请重新选择");
        return now.slice(0, rec.from) + now.slice(rec.to);
      });
    };
    const remove = (
      title: string,
      detail: string,
      file: TFile,
      snapshot: string,
      rec: Pick<WordRecord, "from" | "to" | "label">,
    ) => {
      b.button(title, async () => {
        const confirm = new Box(this.app, title);
        confirm.note(`${w.form} · ${rec.label || "仅指定词条"}\n${detail}`);
        confirm.button("取消", async () => {});
        confirm.button("确认" + title, async () => {
          await patch(file, snapshot, rec);
          new Notice(`已${title}，词条和词形表未改动`);
        });
        confirm.open();
      });
    };
    b.contentEl.createEl("h4", { text: "本次人工关联" });
    if (w.target)
      b.note(
        "原文含显式双链，取消人工关联不会删除双链。请在原文修改链接目标。",
      );
    if (!manual.length) b.note("没有人工指定，按原文链接或词形表匹配。");
    for (const entry of manual) {
      if (!entry.structured) {
        b.note(`${entry.name} · 旧格式只读，请先迁移`);
        continue;
      }
      const file = this.file(lex + entry.name + ".md");
      const raw = await this.v().read(file);
      for (const rec of records(raw, "mousa:word").filter(match)) {
        const label =
          entry.structured && rec.label
            ? (entry.structured.labels.get(rec.label) ?? "已失效格位")
            : rec.label;
        b.note(
          `${entry.name} · ${label || "仅指定词条"}${rec.sense ? " · 义项 " + rec.sense : ""}`,
        );
        remove(
          "取消本次人工关联",
          `移除对 ${entry.name} 的本次指定，恢复自动匹配。不会删除学习记录，仍可能高亮。`,
          file,
          raw,
          { ...rec, label },
        );
      }
    }
    b.button("修改分析或补充形态", async () => {
      await ctx.check();
      await this.wordAt(ctx, true);
    });
    b.contentEl.createEl("h4", { text: "本次学习记录" });
    let structuredEvents = 0;
    for (const entry of index.entries) {
      const data = entry.structured;
      if (!data) continue;
      for (const { origin, from, to } of originRecords(data.raw)) {
        const [kind, ref, unit, block, ordinal] = origin;
        if (
          block !== id ||
          ordinal !== w.ordinal ||
          key(unit) !== key(ctx.f.basename)
        )
          continue;
        const label =
          kind === "sense"
            ? "义项 " + ref
            : (data.labels.get(ref) ?? "已失效格位");
        b.note(`${entry.name} · ${label}`);
        remove(
          "撤销这条首见",
          "仅移除这条首见，不删除形态知识或人工关联。",
          this.file(lex + entry.name + ".md"),
          data.raw,
          { from, to, label },
        );
        structuredEvents++;
      }
    }
    if (!events.length && !structuredEvents)
      b.note("这次出现没有学习记录。其他位置的记录不会在这里显示。");
    if (events.length) b.note("旧课文学习事件只读，请先迁移。");
    await ctx.check();
    b.open();
  }
  async showPopover(
    target: HTMLElement,
    selection?: Intent,
    anchor?: DOMRect,
    selected?: Word,
    hit?: ReturnType<Index["resolve"]>,
  ) {
    const display = this.hoverCard.begin(target, !!selection, anchor);
    const intent = selection || this.intents.get(target);
    const sentence = !!selection && !selected;
    const path = selection
      ? selected?.target
        ? `${lex}${sourceTarget(selected.target)}.md`
        : hit
          ? `${lex}${hit.entry.name}.md`
          : ""
      : target.dataset.mousaFile;
    const form = selected?.form || target.dataset.mousaForm;
    const activeWord = selected || (intent && selectedWord(intent.pick));
    const matches =
      (activeWord && intent
        ? this.readingDB?.index.matches(activeWord, intent.pick.first.id)
        : this.readingDB?.index.get(form || "")) || [];
    const file = path && this.v().getAbstractFileByPath(path);
    if (!(file instanceof TFile) && !intent) return;
    const anchorLink = selected?.target?.includes("#")
      ? selected.target.slice(selected.target.indexOf("#"))
      : target.dataset.mousaAnchor || "";
    const openEntry = (file: TFile) =>
      anchorLink
        ? this.app.workspace.openLinkText(
            file.path + anchorLink,
            intent?.pick.source || "",
            "tab",
          )
        : this.openFile(file);
    const canManage = !!(
      intent &&
      !sentence &&
      activeWord &&
      (file instanceof TFile ||
        this.readingDB?.index.entries.some((e) =>
          e.occurrences.some(sameOccurrence(intent.pick.first.id, activeWord)),
        ))
    );
    let detail: HoverEntry | undefined;
    if (file instanceof TFile) {
      const raw = await this.v().cachedRead(file),
        data = meta(raw);
      const entry = { name: file.basename, raw, meta: data };
      const cached =
        hit?.entry.name === file.basename
          ? hit.entry
          : this.readingDB?.index.entries.find((e) => e.name === file.basename);
      // 新建后视图可能比共享索引先刷新；同一路径解码结构化笔记，不能回落到旧词头解析。
      const fallback =
        !cached || (cached.structured && cached.structured.raw !== raw)
          ? readingIndex([entry])
          : undefined;
      const indexed = fallback ? fallback.entries[0] : cached;
      const structured = indexed?.structured;
      const lemma = data.lemma || file.basename;
      const bound =
        anchorLink.match(/^#\^sense-(\d+)$/)?.[1] ||
        (intent && activeWord
          ? records(raw, "mousa:word").find(
              sameOccurrence(intent.pick.first.id, activeWord),
            )?.sense
          : "");
      // 自动扫描只应用默认义项，不批量写入人工绑定；历史未编号词条仍可显示原有释义。
      const list = senses(raw);
      const edgeFile = this.v().getAbstractFileByPath(relations);
      const parentNames =
        edgeFile instanceof TFile
          ? parents(await this.v().cachedRead(edgeFile), file.basename).map(
              (e) => e.to,
            )
          : [];
      const evidence = (fallback?.get(form || "") ?? matches).filter(
        (h) => h.entry.name === file.basename,
      );
      const boundRef =
        structured && intent && activeWord
          ? indexed?.occurrences.find(
              sameOccurrence(intent.pick.first.id, activeWord),
            )?.label
          : undefined;
      const labels = structured
        ? evidence.map((h) => h.label)
        : analyses(evidence.map((h) => h.label));
      detail = {
        form,
        lemma,
        bound,
        labels,
        evidence,
        parents: parentNames,
        senses: list,
        attributes: structured
          ? [indexed!.pos, structured.gender, structured.declension]
          : [
              data.词性,
              ...(hasNominalFields(data.词性) ? [data.性, data.变格法] : []),
            ],
        fallback: list.length
          ? { zh: "", en: "" }
          : { zh: meaning(entry), en: meaning(entry, true) },
        explanation: structured
          ? [
              ...new Set(
                evidence
                  .filter((h) => h.ref && (!boundRef || h.ref === boundRef))
                  .map((h) => structured.facts.get(h.ref!)?.cell.note)
                  .filter((note) => note && !labels.includes(note)),
              ),
            ].join("；")
          : usage(raw, form || ""),
        chosen: selection ? hit?.label : target.dataset.mousaAnalysis,
      };
    }
    if (this.readingStopped) return;
    // 主类只负责取得证据和执行动作。选哪些行由展示层决定，节点和定位归阅读视图。
    const model = presentHover({
      mode: !intent ? "passive" : sentence ? "sentence" : "word",
      candidates: matches.map((h) => h.entry.name),
      canManage,
      entry: detail,
    });
    display(model, {
      enter: () => this.hover.keepOpen(),
      leave: () => this.hover.scheduleHide(),
      run: (action) => {
        if (intent) this.closeTools();
        if (action === "open") {
          if (file instanceof TFile) void openEntry(file).catch(problem);
        } else if (intent) {
          const task =
            action === "manage"
              ? this.manageWord(intent)
              : this.runTool(intent, action);
          void task.catch(problem);
        }
      },
    });
  }
  removePopover() {
    this.hoverCard.remove();
  }
  private bindWord(node: HTMLElement, pick: PickRange) {
    node.addEventListener("mouseenter", (e) => {
      if (!e.buttons) this.enterWord(node, pick);
    });
    node.addEventListener("mouseleave", () => this.hover.leave(node));
    const file = node.dataset.mousaFile;
    if (!file) return;
    node.tabIndex = 0;
    node.setAttribute("role", "link");
    const open = (e: MouseEvent | KeyboardEvent) => {
      if (node.ownerDocument.getSelection()?.isCollapsed === false) return;
      e.preventDefault();
      this.closeTools();
      void this.app.workspace
        .openLinkText(
          file + (node.dataset.mousaAnchor || ""),
          pick.source,
          e.ctrlKey || e.metaKey || e.type === "auxclick" ? "tab" : false,
        )
        .catch(problem);
    };
    node.addEventListener("click", open);
    node.addEventListener("auxclick", (e) => {
      if (e.button === 1) open(e);
    });
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter") open(e);
    });
  }
  // 每个渲染片段独立回收；插件热关闭时也要归还 Obsidian 原来的链接节点。
  private readingStopped = false;
  private readingCleanups = new Set<() => void>();
  // 课文、例句和双链共用渲染器。只有有稳定句块的课文才注册可写选区。
  private renderReading(
    el: HTMLElement,
    index: Index,
    source = "",
    row?: Row,
    db?: Relations,
  ) {
    const clean = renderBlock(
      el,
      index,
      source,
      {
        bind: (node, pick) => this.bindWord(node, pick),
        link: (target) => {
          const f = this.app.metadataCache?.getFirstLinkpathDest(
            target,
            source,
          );
          return f?.path.startsWith(lex) ? f.path : undefined;
        },
      },
      row,
      db,
    );
    if (row && el.dataset.mousaBlock === row.id)
      this.blocks.set(el, {
        source,
        row,
        positions: projection(row.line).positions,
      });
    return () => {
      this.blocks.delete(el);
      clean();
    };
  }
  v() {
    return this.app.vault;
  }
  file(path: string) {
    const f = this.v().getAbstractFileByPath(normalizePath(path));
    if (!(f instanceof TFile)) throw Error("未找到 " + path);
    return f;
  }
  files(prefix: string) {
    return this.v()
      .getMarkdownFiles()
      .filter((f) => f.path.startsWith(prefix));
  }
  async index() {
    return readingIndex(await this.documents(lex));
  }
  private async documents(dir: string): Promise<Doc[]> {
    return Promise.all(
      this.files(dir).map(async (f) => {
        const raw = await this.v().cachedRead(f);
        try {
          return { name: f.basename, raw, meta: meta(raw) };
        } catch (error) {
          if (dir !== lex) throw error;
          return { name: f.basename, raw, meta: {}, error: String(error) };
        }
      }),
    );
  }
  async openFile(f: TFile) {
    await this.app.workspace.getLeaf("tab").openFile(f);
  }
  // 所有查询和汇总共用按需构建的关系索引。只访问学习目录，不读取日记或其他仓库。
  async relations() {
    return new Relations(
      await this.documents(examples),
      await this.documents(lex),
      await this.documents(grammar),
    );
  }
  // 阅读模式的后台编辑器可能为空，也可能还是切换前的旧文本，不能用它判断是否有未保存的输入。
  // 遍历所有分栏，只要有一个源码或实时预览编辑器正在改同一文件，就让保存事件接手下一次刷新。
  // CodeMirror 以 LF 返回文本，Windows 文件可能是 CRLF；只在比较时统一换行，不改写原文。
  private hasPendingEdits(file: TFile, snapshot: string) {
    return (
      this.app.workspace.getLeavesOfType?.("markdown").some(({ view }) => {
        if (
          !(view instanceof MarkdownView) ||
          view.file !== file ||
          view.getMode() !== "source"
        )
          return false;
        const buffer = view.editor.getValue();
        return (
          buffer !== snapshot &&
          buffer.replace(/\r\n/g, "\n") !== snapshot.replace(/\r\n/g, "\n")
        );
      }) ?? false
    );
  }
  private timer?: number;
  private running = false;
  private again = false;
  private schedule() {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.refresh().catch(problem), 300);
  }
  async paradigm(v: MarkdownView) {
    const f = v.file!;
    await v.save();
    const info = meta(await this.v().read(f));
    const stem = f.path.startsWith(stems);
    if (
      !stem &&
      !(
        f.path.startsWith(lex) &&
        (info.partOfSpeech === "verb" || info.词性 === "动词")
      )
    )
      throw Error("请打开动词或动词词干");
    if (stem && !systems.includes(info.形态系统))
      throw Error("请先在词干的「形态系统」填写现在系统等动词系统");
    const file = this.file(relations),
      old = await this.v().read(file),
      b = new Box(this.app, "变位范式 · " + f.basename);
    const sys = b.select("形态系统", stem ? [info.形态系统] : systems),
      opt = b.select("直接指定", []);
    const all = [] as { name: string; system: string }[];
    for (const p of this.files(paradigms))
      all.push({
        name: p.basename,
        system: meta(await this.v().read(p)).形态系统,
      });
    const fill = () => {
      opt.empty();
      opt.createEl("option", {
        text: stem ? "未指定" : "继承同系统词干（无则留空）",
        value: "",
      });
      for (const p of all)
        if (!p.system || p.system === sys.value)
          opt.createEl("option", { text: p.name, value: p.name });
      opt.value =
        rows(old).find(
          (r) =>
            r.from === norm(f.basename) &&
            r.type === "follows_paradigm" &&
            r.system === sys.value,
        )?.to || "";
    };
    sys.onchange = fill;
    fill();
    b.note("直接指定优先。不会填充变位表，也不会将范式中的形式当作已学。");
    b.button("保存范式关系", async () => {
      await new GraphStore(this.app).update(
        old,
        setEdge(old, norm(f.basename), sys.value, opt.value),
      );
    });
    b.open();
  }
  // 重命名由 Obsidian 先更新普通双链；延迟到同一轮汇总前，再按稳定块编号检查遗留旧地址。
  private rebuildPending = false;
  private reportPending = false;
  private async repairSources(report: boolean) {
    const vault = this.v();
    const files = vault.getMarkdownFiles();
    const index = new SourceIndex(files.map((f) => f.path));
    const readings = this.files(texts).map((file) => ({
      file,
      path: file.path,
    }));
    for (const { file, path } of readings)
      index.add(path, await vault.cachedRead(file));
    let changed = 0;
    const skipped: string[] = [];
    for (const file of [...this.files(lex), ...this.files(examples)]) {
      const raw = await vault.cachedRead(file);
      // 旧词条只读。结构化笔记只修复首见属性和隐藏来源，不触碰形态块。
      const structured = skipLegacyProcessing(raw);
      if (file.path.startsWith(lex) && !structured) continue;
      if (structured) {
        if (!raw.includes("<!-- mousa:first ") && !raw.includes("首见例句:"))
          continue;
        try {
          const one = readingIndex([
            { name: file.basename, raw, meta: meta(raw) },
          ]);
          if (!one.entries[0]?.structured) continue;
        } catch {
          skipped.push(file.basename);
          continue;
        }
      }
      const updated = index.repair(raw, file.path.startsWith(examples), false);
      if (updated === raw) continue;
      if (updated === null || this.hasPendingEdits(file, raw)) {
        skipped.push(file.basename);
        continue;
      }
      // 连续改名时放弃过期快照，下一次防抖刷新会读取新路径。
      if (this.readingStopped || readings.some((r) => r.path !== r.file.path))
        return;
      await vault.process(file, (current) => {
        if (current !== raw) {
          skipped.push(file.basename);
          return current;
        }
        changed++;
        return updated;
      });
    }
    if (this.hover && !this.readingStopped) await this.loadReading();
    if (report || changed || skipped.length)
      new Notice(
        `Moûsa · 已修复 ${changed} 篇来源` +
          (skipped.length
            ? `，跳过 ${skipped.length} 篇（来源不唯一、缺失或正在编辑）：${skipped.slice(0, 4).join("、")}`
            : ""),
      );
  }
  async refresh() {
    if (this.running) {
      this.again = true;
      return;
    }
    this.running = true;
    try {
      if (this.rebuildPending) {
        const report = this.reportPending;
        this.rebuildPending = this.reportPending = false;
        await this.repairSources(report);
      }
      const db = await this.relations();
      // 可以继续阅读其余词条，但不能用残缺快照覆盖课文中上一次完整的汇总。
      if (db.index.issues.length)
        throw Error(
          "词典索引不完整，已暂停写入汇总：" + db.index.issues.join("；"),
        );
      for (const f of this.files(texts)) {
        const raw = await this.v().cachedRead(f);
        if (!raw.includes(start)) continue;
        const updated = summarize(f.basename, raw, db);
        if (updated === raw) continue;
        // 编辑器中存在尚未保存的输入时跳过，下一次保存事件会再次触发。禁止用旧快照覆盖用户笔记。
        const dirty = this.hasPendingEdits(f, raw);
        if (!dirty)
          await this.v().process(f, (current) =>
            current === raw ? updated : current,
          );
      }
    } finally {
      this.running = false;
      if (this.again) {
        this.again = false;
        this.schedule();
      }
    }
  }
  async related(v: MarkdownView) {
    return this.relatedAt(this.context(v));
  }
  private async relatedAt({ row, raw, f, a, z }: TaskContext) {
    const ranges =
      a === z
        ? row
          ? [{ id: row.id, from: 0, to: Infinity }]
          : []
        : excerpt(raw, a, z);
    if (!ranges.length) throw Error("请将光标放回原句或选择正文片段");
    const matches = (await this.relations()).find(f.basename, ranges);
    if (!matches.length) {
      new Notice("没有覆盖此处的例句");
      return;
    }
    if (matches.length === 1)
      return this.openFile(this.file(examples + matches[0].name + ".md"));
    const b = new Box(this.app, "关联例句 · " + matches.length);
    for (const m of matches)
      b.button(m.name, () =>
        this.openFile(this.file(examples + m.name + ".md")),
      );
    b.open();
  }
  async onload() {
    registerMorphology(this, lex, (file, raw) =>
      this.hasPendingEdits(file, raw),
    );
    this.readingStopped = false;
    // 设置完全由 Style Settings 保存。预览复用课文的样式，不写入词条或插件数据。
    this.addCommand({
      id: "preview-markers",
      name: "预览词性荧光笔",
      callback: () => {
        const box = new Box(this.app, "词性荧光笔");
        box.note(
          "在 Style Settings → Moûsa · 词性荧光笔 中调整。下方模拟本课生词，悬停可查看加深效果。",
        );
        const grid = box.contentEl.createEl("div");
        grid.addClass("mousa-marker-grid");
        for (const [label, { id, sample }] of Object.entries(markers)) {
          const row = grid.createEl("div", { text: label + "　" });
          const word = row.createEl("span", { text: sample });
          word.classList.add("mousa-form-highlight", "mousa-new");
          word.dataset.mousaPos = id;
        }
        box.open();
      },
    });
    this.hover = new ReaderHover(this);
    this.register(() => window.clearTimeout(this.timer));
    this.register(() => {
      this.readingStopped = true;
      this.hover?.dispose();
      this.removePopover();
      for (const restore of this.readingCleanups) restore();
      this.readingCleanups.clear();
    });
    let repaint: number | undefined;
    this.register(() => window.clearTimeout(repaint));
    const updateGraph = mountRelations(this);
    mountCoverage(this, texts);
    this.addCommand({
      id: "clean-legacy-indexes",
      name: "清理旧版构词索引（先预览数量）",
      callback: () => cleanLegacy(this.app).catch(problem),
    });
    const watch = (f: { path: string }, prev = "") => {
      updateGraph(f.path, prev);
      if (
        [lex, examples, texts].some(
          (d) => f.path.startsWith(d) || prev.startsWith(d),
        )
      ) {
        window.clearTimeout(repaint);
        repaint = window.setTimeout(
          () => this.loadReading().catch(problem),
          160,
        );
      }
      if (
        [texts, lex, grammar, examples].some(
          (d) => f.path.startsWith(d) || prev.startsWith(d),
        )
      )
        this.schedule();
    };
    for (const event of ["modify", "delete", "create"] as const)
      this.registerEvent(this.v().on(event as "modify", (file) => watch(file)));
    this.registerEvent(
      this.v().on("rename", (file, prev) => {
        if ([prev, file.path].some((path) => path.startsWith(texts)))
          this.rebuildPending = true;
        watch(file, prev);
      }),
    );
    // 外部改名有时会被报告为删除后创建，而非 rename。
    this.registerEvent(
      this.v().on("create", (file) => {
        if (file.path.startsWith(texts)) this.rebuildPending = true;
      }),
    );
    // 视图生命周期：索引为所有渲染片段共享，每次变更只重建一次，不为每个段落重复读取词库。
    const bridge = editorBridge({
      db: () => this.readingDB,
      hover: (el, pick, info) => this.enterWord(el, pick, info),
      leave: (el) => this.hover.leave(el),
      selection: (el, pick, rect, info) =>
        this.selectTools(el, pick, rect, info),
      close: this.closeTools,
      jump: (file, source) => {
        this.closeTools();
        void this.app.workspace
          .openLinkText(file, source, "tab")
          .catch(problem);
      },
    });
    this.refreshEditor = bridge.refresh;
    this.registerEditorExtension(bridge.extension);
    const listen = (doc: Document) => {
      this.registerDomEvent(doc, "keydown", (e) => {
        if (e.key === "Escape") this.closeTools();
      });
      this.registerDomEvent(
        doc,
        "mousedown",
        (e) => {
          if (!this._popover?.contains(e.target as globalThis.Node))
            this.closeTools();
        },
        true,
      );
      this.registerDomEvent(
        doc,
        "scroll",
        (e) => {
          if (!this._popover?.contains(e.target as globalThis.Node))
            this.closeTools();
        },
        true,
      );
      this.registerDomEvent(doc, "mouseup", (e) => {
        if (
          e.button !== 0 ||
          this._popover?.contains(e.target as globalThis.Node)
        )
          return;
        const selection = doc.getSelection();
        if (!selection || selection.isCollapsed || selection.rangeCount !== 1)
          return;
        const range = selection.getRangeAt(0),
          pick = selectionFromDOM(range, this.blocks);
        if (!pick) return;
        const rects = Array.from(range.getClientRects()).filter(
          (r) => r.width > 0,
        );
        const rect = rects.at(-1) || range.getBoundingClientRect();
        this.selectTools(doc.body, pick, rect);
      });
    };
    listen(document);
    this.registerEvent(
      this.app.workspace.on("window-open", (_, win) => listen(win.document)),
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", this.closeTools),
    );
    this.registerMarkdownPostProcessor((el, context) => {
      const source = context.sourcePath;
      if (source.startsWith(lex)) return markDual(el);
      if (!source.startsWith(texts) && !source.startsWith(examples)) return;
      const child = new MarkdownRenderChild(el);
      let restore: (() => void) | undefined;
      const part = context.getSectionInfo(el);
      const section =
        part?.text
          .split("\n")
          .slice(part.lineStart, part.lineEnd + 1)
          .join("\n") || "";
      const rows = sentences(section);
      // 某些渲染器只传当前片段的文本，lineStart 却仍是文档行号。
      if (
        !rows.length &&
        part &&
        part.text.split("\n").length <= part.lineEnd - part.lineStart + 2
      )
        rows.push(...sentences(part.text));
      const draw = (db: Relations) => {
        restore?.();
        restore = undefined;
        const paragraphs = el.matches("p")
          ? [el]
          : Array.from(el.querySelectorAll("p"));
        const undo: (() => void)[] = [];
        const pending = [...rows];
        for (const p of paragraphs.length ? paragraphs : [el]) {
          if (p.hasAttribute("data-mousa-block")) continue;
          const i = pending.findIndex(
            (r) => strip(r.line).trimEnd() === p.textContent?.trimEnd(),
          );
          const row =
            i < 0 || source.startsWith(examples)
              ? undefined
              : pending.splice(i, 1)[0];
          if (source.startsWith(texts) && !row) continue;
          undo.push(this.renderReading(p, db.index, source, row, db));
        }
        restore = () => undo.forEach((fn) => fn());
      };
      const cleanup = () => {
        restore?.();
        restore = undefined;
        this.sections.delete(draw);
        this.readingCleanups.delete(cleanup);
      };
      child.onunload = cleanup;
      context.addChild(child);
      this.sections.add(draw);
      this.readingCleanups.add(cleanup);
      if (this.readingDB) draw(this.readingDB);
    });
    this.app.workspace.onLayoutReady(() => {
      this.app.workspace.trigger?.("parse-style-settings");
      if (!this.readingStopped) {
        this.rebuildPending = true;
        void this.loadReading().catch(problem);
        this.schedule();
      }
    });
    this.addCommand({
      id: "rebuild-sources",
      name: "重建课文关联与汇总",
      callback: () => {
        this.rebuildPending = this.reportPending = true;
        this.schedule();
      },
    });
    this.addCommand({
      id: "refresh-lessons",
      name: "刷新阅读笔记汇总",
      callback: () =>
        this.refresh()
          .then(() => new Notice("阅读汇总已检查"))
          .catch(problem),
    });

    const action = (
      id: string,
      name: string,
      fn: (v: MarkdownView) => Promise<any>,
    ) =>
      this.addCommand({
        id,
        name,
        editorCallback: (_, view) => {
          if (view instanceof MarkdownView) fn(view).catch(problem);
        },
      });
    this.addCommand({
      id: "import",
      name: "导入课文（粘贴 / Markdown）",
      callback: () => this.importer(),
    });
    this.addRibbonIcon("book-open", "Moûsa · 导入课文", () => this.importer());
    // 转换是文档操作，而非编辑器选区操作。保留原命令 ID，使旧快捷键在阅读模式也能用。
    this.addCommand({
      id: "convert-reading",
      name: "原地转换为阅读笔记（Moûsa 课文）",
      callback: () => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view?.file)
          return void new Notice("请先打开 01 Reading 内的课文原稿");
        return this.convert(view).catch(problem);
      },
    });
    action("word", "选词：收录词形或消歧", (v) => this.word(v));
    action("edit-form", "选词：修正关联或补充形态", (v) => this.word(v, true));
    action("sentence", "摘录例句：选区或当前整句", (v) => this.extract(v));
    action("related", "查看关联例句（当前句或选区）", (v) => this.related(v));
    action("scan", "重新匹配已填词形", (v) => this.scan(v));
    action("review", "回顾本篇课文", (v) => this.review(v));
    action("paradigm", "选择变位范式", (v) => this.paradigm(v));
    action("status", "设置词典形确认状态", (v) => this.status(v));
    action("lemma", "补全或修正 lemma", (v) => this.lemma(v));

    action("evidence", "为知识点选择例句（可多选）", (v) => this.evidence(v));
  }
  // 直接转换当前编辑器，不创建第二份阅读文件。仅处理纯文本，复杂 Markdown 交由用户先划分正文。
  async convert(v: MarkdownView) {
    const f = v.file;
    if (!f?.path.startsWith(texts))
      throw Error("请先在 01 Reading 内打开原文笔记");
    // 阅读视图中的隐藏编辑器可能仍是上一个标签页的内容，直接读取当前文件。
    const path = f.path,
      preview = v.getMode?.() === "preview";
    const raw = preview ? await this.v().read(f) : v.editor.getValue();
    if (raw.includes(start) || sentences(raw).length)
      throw Error("已有阅读结构或句块，不重复转换");
    if (
      this.v()
        .getMarkdownFiles()
        .some((x) => x !== f && norm(x.basename) === norm(f.basename))
    )
      throw Error("有同名笔记，请先改名以免来源链接歧义");
    const front =
      raw.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0] || "";
    if (!front && raw.startsWith("---")) throw Error("请检查文首属性区");
    const info = meta(raw),
      body = raw.slice(front.length).trim(),
      h = body.match(/^# +([^\n]+)(?:\n|$)/);
    const content = body.slice(h?.[0].length || 0).trim();
    if (!content) throw Error("先粘贴课文正文");
    if (/\[\[|```|~~~|<!--|^#{1,6} |\[.*?\]\(|\^[\w-]+\s*$/m.test(content))
      throw Error(
        "正文已有链接、块标记或其他章节，请使用纯原文笔记，避免丢失标注",
      );
    const b = new Box(this.app, "原地转换 · " + f.basename),
      unit = b.input("单元编号", String(info.单元 || f.basename));
    const area = b.input(
      "分句预览 · 可合并或拆行，每行一个句块",
      cut(content).join("\n"),
      true,
    );
    b.note(
      "确认后更新当前文件，原路径、文首属性和一级标题保留。正文将按预览替换，原稿另存到插件备份目录。",
    );
    b.button("确认原地转换", async () => {
      const lines = area.value
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (!lines.length) throw Error("请保留正文");
      const code = safe(unit.value),
        date = String(info.学习日期 || day()).slice(0, 10);
      const db = await this.relations();
      let result = page(
        code,
        lines.map((s) => s + " ^lx-" + uid()).join("\n\n"),
        date,
      );
      if (h) result = result.replace(/^# .+$/m, () => h[0].trim());
      if (front) {
        let header = field(front, "单元", code);
        if (!info.学习日期) header = field(header, "学习日期", date);
        result = result.replace(/^---\n[\s\S]*?\n---/, () => header);
      }
      result = summarize(f.basename, result, db);
      // 备份采用 txt，避免被识别为第二篇课文，也不覆盖既有备份。
      const check = () => {
        if (
          v.file !== f ||
          f.path !== path ||
          (v.getMode?.() === "preview") !== preview ||
          (!preview && v.editor.getValue() !== raw)
        )
          throw Error("预览期间原稿或视图已变化，请重新转换");
      };
      check();
      const dir = this.manifest.dir + "/backups",
        adapter = this.v().adapter;
      if (!(await adapter.exists(dir))) await adapter.mkdir(dir);
      await adapter.write(dir + "/" + f.basename + "-" + uid() + ".txt", raw);
      check();
      if (preview) {
        // 在同一读改写事务中核对快照，避免覆盖其他窗口或同步工具刚保存的新内容。
        await this.v().process(f, (current) => {
          check();
          if (current !== raw) throw Error("预览期间原稿已变化，请重新转换");
          return result;
        });
      } else {
        const ed = v.editor;
        ed.replaceRange(result, ed.offsetToPos(0), ed.offsetToPos(raw.length));
        await v.save();
      }
      new Notice(`已原地转换 ${lines.length} 个句块`);
    });
    b.open();
  }
  importer() {
    const b = new Box(this.app, "导入古希腊语课文");
    const unit = b.input("单元编号，如 ATH-1-01A"),
      title = b.input("阅读笔记文件名（默认使用单元编号）");
    const source = b.select("从仓库中的 Markdown 读取", [
      "粘贴文本",
      ...this.v()
        .getMarkdownFiles()
        .map((f) => f.path),
    ]);
    const pick = b.contentEl.createEl("input", {
      attr: { type: "file", accept: ".md,.markdown,.txt" },
    });
    const area = b.input("原文 · 导入生成新副本，原文件不变", "", true);
    pick.onchange = () => {
      pick.files?.[0]
        ?.text()
        .then((s) => (area.value = s))
        .catch(problem);
    };
    source.onchange = () => {
      if (source.selectedIndex)
        this.v()
          .read(this.file(source.value))
          .then((s) => (area.value = s))
          .catch(problem);
    };
    b.note(
      "导入纯正文。粗切后每行一句，可手动合并或拆开；不会给整篇课文创建词条或例句。",
    );
    let preview = "";
    pick.addEventListener("change", () => (preview = ""));
    source.addEventListener("change", () => (preview = ""));
    b.button(
      "粗切预览",
      async () => {
        area.value = cut(area.value).join("\n");
        preview = area.value;
      },
      true,
    );
    b.button("确认导入", async () => {
      const u = safe(unit.value),
        t = safe(title.value || u);
      const lines = preview
        ? area.value
            .split(/\r?\n/)
            .map((x) => x.trim())
            .filter(Boolean)
        : cut(area.value);
      if (!lines.length) throw Error("请先放入课文");
      if (
        this.v()
          .getMarkdownFiles()
          .some((f) => norm(f.basename) === norm(t))
      )
        throw Error("同名课文已存在，不会覆盖");
      const body = lines.map((s) => s + " ^lx-" + uid()).join("\n\n");
      const f = await this.v().create(
        courses + t + ".md",
        summarize(t, page(u, body, day()), await this.relations()),
      );
      await this.openFile(f);
      new Notice(
        `已导入 ${lines.length} 个句块，${lines.flatMap(tokens).length} 个希腊语词次。`,
      );
    });
    b.open();
  }
  async template(kind: string, title: string) {
    return (await this.v().read(this.file("90 Templates/" + kind + "模板.md")))
      .replaceAll("{{title}}", title)
      .replaceAll("{{date}}", day());
  }
  context(v: MarkdownView) {
    const f = v.file!,
      ed = v.editor,
      raw = ed.getValue(),
      rows = sentences(raw);
    if (!f.path.startsWith(texts) || !rows.length)
      throw Error("请在已导入的课文编辑模式中使用");
    const a = ed.posToOffset(ed.getCursor("from")),
      z = ed.posToOffset(ed.getCursor("to")),
      row = rows.find((r) => a >= r.offset && a <= r.offset + r.line.length);
    const check = () => {
      if (v.file !== f || ed.getValue() != raw)
        throw Error("课文已改变，请重新选择");
    };
    return {
      raw,
      ed,
      rows,
      row,
      f,
      a,
      z,
      check,

      unit: `[[${f.basename}]]`,
    };
  }
  async scan(v: MarkdownView) {
    const { rows } = this.context(v),
      idx = await this.index();
    const count = rows.reduce(
      (n, r) =>
        n + tokens(r.line).filter((w) => idx.resolveWord(w, r.id)).length,
      0,
    );
    new Notice(`匹配到 ${count} 个词次，未写入正文。`);
  }
  async word(v: MarkdownView, edit = false) {
    return this.wordAt(this.context(v), edit);
  }
  private async wordAt({ row, f, a, z, check }: TaskContext, edit = false) {
    if (!row) throw Error("请在句内选词");
    const words = tokens(row.line);
    const ws = words.filter((w) =>
      z > a
        ? w.end > a - row.offset && w.start < z - row.offset
        : w.start <= a - row.offset && w.end >= a - row.offset,
    );
    if (ws.length !== 1) throw Error("请只选一个词，或把光标放在词内");
    const w = ws[0],
      idx = await this.index(),
      hits = idx.matches(w, row.id),
      candidates = idx.candidates(w.form);
    const resolved = idx.resolveWord(w, row.id);
    const current = sourceTarget(w.target) || resolved?.entry.name || "";
    const exact = [...new Set(hits.map((h) => h.entry.name))];
    const known = analyses(hits.map((h) => h.label));
    // 已知单解不打断阅读；明确执行修正命令，才展示编辑入口。
    if (
      !edit &&
      exact.length === 1 &&
      current === exact[0] &&
      !resolved?.entry.structured &&
      known.length === 1
    ) {
      new Notice(
        `${w.form} → ${current} · ${known[0]}。如需更改，请使用「选词：修正关联或补充形态」。`,
      );
      return;
    }
    const b = new Box(this.app, `${w.form} · 第 ${w.ordinal} 词`);
    b.contentEl.addClass("mousa-word-card");
    // 用本次词序对应的源码区间标出上下文；重复词不能用字符串查找第一个匹配。
    const contextLine = b.note(strip(row.line.slice(0, w.start)));
    contextLine.createEl("mark", { text: w.form });
    contextLine.appendText(strip(row.line.slice(w.end)));
    contextLine.addClass("mousa-context");
    const search = b.input("检索词条");
    search.setAttribute("type", "search");
    search.placeholder = "输入词典形、已录入词形或拉丁转写";
    const names = [
      "新建词条",
      ...new Set([
        ...exact,
        ...candidates,
        ...this.files(lex).map((f) => f.basename),
      ]),
    ];
    const existing = b.select("关联词条", names);
    existing.addClass("mousa-entry-list");
    const keys = new Map(
      idx.entries.map((e) => [
        e.name,
        [e.name, e.structured?.lexeme.lemma || e.name, ...e.forms.keys()].map(
          searchKey,
        ),
      ]),
    );
    if (current) existing.value = current;
    if (!current && exact.length > 1) {
      // 未消歧时不要默认提交任何候选，连新建也需要用户亲自选中。
      existing.selectedIndex = -1;
    }
    // 书写默认值只转钝音，不使用会折叠大小写、词尾 sigma 的检索键。原文定位始终使用 w.form。
    const initialForm = w.form
      .normalize("NFD")
      .replace(/\u0300/g, "\u0301")
      .normalize("NFC");
    const info = b.note("");
    b.contentEl.addClass("mousa-structured-card");
    const editorContext = { ...greekContext(), spellings: greekSpellings };
    const lessonPath = f.path;
    // 只在确认时取最新词典构建待写入文本；期间切换候选、课文改名或目标变化都会使旧操作失效。
    let revision = 0;
    const change = () => {
      const version = ++revision;
      while (info.nextSibling) info.nextSibling.remove();
      info.textContent = "";
      const name = existing.value;
      if (!name) {
        info.textContent = "请选择已有词条，或新建词条。";
        return;
      }
      const create = existing.selectedIndex === 0;
      const entry = idx.entries.find((e) => e.name === name),
        data = entry?.structured;
      const target = create
        ? undefined
        : this.files(lex).find((file) => file.basename === name);
      const commit = async (action: Parameters<typeof lessonEntry>[0]) => {
        const docs = await this.documents(lex),
          now = readingIndex(docs);
        if (now.issues.length) throw Error(now.issues.join("；"));
        if (
          now.entries.some(
            (e) =>
              (create || e.name !== name) &&
              e.occurrences.some(sameOccurrence(row.id, w)),
          )
        )
          throw Error("请先取消其他词条的人工关联");
        const updated = lessonEntry(action, w, row.id, f.basename, docs);
        await check();
        if (
          f.path !== lessonPath ||
          this.v().getAbstractFileByPath(lessonPath) !== f ||
          version !== revision ||
          existing.value !== name
        )
          throw Error("课文或所选词条已变化，请重试");
        if (create) {
          const path = lex + updated.name + ".md";
          if (
            this.v().getAbstractFileByPath(path) ||
            this.files(lex).some(
              (file) => key(file.basename) === key(updated.name),
            )
          )
            throw Error("已有同名词条，请选择关联");
          await this.v().create(path, updated.raw);
        } else {
          if (
            !target ||
            !data ||
            updated.name !== name ||
            target.basename !== name ||
            this.v().getAbstractFileByPath(target.path) !== target ||
            this.hasPendingEdits(target, data.raw)
          )
            throw Error("词条已变化，请重新选择");
          await this.v().process(target, (current) => {
            if (current !== data.raw) throw Error("词条已更新，请重试");
            return updated.raw;
          });
        }
        new Notice("已关联 " + updated.name);
      };
      if (create) {
        const status = b.select("词典形确认状态", [...states]);
        status.value = "已确认";
        mountMorphologyEditor(
          b,
          editorContext,
          {
            kind: "create",
            save: (entry, draft) =>
              commit({
                kind: "create",
                entry,
                draft,
                status: status.value,
                day: day(),
              }),
          },
          initialForm,
        );
        return;
      }
      if (!data || !entry) {
        info.textContent = "旧格式只读或词条无法解析，请检查并迁移后再编辑。";
        return;
      }
      info.textContent = [entry.pos, data.gender, data.declension]
        .filter(Boolean)
        .join(" · ");
      const matches = hits.filter((h) => h.entry === entry);
      const panel = b.contentEl.createEl("fieldset");
      panel.addClass("mousa-fields");
      const choice = bindingFields(
        panel,
        data,
        matches,
        entry.occurrences.find(sameOccurrence(row.id, w)),
      );
      const appendForm = () =>
        mountMorphologyEditor(
          b,
          editorContext,
          {
            kind: "append",
            spaces: data.lexeme.morphology,
            save: (draft) =>
              commit({ kind: "existing", name, data, draft, sense: choice() }),
          },
          initialForm,
        );
      if (!matches.length) {
        appendForm();
        return;
      }
      const actions = b.contentEl.createEl("div");
      actions.addClass("mousa-card-actions");
      // 同形补录与已有格位消歧是互斥动作。保留义项草稿，但不要同时显示两个「分析」控件。
      if (data.lexeme.morphology.some((s) => !isOpenList(s)))
        actions.append(
          b.button(
            "补充同形格位",
            async () => {
              actions.remove();
              panel.querySelector("select")!.parentElement!.hidden = true;
              appendForm();
            },
            true,
          ),
        );
      actions.append(
        b.button("保存本次关联", async () =>
          commit({ kind: "existing", name, data, sense: choice() }),
        ),
      );
    };
    // 动态缩小原下拉框的候选范围。检索本身不指定词条，避免同形多解时误存第一项。
    search.oninput = () => {
      const query = searchKey(search.value),
        prior = existing.value;
      existing.empty();
      for (const name of names)
        if (
          !query ||
          name === names[0] ||
          (keys.get(name) || [searchKey(name)]).some((k) => k.includes(query))
        )
          existing.createEl("option", { text: name, value: name });
      existing.size = query
        ? Math.min(6, Math.max(2, existing.options.length))
        : 1;
      if (query) existing.selectedIndex = -1;
      else existing.value = prior || names[0];
      change();
      if (query && existing.options.length === 1)
        info.textContent = "未找到匹配的词条，可以新建。";
    };
    search.onkeydown = (e) => {
      if (
        !e.isComposing &&
        e.key === "Enter" &&
        existing.options.length === 2 &&
        search.value.trim()
      ) {
        e.preventDefault();
        existing.selectedIndex = 1;
        change();
      }
    };
    existing.onchange = change;
    change();
    b.open();
  }
  async extract(v: MarkdownView) {
    return this.extractAt(this.context(v));
  }
  private async extractAt({ row, f, a, z, raw, unit, check }: TaskContext) {
    const parts = excerpt(
      raw,
      a === z && row ? row.offset : a,
      a === z && row ? row.offset + row.line.length : z,
    );
    if (!parts.length) throw Error("请选取正文片段，或将光标放在目标句内");
    const b = new Box(this.app, "摘录例句 · " + parts.length + " 个句块"),
      name = b.input("例句名", f.basename + "-" + uid().slice(0, 6));
    b.note(parts.map((p) => p.text).join("\n"));
    b.button("保存例句", async () => {
      await check();
      const t = safe(name.value);
      let data = await this.template("例句", t);
      data = field(data, "来源单元", unit);
      // 原文位置保存每个块的双向链接和可见文字范围；快照不会因后续改写课文而变动。
      const origins = parts
        .map(
          (p) =>
            `- [[${f.basename}#^${p.id}|回到原句]] · 字符 ${p.from + 1}–${p.to}`,
        )
        .join("\n");
      data = data.replace(
        "## 原句",
        "## 原文位置\n\n" +
          origins +
          "\n\n## 原句\n\n" +
          parts.map((p) => p.text).join("\n\n"),
      );
      await this.v().create(examples + t + ".md", data);
      new Notice("已摘录 " + t + "，可继续阅读。");
    });
    b.open();
  }
  private requireStructured(f: TFile, raw: string) {
    const doc = readingIndex([{ name: f.basename, raw, meta: meta(raw) }]);
    if (!doc.entries[0]?.structured)
      throw Error(doc.issues.join("；") || "旧格式词条只读，请先迁移");
  }
  async status(v: MarkdownView) {
    const f = v.file;
    if (!f?.path.startsWith(lex)) throw Error("请在词条中执行");
    await v.save();
    const raw = await this.v().read(f),
      info = meta(raw);
    this.requireStructured(f, raw);
    const b = new Box(this.app, "词典形确认状态 · " + f.basename),
      choice = b.select("词典形确认状态", [...states]);
    choice.value = info.状态 === states[1] ? states[1] : states[0];
    b.button("保存状态", async () => {
      if (
        choice.value === states[1] &&
        (!info.lemma || !simple.test(info.lemma))
      )
        throw Error("请先用「补全或修正 lemma」填写希腊语词头");
      await this.v().process(f, (text) => {
        if (text !== raw) throw Error("词条已修改，请重新选择");
        return field(text, "状态", choice.value);
      });
    });
    b.open();
  }
  async lemma(v: MarkdownView) {
    const f = v.file!;
    if (!f.path.startsWith(lex)) throw Error("请打开需要补正的词条");
    await v.save();
    const raw = await this.v().read(f);
    this.requireStructured(f, raw);
    const old = f.basename,
      b = new Box(this.app, "补正 lemma · " + old),
      inbox = b.input("新词头", meta(raw).lemma || ""),
      choice = b.select("词典形确认状态", [...states]);
    choice.value = states[1];
    b.note("保留原文显示、学习日期和来源。重名时停止，不合并覆盖。");
    b.button("确认补正", async () => {
      const name = safe(inbox.value);
      if (!simple.test(name)) throw Error("请填一个希腊语词头");
      const dest = lex + name + ".md";
      if (f.path !== dest && this.v().getAbstractFileByPath(dest))
        throw Error("已有同名词条，请先核对");
      if ((await this.v().read(f)) !== raw) throw Error("词条已发生变化");
      if (
        this.v()
          .getMarkdownFiles()
          .some(
            (other) =>
              other !== f &&
              [norm(old), norm(name)].includes(norm(other.basename)),
          )
      )
        throw Error("存在同名文件，先消除歧义再补正。");
      const prev = f.path;
      if (dest !== prev) await this.app.fileManager.renameFile(f, dest);
      await this.v().process(f, (s) => {
        // 补正只修改词典属性和标题；不推断格位，不制造新的学习事件。
        if (s !== raw) throw Error("词条已变化，请重新打开");
        const updated = field(field(s, "lemma", name), "状态", choice.value);
        return updated.replace(/^# ([^\r\n]+)$/m, (line, title) =>
          title === old ? "# " + name : line,
        );
      });
      // 如果用户关闭了自动更新链接，只修复本仓库中仍指向旧词头的明确维基链接，保留原词形和义项锚点。
      if (dest !== prev)
        for (const note of this.v()
          .getMarkdownFiles()
          .filter((n) => !n.path.startsWith("90 Templates/"))) {
          const patch = (s: string) =>
            s.replace(
              /```[^]*?```|`[^`\n]*`|\[\[([^\]#|\n]+)(?=[#|\]])/g,
              (whole, k) =>
                k === old
                  ? "[[" + name
                  : k === prev.slice(0, -3)
                    ? "[[" + dest.slice(0, -3)
                    : whole,
            );
          const src = await this.v().read(note);
          if (note.path.startsWith(lex) && !skipLegacyProcessing(src)) continue;
          if (patch(src) !== src) await this.v().process(note, patch);
        }
      new Notice("已更新词头，原文显示形式保留。");
    });
    b.open();
  }
  async evidence(v: MarkdownView) {
    const file = v.file!;
    if (!file.path.startsWith(grammar))
      throw Error("请在 04 Grammar 的知识点笔记中执行");
    const b = new Box(this.app, "关联例句 · " + file.basename),
      raw = v.editor.getValue();
    const section = /<!-- lexis:evidence -->[\s\S]*?<!-- \/lexis:evidence -->/,
      prev = raw.match(section)?.[0] || "";
    const choices = this.files(examples).map((f) => {
      const label = b.contentEl.createEl("label");
      const c = label.createEl("input", { attr: { type: "checkbox" } });
      c.checked = prev.includes("[[" + f.basename + "]]");
      label.appendText(f.basename);
      return { c, f };
    });
    if (!choices.length) b.note("还没有保存例句。可先回到课文摘录。");
    b.button("保存选择", async () => {
      if (v.editor.getValue() !== raw) throw Error("笔记已改变");
      const refs = choices
        .filter((x) => x.c.checked)
        .map((x) => "- [[" + x.f.basename + "]]");
      const block = refs.length
        ? "<!-- lexis:evidence -->\n\n### 关联例句\n\n" +
          refs.join("\n") +
          "\n\n<!-- /lexis:evidence -->"
        : "";
      v.editor.setValue(
        prev
          ? raw.replace(section, () => block)
          : block
            ? append(raw, block)
            : raw,
      );
    });
    b.open();
  }
  async review(v: MarkdownView) {
    const { rows, f, ed, check } = this.context(v),
      idx = await this.index(),
      b = new Box(this.app, "回顾 · " + f.basename);
    const all = rows.flatMap((r) =>
        tokens(r.line).map((w) => ({
          w: {
            ...w,
            target: w.target || idx.resolveWord(w, r.id)?.entry.name || "",
          },
          r,
        })),
      ),
      unknown = all.filter((x) => !x.w.target);
    b.note(
      `${rows.length} 个句块 · ${all.length} 词次 · ${unknown.length} 未连接（含需消歧）`,
    );
    const jump = (file: TFile) =>
      b.button(file.basename, () => this.openFile(file));
    b.note("本篇创建的词条（含待补）");
    for (const file of this.files(lex)) {
      const data = meta(await this.v().cachedRead(file));
      if (sourceTarget(data.首见例句) === key(f.basename)) jump(file);
    }
    b.note("已摘录的例句");
    // 回顾与反向查询使用相同的来源索引，兼容同名笔记导致的完整路径链接。
    const origins = (await this.relations()).origins.get(key(f.basename)) || [];
    const linked = new Set(origins.map(({ doc }) => doc.name));
    for (const file of this.files(examples))
      if (linked.has(file.basename)) jump(file);
    b.note("已连接词条");
    for (const target of new Set(
      all.map((x) => x.w.target.split("#")[0]).filter(Boolean),
    )) {
      const entry = this.files(lex).find((x) => x.basename === target);
      if (entry) jump(entry);
    }
    b.note("未连接词次 · 点击定位并处理");
    for (const { w, r } of unknown) {
      const hits = idx.matches(w, r.id);
      b.button(
        `${rows.indexOf(r) + 1}.${w.ordinal} ${w.form} · ${hits.length > 1 ? "消歧" : hits.length ? "待匹配" : idx.candidates(w.form).length ? "有候选" : "未识别"}`,
        async () => {
          check();
          ed.setSelection(
            ed.offsetToPos(r.offset + w.start),
            ed.offsetToPos(r.offset + w.end),
          );
          ed.scrollIntoView(
            { from: ed.getCursor("from"), to: ed.getCursor("to") },
            true,
          );
          await this.word(v);
        },
      );
    }
    b.open();
  }
}
