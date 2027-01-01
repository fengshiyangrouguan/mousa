import { strict as assert } from "node:assert";
import { parseLegacyEntry } from "../../src/migrations/legacy-entry";
import { formKey } from "../../src/languages/ancient-greek/normalization";
import { legacyCases } from "../fixtures/legacy";

// 锁定原始表头、旧标签与拼写展开结果。迁移后的显示可以改变，不能丢掉原始证据。
for (const [kind, lemma, row, pattern] of legacyCases) {
  const verb = kind === "动词";
  const title = verb ? "现在 · 主动 · 直陈式" : "变格";
  const count = verb ? "单数" : "复数";
  const raw = row
    ? `### ${title}
| ${verb ? "人称" : "格"} | ${count} |
|---|---|
|${row}|${pattern}|`
    : kind === "补充词形"
      ? `## 补充词形
|词形|使用说明|
|---|---|
|${pattern}|λόγος|`
      : "";
  const pos = kind === "补充词形" ? (lemma === "ἐκ" ? "介词" : "小品词") : kind;
  const entry = parseLegacyEntry(lemma, raw, { lemma, 词性: pos })!;
  const label = row
    ? `${title} · ${row} · ${count}`
    : kind === "介词"
      ? "词头"
      : "已确认";
  const surfaces =
    pattern === "ἐστί(ν)*" ? ["ἐστί", "ἐστίν", "ἐστι", "ἐστιν"] : [pattern];
  assert.deepEqual(
    new Set(entry.forms.keys()),
    new Set([lemma, ...surfaces].map(formKey)),
  );
  for (const surface of surfaces) {
    assert.equal(
      entry.forms.get(formKey(surface))?.get(label)?.[0]?.pattern,
      pattern,
      raw,
    );
  }
}
// 同形多解与仅收录的证据不能混淆；同一个格位不因补充表重复出现而多出候选。
const table = `## 变格
|格|单数|
|---|---|
|阳性 · 与格|τῷ|
|中性 · 与格|τῷ|

## 补充词形
|词形|使用说明|
|---|---|
|τῷ|说明|`;
assert.equal(
  parseLegacyEntry("ὁ", table, { lemma: "ὁ" })!.forms.get(formKey("τῷ"))?.size,
  2,
);
assert.equal(formKey("καὶ"), formKey("καί"));
console.log(
  `PASS: 旧格式 ${legacyCases.length} 组样本、同形多解、补充表去重及重音比较`,
);
