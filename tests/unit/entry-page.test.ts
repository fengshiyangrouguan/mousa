import assert from "node:assert/strict";
import { greekEntryLayout } from "../../src/languages/ancient-greek/entry-layout";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { workspaceSpace } from "../../src/application/workspace-morphology";
import { renderEntryTables } from "../../src/ui/morphology/entry-renderer";
import { encodeMorphology } from "../../src/adapters/markdown/morphology-codec";
import { DocumentDraft } from "../../src/application/document-session";
import { LabNotes } from "../lab/notes";
import type { App } from "obsidian";
const { JSDOM } = require("jsdom");
const root: HTMLElement = new JSDOM(
  "<div></div>",
).window.document.querySelector("div");
const context = greekContext();
const space = (part: string, id: string) =>
  workspaceSpace(context.registry, part, id);
const finite = space("verb", "finite-verb"),
  inf = space("verb", "infinitive"),
  participle = space("verb", "participle");
const at = {
  tense: "present",
  voice: "active",
  person: "second",
  number: "plural",
};
finite.record(
  ["indicative", "imperative"].map((mood) => ({
    coordinate: { ...at, mood },
    pattern: "λύετε",
  })),
);
participle.record([
  {
    coordinate: {
      tense: "present",
      voice: "active",
      gender: "feminine",
      case: "dative",
      number: "plural",
    },
    pattern: "λυούσαις",
  },
]);
const data = { spaces: [finite, inf, participle] };
const snapshot = encodeMorphology(data, context.registry);
const draw = (dual = false) =>
  renderEntryTables(root, data, context, greekEntryLayout, dual, () => "verb");
draw();
let tables = root.querySelectorAll("table");
assert.equal(tables.length, 2);
assert.equal(tables[0].caption?.textContent, "现在 · 主动");
assert.deepEqual(
  Array.from(tables[0].rows[0].cells, (c) => c.textContent),
  ["人称", "直陈式", "命令式", "虚拟式", "祈愿式"],
);
assert.deepEqual(
  Array.from(tables[0].tBodies[0].rows[1].cells, (c) => c.textContent),
  ["第二人称", "", "λύετε", "", "λύετε", "", "", "", ""],
);
assert.deepEqual(
  Array.from(tables[1].rows[0].cells, (c) => c.textContent),
  ["格", "阳性", "阴性", "中性"],
);
assert.equal(tables[1].tBodies[0].rows[2].cells[4].textContent, "λυούσαις");
draw(true);
tables = root.querySelectorAll("table");
assert.equal(tables[0].rows[0].cells[1].colSpan, 3);
assert.equal(tables[1].tBodies[0].rows[2].cells[6].textContent, "λυούσαις");
assert.equal(encodeMorphology(data, context.registry), snapshot);
inf.record([
  { coordinate: { tense: "present", voice: "active" }, pattern: "λύειν" },
]);
draw();
const table = root.querySelectorAll("table")[1];
assert.equal(table.caption?.textContent, "不定式");
assert.equal(table.tHead?.rows.length, 1);
assert.equal(table.tBodies[0].rows[0].cells[1].textContent, "λύειν");
console.log(
  "PASS: 限定式跨语气同形、分词三性列与双数切换不修改事实，不定式独立且空表隐藏",
);
const pronoun = space("pronoun", "gendered-four-case"),
  noun = space("noun", "nominal");
const nom = { case: "nominative", number: "singular" };
pronoun.record([
  { coordinate: { ...nom, gender: "masculine" }, pattern: "αὐτός" },
]);
noun.record([{ coordinate: nom, pattern: "ἀγρός" }]);
renderEntryTables(
  root,
  { spaces: [pronoun, noun] },
  context,
  greekEntryLayout,
  false,
  (id) => id.split(":")[1],
);
tables = root.querySelectorAll("table");
assert.equal(tables[0].tBodies[0].rows.length, 4);
assert.equal(tables[1].tBodies[0].rows.length, 5);
assert.equal(tables[1].rows[0].cells.length, 3);
assert(!root.textContent?.includes("pos:"));
console.log("PASS: 代词四格、普通名词五格，多个词性不泄漏空间 ID");
async function standalone() {
  const file = {
    path: "Moûsa Lab 词条/Lab - ἀγρός.md",
    basename: "Lab - ἀγρός",
  };
  let disk = "# ἀγρός\n\n#名词\n",
    screen = disk;
  const app = {
    workspace: {
      getLeavesOfType: () => [{ view: { file, getViewData: () => screen } }],
    },
    vault: {
      getMarkdownFiles: () => [file],
      getFileByPath: () => file,
      read: async () => disk,
      process: async (_: unknown, fn: (v: string) => string) => {
        disk = fn(disk);
      },
    },
  } as unknown as App;
  const lab = new LabNotes(app, file.path);
  const [item] = await lab.load([]);
  const draft = new DocumentDraft(item);
  draft.setForm("noun", {
    spaceId: noun.id,
    coordinates: [nom],
    pattern: "ἀγρός",
  });
  screen += "未落盘";
  await assert.rejects(lab.save(draft), /尚未同步/);
  assert(!disk.includes("mousa-morphology"));
  screen = disk;
  await lab.save(draft);
  assert(disk.includes("mousa-morphology"));
  assert(!disk.includes("mousa:word") && !disk.includes("mousa:first"));
  console.log(
    "PASS: 独立词条从零录入第一格，不制造课文事件，拒绝覆盖未同步缓冲区",
  );
}
void standalone();
