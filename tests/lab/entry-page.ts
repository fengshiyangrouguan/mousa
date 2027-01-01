import {
  TFile,
  MarkdownView,
  MarkdownRenderChild,
  Notice,
  type Plugin,
} from "obsidian";
import { InlineCells } from "../../src/ui/morphology/inline-cell";
import { comparableSource } from "../../src/adapters/markdown/workspace-cell";
import { LabNotes, isLabEntry } from "./notes";
import { morphologyLanguage } from "../../src/adapters/markdown/morphology-block";
import { decodeMorphology } from "../../src/adapters/markdown/morphology-codec";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekEntryLayout } from "../../src/languages/ancient-greek/entry-layout";
import { renderEntryTables } from "../../src/ui/morphology/entry-renderer";
import { workspaceOwner } from "../../src/application/workspace-morphology";
import { featureLabel } from "../../src/presentation/localization";
import { normalizeProperties } from "../../src/domain/lexicon/properties";

/** 入口跟随文件而不是形态围栏。空白词条也能打开；同一窗格切到课文时收回按钮。 */
export function registerEntryPage(
  plugin: Plugin,
  open: (view: MarkdownView) => void,
  reload: () => Promise<void>,
) {
  const { workspace } = plugin.app;
  const actions = new Map<MarkdownView, HTMLElement>();
  const paints = new Set<() => void>();
  // DOM 在写回后由 Obsidian 重建。只在原窗格、原文件和本次写回的版本中恢复 Tab 焦点。
  const mounted = new Map<
    HTMLElement,
    { source: string; cells: InlineCells }
  >();
  let stopped = false;
  // 原生保存可连续触发。等本轮写盘稳定再整理，不在用户输入过程中逐键改写。
  const pending = new Map<TFile, number>();
  plugin.registerEvent(
    plugin.app.vault.on("modify", (file) => {
      if (!(file instanceof TFile) || !isLabEntry(file.path)) return;
      window.clearTimeout(pending.get(file));
      pending.set(
        file,
        window.setTimeout(async () => {
          pending.delete(file);
          if (stopped || !isLabEntry(file.path)) return;
          try {
            if (await new LabNotes(plugin.app, file.path).organize(file))
              await reload();
          } catch (error) {
            new Notice(`未整理 ${file.basename}，原文保留：${String(error)}`);
          }
        }, 700),
      );
    }),
  );
  plugin.register(() => {
    for (const timer of pending.values()) window.clearTimeout(timer);
    pending.clear();
  });
  // 同窗格下一次保存、主动点击或切走都会使迟到的 Tab 恢复失效。
  let focusTurn = 0;
  plugin.registerDomEvent(
    document,
    "pointerdown",
    () => {
      focusTurn++;
    },
    true,
  );
  plugin.registerEvent(
    workspace.on("active-leaf-change", () => {
      focusTurn++;
    }),
  );
  const dual = "mousa-show-dual";
  const previous = document.body.classList.contains(dual);
  const style = document.createElement("style");
  // 只收起插件管理的旧字段。个人自建的属性仍可见，不能把隐藏当作数据迁移。
  style.textContent = [
    "id",
    "languagePack",
    "properties",
    "partOfSpeech",
    "lemma",
    "状态",
    "词头状态",
    "词典形确认状态",
    "status",
  ]
    .map(
      (key) =>
        `.mousa-lab-entry .metadata-property[data-property-key="${key}" i]{display:none}`,
    )
    .join("\n");
  document.head.append(style);
  function detach(view: MarkdownView) {
    actions.get(view)?.remove();
    actions.delete(view);
    view.contentEl.classList.remove("mousa-lab-entry");
  }
  function ready() {
    if (![...mounted.values()].some((m) => m.cells.editing)) return true;
    new Notice("请先确认或取消当前格位");
    return false;
  }
  function sync() {
    const visible = new Set<MarkdownView>();
    for (const leaf of workspace.getLeavesOfType("markdown")) {
      const view = leaf.view;
      if (
        !(view instanceof MarkdownView) ||
        !view.file ||
        !isLabEntry(view.file.path)
      )
        continue;
      visible.add(view);
      view.contentEl.classList.add("mousa-lab-entry");
      if (actions.get(view)?.isConnected) continue;
      actions.get(view)?.remove();
      actions.set(
        view,
        view.addAction("notebook-pen", "打开编辑器", () => {
          if (isLabEntry(view.file?.path) && ready()) open(view);
        }),
      );
    }
    for (const view of actions.keys()) if (!visible.has(view)) detach(view);
  }
  plugin.registerEvent(workspace.on("layout-change", sync));
  plugin.registerEvent(workspace.on("file-open", sync));
  plugin.registerEvent(
    plugin.app.metadataCache.on("changed", (file) => {
      if (isLabEntry(file.path)) sync();
    }),
  );
  workspace.onLayoutReady(sync);
  plugin.register(() => {
    for (const view of actions.keys()) detach(view);
    style.remove();
    stopped = true;
    mounted.clear();
    paints.clear();
    document.body.classList.toggle(dual, previous);
  });
  plugin.addCommand({
    id: "edit-entry",
    name: "打开词条编辑器",
    checkCallback: (checking) => {
      const view = workspace.getActiveViewOfType(MarkdownView);
      if (!view || !isLabEntry(view.file?.path)) return false;
      if (!checking && ready()) open(view);
      return true;
    },
  });
  plugin.addCommand({
    id: "toggle-dual",
    name: "切换双数显示",
    callback: () => {
      if (!ready()) return;
      document.body.classList.toggle(dual);
      for (const paint of paints) paint();
    },
  });
  plugin.registerMarkdownCodeBlockProcessor(
    morphologyLanguage,
    (source, el, ctx) => {
      const raw = () => {
        const pre = el.ownerDocument.createElement("pre");
        pre.textContent = source;
        el.replaceChildren(pre);
      };
      if (!isLabEntry(ctx.sourcePath)) {
        raw();
        return;
      }
      try {
        const context = greekContext();
        const file = plugin.app.vault.getFileByPath(ctx.sourcePath);
        let data = decodeMorphology(source, context.registry);
        const meta = ctx.frontmatter;
        const part =
          meta?.languagePack === "grc" ? meta.partOfSpeech : undefined;
        const tags: string[] = [];
        if (part) {
          const props = normalizeProperties(
            context.registry.part(part).properties,
            meta?.properties ?? {},
          );
          tags.push(
            context.name(part),
            ...Object.entries(props).map(([axis, v]) =>
              featureLabel(context.labels, context.labels, axis, v),
            ),
          );
        }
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
                !isLabEntry(file.path)
              )
                throw Error("请在原词条页编辑此格");
              const turn = ++focusTurn;
              const result = await new LabNotes(
                plugin.app,
                ctx.sourcePath,
              ).saveCell(file, source, ref, value);
              void reload();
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
          if (tags.length) {
            const summary = el.ownerDocument.createElement("p");
            summary.textContent = tags.join(" · ");
            el.prepend(summary);
          }
        };
        paint();
        paints.add(paint);
        const child = new MarkdownRenderChild(el);
        child.register(() => {
          paints.delete(paint);
          mounted.delete(el);
        });
        ctx.addChild(child);
      } catch (error) {
        mounted.delete(el);
        raw();
        const message = el.ownerDocument.createElement("p");
        message.textContent = `词形表读取失败：${String(error)}`;
        el.prepend(message);
      }
    },
  );
}
