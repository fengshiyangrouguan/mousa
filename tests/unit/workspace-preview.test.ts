import assert from "node:assert/strict";
import { markPreview, releasePreview } from "../lab/preview";
const { JSDOM } = require("jsdom");
const root: HTMLElement = new JSDOM(
  `<div><p>ἀγρῷ <em>ἀγρῷ</em> <a>λόγος</a> ἀγρῷ.</p></div>`,
).window.document.querySelector("div");
const original = root.innerHTML;
const link = root.querySelector("a");
const line = "ἀγρῷ *ἀγρῷ* [[λόγος]] ἀγρῷ.";
const raw = ["# 试读", "", line + " ^lx-first", "", line + " ^lx-second"].join(
  "\r\n",
);
const marks = markPreview(root, raw, 4, 4);
assert.deepEqual(
  marks.map((m) => m.word.ordinal),
  [1, 2, 4],
);
for (const { word } of marks) {
  assert.equal(word.blockId, "lx-second");
  assert.equal(raw.slice(word.start, word.end), word.form);
}
assert.equal(root.querySelector("a span"), null);
assert.equal(markPreview(root, raw, 4, 4).length, 0);
releasePreview(marks);
assert.equal(root.innerHTML, original);
assert.equal(root.querySelector("a"), link);
console.log("PASS: 阅读视图按块号和词序区分重复词，保留双链、强调和原 DOM");
assert.equal(markPreview(root, line + "\n" + line, 0, 0).length, 0);
assert.equal(markPreview(root, "λόγος ἀγρῷ ἀγρῷ", 0, 0).length, 0);
assert.equal(root.innerHTML, original);
root.textContent = "ἀγρῷ ἀγρῷ ἀγρῷ";
const plain = markPreview(root, root.textContent, 0, 0);
assert.equal(plain.length, 3);
assert.equal(root.textContent, "ἀγρῷ ἀγρῷ ἀγρῷ");
releasePreview(plain);
assert.equal(root.childNodes.length, 1);
console.log("PASS: 无法对齐时不装饰；同一文本节点多次出现可完整还原");
