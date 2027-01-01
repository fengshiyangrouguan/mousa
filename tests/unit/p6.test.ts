import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { greekSource } from "../fixtures/greek";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { GreekFormIndex } from "../../src/languages/ancient-greek/structured-index";
import { loadTemplates } from "../../src/adapters/language-pack/templates";
import { loadAgreements } from "../../src/adapters/language-pack/agreement";
import { createLexeme } from "../../src/domain/lexicon/lexeme";
import { projectSpace } from "../../src/domain/morphology/projection";
import { effectiveFeatures } from "../../src/domain/morphology/effective-features";
import {
  agreementCandidates,
  checkAgreement,
} from "../../src/domain/morphology/agreement";
import { renderEntryTables } from "../../src/ui/morphology/entry-renderer";
import { greekEntryLayout } from "../../src/languages/ancient-greek/entry-layout";
const { JSDOM } = require("jsdom");
const ctx = greekContext(),
  { registry } = ctx;
const verb = createLexeme(registry, {
  id: "v",
  lemma: "λύω",
  partOfSpeech: "verb",
});
const [finite, inf, part] = verb.morphology;
// 穷举只发生在测试，生产代码不生成未学答案。预期表与语言包分开定义，防止测试自证。
let total = 0;
for (const { id: tense } of registry.features.get("tense").values) {
  const past = ["imperfect", "pluperfect"].includes(tense);
  for (const space of [inf, part])
    assert.equal(space.template.allows({ tense }), !past);
  for (const { id: mood } of registry.features.get("mood").values) {
    const allowed = past
      ? mood === "indicative"
      : tense.startsWith("future")
        ? ["indicative", "optative"].includes(mood)
        : true;
    for (const { id: person } of registry.features.get("person").values)
      for (const { id: voice } of registry.features.get("voice").values)
        for (const { id: number } of registry.features.get("number").values) {
          const at = { tense, mood, person, voice, number };
          assert.equal(
            finite.template.allows(at),
            allowed && !(mood === "imperative" && person === "first"),
          );
          total++;
        }
  }
}
assert.equal(total, 756);
const valid = {
  tense: "present",
  mood: "indicative",
  voice: "active",
  person: "first",
  number: "singular",
};
const bad = { ...valid, mood: "imperative" };
assert.throws(
  () =>
    finite.record([
      { coordinate: valid, pattern: "λύω" },
      { coordinate: bad, pattern: "x" },
    ]),
  /不允许/,
);
assert.equal(finite.cells.length, 0);
assert.throws(
  () => [
    ...projectSpace(finite, {
      tense: "future",
      mood: "imperative",
      voice: "active",
    }),
  ],
  /切片/,
);
finite.record([
  { coordinate: valid, pattern: "λύω" },
  { coordinate: { ...valid, tense: "imperfect" }, pattern: "ἔλυον" },
]);
assert.throws(() => finite.correct(valid, bad), /不允许/);
assert.equal(finite.get(valid)?.pattern, "λύω");
console.log("PASS P6 756 个限定坐标、非限定时态、非法切片、批量和改格原子性");
const root = new JSDOM("<main></main>").window.document.querySelector(
  "main",
) as HTMLElement;
renderEntryTables(
  root,
  { spaces: [finite] },
  ctx,
  greekEntryLayout,
  false,
  () => "verb",
  (td) => (td.tabIndex = 0),
);
const [present, past] = Array.from(root.querySelectorAll("table"));
assert.equal(present.querySelectorAll("[aria-disabled=true]").length, 2);
assert.equal(present.querySelector("[aria-disabled=true][tabindex]"), null);
assert(!past.textContent?.includes("命令式"));
assert(past.textContent?.includes("直陈式"));
console.log("PASS P6 复合表整组省略，局部禁格不能原位编辑");
// 用虚构语言验证：仅换数据、重排轴、设置两个排除条件即可改变合法组合。
const source = {
  manifest: 'id: demo\nversion: "1"',
  features: `- {id: a, mode: enum, values: [x,y]}
- {id: b, mode: enum, values: [p,q]}`,
  pos: "- {id: item, morphology: [matrix]}",
  morphology: `- id: matrix
  dimensions: [b,a]
  layout: {rows: b, slices: [a], formAxis: a}
  analysisOrder: [a,b]
  exclude: [{a: [x], b: [p]}, {a: [x], b: [q]}]`,
};
const template = (text: string) =>
  loadTemplates({ ...source, morphology: text }).registry.template("matrix");
