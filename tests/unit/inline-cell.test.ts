import assert from "node:assert/strict";
import { workspaceSpace } from "../../src/application/workspace-morphology";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import {
  createMorphologyBlock,
  readMorphology,
} from "../../src/adapters/markdown/morphology-block";
import {
  cellSource,
  editWorkspaceCell,
} from "../../src/adapters/markdown/workspace-cell";
import {
  clearOccurrence,
  planOccurrence,
} from "../../src/adapters/markdown/workspace-reading";
import { InlineCells } from "../../src/ui/morphology/inline-cell";
import { renderEntryTables } from "../../src/ui/morphology/entry-renderer";
import { greekEntryLayout } from "../../src/languages/ancient-greek/entry-layout";
import { LabNotes } from "../lab/notes";
import type { App, TFile } from "obsidian";
import { DocumentDraft } from "../../src/application/document-session";
const { JSDOM } = require("jsdom");
const rules = { ...greekContext(), spellings: greekSpellings };
const { registry } = rules;
const verb = workspaceSpace(registry, "verb", "finite-verb");
const first = {
  tense: "present",
  voice: "active",
  mood: "indicative",
  person: "second",
  number: "plural",
};
const second = { ...first, mood: "imperative" };
verb.record(
  [first, second].map((coordinate) => ({
    coordinate,
    pattern: "λύετε",
    note: "保留说明",
  })),
);
const body =
  "# λύω\r\n\r\n#动词\r\n\r\n## 释义\r\n\r\n**01**　释义：松开<br>\r\n英文释义：loose ^sense-01\r\n";
const raw =
  body + createMorphologyBlock({ spaces: [verb] }, registry, "\r\n") + "\r\n";
const ref = { spaceId: verb.id, coordinate: first };
const change = (s: string, v: string, coordinate = first) =>
  editWorkspaceCell(s, cellSource(s)!, { ...ref, coordinate }, v, rules);
const corrected = change(raw, "λύετε/λύετ");
const result = readMorphology(corrected, registry)!.spaces[0];
assert.equal(result.get(first)?.note, "保留说明");
assert.equal(result.get(second)?.pattern, "λύετε");
assert.throws(
  () => editWorkspaceCell(corrected, cellSource(raw)!, ref, "λύετε", rules),
  /已更新/,
);
assert.throws(() => change(raw, "λύετε/"), /无效/);
const removed = change(corrected, "");
assert(!readMorphology(removed, registry)!.spaces[0].get(first));
assert.equal(change(removed, "", second), body);
assert.equal(
  readMorphology(change(removed, "λύετε"), registry)!.spaces[0].cells.length,
  2,
);
console.log("PASS: 单格增改删保留同形其他格、说明及 CRLF，拒绝过期表与坏拼写");
const named =
  body +
  createMorphologyBlock(
    { spaces: [verb], views: { 重要形式: [ref] } },
    registry,
  );
assert.throws(() => change(named, ""), /视图引用/);
const at = {
  blockId: "lx-cell",
  ordinal: 1,
  path: "试读.md",
  sentence: "λύετε.",
  form: "λύετε",
};
const plan = planOccurrence(raw, at, "λύετε", "01", rules, "lab-test");
const linked = plan.commit(plan.analyses[0].ref);
assert.throws(() => change(linked, ""), /课文词次/);
assert.throws(() => change(linked, "λύω"), /已绑定/);
assert.throws(() => change(clearOccurrence(linked, at), ""), /首见记录/);
console.log("PASS: 清空前检查命名视图、词次和首见；已绑定拼写不能静默失配");
// 只删局部异形，不让被保留的另一行因为表格缩短而改号。
const variants = workspaceSpace(registry, "particle", "variant");
for (const key of ["v-1", "v-2"]) variants.addValue("variant", key);
variants.record(
  ["οὐ", "οὐκ", "οὐχ"].map((pattern, i) => ({
    coordinate: { variant: i ? `v-${i}` : "lemma" },
    pattern,
  })),
);
const negative =
  "# οὐ\n\n#小品词\n" + createMorphologyBlock({ spaces: [variants] }, registry);
const removeVariant = (variant: string) =>
  editWorkspaceCell(
    negative,
    cellSource(negative)!,
    { spaceId: variants.id, coordinate: { variant } },
    "",
    rules,
  );
