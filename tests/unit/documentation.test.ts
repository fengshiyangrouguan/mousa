import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, stringify } from "yaml";
import { loadTemplates } from "../../src/adapters/language-pack/templates";
import { loadLabels } from "../../src/adapters/language-pack/labels";
import { workspaceSpace } from "../../src/application/workspace-morphology";
import {
  encodeMorphology,
  decodeMorphology,
} from "../../src/adapters/markdown/morphology-codec";
import { FormIndex } from "../../src/domain/morphology/form-index";

// 直接执行学习者看到的定义。示例一旦拼错字段，就在测试中报错，而不是让读者在真实库试错。
const read = (path: string) => readFileSync(path, "utf8");
const examples = (name: string) =>
  [
    ...read(`docs/code/${name}.md`)
      .replace(/\r\n/g, "\n")
      .matchAll(/^```yaml\n([\s\S]*?)^```$/gm),
  ].map((match) => match[1]);
const grc = (name: string) => read(`language-packs/grc/${name}.yaml`);
const [practice] = examples("AddTemplate");
const parts = parse(grc("pos")) as { id: string; morphology: string[] }[];
parts.find((p) => p.id === "noun")!.morphology.push("practice-nominal");
const { registry: greek } = loadTemplates({
  manifest: grc("manifest"),
  features: grc("features"),
  pos: stringify(parts),
  morphology: grc("morphology") + "\n" + practice,
});
assert.deepEqual(
  parse(examples("TemplateGuide")[0])[0],
  parse(grc("morphology")).find(
    (item: { id: string }) => item.id === "finite-verb",
  ),
);
const table = workspaceSpace(greek, "noun", "practice-nominal");
assert.equal(table.cells.length, 0);
const coordinate = { case: "accusative", number: "singular" };
table.record([{ coordinate, pattern: "ἀγρόν" }]);
const restored = decodeMorphology(
  encodeMorphology({ spaces: [table] }, greek),
  greek,
).spaces[0];
assert.deepEqual(restored.cells, table.cells);
assert.throws(
  () =>
    restored.record([
      { coordinate: { ...coordinate, case: "genitive" }, pattern: "ἀγροῦ" },
    ]),
  /非法坐标/,
);
assert.equal(restored.cells.length, 1);
console.log("PASS 教程：练习模板仅保存已学格位，局部约束拒绝属格");

// 第二个语言包有意复用希腊语的轴名和模板名，验证独立注册表、序列化和非希腊语拼写策略。
const [manifest, features, morphology, pos, labels] = examples("AddLanguage");
const { registry } = loadTemplates({ manifest, features, morphology, pos });
assert.equal(
  loadLabels(registry.features, labels).get("case.accusative")?.name,
  "宾格",
);
assert.equal(registry.features.get("number").values.length, 2);
assert.equal(greek.features.get("number").values.length, 3);
const latin = workspaceSpace(registry, "noun", "nominal");
latin.record([{ coordinate, pattern: "rosam" }]);
const data = decodeMorphology(
  encodeMorphology({ spaces: [latin] }, registry),
  registry,
);
const forms = new FormIndex(
  [
    {
      id: "demo",
      languagePack: "lat",
      lemma: "rosa",
      partOfSpeech: "noun",
      properties: {},
      senses: [],
      morphology: data.spaces,
    },
  ],
  {
    languageId: "lat",
    compile: (pattern) => [{ surface: pattern }],
    key: (surface) => surface.normalize("NFC").toLowerCase(),
  },
);
assert.equal(forms.lookup("ROSAM").length, 1);
assert.deepEqual(forms.lookup("ROSAM")[0].fact.coordinate, coordinate);
assert.equal(forms.lookup("rosa").length, 0);
console.log("PASS 教程：拉丁语最小包能独立读写、查词，不从词典形生成答案");
