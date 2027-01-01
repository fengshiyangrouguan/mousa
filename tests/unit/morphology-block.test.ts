import { strict as assert } from "node:assert";
import { greekSource } from "../fixtures/greek";
import { loadTemplates } from "../../src/adapters/language-pack/templates";
import {
  decodeMorphology,
  encodeMorphology,
} from "../../src/adapters/markdown/morphology-codec";
import {
  readMorphology,
  createMorphologyBlock,
  editMorphology,
  skipLegacyProcessing,
} from "../../src/adapters/markdown/morphology-block";
import { parseLegacyEntry } from "../../src/adapters/markdown/legacy-entry";
import { projectSpace } from "../../src/domain/morphology/projection";

const { registry } = loadTemplates(greekSource);
const decode = (source: string) => decodeMorphology(source, registry);
const noun = `schema: 1
spaces:
  - id: n
    templateId: nominal
    templateVersion: "1"
    cells:
      - coordinate: {case: dative, number: plural}
        pattern: ἀγροῖς`;
const block = (yaml: string) => "```mousa-morphology\n" + yaml + "\n```";
// 重排布局后读取完全相同的数据，只交换行列，不改变事实身份。
const swapped = loadTemplates({
  ...greekSource,
  morphology: greekSource.morphology.replace(
    "rows: case, columns: number",
    "rows: number, columns: case",
  ),
}).registry;
const reloaded = decodeMorphology(noun, swapped).spaces[0];
assert.equal(
  reloaded.get({ number: "plural", case: "dative" })?.pattern,
  "ἀγροῖς",
);
assert.deepEqual([...projectSpace(reloaded)][0].rows, [
  "singular",
  "dual",
  "plural",
]);
assert.equal(reloaded.cells.length, 1);
console.log("PASS 形态块按命名坐标恢复，不依赖布局");

const verb = decode(`schema: 1
spaces:
  - id: finite
    templateId: finite-verb
    templateVersion: "1"
    cells:
      - coordinate: {tense: present, voice: passive, mood: indicative, person: third, number: singular}
        pattern: λύεται
      - coordinate: {tense: present, voice: middle, mood: indicative, person: third, number: singular}
        pattern: λύεται
  - id: inf
    templateId: infinitive
    templateVersion: "1"
    cells: []
views:
  摘录:
    - spaceId: finite
      coordinate: {tense: present, voice: middle, mood: indicative, person: third, number: singular}
    - spaceId: inf
      coordinate: {tense: present, voice: active}`);
const encoded = encodeMorphology(verb, registry);
assert.equal(encodeMorphology(decode(encoded), registry), encoded);
assert.deepEqual(
  [...projectSpace(verb.spaces[0])].map((s) => s.at.voice),
  ["middle", "passive"],
);
assert.equal(verb.spaces[1].cells.length, 0);
assert.equal(verb.views?.摘录.length, 2);
assert.throws(
  () => decode(encoded.replace("spaceId: inf", "spaceId: gone")),
  /不存在/,
);
assert.throws(
  () => decode(encoded.replace("voice: active", "voice: bogus")),
  /非法/,
);
console.log("PASS 多空间、同形切片、跨空间引用与未学格位");

const initial = decode(`schema: 1
spaces:
  - id: adverb
    templateId: variant
    templateVersion: "1"
    cells:
      - coordinate: {variant: lemma}
        pattern: οὐ`);
const prefix =
  "\uFEFF---\ntitle: 📝\n---\n````md\n" +
  block(noun) +
  "\n````\n<!--\n" +
  block(noun) +
  "\n-->\n";
const suffix = "\n## 个人笔记\n保留尾部空格  ";
const crlf = (s: string) => s.replace(/\n/g, "\r\n");
const raw =
  crlf(prefix) +
  createMorphologyBlock(initial, registry, "\r\n") +
  crlf(suffix);
const append = (source: string) =>
  editMorphology(source, source, registry, ({ spaces: [s] }) => {
    s.addValue("variant", "v-1");
    s.record([
      {
        coordinate: { variant: "v-1" },
        pattern: "οὐκ / οὐχ",
        note: "我的说明\n```\n# 不要当作注释",
      },
    ]);
  });
const updated = append(raw);
assert.ok(updated.startsWith(crlf(prefix)) && updated.endsWith(crlf(suffix)));
assert.doesNotMatch(updated, /(?<!\r)\n/);
const restored = readMorphology(updated, registry)!.spaces[0];
assert.deepEqual(restored.openValues, { variant: ["v-1"] });
assert.equal(restored.cells[1].pattern, "οὐκ / οὐχ");
assert.equal(restored.cells[1].note, "我的说明\n```\n# 不要当作注释");
assert.equal(initial.spaces[0].cells.length, 1);
assert.equal(readMorphology(prefix, registry), undefined);
assert.equal(
  readMorphology(block(noun).replaceAll("```", "~~~~"), registry)?.spaces
    .length,
  1,
);
const star = decode(noun.replace("ἀγροῖς", "ἐστί(ν)*"));
assert.equal(
  decode(encodeMorphology(star, registry)).spaces[0].cells[0].pattern,
  "ἐστί(ν)*",
);
console.log("PASS 开放值与事实一同写入，保留拼写表达式、换行及区块外原文");

for (const broken of [
  "schema: 1\nspaces: []",
  noun.replace("1", "2"),
  noun.replace('"1"', '"9"'),
  noun.replace('"1"', "1"),
  noun.replace("nominal", "missing"),
  noun.replace("dative", "wrong"),
  noun.replace("ἀγροῖς", "—"),
  noun + "\nextra: []",
  noun + "\nschema: 1",
  noun.replace("id: n", "id: &id n").replace("ἀγροῖς", "*id"),
  noun + noun.slice(noun.indexOf("\n  - id")),
  noun + noun.slice(noun.indexOf("\n      - coordinate")),
])
  assert.throws(() => decode(broken), broken);
const annotated = block(noun + " # 不丢失注释");
assert.equal(
  editMorphology(annotated, annotated, registry, () => {}),
  annotated,
);
assert.throws(
  () =>
    editMorphology(annotated, annotated, registry, (d) =>
      d.spaces[0].record([
        {
          coordinate: { case: "nominative", number: "singular" },
          pattern: "ἀγρός",
        },
      ]),
    ),
  /注释/,
);
assert.throws(() => editMorphology(raw, raw + " ", registry, () => {}), /变化/);
assert.throws(() => append(prefix), /找不到/);
assert.throws(() => append(raw + "\n" + block(noun)), /多个/);
assert.throws(() => append(block(noun).slice(0, -3)), /闭合/);
// 词形尚未录入或身份损坏时，绝不能退回旧解析器把词典形冒充已学事实。
for (const text of [
  raw,
  "# οὐ\n<!-- mousa:id example -->",
  "# οὐ\n<!-- mousa:id -->",
  block(noun).slice(0, -3),
]) {
  assert(skipLegacyProcessing(text));
  assert.equal(parseLegacyEntry("οὐ", text, { lemma: "οὐ" }), null);
}
assert.equal(
  parseLegacyEntry("οὐ", "# οὐ", { languagePack: "grc", lemma: "οὐ" }),
  null,
);
assert.equal(parseLegacyEntry("οὐ", raw, { lemma: "οὐ" }), null);
assert.ok(parseLegacyEntry("οὐ", "# οὐ", { lemma: "οὐ", 词性: "副词" }));
console.log("PASS 版本、坐标、注释、冲突与旧版隔离保护");
