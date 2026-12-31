import { strict as assert } from "node:assert";
import { greekSource } from "../fixtures/greek";
import { loadTemplates } from "../../src/adapters/language-pack/templates";
import { createLexeme } from "../../src/domain/lexicon/lexeme";

const { registry } = loadTemplates(greekSource);
const noun = createLexeme(registry, {
  id: "lx-1",
  lemma: "παῖς",
  partOfSpeech: "noun",
  properties: { gender: ["feminine", "masculine"] },
});
assert.deepEqual(noun.properties.gender, ["masculine", "feminine"]);
const nominal = noun.morphology[0];
assert.equal(nominal.cells.length, 0);
assert.throws(() => nominal.addValue("case", "new"), /开放轴/);
const first = { case: "nominative", number: "singular" };
nominal.record([{ coordinate: first, pattern: "παῖς" }]);
first.number = "dual";
assert.equal(
  nominal.get({ number: "singular", case: "nominative" })?.pattern,
  "παῖς",
);
assert.throws(
  () =>
    nominal.record([
      { coordinate: first, pattern: "test" },
      {
        coordinate: { number: "singular", case: "nominative" },
        pattern: "test",
      },
    ]),
  /拒绝覆盖/,
);
assert.equal(nominal.get(first), undefined);
assert.throws(() => nominal.get({ case: "nominative" }));
assert.throws(() => nominal.get({ case: "nominative", gender: "masculine" }));
assert.throws(() => nominal.get({ ...first, gender: "masculine" }));

// 相同拼写允许落入不同格位；与用户在某个句子里最终选择哪个分析无关。
const article = createLexeme(registry, {
  id: "lx-2",
  lemma: "ὁ",
  partOfSpeech: "article",
}).morphology[0];
article.record(
  ["masculine", "neuter"].map((gender) => ({
    coordinate: { gender, case: "dative", number: "singular" },
    pattern: "τῷ",
  })),
);
assert.equal(article.cells.length, 2);
assert.throws(() =>
  article.get({ gender: "common", case: "dative", number: "singular" }),
);
const verb = createLexeme(registry, {
  id: "lx-3",
  lemma: "εἰμί",
  partOfSpeech: "verb",
});
assert.deepEqual(
  verb.morphology.map((s) => s.cells.length),
  [0, 0, 0],
);
verb.morphology[0].record([
  {
    coordinate: {
      tense: "present",
      voice: "active",
      mood: "indicative",
      person: "third",
      number: "singular",
    },
    pattern: "ἐστί(ν)*",
  },
]);
assert.equal(verb.morphology[0].cells[0].pattern, "ἐστί(ν)*");
assert.deepEqual(
  verb.morphology.map((s) => s.cells.length),
  [1, 0, 0],
);

const ou = createLexeme(registry, {
  id: "lx-4",
  lemma: "οὐ",
  partOfSpeech: "particle",
}).morphology[0];
const kai = createLexeme(registry, {
  id: "lx-5",
  lemma: "καί",
  partOfSpeech: "conjunction",
}).morphology[0];
assert.equal(ou.get({ variant: "lemma" })?.pattern, "οὐ");
assert.throws(() => ou.addValue("variant", "lemma"));
ou.addValue("variant", "v-1");
ou.record([
  { coordinate: { variant: "v-1" }, pattern: "οὐκ", note: "个人说明" },
]);
assert.equal(ou.get({ variant: "v-1" })?.note, "个人说明");
assert.equal(kai.cells.length, 1);
assert.throws(() => kai.get({ variant: "v-1" }));
assert.deepEqual(kai.openValues, {});

// 不修改核心代码，纯数据增加枚举轴和开放轴混合的测试模板；不得自动把词头写进任意坐标。
const demo = loadTemplates({
  ...greekSource,
  morphology: `- id: mixed
  dimensions: [case, variant]
  analysisOrder: [variant, case]
  layout: { rows: case, columns: variant }`,
  pos: "- {id: demo, morphology: [mixed]}",
});
const space = createLexeme(demo.registry, {
  id: "sample",
  lemma: "A",
  partOfSpeech: "demo",
}).morphology[0];
assert.equal(space.cells.length, 0);
space.addValue("variant", "local");
space.record([
  { coordinate: { variant: "local", case: "genitive" }, pattern: "B" },
]);
assert.equal(space.cells.length, 1);
console.log("PASS: 模板实例化、稀疏坐标、批量写入冲突保护、开放值隔离和混合轴");

// 同形不等于一个多值坐标。只写中动不推导被动，明确记录后两者才能同时存在。
const finite = createLexeme(registry, {
  id: "lx-6",
  lemma: "λύω",
  partOfSpeech: "verb",
}).morphology[0];
const at = (voice: string) => ({
  tense: "present",
  voice,
  mood: "indicative",
  person: "third",
  number: "singular",
});
assert.deepEqual(
  registry.features.get("voice").values.map((v) => v.id),
  ["active", "middle", "passive"],
);
finite.record([{ coordinate: at("middle"), pattern: "λύεται" }]);
assert.equal(finite.get(at("passive")), undefined);
finite.record([{ coordinate: at("passive"), pattern: "λύεται" }]);
assert.equal(finite.cells.length, 2);
assert.throws(() => finite.get(at("middle-passive")), /非法坐标/);
console.log("PASS: 语态仅三值，未录入的同形语态不能被自动推导");
