import { referenceKey } from "../../src/domain/morphology/form-index";
import { encodeOrigin } from "../../src/adapters/markdown/origins";

/** 故意把与格填到属格，供实验库试验移格，不拷贝任何学习者原文。 */
const ref = referenceKey({
  lexemeId: "lab-logos",
  spaceId: "nominal",
  coordinate: { case: "genitive", number: "singular" },
});
export const legacySample = [
  "---",
  "id: lab-logos",
  "lemma: λόγος",
  "languagePack: grc",
  "partOfSpeech: noun",
  "properties: { gender: masculine, declension: second }",
  "---",
  "",
  "# λόγος",
  "",
  "## 释义",
  "",
  "**01**　释义：言语<br>",
  "英文释义：word ^sense-01",
  "",
  "## 个人笔记",
  "",
  "实验：把 λόγῳ 从误填的属格单数改为与格单数。",
  "",
  "```mousa-morphology",
  "schema: 1",
  "spaces:",
  "  - id: nominal",
  "    templateId: nominal",
  '    templateVersion: "1"',
  "    cells:",
  "      - coordinate: {case: genitive, number: singular}",
  "        pattern: λόγῳ",
  "```",
  `<!-- mousa:word ${JSON.stringify(["lab-1", 1, "λόγῳ", ref, "01"])} -->`,
  encodeOrigin(["form", ref, "试读", "lab-1", 1]),
  encodeOrigin(["sense", "01", "试读", "lab-1", 1]),
  "",
].join("\n");
