import type { Plugin } from "obsidian";
import {
  locateMorphology,
  morphologyLanguage,
} from "../markdown/morphology-block";
import { decodeMorphology } from "../markdown/morphology-codec";
import { greekContext } from "../../languages/ancient-greek/pack";
import { renderMorphology } from "../../ui/lexicon/morphology-view";

/** 宿主提供围栏内部文本。只在能取得整篇原文时检查重复围栏，绝不为渲染读写文件。 */
export function registerMorphology(plugin: Plugin) {
  plugin.registerMarkdownCodeBlockProcessor(
    morphologyLanguage,
    (source, el, ctx) => {
      try {
        const { registry, labels } = greekContext();
        const language = ctx.frontmatter?.languagePack;
        if (language !== undefined && language !== registry.features.languageId)
          throw Error(`当前未加载语言包：${language}`);
        const full = ctx.getSectionInfo?.(el)?.text;
        if (full) locateMorphology(full);
        renderMorphology(el, decodeMorphology(source, registry), labels);
      } catch (error) {
        // 保留原始 YAML，避免一个损坏区块看起来像一张空表。错误与用户文本都不能当 HTML 解析。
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
