import { inspectOwnership } from "../../src/application/workspace-morphology";
import assert from "node:assert/strict";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { GreekFormIndex } from "../../src/languages/ancient-greek/structured-index";
import {
  workspaceSpace,
  workspaceOwner,
  collectWorkspaceFacts,
} from "../../src/application/workspace-morphology";
import {
  createMorphologyBlock,
  readMorphology,
} from "../../src/adapters/markdown/morphology-block";
import { MorphologySpace } from "../../src/domain/morphology/space";
const { registry } = greekContext();
const page = (part: string) =>
  workspaceSpace(registry, part, "gendered-nominal");
const index = (morphology: MorphologySpace[]) =>
  new GreekFormIndex([
    {
      id: "test",
      languagePack: "grc",
      lemma: "ὁ",
      partOfSpeech: "article",
      properties: {},
      senses: [],
      morphology,
    },
  ]);
const adj = page("adjective"),
  article = page("article");
const open = workspaceSpace(registry, "adverb", "variant");
assert.equal(
  collectWorkspaceFacts(registry, undefined, [adj, article, open]),
  undefined,
);
assert.equal(index([]).lookup("ὁ").length, 0);
assert.throws(() =>
  readMorphology("```mousa-morphology\nschema: 1\nspaces: []\n```", registry),
);
console.log("PASS: 预览不初始化原型，零事实无块无命中，旧坏块仍报错");
// 人为构造同一拼写和坐标，验证词性归属而非语言学分析。
const cell = {
  coordinate: { gender: "masculine", case: "nominative", number: "singular" },
  pattern: "ὁ",
};
article.record([cell]);
const first = collectWorkspaceFacts(registry, undefined, [adj, article])!;
assert.equal(first.spaces.length, 1);
adj.record([cell]);
const both = collectWorkspaceFacts(registry, first, [adj])!;
const saved = readMorphology(createMorphologyBlock(both, registry), registry)!;
assert.deepEqual(
  saved.spaces.map((s) => workspaceOwner(registry, s)),
  ["article", "adjective"],
);
const hits = index([...saved.spaces]).lookup("ὁ");
assert.equal(hits.length, 2);
assert.notEqual(hits[0].fact.spaceId, hits[1].fact.spaceId);
assert.throws(() => collectWorkspaceFacts(registry, saved, [adj]), /覆盖/);
const prior = new MorphologySpace("legacy", article.template);
const old = {
  spaces: [prior],
  views: { keep: [{ spaceId: "legacy", coordinate: cell.coordinate }] },
};
assert.equal(workspaceOwner(registry, prior), undefined);
assert.equal(collectWorkspaceFacts(registry, old, [open]), old);
assert.equal(collectWorkspaceFacts(registry, old, [adj])?.views, old.views);
assert.throws(() => workspaceSpace(registry, "noun", "variant"));
console.log(
  "PASS: 两词性同模板、同拼写、同坐标经 YAML 往返仍有两个候选，保留历史引用",
);

assert.equal(
  inspectOwnership(registry, "article", old).get("legacy"),
  "article",
);
assert.throws(() => inspectOwnership(registry, "noun", old), /不符/);
assert.throws(
  () => inspectOwnership(registry, "article", { spaces: [prior, article] }),
  /重复模板/,
);
assert.equal(
  inspectOwnership(registry, "article", saved).get(adj.id),
  "adjective",
);
console.log("PASS: 旧空间只读归属遵循原词性，拒绝模板冲突与重复页面");
