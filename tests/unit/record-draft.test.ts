import { strict as assert } from "node:assert";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import { MorphologySpace } from "../../src/domain/morphology/space";
import { recordDraft } from "../../src/domain/morphology/record-draft";
import { projectSpace } from "../../src/domain/morphology/projection";

const { registry } = greekContext();
// 用合成的开放空间验证展开算法，不要求该模式属于某一个固定词性。
const space = new MorphologySpace("test", registry.template("variant"));
const append = (pattern: string) =>
  recordDraft(
    [space],
    { spaceId: "test", pattern, coordinates: [] },
    greekSpellings,
  );
assert.equal(append("ἐστί(ν)*"), "recorded");
for (const surface of ["ἐστί", "ἐστὶν", "ἐστι", "Ἐστιν"])
  assert.equal(append(surface), "covered");
assert.throws(() => append("ἐστιν / οὐκ"), /部分拼写/);
assert.throws(() => append("οὐκ / error"), /无效/);
assert.deepEqual(space.openValues, { variant: ["v-1"] });
assert.equal(space.cells.length, 1);
assert.equal(append("οὐκ / οὐχ"), "recorded");
assert.equal(append("οὐχ"), "covered");
console.log(
  "PASS 开放形态按括号、后附、斜杠展开比对，混合重复和无效输入不产生孤立 ID",
);

const verb = new MorphologySpace("verb", registry.template("finite-verb"));
const focus = { tense: "present", voice: "middle", mood: "indicative" };
assert.equal([...projectSpace(verb)].length, 0);
assert.deepEqual(
  [...projectSpace(verb, focus)].map((table) => table.at),
  [focus],
);
assert.throws(
  () => [...projectSpace(verb, { ...focus, voice: "nonexistent" })],
  /切片/,
);
assert.equal(verb.cells.length, 0);
console.log("PASS 编辑器聚焦未学切片不生成事实，非法切片被拒绝");
