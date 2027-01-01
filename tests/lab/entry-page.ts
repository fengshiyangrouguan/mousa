import { MarkdownView, MarkdownRenderChild, type Plugin } from "obsidian";
import { isLabEntry } from "./notes";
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
) {
  const { workspace } = plugin.app;
  const actions = new Map<MarkdownView, HTMLElement>();
  const paints = new Set<() => void>();
  const dual = "mousa-show-dual";
  const previous = document.body.classList.contains(dual);
  const style = document.createElement("style");
  // 只在已识别的旧实验词条中折起机器属性；源码、属性值和其他笔记不受影响。
  style.textContent = ["id", "languagePack", "properties", "partOfSpeech"]
    .map(
      (key) =>
        `.mousa-lab-legacy .metadata-property[data-property-key="${key}"]{display:none}`,
    )
    .join("\n");
  document.head.append(style);
  function detach(view: MarkdownView) {
    actions.get(view)?.remove();
    actions.delete(view);
    view.contentEl.classList.remove("mousa-lab-legacy");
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
      const meta = plugin.app.metadataCache.getFileCache(
        view.file,
      )?.frontmatter;
      view.contentEl.classList.toggle(
        "mousa-lab-legacy",
        meta?.languagePack === "grc" && !!meta.partOfSpeech,
      );
      if (actions.get(view)?.isConnected) continue;
      actions.get(view)?.remove();
      actions.set(
        view,
        view.addAction("notebook-pen", "打开编辑器", () => {
          if (isLabEntry(view.file?.path)) open(view);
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
    paints.clear();
    document.body.classList.toggle(dual, previous);
  });
  plugin.addCommand({
    id: "edit-entry",
    name: "打开词条编辑器",
    checkCallback: (checking) => {
      const view = workspace.getActiveViewOfType(MarkdownView);
      if (!view || !isLabEntry(view.file?.path)) return false;
      if (!checking) open(view);
      return true;
    },
  });
  plugin.addCommand({
    id: "toggle-dual",
    name: "切换双数显示",
    callback: () => {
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
        const data = decodeMorphology(source, context.registry);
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
        child.register(() => paints.delete(paint));
        ctx.addChild(child);
      } catch (error) {
        raw();
        const message = el.ownerDocument.createElement("p");
        message.textContent = `词形表读取失败：${String(error)}`;
        el.prepend(message);
      }
    },
  );
}
