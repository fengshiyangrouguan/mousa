import { strict as assert } from "node:assert";
import { createLexeme } from "../../src/domain/lexicon/lexeme";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { structuredEntry } from "../../src/adapters/markdown/structured-entry";
import { bindReading } from "../../src/adapters/markdown/reading-binding";
import { Relations, summarize, start, end } from "../../src/legacy/lesson";
import { SourceIndex } from "../../src/application/source-index";

// 模拟手工维护形态块：声明一个带可选尾音的格位，不把所有展开写法当作学习事件。
const { registry } = greekContext();
const entry = createLexeme(registry, {
  id: "test",
  lemma: "εἰμί",
  partOfSpeech: "verb",
});
entry.morphology[0].record([
  {
    coordinate: {
      person: "third",
      number: "singular",
      mood: "indicative",
      tense: "present",
      voice: "active",
    },
    pattern: "ἐστί(ν)*",
  },
]);
const doc = {
  name: "εἰμί",
  raw: structuredEntry(entry, registry).replace(/\n/g, "\r\n"),
  meta: entry,
};
const lesson = `ἐστι ἐστίν. ^lx-test\n${start}\n${end}\n## 五、个人笔记与疑问\n`;
const load = () => new Relations([], [doc], []);
const first = load().index.get("ἐστι")[0];
assert(!summarize("初读", lesson, load()).includes("[[εἰμί]]"));
doc.raw = bindReading(
  first.entry.structured!,
  { form: "ἐστι", ordinal: 1 },
  "lx-test",
  "初读",
  {
    entry: first.entry,
    ref: first.ref!,
    sense: "01",
    learnForm: true,
    learnSense: false,
  },
);
assert(!/(?<!\r)\n/.test(doc.raw));
const summary = summarize("初读", lesson, load());
assert.equal(summary.split("ἐστί(ν)*").length, 2);
assert.equal(summarize("初读", summary, load()), summary);
assert(
  !summarize("复读", lesson.replace("lx-test", "lx-next"), load()).includes(
    "[[εἰμί]]",
  ),
);
const sources = new SourceIndex(["改名.md"]);
sources.add("改名.md", lesson);
doc.raw = sources.repair(doc.raw, false, true)!;
assert(summarize("改名", lesson, load()).includes("[[εἰμί]]"));
assert.equal(load().index.resolve("ἐστι", "lx-test", 1)?.label, first.label);
console.log("PASS 结构化可移动尾音只汇总一次，跨课不误标，改名与 CRLF 保留");

// 不同格式的候选不能分别决出两个唯一答案；只有具体词次的人工选择有优先权。
const mixed = new Relations(
  [],
  [doc, { name: "旧词", meta: { lemma: "ἐστι" }, raw: "" }],
  [],
);
assert.equal(mixed.index.resolve("ἐστι"), undefined);
assert.equal(mixed.index.resolve("ἐστι", "lx-test", 1)?.entry.name, "εἰμί");
doc.raw = doc.raw.replace("ἐστί(ν)*", "invalid");
const broken = load().index;
assert.equal(broken.issues.length, 1);
assert.equal(broken.get("εἰμί").length, 0);
console.log("PASS 新旧格式同形冲突不强选，错误形态块不退回旧词头");
