import fallback from "./workspace-template.md";
import { blankSense, planBlankSense } from "./sense-editor";
import { senses } from "./senses";
import { parseDocument } from "yaml";

export const templatePath = "90 Templates/词条模板.md";
/** 用本地日历日而不是 UTC 日期；在第一次选择新建时求值，切换候选不重新计算。 */
function localDay(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

/** 这里只展开三个纯文本占位符，不执行脚本或递归解释个人笔记。模板不拥有身份、
 * 课文位置和形态块。它们必须由保存流程按实际学习行为产生。 */
export function expandTemplate(
  template: string,
  lemma: string,
  now = new Date(),
) {
  const source = template.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  if (!/^# [ \t]*\{\{lemma\}\}[ \t]*$/m.test(source))
    throw Error("请保留一级标题 # {{lemma}}");
  if (
    /<!--\s*(?:mousa|lexis|lex-index):|^\s*(?:`{3,}|~{3,})\s*mousa-morphology\b|\^sense-\d+/m.test(
      source,
    )
  )
    throw Error("模板不能复制词条身份、历史记录、形态块或义项编号");
  const count = source.split("{{sense}}").length - 1;
  if (count > 1) throw Error("{{sense}} 只能出现一次");
  const values = { lemma, date: localDay(now), sense: blankSense("01").text };
  let text = source.replace(
    /\{\{(lemma|date|sense)\}\}/g,
    (_, key: keyof typeof values) => values[key],
  );
  if (/^#[ \t]+(.+)$/m.exec(text)?.[1].trim() !== lemma)
    throw Error("第一个一级标题应为 # {{lemma}}");
  if (/^---[ \t]*\n/.test(text)) {
    const header = /^---[ \t]*\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*$/m.exec(text);
    if (!header) throw Error("模板的 YAML 属性没有闭合");
    const doc = parseDocument(header[1]);
    if (doc.errors.length || doc.warnings.length)
      throw Error("请检查模板的 YAML 属性");
    const meta = doc.toJS({ maxAliasCount: 0 });
    if (meta != null && (typeof meta !== "object" || Array.isArray(meta)))
      throw Error("请用键值对填写模板属性");
    if (
      meta &&
      ["id", "languagePack", "partOfSpeech", "properties"].some((key) =>
        Object.hasOwn(meta, key),
      )
    )
      throw Error("请移除旧版系统属性，改用标签");
  }
  if ((text.match(/^## 释义[ \t]*$/gm) ?? []).length > 1)
    throw Error("请只保留一个释义章节");
  if (!count) {
    // 学习者可以只写个人章节；自动补上关联所需的第一义，不修改模板文件。
    const plan = planBlankSense(text);
    text = text.slice(0, plan.at) + plan.insert + text.slice(plan.at);
  }
  if (senses(text)[0]?.id !== "01")
    throw Error("请把 {{sense}} 单独放在 ## 释义 下方");
  return text;
}

/** 读不到个人模板也不阻断精读。回退只作用于本次草稿，绝不覆盖个人文件。 */
export async function newEntryText(
  read: () => Promise<string | undefined>,
  lemma: string,
  warn: (s: string) => void,
) {
  try {
    const template = await read();
    if (template !== undefined) return expandTemplate(template, lemma);
  } catch (error) {
    warn(
      `${templatePath}：${error instanceof Error ? error.message : String(error)}。本次使用内置模板。`,
    );
  }
  return expandTemplate(fallback, lemma);
}
