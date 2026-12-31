import { strict as assert } from "node:assert";
import { createRequire } from "node:module";
import catalog from "../../markers.json";
import { greekSource, readGreek } from "../fixtures/greek";
import { loadTemplates } from "../../src/adapters/language-pack/templates";
import { loadLabels } from "../../src/adapters/language-pack/labels";
import { normalizeProperties } from "../../src/domain/lexicon/properties";
import { bindPropertySelect } from "../../src/ui/lexicon/property-select";

const { registry, markers } = loadTemplates(greekSource);
const zh = loadLabels(registry.features, readGreek("locales/zh-CN"));
const en = loadLabels(registry.features, readGreek("locales/en-US"));
assert.deepEqual(
  new Set(markers.keys()),
  new Set(Object.values(catalog).map((v) => v.id)),
);
const noun = registry.part("noun");
const gender = noun.properties[0];
const pair = ["masculine", "feminine"];
assert.deepEqual(gender.options, ["masculine", "neuter", "feminine", pair]);
assert.equal(noun.properties[1].options.length, 4);
assert.deepEqual(normalizeProperties(noun.properties, {}), {});
for (const bad of [
  "common",
  ["masculine", "neuter"],
  [],
  ["feminine", "feminine"],
])
  assert.throws(() => normalizeProperties(noun.properties, { gender: bad }));
assert.throws(() =>
  normalizeProperties(noun.properties, { declension: ["first", "second"] }),
);
assert.throws(() =>
  normalizeProperties(registry.part("adjective").properties, {
    gender: "masculine",
  }),
);

// 真实 DOM 单选控件：选通性 → 保存数组 → 反序恢复 → 切换语言 → 清空。无需解析译文。
const { JSDOM } = createRequire(__filename)("jsdom");
const dom = new JSDOM("<select multiple></select>");
const select: HTMLSelectElement = dom.window.document.querySelector("select");
let read = bindPropertySelect(select, gender, undefined, zh);
assert.equal(select.multiple, false);
assert.equal(read(), undefined);
assert.deepEqual(
  Array.from(select.options, (o) => o.textContent),
  ["—", "阳性", "中性", "阴性", "通性"],
);
select.selectedIndex = 4;
assert.deepEqual(read(), pair);
const saved = normalizeProperties(noun.properties, { gender: read()! });
assert.deepEqual(saved.gender, pair);
read = bindPropertySelect(select, gender, [...pair].reverse(), en);
assert.equal(select.selectedOptions[0].textContent, "Common");
assert.deepEqual(read(), pair);
select.selectedIndex = 2;
assert.equal(read(), "neuter");
select.selectedIndex = 0;
assert.equal(read(), undefined);
assert.throws(() => bindPropertySelect(select, gender, "common", zh));
dom.window.close();

assert.equal(
  registry.part("article").morphology[0],
  registry.part("adjective").morphology[0],
);
assert.deepEqual(
  registry.part("verb").morphology.map((t) => t.axes.length),
  [5, 2, 5],
);
for (const id of ["gendered-nominal", "gendered-four-case", "participle"]) {
  assert.equal(
    registry.template(id).axes.find((a) => a.id === "gender")?.values.length,
    3,
  );
}
assert.equal(registry.template("gendered-four-case").axes[1].values.length, 4);
assert.equal(registry.template("nominal").axes[0].values.length, 5);
assert.equal(registry.resolveSaved("grc", "nominal", "1"), noun.morphology[0]);
assert.throws(() => registry.resolveSaved("grc", "nominal", "0"), /兼容定义/);
assert.throws(() => registry.resolveSaved("other", "nominal", "1"), /兼容定义/);
// 故意破坏定义；错误必须在加载时暴露，而不是等用户点击后才发生。
for (const [before, after] of [
  ["rows: person", "rows: number"],
  ["[variant]", "[]"],
  ["axis: variant", "axis: gender"],
  ["analysisOrder: [case, number]", "analysisOrder: [case]"],
  ["dimensions: [case, number]", "dimensions: [fake, number]"],
]) {
  assert.throws(() =>
    loadTemplates({
      ...greekSource,
      morphology: greekSource.morphology.replace(before, after),
    }),
  );
}
for (const after of [
  "multiple: true",
  "options: []",
  "options: [common]",
  "options: [[feminine, masculine],[masculine, feminine]]",
]) {
  assert.throws(() =>
    loadTemplates({
      ...greekSource,
      pos: greekSource.pos.replace(
        "options: [masculine, neuter, feminine, [masculine, feminine]]",
        after,
      ),
    }),
  );
}
assert.throws(
  () =>
    loadTemplates({
      ...greekSource,
      pos: greekSource.pos.replace("[nominal]", "[missing]"),
    }),
  /形态模板/,
);
console.log(
  "PASS: 12 种词性、7 个模板、通性单选与双向回显、错误配置和版本隔离",
);
