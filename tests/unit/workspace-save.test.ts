import assert from "node:assert/strict";
import { DocumentDraft } from "../../src/application/document-session";
import {
  loadWorkspaceNote,
  saveWorkspaceNote,
} from "../../src/adapters/markdown/workspace-save";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import { LabNotes } from "../lab/notes";
import type { App } from "obsidian";

const rules = { ...greekContext(), spellings: greekSpellings };
const raw =
  "# ἀγρός\n\n#名词 #形容词\n\n## 释义\n\n**01**　释义：田地<br>\n英文释义：field ^sense-01\n";
const original = {
  id: "field",
  label: "ἀγρός",
  keys: ["ἀγρός"],
  text: raw,
  senseId: "01",
};
const draft = new DocumentDraft(original);
draft.text += "\n## 随笔\n[[第二变格法]]\n";
assert.equal(saveWorkspaceNote(raw, raw, draft, rules), draft.text);
const form = {
  spaceId: "pos:noun:nominal",
  pattern: "ἀγρῷ",
  coordinates: [{ case: "dative", number: "singular" }],
};
draft.setForm("noun", form);
const first = saveWorkspaceNote(raw, raw, draft, rules);
const snapshot = loadWorkspaceNote(first, rules.registry);
assert.equal(snapshot.text, draft.text);
assert.equal(snapshot.morphology!.spaces.length, 1);
assert.equal(snapshot.morphology!.spaces[0].cells[0].pattern, "ἀγρῷ");
const next = new DocumentDraft({ ...original, ...snapshot });
next.setForm("noun", {
  ...form,
  pattern: "ἀγροῖς",
  coordinates: [{ case: "dative", number: "plural" }],
});
next.setForm("adjective", {
  spaceId: "pos:adjective:gendered-nominal",
  pattern: "ἀγρῷ",
  coordinates: [{ case: "dative", number: "singular", gender: "masculine" }],
});
const second = saveWorkspaceNote(first, first, next, rules);
assert.deepEqual(
  loadWorkspaceNote(second, rules.registry).morphology!.spaces.map(
    (s) => s.cells.length,
  ),
  [2, 1],
);
assert.equal(snapshot.morphology!.spaces[0].cells.length, 1);
assert.throws(
  () => saveWorkspaceNote(first, second, next, rules),
  /已在其他窗口/,
);
next.text = next.text.replace("#形容词", "");
assert.throws(() => saveWorkspaceNote(first, first, next, rules), /恢复/);
next.text = snapshot.text + "\n重复 ^sense-01\n";
assert.throws(() => saveWorkspaceNote(first, first, next, rules), /重复/);
console.log("PASS: 工作台只写正文、跨词性追加、重开、原快照不变与冲突保护");
const openRaw = "# οὐ\n\n#副词\n";
const open = new DocumentDraft({ id: "o", text: openRaw });
open.setForm("adverb", {
  spaceId: "pos:adverb:variant",
  coordinates: [],
  pattern: "οὐκ",
  note: "元音前",
});
const saved = loadWorkspaceNote(
  saveWorkspaceNote(openRaw, openRaw, open, rules),
  rules.registry,
);
assert.deepEqual(
  saved.morphology!.spaces[0].cells.map((c) => c.pattern),
  ["οὐ", "οὐκ"],
);
assert.equal(saved.morphology!.spaces[0].cells[1].note, "元音前");
console.log("PASS: 开放词形仅在明确录入后创建原型，分析随词形恢复");

