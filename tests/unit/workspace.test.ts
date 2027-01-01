import assert from "node:assert/strict";
import { DocumentSession } from "../../src/application/document-session";
import { noteEdit } from "../../src/adapters/obsidian/note-callout";
import { planBlankSense } from "../../src/adapters/markdown/sense-editor";
import { senses } from "../../src/adapters/markdown/senses";

const session = new DocumentSession();
const a = { id: "a", text: "原文", senseId: "01" };
const draft = session.select(a);
assert.equal(draft.form("冠词", "shared"), undefined);
assert(!draft.dirty);
draft.text = "未完成的修改";
draft.senseId = "02";
draft.setForm("冠词", { spaceId: "shared", coordinates: [], pattern: "A" });
draft.setForm("代词", { spaceId: "shared", coordinates: [], pattern: "B" });
const other = session.select({ id: "b", text: "另一词条" });
assert(!other.dirty);
assert.deepEqual(session.otherChanges, ["a"]);
assert.equal(session.select(a).text, "未完成的修改");
assert.equal(session.current?.senseId, "02");
assert.equal(draft.form("冠词", "shared")?.pattern, "A");
draft.clearForm("冠词", "shared");
assert.equal(draft.form("代词", "shared")?.pattern, "B");
session.cancel();
assert.equal(session.current, undefined);
assert.throws(() => session.select(a), /已关闭/);
assert.equal(a.text, "原文");
console.log("PASS: 候选、正文、义项与同模板的词性草稿隔离，取消阻止迟到回调");

for (const raw of [
  "",
  "## 释义",
  "## 释义\r\n\r\n## 自由笔记\r\n",
  "## 释义\n\n**01**　释义：田地<br>\n英文释义：field ^sense-01\n\n## 个人笔记\n[[旧#^sense-09]]",
]) {
  const { id, at, insert, cursor } = planBlankSense(raw);
  const value = raw.slice(0, at) + insert + raw.slice(at);
  assert.equal(value.slice(cursor, cursor + 4), "<br>");
  assert.equal(senses(value).at(-1)?.id, id);
  assert.equal(id, raw.includes("sense-09") ? "10" : "01");
  assert.equal(value.replace(insert, ""), raw);
  if (raw.includes("\r")) assert(!insert.match(/(?<!\r)\n/));
}
assert.throws(() => planBlankSense("## 释义\n## 释义"), /多个/);
console.log("PASS: 局部新增义项、历史编号避让、光标位置与原文换行");
assert.deepEqual(noteEdit("前后", 1, 1), {
  text: "\n\n> [!note]\n> \n\n",
  cursor: 15,
});
assert.equal(noteEdit("a\n\n[[b]]", 0, 8).text, "> [!note]\n> a\n> \n> [[b]]");
assert.equal(noteEdit("前\n\n后", 3, 3).text, "> [!note]\n> \n\n");
console.log("PASS: Note 空光标、跨行选择、双链和段落边界");
