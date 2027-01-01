import { strict as assert } from "node:assert";
import { parse } from "yaml";
import { tokens } from "../../src/adapters/markdown/reading-text";
import { lessonEntry } from "../../src/adapters/markdown/lesson-entry";
import { readingIndex } from "../../src/application/reading-index";
import { originRecords } from "../../src/adapters/markdown/origins";

// 不依赖弹窗，直接检查词形编译、词次身份与 Markdown 持久化组合后的行为。
const first = lessonEntry(
  {
    kind: "create",
    entry: {
      lemma: "εἰμί",
      tags: ["动词"],
      sense: { id: "01", ref: "", zh: "是", en: "be" },
    },
    day: "2027-01-01",
    draft: {
      spaceId: "pos:verb:finite-verb",
      pattern: "ἐστί(ν)*",
      coordinates: [
        {
          person: "third",
          number: "singular",
          voice: "active",
          mood: "indicative",
          tense: "present",
        },
      ],
    },
  },
  tokens("ἐστιν")[0],
  "lx-a",
  "甲",
  [],
);
const doc = { ...first, meta: parse(first.raw.split("---")[1]) };
const idx = readingIndex([doc]);
// 正文标题属于个人笔记，不得让它覆盖文件名或成为一个自动识别的形式。
assert.doesNotMatch(first.raw, /^# /m);
const renamed = readingIndex([
  { ...doc, name: "λόγος", raw: doc.raw + "\n# 我的备注\n" },
]);
assert.equal(renamed.entries[0].structured.lexeme.lemma, "λόγος");
assert.equal(
  renamed.entries[0].structured.lexeme.id,
  idx.entries[0].structured.lexeme.id,
);
assert.equal(renamed.get("λόγος").length, 0);
const match = idx.get("ἐστι")[0];
assert(match.ref);
assert.equal(idx.get("εἰμί").length, 0);
const result = lessonEntry(
  {
    kind: "existing",
    name: first.name,
    data: match.entry.structured!,
    sense: { id: "01", zh: "是", en: "be", ref: match.ref },
  },
  tokens("ἐστι")[0],
  "lx-b",
  "乙",
  [doc],
);
assert.deepEqual(
  [...originRecords(result.raw)].map((r) => r.origin[2]),
  ["甲", "甲"],
);
assert.equal(result.raw.match(/mousa:word/g)?.length, 2);
assert.equal(result.raw.match(/pattern:/g)?.length, 1);
console.log("PASS 课文建词后可移动尾音与失重音共用一个格位，跨课不重复首见");

// 一维原型初始化不是学习来源。第一次见的是异形，后续主动确认原型才有第二条格位首见。
const variant = lessonEntry(
  {
    kind: "create",
    entry: {
      lemma: "οὐ",
      tags: ["副词"],
      sense: { id: "01", ref: "", zh: "不", en: "not" },
    },
    day: "2027-01-01",
    draft: {
      spaceId: "pos:adverb:variant",
      pattern: "οὐκ",
      note: "元音前",
      coordinates: [],
    },
  },
  tokens("οὐκ")[0],
  "lx-c",
  "丙",
  [],
);
const v = { ...variant, meta: parse(variant.raw.split("---")[1]) };
const vi = readingIndex([v]);
const proto = vi.get("οὐ")[0];
assert(proto.ref);
assert.deepEqual(
  Object.keys(v.meta).sort(),
  ["tags", "首见单元", "首见例句", "学习日期"].sort(),
);
assert(!proto.entry.structured!.origins.has(proto.ref));
const bound = lessonEntry(
  {
    kind: "existing",
    name: v.name,
    data: proto.entry.structured!,
    sense: { id: "01", zh: "不", en: "not", ref: proto.ref },
  },
  tokens("οὐ")[0],
  "lx-d",
  "丁",
  [v],
);
assert.deepEqual(
  [...originRecords(bound.raw)]
    .filter((r) => r.origin[0] === "form")
    .map((r) => r.origin[2]),
  ["丙", "丁"],
);
console.log("PASS 开放原型不提前首见、只生成标准属性、异形与原型分课登记");
