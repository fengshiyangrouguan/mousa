import {
  type Plugin,
  TFile,
  parseYaml,
  MarkdownView,
  MarkdownRenderChild,
  Notice,
  type App,
} from "obsidian";
import { newEntryMarkdown, editEntryMarkdown } from "../markdown/lesson-entry";
import {
  locateMorphology,
  morphologyLanguage,
} from "../markdown/morphology-block";

import { readingIndex } from "../../application/reading-index";
import { InlineCells } from "../../ui/morphology/inline-cell";
import {
  cellSource,
  comparableSource,
  editWorkspaceCell,
} from "../markdown/workspace-cell";
import { templatePath, expandTemplate } from "../markdown/workspace-template";
import { renderEntryTables } from "../../ui/morphology/entry-renderer";
import { workspaceOwner } from "../../application/workspace-morphology";
import { greekEntryLayout } from "../../languages/ancient-greek/entry-layout";

import { greekSpellings } from "../../languages/ancient-greek/input";
import { openMorphologyEditor } from "../../ui/morphology/table-editor";
import { problem } from "../../ui/components/box";
import { decodeMorphology } from "../markdown/morphology-codec";
import { greekContext } from "../../languages/ancient-greek/pack";
import { renderMorphology } from "../../ui/morphology/table-renderer";

/** 新建时读取用户模板；模板不合法时回退内置骨架，绝不修改用户模板。 */
export async function readEntryTemplate(app: App) {
  const file = app.vault.getAbstractFileByPath(templatePath);
  if (!(file instanceof TFile)) return;
  try {
    const template = await app.vault.read(file);
    expandTemplate(template, "λόγος");
    return template;
  } catch {
    new Notice("词条模板不符合格式，本次使用内置模板");
    return;
  }
}

