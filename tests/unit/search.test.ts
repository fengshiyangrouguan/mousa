import assert from "node:assert/strict";
import { lexemeQuery } from "../../src/ui/lexicon/search";
import { searchKey } from "../../src/languages/ancient-greek/search-key";

// 将原文输入与转写结果分开验证：θ 必须走前缀规则，th 则是两个字母。
const names = ["ἀγρός", "λόγος", "γράφω", "θεός", "ἄνθρωπος"];
function find(input: string) {
  const query = lexemeQuery(input);
  return names.filter((name) => query.matches(searchKey(name)));
}
for (const input of ["α", "Ἀ", "Ἀ".normalize("NFD"), " a "])
  assert.deepEqual(find(input), ["ἀγρός", "ἄνθρωπος"]);
assert.deepEqual(find("γρ"), ["ἀγρός", "γράφω"]);
assert.deepEqual(find("θ"), ["θεός"]);
assert.deepEqual(find("th"), ["θεός", "ἄνθρωπος"]);
assert.deepEqual(find("  "), names);
console.log("PASS: 单字母按转写前的字母数严格匹配开头，多字母允许包含");