assert(!template(source.morphology).allows({ a: "x" }));
assert(
  template(source.morphology.replace("b: [q]", "b: [p]")).allows({ a: "x" }),
);
for (const invalid of [
  "{}",
  "{a: []}",
  "{k: [x]}",
  "{a: [z]}",
  "{b: [p,q]}",
  "{a: [x,x]}",
])
  assert.throws(() =>
    template(source.morphology.split("exclude:")[0] + `exclude: [${invalid}]`),
  );
assert.throws(() =>
  template(source.morphology.replace("formAxis: a", "formAxis: b")),
);
assert.throws(() =>
  loadTemplates({
    ...greekSource,
    features: greekSource.features.replace(
      "optionalValue: dual",
      "optionalValue: bad",
    ),
  }),
);
assert.throws(() =>
  loadAgreements(
    registry,
    "- {id: bad, modifier: adjective, head: noun, features: [voice]}",
  ),
);
console.log("PASS P6 自定义语言、部分坐标联合排除、错误定义拒载");
const adj = createLexeme(registry, {
  id: "a",
  lemma: "καλός",
  partOfSpeech: "adjective",
});
const base = { number: "singular", case: "accusative" };
adj.morphology[0].record(
  ["masculine", "neuter"].map((gender) => ({
    coordinate: { ...base, gender },
    pattern: "καλόν",
  })),
);
const index = new GreekFormIndex([adj]);
const rule = ctx.agreements.get("adjective-noun")!;
const noun = createLexeme(registry, {
  id: "n",
  lemma: "ἀγρός",
  partOfSpeech: "noun",
  properties: { gender: "masculine" },
});
noun.morphology[0].record([{ coordinate: base, pattern: "ἀγρόν" }]);
const combined = new GreekFormIndex([adj, noun]);
const evidence = combined.analyzePair(
  rule,
  "καλὸν",
  "ἀγρόν",
  (fact) => fact.entry.partOfSpeech,
);
assert.deepEqual(
  evidence.suggestions.map((s) => s.status),
  ["compatible", "conflict"],
);
assert.equal(
  combined.analyzePair(
    rule,
    "ἀγρόν",
    "καλόν",
    (fact) => fact.entry.partOfSpeech,
  ).suggestions.length,
  0,
);
const common = effectiveFeatures({ gender: ["masculine", "feminine"] }, base);
const hits = index.analyze("καλόν").map((h) => h.features);
const pairs = agreementCandidates(rule, hits, [common]);
assert.deepEqual(
  pairs.map((p) => p.status),
  ["compatible", "conflict"],
);
assert.deepEqual(pairs[0].shared.gender, ["masculine"]);
assert.deepEqual(pairs[1].conflicts, ["gender"]);
assert(pairs.every((p) => p.kind === "suggestion"));
assert.deepEqual(common.values.gender, ["masculine", "feminine"]);
assert.equal(
  checkAgreement(rule, hits[0], effectiveFeatures({}, base)).status,
  "unknown",
);
assert.deepEqual(
  checkAgreement(
    rule,
    hits[0],
    effectiveFeatures(
      { gender: "masculine" },
      { case: "dative", number: "plural" },
    ),
  ).conflicts,
  ["number", "case"],
);
assert.equal(agreementCandidates(rule, [], [common]).length, 0);
assert.equal(index.lookup("καλόν").length, 2);
assert.equal(index.lookup("καλός").length, 0);
console.log("PASS P6 真实索引候选、通性交集、缺证和冲突分离，不自动确认");
// 轻量边界哨兵：捕获直接字面量和跨层导入；动态拼接仍须代码审阅。
for (const file of readdirSync("src/domain", {
  recursive: true,
  encoding: "utf8",
}).filter((f) => f.endsWith(".ts"))) {
  const code = readFileSync(`src/domain/${file}`, "utf8");
  assert.doesNotMatch(
    code,
    /['"](?:noun|adjective|verb|grc|gender|number|case|mood|voice|person|tense|dual|名词|动词|形容词)['"]|from ["'][^"']*(?:languages\/|language-packs\/|adapters\/|obsidian)/,
    file,
  );
}
console.log("PASS P6 领域层语言边界检查");
