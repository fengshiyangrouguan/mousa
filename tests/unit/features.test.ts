import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { loadFeatures } from "../../src/adapters/language-pack/features";
import { loadLabels } from "../../src/adapters/language-pack/labels";
import { featureLabel } from "../../src/presentation/localization";

// 直接读取仓库中真实的定义，而不是在测试里另造一份相同的枚举。
const read = (path: string) =>
  readFileSync(`language-packs/grc/${path}.yaml`, "utf8");
const definitions = read("features");
const grc = loadFeatures("grc", definitions);
const zh = loadLabels(grc, read("locales/zh-CN"));
const en = loadLabels(grc, read("locales/en-US"));
assert.deepEqual([...zh.keys()].sort(), [...en.keys()].sort());
assert.equal(featureLabel(zh, en, "case", "dative"), "与格");
assert.equal(featureLabel(zh, en, "case", "dative", true), "与");
assert.equal(featureLabel(en, zh, "case", "dative", true), "Dat.");
assert.equal(featureLabel(new Map(), zh, "case", "dative"), "与格");
assert.equal(featureLabel(en, zh, "variant", "local-42"), "local-42");
// 通性是本地化组合，而非第四种性。只有完整集合命中；未知与其他组合不能误显示。
const both = Object.freeze(["masculine", "feminine"]);
assert.equal(featureLabel(zh, en, "gender", both), "通性");
assert.equal(featureLabel(zh, en, "gender", [...both].reverse(), true), "通");
assert.equal(featureLabel(en, zh, "gender", both), "Common");
assert.equal(featureLabel(zh, en, "gender", []), "");
assert.equal(featureLabel(zh, en, "gender", ["masculine"]), "阳性");
assert.equal(
  featureLabel(zh, en, "gender", [...both, "neuter"]),
  "阳性 / 阴性 / 中性",
);
assert.throws(() => loadLabels(grc, "gender.common: {name: test}"), /翻译键/);
assert.throws(
  () => loadLabels(grc, "gender.masculine+masculine: {name: test}"),
  /翻译键/,
);
assert.throws(
  () =>
    loadLabels(
      grc,
      "gender.masculine+feminine: {name: A}\ngender.feminine+masculine: {name: B}",
    ),
  /重复组合/,
);
// 模板可限制轴，但不能损坏词条属性和其他模板共享的枚举。
const gender = grc.get("gender");
assert.equal(grc.resolveAxis({ feature: "gender" }), gender);
assert.equal(
  grc.resolveAxis({ feature: "gender", allowedValues: ["neuter"] }).values
    .length,
  1,
);
assert.equal(gender.values.length, 3);
assert.equal(grc.get("variant").mode, "open");
assert.throws(
  () => grc.resolveAxis({ feature: "case", allowedValues: ["singular"] }),
  /grc.case.singular/,
);
assert.throws(
  () => grc.resolveAxis({ feature: "case", allowedValues: [] }),
  /局部约束/,
);
assert.throws(
  () => grc.resolveAxis({ feature: "variant", allowedValues: ["lemma"] }),
  /开放轴/,
);
assert.throws(
  () => loadFeatures("grc", definitions + "\n" + definitions),
  /重复特征/,
);
assert.throws(
  () => loadFeatures("grc", "- {id: case, mode: enum, values: [a, a]}"),
  /重复取值/,
);
assert.throws(
  () => loadFeatures("grc", "- {id: case, mode: enum, values: []}"),
  /枚举不能为空/,
);
assert.throws(
  () => loadFeatures("grc", "- {id: case, mode: bad, values: []}"),
  /三个字段/,
);
assert.throws(() => loadLabels(grc, "case.fake: {name: test}"), /翻译键/);
// 另一语言的同名特征不共用值，也不改变之前已经加载的定义。
const other = loadFeatures(
  "demo",
  "- {id: case, mode: enum, values: [custom]} ",
);
assert.equal(other.get("case").values[0].id, "custom");
assert.throws(() => other.get("gender"), /demo.gender/);
assert.equal(grc.get("case").values.length, 5);
console.log("PASS: 特征注册、语言包隔离、轴约束、双语长短名、回退与异常输入");
