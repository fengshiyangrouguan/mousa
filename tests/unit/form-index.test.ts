import { strict as assert } from "node:assert";
import { createLexeme } from "../../src/domain/lexicon/lexeme";
import { effectiveFeatures } from "../../src/domain/morphology/effective-features";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { GreekFormIndex } from "../../src/languages/ancient-greek/structured-index";
import { formatCoordinate } from "../../src/presentation/formatters/morphology";

const { registry, labels } = greekContext();
const adjective = createLexeme(registry, {
  id: "adj",
  lemma: "καλός",
  partOfSpeech: "adjective",
});
const space = adjective.morphology[0];
const build = () => new GreekFormIndex([adjective]);
// 从空表逐次加入坐标，防止把模板中的可能性误认成已学事实。
assert.equal(build().lookup("καλός").length, 0);
const singular = { number: "singular" };
const accusative = { ...singular, case: "accusative" };
space.record([
  { coordinate: { ...accusative, gender: "masculine" }, pattern: "καλόν" },
]);
assert.equal(build().lookup("καλόν").length, 1);
space.record(
  ["nominative", "accusative"].map((c) => ({
    coordinate: { ...singular, case: c, gender: "neuter" },
    pattern: "καλόν",
  })),
);
const index = build();
assert.equal(index.lookup("Καλὸν").length, 3);
assert.equal(index.query(accusative).length, 2);
const matches = index.analyze("καλόν", {
  gender: "neuter",
  case: "nominative",
});
assert.equal(matches.filter((m) => m.features.compatible).length, 1);
assert.equal(matches[0].features.conflicts.length, 2);
const fact = index.get({
  lexemeId: "adj",
  spaceId: space.id,
  coordinate: { gender: "masculine", case: "accusative", number: "singular" },
})!;
assert.equal(fact, matches[0].fact);
assert.ok(
  formatCoordinate(fact.template, fact.coordinate, labels).includes("宾格"),
);
assert.equal(index.query({ person: "third" }).length, 0);
assert.throws(() => new GreekFormIndex([adjective, adjective]), /重复词条/);
console.log(
  "PASS καλόν 从零到三个已学坐标，按特征筛选、乱序回查、重复 ID 拒绝",
);

const alpha = createLexeme(registry, {
  id: "alpha",
  lemma: "ἄλφα",
  partOfSpeech: "noun",
  properties: { gender: "neuter", declension: "indeclinable" },
});
alpha.morphology[0].record(
  ["nominative", "accusative"].map((c) => ({
    coordinate: { ...singular, case: c },
    pattern: "ἄλφα",
  })),
);
const letters = new GreekFormIndex([alpha]);
assert.equal(letters.lookup("ἄλφα").length, 2);
assert.equal(letters.query({ gender: "neuter", case: "accusative" }).length, 1);
const common = { gender: ["masculine", "feminine"] };
const narrowed = effectiveFeatures(common, singular, {
  gender: "feminine",
  person: "first",
});
assert.deepEqual(narrowed.values.gender, ["feminine"]);
assert.deepEqual(narrowed.unknown, ["person"]);
assert.equal(narrowed.compatible, false);
assert.deepEqual(common.gender, ["masculine", "feminine"]);
assert.equal(
  effectiveFeatures(common, { gender: "neuter" }).conflicts[0].source,
  "coordinate",
);
console.log("PASS ἄλφα 多格同形，通性局部收窄、未知特征与矛盾不改写属性");

const verb = createLexeme(registry, {
  id: "v",
  lemma: "λύω",
  partOfSpeech: "verb",
});
verb.morphology[0].record(
  ["middle", "passive"].map((voice) => ({
    coordinate: {
      ...singular,
      voice,
      tense: "present",
      mood: "indicative",
      person: "third",
    },
    pattern: "λύεται",
  })),
);
const verbs = new GreekFormIndex([verb]);
assert.equal(verbs.lookup("λύεται").length, 2);
assert.equal(
  verbs.query({ person: "third", tense: "present", voice: "middle" }).length,
  1,
);
console.log("PASS 五维动词同形中动和被动仍可独立查询");

// 仅用合成的开放空间隔离拼写行为，不依赖实际词性的默认模板。
const form = (id: string, lemma: string) =>
  createLexeme(registry, { id, lemma, partOfSpeech: "other" });
const words = new GreekFormIndex([
  form("e", "ἐστί(ν)* / ἐστιν*"),
  form("host", "ἄνθρωπος"),
  form("a", "τις*"),
  form("b", "τίς"),
]);
assert.equal(words.query().length, 4);
assert.equal(words.lookup("Ἐστιν").length, 1);
assert.equal(words.lookup("ἐστιν")[0].variants.length, 2);
assert.equal(words.lookup("ἐστὶ").length, 1);
assert.equal(words.lookup("ἄνθρωπός").length, 0);
assert.equal(words.candidates("ἄνθρωπός", "ἐστιν")[0].source, "host");
assert.deepEqual(
  words.candidates("τις").map((h) => h.source),
  ["spelling", "contrast"],
);
assert.equal(words.candidates("ἄνθρωπός", "τις").length, 0);
assert.equal(words.query().length, 4);
assert.throws(() => new GreekFormIndex([form("bad", "καί / invalid")]), /无效/);
console.log(
  "PASS 可选组与后附重音保留多条证据，τις/τίς 只提示，推导不增加事实",
);
