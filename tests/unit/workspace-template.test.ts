import assert from "node:assert/strict";
import type { App } from "obsidian";
import {
  expandTemplate,
  newEntryText,
  templatePath,
} from "../../src/adapters/markdown/workspace-template";
import { senses } from "../../src/adapters/markdown/senses";
import { planBlankSense } from "../../src/adapters/markdown/sense-editor";
import { workspaceTags } from "../../src/adapters/markdown/workspace-tags";
import { LabNotes } from "../lab/notes";
import { DocumentSession } from "../lab/session";
const personal = `---
学习日期: {{date}}
tags: [名词]
---
# {{lemma}}

## 释义

{{sense}}

## 词源
[[第二变格法]] #阳性 {{other}}
`;
const text = expandTemplate(
  "\uFEFF" + personal.replace(/\n/g, "\r\n"),
  "ἀγρός",
  new Date(2027, 0, 2, 23, 59),
);
assert(text.includes("学习日期: 2027-01-02"));
assert(text.includes("# ἀγρός"));
assert(text.includes("[[第二变格法]] #阳性 {{other}}"));
assert.deepEqual([...workspaceTags(text).tags], ["名词", "阳性"]);
assert.equal(senses(text)[0]?.id, "01");
assert.equal(planBlankSense(text).id, "02");
assert.equal(
  senses(expandTemplate("# {{lemma}}\n\n## 备注", "τις"))[0]?.id,
  "01",
);
assert.equal(
  senses(expandTemplate("# {{lemma}}\n\n## 释义\n\n## 备注", "τις")).length,
  1,
);
console.log(
  "PASS: 个人模板保留标签双链，按本地日历展开日期，省略义项时补齐首义并继续编号",
);
for (const bad of [
  "",
  personal + "{{sense}}",
  personal + "<!-- mousa:id old -->",
  personal + "^sense-01",
  personal + "```mousa-morphology\n```",
  personal.replace("学习日期", '"id"'),
  personal.replace("---\n#", "#"),
  personal.replace("## 释义", "## 备注"),
])
  assert.throws(() => expandTemplate(bad, "ἀγρός"));
async function run() {
  const warnings: string[] = [];
  const warn = (s: string) => warnings.push(s);
  const fallback = await newEntryText(async () => undefined, "τις", warn);
  assert.equal(warnings.length, 0);
  assert(fallback.startsWith("## 释义"));
  assert(!fallback.includes("# τις"));
  assert.equal(await newEntryText(async () => "无效", "τις", warn), fallback);
  assert.equal(warnings.length, 1);
  assert(warnings[0].includes(templatePath));
  console.log("PASS: 模板缺失回退默认草稿，损坏或含机器记录时拒绝复制并提示");
  const template = { path: templatePath },
    existing = { path: "Moûsa Lab 词条/Lab - οὐ.md", basename: "Lab - οὐ" };
  let reads = 0,
    content = personal,
    disk = "";
  const app = {
    vault: {
      getFileByPath: (path: string) =>
        path === templatePath ? template : undefined,
      getMarkdownFiles: () => [existing, template],
      read: async (file: unknown) => {
        if (file === template) {
          reads++;
          return content;
        }
        return "# οὐ\n不套模板";
      },
      getAbstractFileByPath: () => null,
      createFolder: async () => {},
      create: async (path: string, raw: string) => {
        assert.equal(path, "Moûsa Lab 词条/Lab - ἀγρός.md");
        disk = raw;
      },
    },
  } as unknown as App;
  const notes = new LabNotes(app);
  const [old] = await notes.load([]);
  const fresh = notes.newCandidate("ἀγρός", warn);
  assert.equal(reads, 0);
  assert.equal(old.text, "# οὐ\n不套模板");
  const session = new DocumentSession();
  const draft = session.select(await fresh.prepare!());
  draft.text += "我的备注";
  session.select(old);
  content += "新章节";
  assert.equal(session.select(await fresh.prepare!()).text, draft.text);
  assert.equal(reads, 1);
  assert.equal(disk, "");
  await notes.save(draft);
  assert.equal(disk, draft.text);
  assert(!disk.includes("mousa-morphology"));
  assert(!disk.includes("新章节"));
  const another = new LabNotes(app).newCandidate("τις", warn);
  assert((await another.prepare!()).text.includes("新章节"));
  assert.equal(reads, 2);
  console.log(
    "PASS: 新建首次选择才读模板，切回不重套，仅保存才建文件，新会话读取最新版本",
  );
}
void run();