// 使用同一个内存文件模拟先创建、再打开、第三方改写后拒绝覆盖。
async function roundtrip() {
  let disk = "";
  const file = {
    path: "Moûsa Lab 词条/Lab - ἀγρός.md",
    parent: { path: "Moûsa Lab 词条" },
    basename: "Lab - ἀγρός",
  };
  const app = {
    workspace: { getLeavesOfType: () => [] },
    vault: {
      getMarkdownFiles: () => (disk ? [file] : []),
      getAbstractFileByPath: () => null,
      createFolder: async () => {},
      create: async (path: string, text: string) => {
        assert.equal(path, file.path);
        disk = text;
      },
      read: async () => disk,
      getFileByPath: () => file,
      process: async (_: unknown, fn: (value: string) => string) => {
        disk = fn(disk);
      },
    },
  } as unknown as App;
  const lab = new LabNotes(app);
  const [first] = await lab.load([original]);
  assert.equal(disk, "");
  const chosen = new DocumentDraft(first);
  chosen.setForm("noun", form);
  await lab.save(chosen);
  const [again] = await lab.load([original]);
  assert(!again.text.includes("mousa-morphology"));
  assert(again.keys.includes("ἀγρῷ"));
  const edit = new DocumentDraft(again);
  edit.text += "\n个人笔记";
  await lab.save(edit);
  assert(disk.includes("个人笔记"));
  const before = disk;
  await assert.rejects(lab.save(edit), /变化/);
  assert.equal(disk, before);
  const native = new LabNotes(app, file.path);
  disk += "\n## 课后\n用户笔记\n";
  assert(await native.organize(file as import("obsidian").TFile));
  assert(disk.indexOf("用户笔记") < disk.indexOf("```mousa-morphology"));
  assert.equal(await native.organize(file as import("obsidian").TFile), false);
  console.log("PASS: 原生保存后仅在需要时整理机器区，重复事件不重写");
  console.log("PASS: Lab 保存路径、重读词形检索键、隐藏机器块与并发写保护");
}
void roundtrip();

// 同一套格位选择既能修正拼写，也能新增同形或移动原格，三者都在副本上验证。
const from = form.coordinates[0];
const to = { case: "genitive", number: "singular" };
const correction = new DocumentDraft({ ...original, ...snapshot });
const edit = (
  move: boolean,
  coordinates: typeof form.coordinates,
  pattern = "ἀγροῦ",
) => {
  correction.setForm("noun", {
    ...form,
    source: { at: from, move },
    coordinates,
    pattern,
  });
  return loadWorkspaceNote(
    saveWorkspaceNote(first, first, correction, rules),
    rules.registry,
  ).morphology!.spaces[0];
};
assert.equal(edit(false, []).get(from)?.pattern, "ἀγροῦ");
assert.equal(edit(false, [to], "ἀγρῷ").cells.length, 2);
const moved = edit(true, [to]);
assert.equal(moved.get(from), undefined);
assert.equal(moved.get(to)?.pattern, "ἀγροῦ");
assert.throws(() => edit(true, []), /一个空格/);
assert.throws(() => edit(true, [to, from]), /一个空格/);
assert.equal(snapshot.morphology!.spaces[0].get(from)?.pattern, "ἀγρῷ");
const conflict = new DocumentDraft({
  ...original,
  ...loadWorkspaceNote(second, rules.registry),
});
conflict.setForm("noun", {
  ...form,
  source: { at: from, move: true },
  coordinates: [{ case: "dative", number: "plural" }],
});
assert.throws(
  () => saveWorkspaceNote(second, second, conflict, rules),
  /不能覆盖/,
);
const protectedNote =
  first + '<!-- mousa:word ["block",1,"ἀγρῷ","ref","01"] -->\n';
assert.throws(
  () => saveWorkspaceNote(protectedNote, protectedNote, correction, rules),
  /历史引用/,
);
console.log("PASS: 同形追加、原格修改和移格分离，目标冲突及历史引用阻止误写");
const openStored = saveWorkspaceNote(openRaw, openRaw, open, rules);
const revised = new DocumentDraft({ id: "o", ...saved });
const changeOpen = (pattern: string) => {
  revised.setForm("adverb", {
    spaceId: "pos:adverb:variant",
    coordinates: [],
    source: {
      at: saved.morphology!.spaces[0].cells[1].coordinate,
      move: false,
    },
    pattern,
    note: "修改后的分析",
  });
  return saveWorkspaceNote(openStored, openStored, revised, rules);
};
assert.throws(() => changeOpen("οὐ"), /重复/);
assert.equal(
  loadWorkspaceNote(changeOpen("οὐκ"), rules.registry).morphology!.spaces[0]
    .cells[1].note,
  "修改后的分析",
);
console.log("PASS: 开放词形可修改分析，但不能覆盖原型");
