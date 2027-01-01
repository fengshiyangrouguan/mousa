import assert from "node:assert/strict";
import { parse } from "yaml";
import { addStudyProperties } from "../../src/adapters/markdown/study-properties";
import { expandTemplate } from "../../src/adapters/markdown/workspace-template";
import { LabNotes } from "../lab/notes";
import { DocumentDraft } from "../../src/application/document-session";
import type { App } from "obsidian";
const at = {
  path: "01 Reading/课文.md",
  blockId: "lx-one",
  ordinal: 1,
  form: "τις",
  sentence: 'τις· "原句: #1"',
};
const meta = (text: string) => parse(text.split("---")[1]);
const body = "# τις\r\n\r\n#代词\r\n";
const day = "2027-01-01";
const created = addStudyProperties(body, at, day);
assert.deepEqual(meta(created), {
  首见单元: "[[01 Reading/课文]]",
  首见例句: "[[01 Reading/课文#^lx-one]]",
  学习日期: day,
});
assert(created.endsWith(body));
assert.equal(
  addStudyProperties(created, { ...at, path: "另一篇.md" }, "2027-02-01"),
  created,
);
const alone = addStudyProperties(body, undefined, day);
assert.deepEqual(meta(alone), { 学习日期: day });
const plain = addStudyProperties(alone, {
  ...at,
  blockId: "lab:试读.md:临时地址",
});
assert.equal(meta(plain).首见例句, at.sentence);
assert.equal(meta(plain).学习日期, day);
console.log(
  "PASS: 仅三项学习属性，首见不随重绑变化，无块号使用原句，独立建档不伪造来源",
);
const user = "---\ntags: [代词] # 个人标签\n学习日期: 2026-12-30\n---\n# τις";
const enriched = addStudyProperties(user, at, day);
assert(enriched.endsWith(user.slice(4)));
assert.equal(meta(enriched).学习日期, "2026-12-30");
const empty = addStudyProperties(
  "---\n首见单元:\n首见例句:\n学习日期:\n---\n# τις",
  at,
  day,
);
assert.deepEqual(meta(empty), meta(created));
assert.throws(
  () => expandTemplate("---\n状态: 已确认\n---\n# {{lemma}}", "τις"),
  /确认状态/,
);
console.log(
  "PASS: 保留用户标签、注释和指定日期，允许模板预留空字段，拒绝复制旧状态",
);
async function run() {
  let disk = "";
  const file = { path: "Moûsa Lab 词条/Lab - τις.md", basename: "Lab - τις" };
  const app = {
    vault: {
      getMarkdownFiles: () => (disk ? [file] : []),
      read: async () => disk,
      getFileByPath: (p: string) => (p === file.path ? file : null),
      getAbstractFileByPath: () => null,
      createFolder: async () => {},
      create: async (_: string, raw: string) => {
        disk = raw;
      },
      process: async (_: unknown, fn: (raw: string) => string) => {
        disk = fn(disk);
      },
    },
    workspace: { getLeavesOfType: () => [] },
  } as unknown as App;
  const notes = new LabNotes(app);
  const fresh = notes.newCandidate("τις", assert.fail);
  const draft = new DocumentDraft(await fresh.prepare!());
  const binding = { at, check: () => {}, choose: async () => undefined };
  await notes.save(draft, binding);
  const original = meta(disk);
  assert.deepEqual(Object.keys(original), ["首见单元", "首见例句", "学习日期"]);
  assert.match(original.学习日期, /^\d{4}-\d{2}-\d{2}$/);
  assert(!disk.includes("mousa-morphology"));
  const [target] = await notes.load([]);
  await notes.save(new DocumentDraft(target), {
    ...binding,
    at: { ...at, blockId: "lx-two", path: "课文二.md" },
  });
  assert.deepEqual(meta(disk), original);
  assert(disk.includes("lx-two"));
  console.log(
    "PASS: 新建只绑义项后重开并关联下一课，词条首见不变，隐藏词次正常增加",
  );
}
void run();
