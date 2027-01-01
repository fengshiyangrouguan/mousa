import { type Plugin, TFile, parseYaml } from "obsidian";
import { structuredEntry } from "../markdown/structured-entry";
import {
  locateMorphology,
  morphologyLanguage,
  editMorphology,
  readMorphology,
} from "../markdown/morphology-block";
import { createLexeme } from "../../domain/lexicon/lexeme";
import { recordDraft } from "../../domain/morphology/record-draft";
import { greekSpellings } from "../../languages/ancient-greek/input";
import { openMorphologyEditor } from "../../ui/morphology/table-editor";
import { problem } from "../../ui/components/box";
import { decodeMorphology } from "../markdown/morphology-codec";
import { greekContext } from "../../languages/ancient-greek/pack";
import { renderMorphology } from "../../ui/morphology/table-renderer";

/** 宿主提供围栏内部文本。只在能取得整篇原文时检查重复围栏，绝不为渲染读写文件。 */
export function registerMorphology(
  plugin: Plugin,
  folder: string,
  dirty: (file: TFile, raw: string) => boolean,
) {
  const { app } = plugin;
  const vault = app.vault;
  // 独立实验命令不接管课文词次，不能伪造首次遇见的来源。只新建，不替换任何同名文件。
  plugin.addCommand({
    id: "new-structured-lexeme",
    name: "新建结构化词条（实验）",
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
              if (!/^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u.test(lemma))
                throw Error("词典形必须是单个希腊语词");
              const path = folder + lemma + ".md";
              if (vault.getAbstractFileByPath(path))
                throw Error("已有同名词条，请打开原词条补充");
              const lexeme = createLexeme(context.registry, {
                ...entry,
                lemma,
                id: crypto.randomUUID(),
              });
              const outcome = recordDraft(
                lexeme.morphology,
                draft,
                greekSpellings,
              );
              if (outcome === "covered" && draft.note?.trim())
                throw Error(
                  "原型已包含此拼写，不会新增异形，请清空分析或填写新词形",
                );
              const raw = structuredEntry(
                lexeme,
                context.registry,
                entry.gloss,
              );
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

  // 打开前比较屏幕内容，保存前比较文件身份、并排编辑缓冲区和原文快照。
  // 绝不能仅按路径把旧弹窗内的选择应用到另一份同名文件。
  async function append(file: TFile, source: string) {
    const path = file.path;
    if (!path.startsWith(folder)) throw Error("词条已移出词典目录");
    const snapshot = await vault.read(file);
    const check = () => {
      if (
        file.path !== path ||
        vault.getAbstractFileByPath(path) !== file ||
        dirty(file, snapshot)
      )
        throw Error("文件已变更或存在未保存的编辑，请重新打开");
    };
    check();
    const context = greekContext();
    const language = parseYaml(
      snapshot.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "",
    )?.languagePack;
    if (
      language !== undefined &&
      language !== context.registry.features.languageId
    )
      throw Error("语言包不匹配");
    const range = locateMorphology(snapshot);
    const normalize = (s: string) => s.replace(/\r\n/g, "\n").trimEnd();
    if (
      !range ||
      normalize(snapshot.slice(range.from, range.to)) !== normalize(source)
    )
      throw Error("形态块已变化，请刷新后重试");
    const { spaces } = readMorphology(snapshot, context.registry)!;
    openMorphologyEditor(
      app,
      { ...context, spellings: greekSpellings },
      {
        kind: "append",
        spaces,
        save: async (draft) => {
          check();
          await vault.process(file, (current) => {
            check();
            return editMorphology(
              snapshot,
              current,
              context.registry,
              (data) => {
                if (
                  recordDraft(data.spaces, draft, greekSpellings) === "covered"
                )
                  throw Error("已有表达式覆盖该词形，不重复收录");
              },
            );
          });
        },
      },
    );
  }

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
        const file = ctx.sourcePath?.startsWith(folder)
          ? vault.getAbstractFileByPath(ctx.sourcePath)
          : null;
        if (file instanceof TFile) {
          const button = el.ownerDocument.createElement("button");
          button.textContent = "补充词形";
          button.onclick = () => append(file, source).catch(problem);
          el.append(button);
        }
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
