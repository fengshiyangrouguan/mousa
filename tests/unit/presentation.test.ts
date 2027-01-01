import { strict as assert } from "node:assert";
import {
  presentHover,
  type HoverEntry,
} from "../../src/presentation/models/hover-card";
import { formatCoordinate } from "../../src/presentation/formatters/morphology";
import { greekContext } from "../../src/languages/ancient-greek/pack";

// 不启动 Obsidian 或 jsdom：译名、候选与证据规则应能单独验证。
const { registry, labels } = greekContext();
const template = registry.template("nominal");
const reverse = { number: "plural", case: "dative" };
assert.equal(formatCoordinate(template, reverse, labels), "与格 · 复数");
assert.equal(formatCoordinate(template, reverse, labels, true), "与复");
const word = {
  mode: "word" as const,
  canManage: false,
  candidates: ["甲", "乙", "甲"],
};
const ambiguous = presentHover(word);
assert.equal(ambiguous.hint, "候选：甲 / 乙 · 或新建词条");
assert.deepEqual(
  ambiguous.toolbar?.items.map((i) => i.action),
  ["word"],
);
assert.deepEqual(
  presentHover({
    ...word,
    mode: "sentence",
    canManage: true,
  }).toolbar?.items.map((i) => i.action),
  ["extract", "related"],
);
const entry: HoverEntry = {
  lemma: "例",
  attributes: [],
  parents: [],
  senses: [{ id: "01", zh: "默认含义", en: "" }],
  fallback: { zh: "不应显示", en: "" },
  labels: ["甲", "乙"],
  evidence: [
    { label: "甲", variants: [{ enclitic: true, steps: ["后附失重音"] }] },
    { label: "乙", variants: [{ enclitic: false, steps: [] }] },
  ],
};
const show = (changes: Partial<HoverEntry>) =>
  presentHover({ ...word, entry: { ...entry, ...changes } })
    .lines.map((l) => l.text)
    .join("\n");
assert.match(show({}), /默认含义/);
assert.doesNotMatch(show({ bound: "02" }), /默认含义|不应显示/);
assert.match(show({ chosen: "失效" }), /候选：甲 \/ 乙/);
assert.doesNotMatch(show({}), /后附词/);
assert.match(show({ chosen: "甲" }), /后附词 · Enclitic · 失重音/);
console.log("PASS 无 DOM 的坐标长短名、悬浮动作、义项回退与证据筛选");
