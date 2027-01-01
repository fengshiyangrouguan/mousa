import assert from "node:assert/strict";
import { passage, resolveWord, type NoteHit } from "../lab/reading";
import { LabNotes } from "../lab/notes";
import { DocumentDraft } from "../../src/application/document-session";
import {
  clearOccurrence,
  planOccurrence,
  workspaceFacts,
} from "../../src/adapters/markdown/workspace-reading";
import {
  loadWorkspaceNote,
  saveWorkspaceNote,
} from "../../src/adapters/markdown/workspace-save";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import type { App } from "obsidian";
const rules = { ...greekContext(), spellings: greekSpellings };
const sentence = "ὁ γεωργὸς ἐν τῷ ἀγρῷ ἐργάζεται.";
const words = passage(
  `# 试读\n\n${sentence} ^lx-test\n\nἀγρῷ ἀγρῷ.\n\n\x60\x60\x60\nἀγρῷ\n\x60\x60\x60`,
);
const at = words[4];
assert.equal(at.blockId, "lx-test");
assert.equal(at.form, "ἀγρῷ");
assert.equal(at.ordinal, 5);
assert.equal(words.length, 8);
assert.equal(words[7].ordinal, 2);
assert.equal(passage(sentence + "\n" + sentence).length, 0);
assert.equal(
  passage("新段落\n" + sentence)[4].blockId,
  passage(sentence)[4].blockId,
);
const text =
  "# ἀγρός\n\n#名词\n\n## 释义\n\n**01**　释义：土地<br>\n英文释义：field ^sense-01\n\n**02**　释义：田野<br>\n英文释义：country ^sense-02\n";
const plan = (raw: string, sense = "02") =>
  planOccurrence(raw, at, "ἀγρῷ", sense, rules, "lab-unique");
const bound = plan(text).commit("");
assert(!bound.includes("mousa-morphology"));
assert.equal(loadWorkspaceNote(bound, rules.registry, rules).text, text);
assert.equal(plan(bound).commit(""), bound);
const hit = (raw: string): NoteHit => ({
  id: "sample",
  path: "sample.md",
  label: "ἀγρός",
  facts: workspaceFacts(raw, rules),
});
assert.equal(resolveWord([hit(bound)], at).gloss?.id, "02");
assert.equal(resolveWord([hit(bound)], words[6]).chosen, undefined);
assert.equal(hit(bound).facts.origins.length, 1);
assert.equal(
  resolveWord([hit(clearOccurrence(bound, at))], at).chosen,
  undefined,
);
assert.equal(hit(clearOccurrence(bound, at)).facts.origins.length, 1);
console.log(
  "PASS: 从句中定位词序，纯义项绑定不造形态，重复保存幂等，解除不删首见",
);
const draft = new DocumentDraft({ id: "a", text });
draft.setForm("noun", {
  spaceId: "pos:noun:nominal",
  pattern: "ἀγρῷ",
  coordinates: [
    { case: "dative", number: "singular" },
    { case: "genitive", number: "singular" },
  ],
});
const added = saveWorkspaceNote(bound, bound, draft, rules);
const options = plan(added).analyses;
assert.equal(options.length, 2);
assert.throws(() => plan(added).commit("unknown"));
const picked = plan(added).commit(options[1].ref);
assert.equal(resolveWord([hit(picked)], at).analysis?.ref, options[1].ref);
assert.equal(resolveWord([hit(picked)], words[7]).analysis, undefined);
assert.equal(resolveWord([hit(picked)], words[7]).gloss?.id, "01");
const cleared = clearOccurrence(picked, at);
assert(!resolveWord([hit(cleared)], at).chosen?.manual);
assert(resolveWord([hit(cleared)], at).chosen);
assert.equal(hit(cleared).facts.origins.length, 2);
assert.equal(resolveWord([hit(cleared), hit(cleared)], at).chosen, undefined);
assert.throws(() => resolveWord([hit(picked), hit(picked)], at), /多个词条/);
console.log("PASS: 同形候选必须消歧，清除恢复自动识别，多词条无默认绑定");
async function run() {
  const file = {
    path: "Moûsa Lab 词条/Lab - ἀγρός.md",
    parent: { path: "Moûsa Lab 词条" },
    basename: "Lab - ἀγρός",
  };
  let disk = added;
  const app = {
    vault: {
      getMarkdownFiles: () => [file],
      read: async () => disk,
      getFileByPath: () => file,
      process: async (_: unknown, fn: (raw: string) => string) => {
        disk = fn(disk);
      },
    },
    workspace: { getLeavesOfType: () => [] },
  } as unknown as App;
  const notes = new LabNotes(app);
  const [item] = await notes.load([]);
  const mismatch = new DocumentDraft(item);
  mismatch.senseId = "01";
  mismatch.setForm("noun", {
    spaceId: "pos:noun:nominal",
    pattern: "ἀγρός",
    coordinates: [{ case: "nominative", number: "singular" }],
  });
  let confirmed = false;
  await notes.save(mismatch, {
    at: words[1],
    choose: async (items) => {
      assert.equal(items.length, 0);
      confirmed = true;
      return undefined;
    },
    check: () => {},
  });
  assert(confirmed);
  assert.equal(disk, added);
  console.log("PASS: 填入其他词形时先确认，取消不落盘");
  const current = new DocumentDraft(item);
  current.senseId = "02";
  await notes.save(current, {
    at,
    choose: async () => undefined,
    check: () => {},
  });
  assert.equal(disk, added);
  await assert.rejects(
    notes.save(current, {
      at,
      choose: async () => options[1].ref,
      check: () => {
        throw Error("原句变化");
      },
    }),
    /原句变化/,
  );
  assert.equal(disk, added);
  await notes.save(current, {
    at,
    choose: async () => options[1].ref,
    check: () => {},
  });
  assert.equal(disk, picked);
  await notes.load([]);
  await notes.clear(at);
  assert.equal(disk, cleared);
  console.log("PASS: 实验库词次写入、消歧取消、陈旧原句拒写和单次清除");
}
void run();
