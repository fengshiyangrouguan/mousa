import { mountCoverage } from "./ui/reading/coverage";
import { patterns } from "./languages/ancient-greek/pattern-parser";
import { GraphStore } from "./adapters/obsidian/relation-graph";
import { mountRelations, cleanLegacy } from "./ui/relations/relation-bar";
import { parentPicker, type Parent } from "./ui/relations/parent-picker";
import { sourceLine } from "./adapters/markdown/origins";
import {
  hasNominalFields,
  gridDraft,
  cardFields,
  morphologyGrid,
  senses,
} from "./ui/lexicon/word-card";
import { usage, supplement, searchKey } from "./adapters/markdown/supplements";
import { records, sameOccurrence, type WordRecord } from "./adapters/markdown/word-records";
import { collectOnly, markDual } from "./ui/lexicon/form-table";
import { projection, renderBlock } from "./ui/reading/reading-renderer";
import { SourceIndex } from "./application/source-index";
import { editorBridge } from "./adapters/obsidian/editor-bridge";
import {
  colors,
  markers,
  locate,
  selectedWord,
  selectionFromDOM,
  type Row,
  type PickRange,
} from "./ui/reading/interaction";
import { positionBrowserSelectionPill } from "./ui/reading/selection-position";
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
  addEvent: (event: string) => void | Promise<void>;
};
import { ReaderHover } from "./ui/reading/reader-hover";
import {
  overlayDocumentFor,
  readerRectInDocument,
} from "./ui/reading/reader-frame-geometry";
import {
  stems,
  paradigms,
  relations,
  systems,
  setEdge,
  rows,
  features,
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
  App,
  Plugin,
  Modal,
  Notice,
  TFile,
  MarkdownRenderChild,
  MarkdownView,
  Editor,
  parseYaml,
  normalizePath,
} from "obsidian";
import {
  Index,
  parseEntry,
  cut,
  tokens,
  sentences,
  excerpt,
  simple,
  norm,
  formKey,
  strip,
  Entry,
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
  parseYaml(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};
const safe = (s: string) => {
  s = norm(s);
  if (!s || /[\\/:*?"<>|#^[\]\r\n]/.test(s) || s.endsWith("."))
    throw Error("请使用不含路径、换行和特殊符号的名称");
  return s;
};
// 状态仅表示词头核对进度，不代表记忆熟练度。旧版占位和未填写状态按待确认显示。
const states = ["待确认", "已确认"] as const;
const q = JSON.stringify;
function field(raw: string, key: string, value: string) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw Error("笔记缺少 YAML 属性");
  const row = key + ": " + (value ? q(value) : ""),
    re = new RegExp("^" + key + ":.*$", "m");
  return (
    (re.test(m[0])
      ? m[0].replace(re, () => row)
      : m[0].replace(/\n---$/, "\n" + row + "\n---")) + raw.slice(m[0].length)
  );
}
// 只使用 Obsidian 自带对话框；不启动后台服务，不接触其他仓库。
class Box extends Modal {
  busy = false;
  constructor(app: App, title: string) {
    super(app);
    this.setTitle(title);
    this.contentEl.addClass("lexis-box");
  }
  note(text: string) {
    return this.contentEl.createEl("p", { text });
  }
  input(label: string, value = "", multi = false) {
    const l = this.contentEl.createEl("label", { text: label });
    const e = multi ? l.createEl("textarea") : l.createEl("input");
    e.value = value;
    return e;
  }
  select(label: string, items: string[]) {
    const s = this.contentEl
      .createEl("label", { text: label })
      .createEl("select");
    for (const text of items) s.createEl("option", { text, value: text });
    return s;
  }
  button(label: string, fn: () => Promise<any>, stay = false) {
    const b = this.contentEl.createEl("button", {
      text: label,
      cls: stay ? "" : "mod-cta",
    });
    b.onclick = async () => {
      if (this.busy) return;
      this.busy = true;
      try {
        await fn();
        if (!stay) this.close();
      } catch (e) {
        problem(e);
      } finally {
        this.busy = false;
      }
    };
    return b;
  }
}
function problem(e: unknown) {
  new Notice("Moûsa · " + (e instanceof Error ? e.message : String(e)), 8000);
}
// 定位记录只属于词条，不将词条链接插入课文。手工纠正同一词次时原位替换。
function remember(
  raw: string,
  id: string,
  n: number,
  form: string,
  label: string,
  sense = "",
) {
  const prefix =
    "<!-- mousa:word " + JSON.stringify([id, n]).slice(0, -1) + ",";
  const line =
    "<!-- mousa:word " +
    JSON.stringify([id, n, form, label, ...(sense ? [sense] : [])]) +
    " -->";
  if (!raw.includes(prefix)) return append(raw, line);
  return raw
    .split("\n")
    .map((x) => (x.startsWith(prefix) ? line : x))
    .join("\n");
}
function verbTable(title: string, imperative = false) {
  return (
    `\n\n### ${title}\n\n| 人称 | 单数 | 复数 |\n|---|---|---|\n` +
    ["第一", "第二", "第三"]
      .slice(imperative ? 1 : 0)
      .map((v) => `| ${v}人称 |  |  |`)
      .join("\n") +
    "\n"
  );
}
// 仅写入选定词形格位；已填的另一种形式不得静默覆盖。不变词可直接仅收录，无需指定格位。
// 在同一份快照上一次写入所有格位，最后才整理补充词形，避免删行导致后续格位偏移。
function record(raw: string, form: string, slots: string[]) {
  const lines = raw.split(/\r?\n/);
  for (const slot of slots) {
    const [i, j] = slot.split(":").map(Number),
      cells = lines[i]?.split("|");
    if (!cells || !j || j >= cells.length - 1 || cells[j].trim())
      throw Error("格位已变化，请重新选择");
    cells[j] = " " + form + " ";
    lines[i] = cells.join("|");
  }
  const filled = lines.join(raw.includes("\r\n") ? "\r\n" : "\n");
  // 只在实际收录形式能覆盖旧词形时清理，不能因手工改写而误删另一种写法。
  return supplement(filled, form, null);
}

// 索引中“词头”和“已确认”是识别依据，不是可供消歧的格位。
function analyses(labels: Iterable<string>) {
  return [...new Set(labels)].filter(
    (label) => !["词头", "已确认", collectOnly].includes(label),
  );
}
function append(raw: string, s: string) {
  const i = raw.indexOf("<!-- lex-index:start -->");
  return i < 0
    ? raw.trimEnd() + "\n\n" + s + "\n"
    : raw.slice(0, i).trimEnd() + "\n\n" + s + "\n\n" + raw.slice(i);
}
export default class Mousa extends Plugin {
  // 阅读模式中只添加临时 DOM 装饰，不写回课文 Markdown。
  _popover: HTMLElement | null = null;
  private hover!: ReaderHover;

  private cardVersion = 0;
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
  private cardAnchor?: HTMLElement;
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
    // 只有用户明确收录新词形才写已有的学习事件。悬浮、选区和例句摘录绝不改课文。
    const addEvent = async (event: string) => {
      if (ed) return this.insertEvent(ed, event);
      await this.v().process(f, (now) => {
        if (now !== raw) throw Error("课文已变化，未追加学习记录");
        const at = now.indexOf(start);
        return at < 0 || now.includes(event)
          ? now
          : now.slice(0, at) + event + "\n" + now.slice(at);
      });
    };
    return { ...located, raw, f, unit: `[[${f.basename}]]`, check, addEvent };
  }
  private insertEvent(ed: Editor, event: string) {
    const now = ed.getValue(),
      at = now.indexOf(start);
    if (at >= 0 && !now.includes(event))
      ed.replaceRange(event + "\n", ed.offsetToPos(at), ed.offsetToPos(at));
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
      rec: WordRecord,
      replacement = "",
    ) => {
      await ctx.check();
      const ed = file === ctx.f ? intent.editor?.editor : undefined;
      if (ed) {
        // 使用编辑器事务，支持撤销；不把尚未保存的编辑覆盖回磁盘。
        ed.replaceRange(
          replacement,
          ed.offsetToPos(rec.from),
          ed.offsetToPos(rec.to),
        );
      } else {
        const dirty = this.hasPendingEdits(file, snapshot);
        if (dirty || this.v().getAbstractFileByPath(file.path) !== file)
          throw Error("笔记已变更，请保存后重新选择");
        await this.v().process(file, (now) => {
          if (now !== snapshot) throw Error("笔记已变更，请重新选择");
          return now.slice(0, rec.from) + replacement + now.slice(rec.to);
        });
      }
    };
    const remove = (
      title: string,
      detail: string,
      file: TFile,
      snapshot: string,
      rec: WordRecord,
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
      const file = this.file(lex + entry.name + ".md");
      const raw = await this.v().read(file);
      for (const rec of records(raw, "mousa:word").filter(match)) {
        b.note(
          `${entry.name} · ${rec.label || "仅指定词条"}${rec.sense ? " · 义项 " + rec.sense : ""}`,
        );
        remove(
          "取消本次人工关联",
          `移除对 ${entry.name} 的本次指定，恢复自动匹配。不会删除学习记录，仍可能高亮。`,
          file,
          raw,
          rec,
        );
      }
    }
    b.button("修改分析或补充形态", async () => {
      await ctx.check();
      await this.wordAt(ctx, true);
    });
    b.contentEl.createEl("h4", { text: "本次学习记录" });
    if (!events.length)
      b.note("这次出现没有学习记录。其他位置的记录不会在这里显示。");
    // 修改学习历史与修改当前消歧分开进行。只允许选择此词条已收录的分析，不创建虚假格位。
    const labels = analyses(
      index
        .matches(w, id)
        .filter((h) => h.entry.name === current)
        .map((h) => h.label),
    );
    for (const rec of events) {
      const options = [...new Set([rec.label, collectOnly, ...labels])];
      if (options.length > 1) {
        const select = b.select("本课汇总中的分析", options);
        const save = b.button("修改这条学习记录", async () => {
          const ending =
            ctx.raw.slice(rec.from, rec.to).match(/\r?\n$/)?.[0] || "";
          const line =
            "<!-- lexis:form " +
            JSON.stringify([rec.id, rec.ordinal, rec.form, select.value]) +
            " -->" +
            ending;
          await patch(ctx.f, ctx.raw, rec, line);
          new Notice("已修改学习记录，不影响本次人工分析");
        });
        save.disabled = true;
        select.onchange = () => {
          save.disabled = select.value === rec.label;
        };
      } else b.note(rec.label);
      remove(
        "删除这条学习记录",
        "只删除此处的学习事件，不取消人工关联。其他出现位置仍可能产生汇总行。",
        ctx.f,
        ctx.raw,
        rec,
      );
    }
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
    this.removePopover();
    const version = this.cardVersion,
      intent = selection || this.intents.get(target);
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
    const hostDoc = overlayDocumentFor(target),
      hostWin = hostDoc.defaultView || window;
    const card = hostDoc.createElement("div");
    card.className = "mousa-hover-card";
    card.dataset.mousaKey = target.dataset.mousaKey || "";
    const actions = hostDoc.createElement("div");
    actions.className = "mousa-tools";
    actions.setAttribute("role", "toolbar");
    actions.setAttribute("aria-label", sentence ? "例句操作" : "词汇操作");
    const button = (label: string, fn: () => Promise<unknown>) => {
      const button = hostDoc.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("mousedown", (ev) => ev.preventDefault());
      button.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.closeTools();
        void fn().catch(problem);
      });
      actions.append(button);
    };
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
    if (intent) {
      if (sentence) {
        button("摘录例句", () => this.runTool(intent, "extract"));
        button("查看关联例句", () => this.runTool(intent, "related"));
      } else if (file instanceof TFile) {
        button("打开词条", () => openEntry(file));
        const labels = analyses(
          matches
            .filter((h) => h.entry.name === file.basename)
            .map((h) => h.label),
        );
        button(labels.length > 1 ? "词形消歧与义项" : "编辑词条", () =>
          this.runTool(intent, "edit"),
        );
      } else {
        const names = [...new Set(matches.map((h) => h.entry.name))];
        const ambiguous = names.length > 1;
        if (ambiguous) {
          const hint = hostDoc.createElement("div");
          hint.className = "mousa-hover-meta";
          hint.textContent = "候选：" + names.join(" / ") + " · 或新建词条";
          card.append(hint);
        }
        button(ambiguous ? "选择词条" : "新建或关联词条", () =>
          this.runTool(intent, "word"),
        );
      }
      // 未识别的新词只有创建入口；有明确目标的词或已有冲突定位的词才能管理关联。
      if (
        !sentence &&
        activeWord &&
        (file instanceof TFile ||
          this.readingDB?.index.entries.some((e) =>
            e.occurrences.some(
              sameOccurrence(intent.pick.first.id, activeWord),
            ),
          ))
      )
        button("管理关联", () => this.manageWord(intent));
      card.append(actions);
    }
    if (file instanceof TFile) {
      const raw = await this.v().cachedRead(file),
        data = meta(raw);
      const entry = { name: file.basename, raw, meta: data };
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
      const selectedSense = list.find((s) => s.id === (bound || "01"));
      const zh = selectedSense
          ? selectedSense.zh
          : list.length
            ? ""
            : meaning(entry),
        en = selectedSense
          ? selectedSense.en
          : list.length
            ? ""
            : meaning(entry, true);
      const line = (text: string, cls: string) => {
        const el = hostDoc.createElement("div");
        el.className = cls;
        el.textContent = text;
        card.append(el);
      };
      line(
        form && form !== lemma ? `${form} → ${lemma}` : lemma,
        "mousa-hover-form",
      );
      const edgeFile = this.v().getAbstractFileByPath(relations);
      const parentNames =
        edgeFile instanceof TFile
          ? parents(await this.v().cachedRead(edgeFile), file.basename).map(
              (e) => e.to,
            )
          : [];
      const info = [
        data.词性,
        ...(hasNominalFields(data.词性) ? [data.性, data.变格法] : []),
        ...new Set(parentNames),
        selectedSense ? `义项 ${selectedSense.id}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      if (info) line(info, "mousa-hover-meta");
      if (zh || !en) line(zh || "（尚未填写释义）", "mousa-hover-gloss");
      if (en) line(en, "mousa-hover-meta");
      const explanation = usage(raw, form || "");
      if (explanation) line("使用说明：" + explanation, "mousa-hover-meta");
      const evidence = matches.filter((h) => h.entry.name === file.basename);
      const labels = analyses(
        evidence.length
          ? evidence.map((h) => h.label)
          : parseEntry(file.basename, raw, data)
              ?.forms.get(formKey(form || ""))
              ?.keys() || [],
      );
      const chosen = selection ? hit?.label : target.dataset.mousaAnalysis;
      const shown = chosen && labels.includes(chosen) ? [chosen] : labels;
      if (shown.length)
        line(
          (shown.length > 1 ? "候选：" : "") + shown.join(" / "),
          "mousa-hover-analysis",
        );
      // 仅在证据一致时解释规则，避免把可能的后附行为说成已确定的语法分析。
      const relevant = evidence.filter(
        (h) =>
          !h.candidateOnly &&
          (!chosen || !labels.includes(chosen) || h.label === chosen),
      );
      const paths = relevant.flatMap((h) => h.variants);
      if (paths.length && paths.every((v) => v.enclitic))
        line(
          "后附词 · Enclitic" +
            (paths.every((v) => v.steps.includes("后附失重音"))
              ? " · 失重音"
              : ""),
          "mousa-hover-meta",
        );
      if (relevant.length && relevant.every((h) => h.host))
        line("附加锐音 · 后接 " + relevant[0].host, "mousa-hover-meta");
      card.classList.add("has-entry");
      if (!intent) card.addEventListener("click", () => void openEntry(file));
    }
    if (
      !target.isConnected ||
      version !== this.cardVersion ||
      this.readingStopped
    )
      return;
    this._popover = card;
    if (!selection) {
      this.cardAnchor = target;
      target.classList.add("mousa-active");
    }
    hostDoc.body.append(card);
    card.addEventListener("mouseenter", () => this.hover.keepOpen());
    card.addEventListener("mouseleave", () => this.hover.scheduleHide());
    const rect = readerRectInDocument(
      anchor || target.getBoundingClientRect(),
      target.ownerDocument,
      hostDoc,
    );
    const pos = positionBrowserSelectionPill(
      rect,
      card.getBoundingClientRect(),
      { width: hostWin.innerWidth, height: hostWin.innerHeight },
      { x: 0, y: 0 },
    );
    card.style.left = `${pos.left}px`;
    card.style.top = `${pos.top}px`;
  }
  removePopover() {
    this.cardVersion++;
    this.cardAnchor?.classList.remove("mousa-active");
    this.cardAnchor = undefined;
    this._popover?.remove();
    this._popover = null;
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
    const entries: Entry[] = [];
    for (const f of this.files(lex)) {
      const raw = await this.v().cachedRead(f),
        e = parseEntry(f.basename, raw, meta(raw));
      if (e) entries.push(e);
    }
    return new Index(entries);
  }
  async openFile(f: TFile) {
    await this.app.workspace.getLeaf("tab").openFile(f);
  }
  // 所有查询和汇总共用按需构建的关系索引。只访问学习目录，不读取日记或其他仓库。
  async relations() {
    const docs = async (dir: string) =>
      Promise.all(
        this.files(dir).map(async (f) => {
          const raw = await this.v().cachedRead(f);
          return { name: f.basename, raw, meta: meta(raw) };
        }),
      );
    return new Relations(
      await docs(examples),
      await docs(lex),
      await docs(grammar),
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
    if (!stem && !(f.path.startsWith(lex) && info.词性 === "动词"))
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
      const updated = index.repair(raw, file.path.startsWith(examples));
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
    action("table", "追加动词变位空表", (v) => this.table(v));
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
    const front = raw.match(/^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0] || "";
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
      addEvent: (event: string) => this.insertEvent(ed, event),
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
  private async wordAt(
    { row, f, a, z, check, unit, addEvent, raw }: TaskContext,
    edit = false,
  ) {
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
        [e.name, ...e.forms.keys()].map(searchKey),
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
    const lemma = b.input("词典形 lemma", initialForm),
      status = b.select("词典形确认状态", [...states]),
      pos = b.select("词性", Object.keys(colors));
    const info = b.note("");
    const fields = cardFields(b.contentEl, w.form);
    const parentPanel = b.contentEl.createEl("fieldset");
    parentPanel.addClass("mousa-parents");
    const edgeFile = this.v().getAbstractFileByPath(relations);
    const edgeRaw =
      edgeFile instanceof TFile ? await this.v().read(edgeFile) : "";
    const nodes: Parent[] = this.files(features).map((f) => ({
      name: f.basename,
    }));
    for (const file of this.files(paradigms)) {
      const system = meta(await this.v().cachedRead(file)).形态系统;
      if (system) nodes.push({ name: file.basename, system });
    }
    let changedEdges = (name: string) => edgeRaw;
    const written = b.input("填入形式 · 可修改，原文不变", initialForm);
    written.dataset.field = "填入形式";
    const grid = b.contentEl.createEl("div");
    grid.addClass("mousa-grid");
    const analysis = b.select("此处的形态 · 仅本次出现", []);
    let selectedCells: () => HTMLButtonElement[] = () => [];
    let priorSense = "",
      priorAnalysis = "",
      recognized = false,
      gridSource = "";
    const route = b.note("");
    route.addClass("mousa-route");
    const description = b.input("补充词形 · 使用说明（可选）", "", true);
    description.placeholder = "记录这个词形在什么条件下使用";
    description.addClass("mousa-usage");
    status.value = states[1];
    let dictionary = "";
    // 切换词性或筛选候选时按目标保存草稿，避免说明丢失或串到另一个词条。
    const drafts = new Map<string, string>();
    description.oninput = () => drafts.set(existing.value, description.value);
    let knownLabels: string[] = [];
    const updateDescription = () => {
      const head = existing.selectedIndex > 0 ? dictionary : lemma.value;
      const cells = selectedCells(),
        form = recognized && !cells.length ? w.form : norm(written.value);
      for (const cell of cells) cell.textContent = form || "…";
      const different = formKey(head) !== formKey(form);
      const visible =
        different &&
        !cells.length &&
        (!recognized || usage(original, w.form) !== undefined);
      show(description, visible);
      show(written, !!cells.length || !recognized);
      route.textContent = cells.length
        ? `${form} → ${cells.map((c) => c.title).join("；")}`
        : visible
          ? `${form} → 补充词形`
          : recognized
            ? `${w.form} · 已在词条中，沿用现有形式`
            : `${form} · 与词典形相同，不重复建表`;
      // 多格收录说明这个写法有多种可能，并不表示课文中的同一个词同时采用这些分析。
      const candidates = [
        ...new Set([...knownLabels, ...cells.map((c) => c.title)]),
      ];
      const previous = analysis.value;
      analysis.empty();
      if (candidates.length > 1) {
        analysis.createEl("option", { text: "暂不确定", value: "" });
        for (const label of candidates)
          analysis.createEl("option", { text: label, value: label });
        if (candidates.includes(previous)) analysis.value = previous;
        else if (
          !previous &&
          candidates.includes(priorAnalysis) &&
          !analysis.dataset.manual
        )
          analysis.value = priorAnalysis;
      }
      show(analysis, candidates.length > 1);
    };
    analysis.onchange = () => {
      analysis.dataset.manual = "1";
    };
    written.oninput = updateDescription;
    lemma.oninput = () => {
      if (!lemma.value.trim()) status.value = states[0];
      updateDescription();
    };

    let original = "",
      seq = 0,
      ready = false;
    let mode: "new" | "add" | "choose" | "known" = "new";
    // 隐藏整行而非仅禁用输入框。当前模式决定保存逻辑，不能读到上一次选择的隐藏值。
    const show = (
      control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
      visible: boolean,
    ) => {
      control.parentElement!.hidden = !visible;
      control.disabled = !visible;
    };
    const change = async () => {
      const id = ++seq;
      ready = false;
      show(description, false);
      parentPanel.hidden =
        fields.panel.hidden =
        grid.hidden =
        route.hidden =
          true;
      if (existing.selectedIndex < 0) {
        for (const control of [lemma, status, pos, analysis, written])
          show(control, false);
        info.hidden = false;
        info.textContent = "请选择：" + exact.join(" / ") + "，或新建词条。";
        save.disabled = true;
        return;
      }
      save.disabled = false;
      const old = existing.selectedIndex > 0;
      for (const field of [lemma, status, pos]) show(field, !old);
      show(analysis, false);

      const data = old
        ? await this.v().read(this.file(lex + existing.value + ".md"))
        : await this.template(
            // 优先使用同名专用模板。没有模板的词性共用基础词条，后续新增模板无需改代码。
            this.v().getAbstractFileByPath(
              `90 Templates/${pos.value}模板.md`,
            ) instanceof TFile
              ? pos.value
              : "词条",
            "{{title}}",
          );
      if (seq !== id) return;
      original = data;
      dictionary = String(meta(data).lemma || "");
      description.value =
        drafts.get(existing.value) ?? usage(data, w.form) ?? "";
      const entry = old ? parseEntry(existing.value, data, meta(data)) : null;
      const related = hits.filter((h) => h.entry.name === existing.value);
      const labels = analyses(related.map((h) => h.label));
      mode = !old
        ? "new"
        : labels.length > 1
          ? "choose"
          : (labels.length ||
                related.some((h) => h.candidateOnly || h.host) ||
                (exact.length > 1 && related.length)) &&
              !edit
            ? "known"
            : "add";
      info.textContent = old
        ? [
            entry?.pos,
            hasNominalFields(entry?.pos || "") ? meta(data).性 : "",
            mode === "known" ? labels[0] : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : exact.length > 1
          ? "该写法对应多个词条，请先选择对应的词条。"
          : "";
      info.hidden = !info.textContent;
      analysis.empty();
      delete analysis.dataset.manual;
      const prior = entry?.occurrences.find(sameOccurrence(row.id, w));
      priorSense = prior?.sense || "";
      priorAnalysis = prior?.label || "";
      recognized =
        !!entry?.forms.has(formKey(w.form)) ||
        related.some((h) => h.candidateOnly || h.host);
      fields.load(
        existing.value,
        entry?.pos || pos.value,
        data,
        meta(data),
        priorSense,
        w.target.match(/#\^sense-(\d+)$/)?.[1] || "",
      );
      changedEdges = parentPicker(
        parentPanel,
        edgeRaw,
        edgeRaw ? nodes : [],
        old ? existing.value : "",
        entry?.pos || pos.value,
      );
      gridSource = gridDraft(data, entry?.pos || pos.value);
      knownLabels = labels;
      selectedCells = morphologyGrid(
        grid,
        gridSource,
        w.form,
        updateDescription,
      );
      route.hidden = false;
      if (mode === "choose") {
        updateDescription();
        if (
          resolved?.entry.name === existing.value &&
          labels.includes(resolved.label)
        )
          analysis.value = resolved.label;
        show(analysis, true);
      }
      save.textContent = old ? "保存词条与本次关联" : "创建词条";
      ready = true;
      updateDescription();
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
      void change().catch(problem);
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
        void change().catch(problem);
      }
    };
    existing.onchange = pos.onchange = () => change().catch(problem);
    const save = b.button("创建词条", async () => {
      await check();
      if (!ready) throw Error("正在读取模板");
      const old = existing.selectedIndex > 0,
        l = norm(lemma.value),
        name = old
          ? existing.value
          : l || "待补-" + norm(w.form) + "-" + uid().slice(0, 5);
      safe(name);
      // 不在另一个词条中叠加相同位置的指定，否则索引会得到两个相互冲突的目标。
      const other = (await this.index()).entries.find(
        (e) => e.name !== name && e.occurrences.some(sameOccurrence(row.id, w)),
      );
      if (other)
        throw Error(
          `此处已指定 ${other.name}，请先在「管理关联」中取消原关联。`,
        );
      await check();
      if (!old && !l && hits.length)
        throw Error("该词形已被收录。请选已有词条，或为同形词填写不同的词头。");
      if (!old && l && !simple.test(l))
        throw Error("lemma 请填一个希腊语单词，或留空");
      // 写入目标由用户勾选的格位、词典形和现有词形推导。没有指定格位不等于猜测一个格位。
      const cells = selectedCells(),
        form = recognized && !cells.length ? w.form : norm(written.value);
      const different = formKey(old ? dictionary : l) !== formKey(form);
      const source = `[[${f.basename}#^${row.id}]] · 第 ${w.ordinal} 词`;
      let data = original;
      if (
        !written.disabled &&
        (![...patterns(form)].length || /[,，、/／]/.test(form))
      )
        throw Error("请填写一个希腊语词形，可使用可选组和末尾 *");
      if (cells.length)
        data = record(
          gridSource,
          form,
          cells.map((c) => c.dataset.slot!),
        );
      else if (
        different &&
        (!recognized || usage(original, w.form) !== undefined)
      ) {
        const value = recognized ? w.form : form;
        data = supplement(data, value, description.value);
        if (!recognized) data = sourceLine(data, "form", value, source);
      }
      // 从 οὐκ 建立 οὐ 时，词典形已可检索，但还没有自己的学习事件。
      // 只在首见课主动保存、且确实命中独立词头时补记一次。不能把后续课文、
      // 已有格位、后附重音或可选词尾的展开结果当成另一条「仅收录」。
      const firstLemma =
        old &&
        !different &&
        !cells.length &&
        hits.some(
          (h) =>
            h.entry.name === name &&
            h.label === "词头" &&
            sourceTarget(h.entry.firstUnit) === key(f.basename),
        ) &&
        !lessonForms(raw, idx).has(lessonFormKey(name, w.form));
      const changedForm = cells.length
        ? data !== original
        : !old || !recognized || firstLemma;
      const updatedEdges = changedEdges(name);
      const store = new GraphStore(this.app);
      if (updatedEdges !== edgeRaw) await store.check(edgeRaw);
      const result = fields.apply(data, source, field);
      data = result.raw;
      const selected = !analysis.disabled
        ? analysis.value
        : cells[0]?.title || priorAnalysis;
      if (
        !old ||
        selected ||
        current !== name ||
        !analysis.disabled ||
        result.id !== priorSense
      )
        data = remember(data, row.id, w.ordinal, w.form, selected, result.id);
      if (old) {
        const file = this.file(lex + name + ".md");
        if (data !== original)
          await this.v().process(file, (s) => {
            if (s !== original) throw Error("词条已更新，请重试");
            return data;
          });
      } else {
        if (this.files(lex).some((e) => norm(e.basename) == norm(name)))
          throw Error("词条已存在，请选择关联");
        data = data.replaceAll("{{title}}", name);
        for (const [k, val] of Object.entries({
          lemma: l,
          词性: pos.value,
          首见单元: unit,
          首见例句: `[[${f.basename}#^${row.id}]]`,
          学习日期: day(),
        }))
          data = field(data, k, val);
        if (!l && status.value === states[1])
          throw Error("已确认的词条需要填写 lemma");
        data = field(data, "状态", status.value);
        await this.v().create(lex + name + ".md", data);
      }
      await check();
      // 不改句子，也不在正文末尾追加可见的“词形消歧”清单。
      // 只记用户在本篇主动补录的词形，不从全文反猜第一次学习的日期。
      if (changedForm) {
        // 以原句词次定位，每个格位一条可单独撤销的学习记录；一次写入避免多次校验旧课文。
        const events = (
          cells.length ? cells.map((c) => c.title) : [collectOnly]
        ).map(
          (choice) =>
            "<!-- lexis:form " +
            JSON.stringify([row.id, w.ordinal, w.form, choice]) +
            " -->",
        );
        await addEvent(events.join("\n"));
      }
      try {
        await store.update(edgeRaw, updatedEdges);
      } catch (e) {
        throw Error("词条已保存，请重新勾选父节点：" + String(e));
      }
      new Notice("已关联 " + name);
    });
    await change();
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
  async status(v: MarkdownView) {
    const f = v.file;
    if (!f?.path.startsWith(lex)) throw Error("请在词条中执行");
    await v.save();
    const raw = await this.v().read(f),
      info = meta(raw);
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
    const raw = await this.v().read(f),
      old = f.basename,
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
        // 占位词典形改正后，保留曾经实际收录的表面形式，但不保留纯粹的错别字。
        const prior = String(meta(s).lemma || "");
        const seen = records(s, "mousa:word").find(
          (r) => prior && formKey(r.form) === formKey(prior),
        );
        let updated = supplement(
          field(field(s, "lemma", name), "状态", choice.value),
          name,
          null,
        );
        if (
          seen &&
          !parseEntry(name, updated, meta(updated))?.forms.has(
            formKey(seen.form),
          )
        ) {
          updated = supplement(updated, seen.form, "");
          const first = String(meta(s).首见例句 || "");
          if (first.endsWith(`#^${seen.id}]]`))
            updated = sourceLine(
              updated,
              "form",
              seen.form,
              `${first} · 第 ${seen.ordinal} 词`,
            );
        }
        return updated.replace("# " + old + "\n", "# " + name + "\n");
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
          if (patch(src) !== src) await this.v().process(note, patch);
        }
      new Notice("已更新词头，原文显示形式保留。");
    });
    b.open();
  }
  async table(v: MarkdownView) {
    if (
      !v.file?.path.startsWith(lex) ||
      meta(v.editor.getValue()).词性 != "动词"
    )
      throw Error("请先打开动词词条");
    const b = new Box(this.app, "追加变位空表"),
      tense = b.select("时态", [
        "现在",
        "未完成过去",
        "将来",
        "不定过去",
        "完成",
        "过去完成",
        "将来完成",
      ]),
      voice = b.select("语态", ["主动", "中动", "被动", "中／被动"]),
      mood = b.select("语气", ["直陈式", "虚拟式", "祈愿式", "命令式"]);
    b.button("插入", async () => {
      if (
        (["未完成过去", "过去完成"].includes(tense.value) &&
          mood.selectedIndex !== 0) ||
        (tense.value.startsWith("将来") && [1, 3].includes(mood.selectedIndex))
      )
        throw Error("请核对时态与语气的组合");
      const title = [tense.value, voice.value, mood.value].join(" · "),
        s = v.editor.getValue();
      if (s.includes("### " + title)) throw Error("已有这张表");
      v.editor.setValue(
        append(s, verbTable(title, mood.selectedIndex === 3).trim()),
      );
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
