import { strict as assert } from "node:assert";
import { workspaceSpace } from "../../src/application/workspace-morphology";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { createMorphologyBlock } from "../../src/adapters/markdown/morphology-block";
import { bindReading } from "../../src/adapters/markdown/reading-binding";
import { Relations, summarize, start, end } from "../../src/application/lesson";
import { SourceIndex } from "../../src/application/source-index";

// 模拟手工维护形态块：声明一个带可选尾音的格位，不把所有展开写法当作学习事件。
const { registry } = greekContext();
const space = workspaceSpace(registry, "verb", "finite-verb");
space.record([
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
  raw: [
    "---",
    "tags: [动词]",
    "---",
    "# εἰμί",
    "## 释义",
    "**01**　释义：  ",
    "英文释义： ^sense-01",
    createMorphologyBlock({ spaces: [space] }, registry),
    "<!-- mousa:id test -->",
    "",
  ]
    .join("\r\n")
    .replace(/\r?\n/g, "\r\n"),
  meta: { tags: ["动词"] },
};
// 即使形态块完整，旧 YAML 也不能替代文末身份或成为另一条索引路径。
const old = new Relations(
  [],
  [
    {
      ...doc,
      raw: doc.raw.replace("<!-- mousa:id test -->", ""),
      meta: {
        id: "test",
        languagePack: "grc",
        lemma: "εἰμί",
        partOfSpeech: "verb",
      },
    },
  ],
  [],
);
assert.equal(old.index.get("ἐστι").length, 0);
assert.match(old.index.issues[0], /离线迁移/);
assert.equal(start, "<!-- mousa:lesson -->");
assert.equal(end, "<!-- /mousa:lesson -->");
const lesson = `ἐστι ἐστίν. ^lx-test\n${start}\n${end}\n## 五、个人笔记与疑问\n`;
const load = () => new Relations([], [doc], []);
// 只有成对的新界标可以授权替换课末生成区，正文中的旧注释不授予写权限。
for (const raw of [
  lesson.replaceAll("mousa:lesson", "lexis:lesson"),
  lesson.replace(end, ""),
  lesson + start,
])
  assert.equal(summarize("初读", raw, load()), raw);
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

// 历史词头不能再挤入候选；同时上报问题，阻止残缺索引覆盖原汇总。
const mixed = new Relations(
  [],
  [doc, { name: "旧词", meta: { lemma: "ἐστι" }, raw: "" }],
  [],
);
assert.equal(mixed.index.resolve("ἐστι")?.entry.name, "εἰμί");
assert.match(mixed.index.issues[0], /旧词：.*离线迁移/);
assert.equal(mixed.index.resolve("ἐστι", "lx-test", 1)?.entry.name, "εἰμί");
doc.raw = doc.raw.replace("ἐστί(ν)*", "invalid");
const broken = load().index;
assert.equal(broken.issues.length, 1);
assert.equal(broken.get("εἰμί").length, 0);
console.log("PASS 旧表隔离不污染候选，错误形态块不退回旧词头");

// 只有义项的紧凑词条仍有身份。正文即使包含旧表头，也不能把示例误索引成事实。
const empty = {
  name: "οὐ",
  meta: { tags: ["小品词"] },
  raw: "---\ntags: [小品词]\n---\n# οὐ\n\n## 个人笔记\n| 词形 | 分析 |\n| --- | --- |\n| οὐκ | 例子 |\n<!-- mousa:id no-cells -->\n",
};
const sparse = new Relations([], [empty], []).index;
assert.deepEqual(sparse.issues, []);
assert.equal(sparse.entries[0].structured?.facts.size, 0);
assert.equal(sparse.get("οὐκ").length, 0);
const invalid = new Relations(
  [],
  [{ ...empty, raw: empty.raw.replace("id no-cells", "id") }],
  [],
).index;
assert.equal(invalid.issues.length, 1);
assert.equal(invalid.entries.length, 0);
console.log("PASS P7 无围栏的紧凑词条不走旧表，损坏身份隔离");