assert.throws(() => removeVariant("lemma"), /原型/);
const remaining = readMorphology(removeVariant("v-1"), registry)!.spaces[0];
assert.deepEqual(remaining.openValues.variant, ["v-2"]);
assert.equal(remaining.get({ variant: "v-2" })?.pattern, "οὐχ");
console.log("PASS: 删除中间的开放异形不重编号，仍有异形时保留原型");
async function run() {
  const file = {
    path: "Moûsa Lab 词条/Lab - λύω.md",
    basename: "Lab - λύω",
  } as TFile;
  let disk = raw;
  const app = {
    workspace: { getLeavesOfType: () => [] },
    vault: {
      getMarkdownFiles: () => [file],
      getFileByPath: () => file,
      read: async () => disk,
      process: async (_: unknown, fn: (s: string) => string) => {
        disk = fn(disk);
      },
    },
  } as unknown as App;
  const lab = new LabNotes(app, file.path);
  const [item] = await lab.load([]);
  const draft = new DocumentDraft(item);
  draft.text += "\n工作台未保存的个人笔记";
  await lab.saveCell(file, cellSource(raw)!, ref, "ἐστί(ν)*");
  await assert.rejects(lab.save(draft), /变化/);
  assert(draft.text.includes("个人笔记"));
  const [fresh] = await lab.load([]);
  assert.equal(fresh.morphology!.spaces[0].get(first)?.pattern, "ἐστί(ν)*");
  assert(!disk.includes("mousa:word") && !disk.includes("mousa:first"));
  console.log("PASS: 原位编辑后工作台读取原表达式，旧草稿冲突拒写且不丢正文");
  const win = new JSDOM("<div></div>").window;
  const root: HTMLElement = win.document.querySelector("div");
  const warnings: string[] = [];
  let writes = 0;
  function draw() {
    const editor = new InlineCells({
      warn: (m) => warnings.push(m),
      save: async (address, v, next) => {
        await lab.saveCell(file, cellSource(disk)!, address, v);
        writes++;
        const updated = draw();
        if (next) updated.focus(next);
      },
    });
    renderEntryTables(
      root,
      readMorphology(disk, registry)!,
      rules,
      greekEntryLayout,
      false,
      () => "verb",
      editor.bind,
    );
    return editor;
  }
  draw();
  const cell = () => root.querySelector("table")!.tBodies[0].rows[1].cells[2];
  const input = () => root.querySelector("input")!;
  const key = async (key: string, shiftKey = false) => {
    input().dispatchEvent(
      new win.KeyboardEvent("keydown", { key, shiftKey, bubbles: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  };
  cell().click();
  assert.equal(input().value, "ἐστί(ν)*");
  input().value = "λύω";
  await key("Escape");
  assert.equal(writes, 0);
  cell().click();
  input().value = "λύετε/";
  await key("Enter");
  assert.equal(input().value, "λύετε/");
  assert.equal(writes, 0);
  input().value = "λύετε";
  await key("Tab");
  assert.equal(writes, 1);
  assert.equal(input().parentElement, cell().nextElementSibling);
  // 连续两次跨列写回，每次都替换整张表，再按反向 Tab 回到原地址。
  input().value = "λῦε";
  await key("Tab");
  assert.equal(
    input().parentElement,
    cell().nextElementSibling?.nextElementSibling,
  );
  await key("Tab", true);
  assert.equal(input().value, "λῦε");
  await key("Tab", true);
  assert.equal(input().value, "λύετε");
  input().value = "";
  await key("Enter");
  assert.equal(writes, 2);
  await key("Enter");
  assert.equal(writes, 3);
  assert(!readMorphology(disk, registry)!.spaces[0].get(first));
  assert.equal(warnings.length, 2);
  // 用真实一维表验证：同坐标的两个字段各自恢复焦点，展示提示不被误存进说明。
  disk = negative;
  draw();
  const row = (i: number) =>
    root.querySelector("table")!.tBodies[0].rows[i].cells;
  row(0)[1].click();
  assert.equal(input().value, "");
  await key("Escape");
  assert.equal(row(0)[1].textContent, "原型");
  row(1)[0].click();
  await key("Tab");
  assert.equal(input().parentElement, row(1)[1]);
  input().value = "元音前";
  await key("Tab", true);
  assert.equal(input().value, "οὐκ");
  assert.equal(row(1)[1].textContent, "元音前");
  await key("Tab");
  input().value = "";
  await key("Enter");
  const updated = readMorphology(disk, registry)!.spaces[0];
  assert.equal(updated.cells.length, 3);
  assert.equal(updated.get({ variant: "v-1" })?.note, undefined);
  assert.equal(updated.get({ variant: "v-1" })?.pattern, "οὐκ");
  assert.equal(warnings.length, 2);
  console.log("PASS 一维分析原位编辑、原型占位、双向 Tab、清空说明不删词形");
  console.log(
    "PASS: 模拟点击、原式回填、Esc、失败保留、跨组 Tab 与反向跳转、二次确认删除",
  );
}
void run();