/** 宿主提供围栏内部文本。只在能取得整篇原文时检查重复围栏，绝不为渲染读写文件。 */
export function registerMorphology(
  plugin: Plugin,
  folder: string,
  dirty: (file: TFile, raw: string) => boolean,
  saveHeadword: (
    file: TFile,
    raw: string,
    updated: string,
    name: string,
  ) => Promise<void>,
) {
  const { app } = plugin;
  const vault = app.vault;
  // 独立命令不接管课文词次，不能伪造首次遇见的来源。只新建，不替换任何同名文件。
  plugin.addCommand({
    id: "new-structured-lexeme",
    name: "新建结构化词条",
    callback: () => {
      try {
        const context = greekContext();
        openMorphologyEditor(
          app,
          { ...context, spellings: greekSpellings },
          {
            kind: "create",
            save: async (entry, draft) => {
              const lemma = entry.lemma.normalize("NFC");
              entry.template = await readEntryTemplate(app);
              const raw = newEntryMarkdown(entry, draft);
              const path = folder + lemma + ".md";
              if (vault.getAbstractFileByPath(path))
                throw Error("已有同名词条，请打开原词条补充");
              const file = await vault.create(path, raw);
              await app.workspace.getLeaf("tab").openFile(file);
            },
          },
        );
      } catch (error) {
        problem(error);
      }
    },
  });

  // 词条页沿用 P5 弹窗，编辑当前文件，不生成一次不存在的课文学习事件。
  const { workspace } = app;
  const isEntry = (path?: string) =>
    !!path?.startsWith(folder) && path.endsWith(".md");
  const actions = new Map<MarkdownView, HTMLElement>();
  const mounted = new Map<
    HTMLElement,
    { source: string; cells: InlineCells }
  >();
  let stopped = false,
    focusTurn = 0;
  const dual = "mousa-show-dual";
  const rules = { ...greekContext(), spellings: greekSpellings };
  const indexEntry = (file: TFile, raw: string) => {
    const index = readingIndex([
      {
        name: file.basename,
        raw,
        meta:
          parseYaml(
            raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "",
          ) ?? {},
      },
    ]);
    const data = index.entries[0]?.structured;
    if (!data || index.issues.length)
      throw Error(index.issues.join("；") || "当前文件不是结构化词条");
    return data;
  };
  const open = async (view: MarkdownView) => {
    const file = view.file;
    if (!file || !isEntry(file.path)) return;
    if (
      [...mounted].some(
        ([el, state]) => view.containerEl?.contains(el) && state.cells.editing,
      )
    )
      throw Error("请先保存或取消正在编辑的格位");
    const path = file.path;
    await view.save();
    const raw = await vault.read(file);
    const check = () => {
      if (
        stopped ||
        view.file !== file ||
        file.path !== path ||
        vault.getAbstractFileByPath(path) !== file ||
        dirty(file, raw)
      )
        throw Error("词条已变化，请重新打开");
    };
    check();
    const data = indexEntry(file, raw);
    openMorphologyEditor(app, rules, {
      kind: "edit",
      standalone: true,
      data,
      hits: [],
      save: async (changes) => {
        check();
        const { raw: updated } = editEntryMarkdown(data, changes);
        const next = indexEntry(file, updated);
        if ((await vault.read(file)) !== raw)
          throw Error("笔记已变化，请重新打开");
        check();
        if (updated !== raw)
          await saveHeadword(
            file,
            raw,
            updated,
            file.basename === data.lexeme.lemma
              ? next.lexeme.lemma
              : file.basename,
          );
      },
    });
  };
  function sync() {
    if (stopped) return;
    const visible = new Set<MarkdownView>();
    for (const { view } of workspace.getLeavesOfType?.("markdown") ?? []) {
      if (
        !(view instanceof MarkdownView) ||
        !isEntry(view.file?.path) ||
        !view.addAction
      )
        continue;
      visible.add(view);
      if (actions.get(view)?.parentElement) continue;
      actions.set(
        view,
        view.addAction("notebook-pen", "打开词条工作台", () =>
          open(view).catch(problem),
        ),
      );
    }
    for (const [v, button] of actions)
      if (!visible.has(v)) {
        button.remove();
        actions.delete(v);
      }
  }
  plugin.registerEvent(workspace.on("file-open", sync));
  plugin.registerEvent(workspace.on("layout-change", sync));
  workspace.onLayoutReady(sync);
  plugin.registerDomEvent(
    document,
    "pointerdown",
    () => {
      focusTurn++;
    },
    true,
  );
  plugin.register(() => {
    stopped = true;
    for (const button of actions.values()) button.remove();
    mounted.clear();
  });
  plugin.addCommand({
    id: "edit-entry",
    name: "打开词条工作台",
    checkCallback: (checking) => {
      const v = workspace.getActiveViewOfType(MarkdownView);
      if (!v || !isEntry(v.file?.path)) return false;
      if (!checking) void open(v).catch(problem);
      return true;
    },
  });
  plugin.registerMarkdownCodeBlockProcessor(
    morphologyLanguage,
    (source, el, ctx) => {
      try {
        const context = greekContext();
        const language = ctx.frontmatter?.languagePack;
        if (
          language !== undefined &&
          language !== context.registry.features.languageId
        )
          throw Error(`当前未加载语言包：${language}`);
        const full = ctx.getSectionInfo?.(el)?.text;
        if (full) locateMorphology(full);
        let data = decodeMorphology(source, context.registry);
        const file = isEntry(ctx.sourcePath)
          ? vault.getAbstractFileByPath(ctx.sourcePath)
          : null;
        if (!(file instanceof TFile)) {
          renderMorphology(el, data, context.labels);
          return;
        }
        const part = ctx.frontmatter?.partOfSpeech;
        el.classList.add("mousa-entry-tables");
        const paint = () => {
          const cells = new InlineCells({
            warn: (message) => new Notice(message),
            save: async (ref, value, next) => {
              const view = workspace.getActiveViewOfType(MarkdownView);
              if (
                stopped ||
                !file ||
                !view ||
                view.file !== file ||
                !view.containerEl.contains(el) ||
                !isEntry(file.path)
              )
                throw Error("请在原词条页编辑此格");
              const turn = ++focusTurn;
              const raw = await vault.read(file);
              const updated = editWorkspaceCell(raw, source, ref, value, rules);
              indexEntry(file, updated);
              await vault.process(file, (current) => {
                if (
                  stopped ||
                  view.file !== file ||
                  file.path !== ctx.sourcePath ||
                  current !== raw ||
                  dirty(file, raw)
                )
                  throw Error("原词条已变化，未覆盖文件");
                return updated;
              });
              const result = cellSource(updated);
              if (stopped || result === undefined) return;
              const expected = comparableSource(result);
              // 等待宿主挂载新表；若宿主复用原围栏，主动从已提交的数据重绘，
              // 不拿过期行列下标在另一张表跳转，也不在用户切走后抢焦点。
              const end = Date.now() + 1500;
              const resume = () => {
                if (
                  stopped ||
                  view.file !== file ||
                  workspace.getActiveViewOfType(MarkdownView) !== view
                )
                  return;
                for (const [root, table] of mounted) {
                  if (
                    view.containerEl.contains(root) &&
                    table.source === expected
                  ) {
                    if (turn === focusTurn && next && !table.cells.editing)
                      table.cells.focus(next);
                    return;
                  }
                }
                if (Date.now() < end) {
                  window.requestAnimationFrame(resume);
                  return;
                }
                if (
                  mounted.get(el)?.cells !== cells ||
                  cells.editing ||
                  !view.containerEl.contains(el)
                )
                  return;
                source = result;
                data = decodeMorphology(result, context.registry);
                paint();
                if (turn === focusTurn && next)
                  mounted.get(el)?.cells.focus(next);
              };
              window.requestAnimationFrame(resume);
            },
          });
          mounted.set(el, { source: comparableSource(source), cells });
          renderEntryTables(
            el,
            data,
            context,
            greekEntryLayout,
            document.body.classList.contains(dual),
            (id) => {
              const space = data.spaces.find((s) => s.id === id)!;
              return workspaceOwner(context.registry, space) ?? part;
            },
            cells.bind,
          );
        };
        paint();
        const child = new MarkdownRenderChild(el);
        child.register(() => mounted.delete(el));
        ctx.addChild(child);
      } catch (error) {
        mounted.delete(el);
        const warning = el.ownerDocument.createElement("p");
        warning.setAttribute("role", "alert");
        warning.textContent = `Moûsa 形态块读取失败：${error instanceof Error ? error.message : String(error)}`;
        const raw = el.ownerDocument.createElement("pre");
        raw.textContent = source;
        el.replaceChildren(warning, raw);
      }
    },
  );
}
