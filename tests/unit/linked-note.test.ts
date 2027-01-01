import assert from "node:assert/strict";
import {
  linkRange,
  linkedPath,
  parseTargets,
} from "../../src/adapters/markdown/linked-note";
const [target] = parseTargets(
  "- {label: 自定义, folder: 我的笔记/例子, tags: [语言/例子]}",
);
assert.equal(linkedPath(target, " λόγος.md "), "我的笔记/例子/λόγος.md");
for (const name of ["", "..", "../词条", "a|b", "a#b", "CON"])
  assert.throws(() => linkedPath(target, name));
for (const folder of ["../外部", ".obsidian", "/绝对", "a//b"])
  assert.throws(() =>
    parseTargets(`- {label: 测试, folder: ${folder}, tags: [测试]}`),
  );
assert.deepEqual(linkRange(" 词干 abc", 0, 4, 2), {
  start: 1,
  end: 3,
  name: "词干",
});
assert.deepEqual(linkRange(" 词干 abc", 0, 4, 6), {
  start: 6,
  end: 6,
  name: "",
});
assert.deepEqual(linkRange("a\nb", 0, 3, 1), { start: 1, end: 1, name: "" });
console.log("PASS: 自定义右键注册表、路径校验和右键命中范围");
