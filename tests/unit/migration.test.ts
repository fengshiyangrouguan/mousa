import { strict as assert } from "node:assert";
import { previewLegacy } from "../../src/migrations/legacy-preview";
import { preflight, status, type Source } from "../../src/migrations/preflight";
import { start, end } from "../../src/application/lesson";
// 全部为合成笔记，不需要开发者本地的 Obsidian 库。
function doc(lemma: string, pos: string, body: string): Source {
  return {
    name: lemma,
    path: lemma + ".md",
    meta: { lemma, 词性: pos },
    raw: `## 释义\n**01**　释义：测试\n英文释义：test ^sense-01\n\n${body}\n`,
  };
}
function preview(d: Source) {
  const issues = { review: [] as string[], errors: [] as string[] };
  const result = previewLegacy(d, issues);
  assert.deepEqual(issues, { review: [], errors: [] });
  return result;
}
const noun = doc(
  "ἀγρός",
  "名词",
  "## 变格\n| 格 | 复数 | 双数 | 单数 |\n|---|---|---|---|\n| 与格 Dat. | ἀγροῖς | | |",
);
noun.meta.性 = "通性";
const n = preview(noun);
assert.deepEqual(n.entry.properties.gender, ["masculine", "feminine"]);
assert.equal(n.index.lookup("ἀγρός").length, 0);
assert.equal(n.index.lookup("ἀγροῖς")[0].fact.coordinate.number, "plural");
for (const pos of ["冠词", "形容词", "代词"])
  assert.equal(
    preview(
      doc(
        "ὁ",
        pos,
        "## 变格\n| 格 | 双数 |\n|---|---|\n| 阳性 · 主格 Nom. | τώ |",
      ),
    ).index.lookup("τώ")[0].fact.coordinate.number,
    "dual",
  );
assert.match(
  preview(
    doc(
      "οὐ",
      "副词",
      "## 补充词形\n| 词形 | 使用说明 |\n|---|---|\n| οὐκ | 环境说明 |",
    ),
  ).yaml,
  /环境说明/,
);
const verb = doc(
  "εἰμί",
  "动词",
  "### 现在 · 主动 · 直陈式\n| 人称 | 单数 |\n|---|---|\n| 第三人称 | ἐστί(ν)* |",
);
assert.equal(preview(verb).index.lookup("ἐστι").length, 1);
assert.match(
  preview(
    doc(
      "λύω",
      "动词",
      "## 六个主要形式\n| 系统 | 形式 |\n|---|---|\n| 现在主动 | λύω |\n\n### 现在 · 主动 · 直陈式\n| 人称 | 单数 |\n|---|---|\n| 第一人称 | λύω |",
    ),
  ).yaml,
  /主要形式/,
);
console.log("PASS P5 旧表映射、通性、开放说明、主要形式和词头隔离");
// 第二个词是后附词。若只为第一个词建立索引，附加重音会使有效记录被误报。
const host = doc(
  "κλῆρος",
  "名词",
  "## 变格\n| 格 | 单数 |\n|---|---|\n| 主格 Nom. | κλῆρος |",
);
const binding = ["lx-test", 1, "κλῆρός", "变格\r · 主格 Nom. · 单数"];
host.raw += `<!-- mousa:word ${JSON.stringify([...binding, "01"])} -->\n<!-- mousa:first ["sense","01","A","lx-test",1] -->\n`;
const lesson: Source = {
  name: "A",
  path: "A.md",
  meta: {},
  raw: `κλῆρός ἐστι. ^lx-test\n${start}\n## 二、本课生词\n| [[κλῆρος]] | κλῆρος | 测试 |\n${end}\n## 五、个人笔记与疑问\n<!-- lexis:form ${JSON.stringify(binding)} -->\n`,
};
const input = [host, verb];
const saved = JSON.stringify([input, lesson]);
const pass = preflight(input, [lesson]);
assert.deepEqual(pass, preflight(input, [lesson]));
assert.deepEqual(
  pass.lessons,
  preflight([...input].reverse(), [lesson]).lessons,
);
assert.equal(JSON.stringify([input, lesson]), saved);
assert.equal(pass.lessons[0].mapped, 1);
assert.deepEqual(pass.items[0].review, []);
assert.deepEqual(pass.issues, []);
assert.equal(preflight([host], [lesson]).lessons[0].mapped, 0);
assert.equal(status(preflight(input, [lesson, lesson]).lessons[1]), "无法映射");
assert.equal(
  status(
    preflight(
      [{ ...host, raw: host.raw + "<!-- mousa:word ??? -->" }],
      [lesson],
    ).items[0],
  ),
  "无法映射",
);
assert.equal(
  status(
    preflight([{ ...noun, raw: noun.raw.replace("| 格 |", "| 未知 |") }], [])
      .items[0],
  ),
  "无法映射",
);
assert.equal(
  status(
    preflight([{ ...verb, raw: verb.raw.replace("主动", "中／被动") }], [])
      .items[0],
  ),
  "需人工确认",
);
assert.equal(
  preflight(input, [
    { ...lesson, raw: lesson.raw.replace("κλῆρός ἐστι", "ἐστι") },
  ]).lessons[0].mapped,
  0,
);
console.log("PASS P5 跨词上下文、旧换行、重复执行、冲突与错位保护");
