// 在内存仓库中测试命令和写入路径，不向正式仓库写入任何测试资料。
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  yaml = require("yaml");
const { window } = new (require("jsdom").JSDOM)();
const document = window.document;
Object.assign(window.HTMLElement.prototype, {
  createEl(name, o = {}) {
    const e = document.createElement(name);
    Object.assign(e, o.attr);
    if (o.text) e.textContent = o.text;
    if (o.value !== undefined) e.value = o.value;
    this.append(e);
    return e;
  },
  addClass(s) {
    this.classList.add(s);
  },
  appendText(s) {
    this.append(s);
  },
  empty() {
    this.replaceChildren();
  },
});
let box,
  notices = [];
class Modal {
  constructor() {
    this.contentEl = document.createElement("div");
  }
  setTitle(t) {
    this.title = t;
  }
  open() {
    box = this.contentEl;
  }
  close() {}
}
class TFile {
  constructor(path) {
    this.path = path;
  }
  get basename() {
    return this.path.split("/").pop().slice(0, -3);
  }
}
const mock = {
  Modal,
  TFile,
  Plugin: class {},
  Notice: class {
    constructor(s) {
      notices.push(s);
    }
  },
  parseYaml: yaml.parse,
  normalizePath: (s) => s,
};
const Module = require("node:module"),
  load = Module._load;
Module._load = function (id, ...args) {
  return id === "obsidian" ? mock : load.call(this, id, ...args);
};
const P = require(process.env.MOUSA_TEST_BUNDLE || "../../main.js").default,
  plugin = new P(),
  files = new Map();
let active;
const vault = {
  async create(path, raw) {
    assert(!files.has(path));
    const f = new TFile(path);
    f.raw = raw;
    files.set(path, f);
    return f;
  },
  getAbstractFileByPath: (p) => files.get(p),
  getMarkdownFiles: () => [...files.values()],
  async read(f) {
    return f.raw;
  },
  async cachedRead(f) {
    return f.raw;
  },
  async process(f, fn) {
    f.raw = fn(f.raw);
  },
};
plugin.app = {
  vault,
  fileManager: {
    async renameFile(f, p) {
      files.delete(f.path);
      f.path = p;
      files.set(p, f);
    },
  },
  workspace: {
    getLeaf: () => ({
      openFile(f) {
        active = f;
      },
    }),
  },
};
function view(f, a = 0, z = a) {
  return {
    file: f,
    save: async () => {},
    editor: {
      getValue: () => f.raw,
      getCursor: (k) => (k == "from" ? a : z),
      posToOffset: (x) => x,
      offsetToPos: (x) => x,
      setValue: (x) => (f.raw = x),
      replaceRange: (s, a, b) =>
        (f.raw = f.raw.slice(0, a) + s + f.raw.slice(b)),
    },
  };
}
const controls = () => [
  ...box.querySelectorAll(
    "input:not([type=search]):not([data-field]):not([data-parent]),select:not([data-field]),textarea:not(.mousa-usage)",
  ),
];
async function ok() {
  const n = notices.length;
  await [...box.querySelectorAll("button")].at(-1).onclick();
  if (notices.length > n && notices.at(-1).startsWith("Moûsa ·"))
    throw Error(notices.at(-1));
}
(async () => {
  for (const name of fs.readdirSync("templates"))
    await vault.create(
      "90 Templates/" + name,
      fs.readFileSync("templates/" + name, "utf8"),
    );
  async function paste(unit, text) {
    plugin.importer();
    controls()[0].value = unit;
    controls().at(-1).value = text;
    await ok();
    return active;
  }
  // 直接通过插件的真实索引和汇总验证，测试资料不写入用户仓库。
  {
    const path = "02 Lexicon/ἀγρός.md";
    const item = await vault.create(
      path,
      `---
lemma: ἀγρός
首见单元: "[[重音课]]"
---
| 词形 | 分析 |
|---|---|
| ἀγρός | 主格 |
| Ἀγρὸς | 主格 |
| οὐ | 否定 |
| ᾧ | 测试 |
<!-- mousa:word ["lx-123",1,"ἀγρός","主格"] -->`,
    );
    let db = await plugin.index();
    for (const spelling of [
      "ἀγρός",
      "ἀγρὸς",
      "Ἀγρὸς",
      "ἈΓΡΌΣ",
      "ἈΓΡῸΣ".normalize("NFD"),
    ]) {
      assert.equal(db.get(spelling).length, 1);
      assert.equal(db.resolve(spelling)?.entry.name, "ἀγρός");
      assert.equal(db.candidates(spelling)[0], "ἀγρός");
    }
    assert.equal(db.resolve("Οὐ")?.entry.name, "ἀγρός");
    for (const spelling of [
      "ἁγρός",
      "ἀγρος",
      "ἄγρος",
      "ἀγρῶς",
      "ἀγρόν",
      "οὐκ",
      "ᾡ",
      "ὧ",
    ])
      assert.equal(db.resolve(spelling), undefined, spelling);
    const lesson = await vault.create(
      "01 Reading/重音课.md",
      `Ἀγρὸς ^lx-123
<!-- lexis:form ["lx-123",1,"ἀγρός","主格"] -->
<!-- lexis:lesson -->
<!-- /lexis:lesson -->
## 六、个人笔记与疑问`,
    );
    await plugin.refresh();
    assert(lesson.raw.includes("| [[ἀγρός]] | ἀγρός | — | 主格 |"));
    const other = await vault.create(
      "02 Lexicon/另一条.md",
      "---\nlemma: Ἀγρὸς\n---",
    );
    db = await plugin.index();
    assert.equal(db.resolve("ἀγρός"), undefined);
    assert.equal(db.resolve("Ἀγρὸς", "lx-123", 1)?.label, "主格");
    assert.equal(db.resolve("Ἀγρὸς", "lx-123", 2), undefined);
    for (const f of [item, other, lesson]) files.delete(f.path);
    console.log(
      "PASS: 大小写、词尾 sigma、锐重音、组合附标、保留原文、等价去重与局部消歧",
    );
  }
  // 先遇到宾格、再遇到带附加重音的主格；变位的两种词尾只认一条声明。
  {
    const noun = await vault.create(
      "02 Lexicon/κλῆρος.md",
      `---
lemma: κλῆρος
首见单元: 归并课
---
## 变格
| 格 | 单数 | 复数 |
|---|---|---|
| 主格 | κλῆρος | κλῆροι |
| 属格 | κλήρου | |
| 宾格 | κλῆρον | |`,
    );
    const verb = await vault.create(
      "02 Lexicon/εἰμί.md",
      `---
lemma: εἰμί
首见单元: 旧课
---
## 变位
| 人称 | 单数 |
|---|---|
| 第三人称 | ἐστί(ν)* |`,
    );
    const lesson = await vault.create(
      "01 Reading/归并课.md",
      `κλῆρον κλήρου κλῆροι κλῆρός ἐστιν κλῆρος ἐστι ^lx-123
<!-- lexis:form ["lx-123",5,"ἐστιν","仅收录"] -->
<!-- lexis:lesson -->
<!-- /lexis:lesson -->
## 五、个人笔记与疑问`,
    );
    await plugin.refresh();
    const rows = lesson.raw
      .split("\n")
      .filter((l) => /^\| (?:\[\[| \|)/.test(l));
    assert.deepEqual(
      rows.map((l) => l.split("|")[2].trim()),
      ["κλῆρος", "κλῆροι", "κλήρου", "κλῆρον", "ἐστί(ν)*"],
    );
    assert(rows[3].includes("变格 · 宾格 · 单数"));
    assert(rows[4].includes("变位 · 第三人称 · 单数"));
    for (const f of [noun, verb, lesson]) files.delete(f.path);
    console.log(
      "PASS: 词条声明归并、主单主复属单宾单排序、自动分析与可移动词尾",
    );
  }
  // 词形表达式测试：编译器不接收词头；任意表格、任意词条都使用相同的规则。
  {
    const temp = [];
    async function add(name, cell) {
      const item = await vault.create(
        `02 Lexicon/${name}.md`,
        `---\nlemma: ${name}\n---\n| 词形 | 分析 |\n|---|---|\n| ${cell} | 格位 |`,
      );
      temp.push(item);
      return item;
    }
    const verb = await add("εἰμί", "ἐστί(ν)\\* / εἶ");
    await add("ἄνθρωπος", "ἄνθρωπος / παῖδες");
    await add("δοκιμή", "οὕτω(ς) / (α)β(γδ) / ἤ(τε)* / ἄν** / π((ρ)) / λ()");
    const indef = await add("τις", "τις*");
    const interrog = await add("τίς", "τίς");
    const idx = await plugin.index();
    for (const form of ["ἐστί", "ἐστίν", "ἐστι", "ἐστιν", "Ἐστὶν"])
      assert.equal(idx.resolve(form)?.entry.name, "εἰμί");
    for (const form of ["ἔστι", "ἔστιν", "εἰ", "ητε", "ἄν", "π", "λ"])
      assert.equal(idx.resolve(form), undefined, form);
    for (const form of [
      "οὕτω",
      "οὕτως",
      "αβγδ",
      "β",
      "αβ",
      "βγδ",
      "ἠτε",
      "ἤτε",
    ])
      assert.equal(idx.resolve(form)?.entry.name, "δοκιμή");
    const host = (next, form = "ἄνθρωπός") =>
      idx.resolveWord({ form, ordinal: 1, next });
    assert.equal(host("ἐστιν")?.entry.name, "ἄνθρωπος");
    assert.equal(host("ἠτε", "παῖδές")?.entry.name, "ἄνθρωπος");
    assert(!host("εἶ") && !host("τις") && !host(undefined));
    for (const form of ["τις", "τίς"]) assert(!idx.resolve(form));
    const lesson = await vault.create(
      "01 Reading/规则.md",
      "ἄνθρωπός ἐστιν ^lx-01\nἄνθρωπός, ἐστιν ^lx-02\nτις τις ^lx-03",
    );
    temp.push(lesson);
    await plugin.scan(view(lesson));
    assert.match(notices.at(-1), /匹配到 3 个词次/);
    await plugin.word(view(lesson, lesson.raw.indexOf("τις")));
    const choice = controls()[0];
    assert.equal(choice.selectedIndex, -1);
    assert.deepEqual(
      new Set([...choice.options].slice(0, 3).map((x) => x.value)),
      new Set(["新建词条", "τις", "τίς"]),
    );
    choice.value = "τίς";
    choice.onchange();
    await new Promise((resolve) => setImmediate(resolve));
    await ok();
    const confirmed = await plugin.index();
    assert.equal(confirmed.resolve("τις", "lx-03", 1)?.entry.name, "τίς");
    assert(!confirmed.resolve("τις", "lx-03", 2));
    assert(!interrog.raw.includes("补充词形"));
    assert(verb.raw.includes("ἐστί(ν)\\*"));
    for (const f of temp) files.delete(f.path);
    console.log(
      "PASS: 通用可选组、星号分支、无词头特例、附加锐音、标点边界、歧义人工选择",
    );
  }
  // 用真实模板逐项模拟新建，验证菜单顺序、通用模板回退与词性持久化。
  {
    const kinds =
      "名词 动词 形容词 副词 冠词 代词 介词 连词 小品词 数词 感叹词 未分类".split(
        " ",
      );
    const lesson = await vault.create("01 Reading/词性.md", "δὲ ^lx-987");
    const inks = new Set();
    for (const kind of kinds) {
      await plugin.word(view(lesson));
      const pos = controls()[3];
      assert.deepEqual(
        [...pos.options].map((o) => o.value),
        kinds,
      );
      pos.value = kind;
      pos.onchange();
      await new Promise((resolve) => setImmediate(resolve));

      if (["形容词", "代词"].includes(kind)) {
        for (const field of ["性", "变格法"])
          assert(
            box.querySelector(`[data-field="${field}"]`).parentElement.hidden,
          );
      }
      if (kind === "形容词") {
        for (const gender of ["阳性", "中性", "阴性"])
          assert(box.querySelector(`[data-slot][title*="${gender}"]`));
      }
      if (kind === "动词") {
        assert(box.querySelector('[data-field="性"]').parentElement.hidden);
        const button = box.querySelector('[data-slot][title*="第三人称"]');
        button.click();
        assert(button.title.includes("直陈式"));
        button.click();
        assert(!box.querySelector('[aria-pressed="true"]'));
      }
      if (kind === "小品词") {
        assert(box.querySelector(".mousa-grid").hidden);
      }
      if (kind === "冠词") {
        const slots = () =>
          [...box.querySelectorAll("[data-slot]")].map((o) => o.title);
        assert.equal(slots().length, 45);
        assert.equal(slots().filter((x) => x.includes("呼格")).length, 9);
        assert(box.querySelector(".mousa-grid details").open);
        document.body.classList.add("css-settings-manager");
        await pos.onchange();
        assert.equal(slots().length, 30);
        assert(!slots().some((v) => v.includes("双数")));
        document.body.classList.add("mousa-show-dual");
        await pos.onchange();
        assert.equal(slots().filter((v) => v.includes("双数")).length, 15);
        document.body.classList.remove(
          "css-settings-manager",
          "mousa-show-dual",
        );
      }
      await ok();
      const item = files.get("02 Lexicon/δέ.md");
      assert.equal(yaml.parse(item.raw.split("---")[1]).词性, kind);
      if (["形容词", "代词"].includes(kind))
        assert.doesNotMatch(item.raw, /^(性|变格法):/m);

      assert.equal((await plugin.index()).resolve("δὲ").entry.pos, kind);
      // 逐个验证实际渲染结果，确保菜单新增的类型都有独立的 CSS 颜色。
      const el = document.createElement("p");
      el.textContent = "δὲ";
      global.NodeFilter = window.NodeFilter;
      plugin.renderReading(el, await plugin.index(), lesson.path);
      const mark = el.querySelector(".mousa-new");
      assert(mark, kind);
      const css = fs.readFileSync("styles.css", "utf8");
      const ink = css
        .split(`[data-mousa-pos="${mark.dataset.mousaPos}"] {`)[1]
        ?.split("}")[0]
        .trim();
      assert(ink && !inks.has(ink), kind);
      inks.add(ink);
      files.delete(item.path);
    }
    files.delete(lesson.path);
    console.log("PASS: 十二项词性菜单、模板选择、属性写入和索引读取");
  }
  // 同形格位可以批量录入；本次分析只绑定一个，课文仍使用原有钝音。
  for (const kind of ["形容词", "动词"]) {
    const lesson = await paste("多选" + kind, "καλὸν.");
    await plugin.word(view(lesson, lesson.raw.indexOf("καλὸν")));
    const lemma = controls()[1],
      pos = controls()[3];
    assert.equal(lemma.value, "καλόν");
    lemma.value = "καλός";
    pos.value = kind;
    await pos.onchange();
    const written = box.querySelector('[data-field="填入形式"]');
    assert.equal(written.value, "καλόν");
    const buttons = [...box.querySelectorAll("[data-slot]")];
    const a = buttons[0],
      b = kind === "形容词" ? buttons[3] : buttons.at(-1);
    if (kind === "形容词")
      assert(box.querySelector(".mousa-grid details").open);
    a.click();
    b.click();
    a.click();
    assert.equal(b.getAttribute("aria-pressed"), "true");
    a.click();
    written.value = "καλό(ν)";
    written.oninput();
    assert.equal(a.textContent, written.value);
    assert.equal(b.textContent, written.value);
    const analysis = controls()[4];
    assert.equal(analysis.value, "");
    assert.equal(analysis.options.length, 3);
    analysis.value = b.title;
    await ok();
    const item = files.get("02 Lexicon/καλός.md");
    assert.equal(item.raw.split(" καλό(ν) |").length, 3);
    assert(item.raw.includes('"καλὸν","' + b.title + '"'));
    assert.equal(lesson.raw.split("<!-- lexis:form ").length, 3);
    assert(lesson.raw.includes("καλὸν."));
    assert(!item.raw.includes("## 补充词形"));
    files.delete(lesson.path);
    files.delete(item.path);
  }
  console.log("PASS: 三性表展开、钝音转锐音、跨表多选和独立词次消歧");
  // 与中性主宾同形一样，同一词条的两个变位是两个候选，语态选择仅约束当前词次。
  {
    const verb = await vault.create("02 Lexicon/λύω.md", "---\nlemma: λύω\n词性: 动词\n---\n## 变位\n");
    for (const voice of ["中动", "被动"]) {
      await plugin.table(view(verb));
      const menu = controls()[1];
      assert.deepEqual(Array.from(menu.options, opt => opt.value), ["主动", "中动", "被动"]);
      menu.value = voice;
      await ok();
    }
    const lesson = await vault.create("01 Reading/语态测试.md", "λύεται λύεται λύεται. ^lx-904");
    await plugin.word(view(lesson, 0));
    const entry = controls()[0];
    entry.value = "λύω";
    await entry.onchange();
    const slots = [...box.querySelectorAll("[data-slot]")].filter(b => b.title.includes("第三人称 · 单数"));
    assert.equal(slots.length, 2);
    const [middle, passive] = slots.map(b => b.title);
    assert(middle.includes("中动") && passive.includes("被动"));
    for (const slot of slots) slot.click();
    controls()[4].value = middle;
    await ok();
    await plugin.word(view(lesson, lesson.raw.indexOf("λύεται", 1)));
    const analysis = controls()[4];
    assert.deepEqual(Array.from(analysis.options,o=>o.value), ["", middle, passive]);
    assert.equal(analysis.value, "");
    analysis.value = passive;
    await ok();
    const db = await plugin.index();
    assert.equal(db.get("λύεται").length,2);
    assert.equal(db.resolve("λύεται", "lx-904", 1)?.label, middle);
    assert.equal(db.resolve("λύεται", "lx-904", 2)?.label, passive);
    assert.equal(db.resolve("λύεται", "lx-904", 3)?.label, "");
    files.delete(lesson.path);
    files.delete(verb.path);
    console.log("PASS: 中被同形跨表录入、逐词次独立确认、未确认位置保留两解");
  }
  const backups = [];
  plugin.manifest = { dir: "mock" };
  vault.adapter = {
    exists: async () => true,
    write: async (path, data) => backups.push(data),
  };
  const draft = await vault.create(
    "01 Reading/练习/原文.md",
    "---\n作者: 测试\n---\n# 原有标题\nλόγος. ἔστιν;",
  );
  const src = draft.raw;
  const count = files.size;
  await plugin.convert(view(draft));
  await ok();
  assert.equal(files.size, count);
  assert.equal(backups[0], src);
  assert(
    draft.raw.includes("作者: 测试") &&
      draft.raw.includes("# 原有标题") &&
      draft.raw.includes("## 五、个人笔记与疑问"),
  );
  assert.equal(draft.raw.match(/\^lx-/g).length, 2);
  await assert.rejects(plugin.convert(view(draft)), /不重复/);
  const f = await paste(
    "A1",
    "---\ntitle: test\n---\nὁ ἀγρῷ· ἄνθρωπος. ἔστιν;",
  );
  for (const note of [draft, f]) {
    assert.equal(note.raw.match(/学习日期/g).length, 1);
    assert.match(note.raw, /^---[\s\S]*?学习日期: [^\n]+\n---/);
  }
  assert.equal(f.raw.match(/\^lx-/g).length, 3);
  await plugin.word(view(f, f.raw.indexOf("ἀγρῷ")));
  await ok();
  assert(controls().at(-1).parentElement.hidden);
  assert(!box.textContent.includes("词形收录"));
  assert(f.raw.includes('"仅收录"'));
  await plugin.refresh();
  assert(f.raw.includes("| 仅收录 |"));
  assert(!box.textContent.includes("仅本次关联"));
  let n = plugin.files("02 Lexicon/")[0];
  assert.equal(yaml.parse(n.raw.split("---")[1]).lemma, "ἀγρῷ");
  assert.match(n.raw, /已确认/);
  assert(!n.raw.includes("补充词形"));
  await plugin.status(view(n));
  assert.equal(controls()[0].options.length, 2);
  controls()[0].selectedIndex = 1;
  await ok();
  assert.match(n.raw, /已确认/);
  await plugin.status(view(n));
  controls()[0].selectedIndex = 0;
  await ok();
  assert.match(n.raw, /待确认/);
  assert.doesNotMatch(n.raw, /初见词形:|首见时间:/);
  assert.match(n.raw, /A1#\^lx-/);
  await plugin.lemma(view(n));
  controls()[0].value = "ἀγρός";
  await ok();
  assert(f.raw.includes("ὁ ἀγρῷ· ^lx-") && !f.raw.includes("|ἀγρῷ]]"));
  assert.match(n.raw, /已确认/);
  assert.doesNotMatch(n.raw, /初见词形:|首见时间:/);
  const g = await paste("A2", "ἀγρῷ ἀγρός ἀγρόν. λόγος.");
  assert(!g.raw.includes("[[ἀγρός"));
  assert(!g.raw.includes("|ἀγρῷ"));
  assert(!g.raw.includes("|ἀγρόν"));
  await plugin.word(view(g, g.raw.indexOf("ἀγρόν")));
  let [sel] = controls();
  sel.selectedIndex = 1;
  await sel.onchange();
  await new Promise((resolve) => setImmediate(resolve));
  assert(
    controls()
      .slice(1, 5)
      .every((c) => c.parentElement.hidden),
  );
  const chooseAcc = () =>
    [...box.querySelectorAll("[data-slot]")]
      .find((c) => c.title.includes("宾格") && c.title.includes("单数"))
      .click();
  chooseAcc();
  await ok();
  assert(n.raw.includes("ἀγρόν"));
  const h = await paste("A3", "ἀγρόν. ἀγρός.");
  assert(h.raw.includes("ἀγρόν. ^lx-") && !h.raw.includes("[[ἀγρός|"));
  await plugin.extract(
    view(g, g.raw.indexOf("ἀγρῷ"), g.raw.indexOf("λόγος") + 3),
  );
  await ok();
  let ex = plugin.files("07 Corpus/Sentences/")[0];
  assert.equal(ex.raw.match(/回到原句/g).length, 2);
  assert.match(ex.raw, /ἀγρῷ .*ἀγρόν/);
  assert.match(ex.raw, /λογ|λόγ/);
  assert(g.path.startsWith("01 Reading/Athenaze/"));
  assert(!plugin.files("01 Courses/").length);
  await plugin.related(view(g, g.raw.indexOf("λόγος")));
  assert.equal(active, ex);
  active = f;
  await plugin.related(
    view(g, g.raw.indexOf("λόγος") + 3, g.raw.indexOf("λόγος") + 5),
  );
  assert.equal(active, f);
  await plugin.related(
    view(g, g.raw.indexOf("ἀγρῷ"), g.raw.indexOf("λόγος") + 1),
  );
  assert.equal(active, ex);
  g.raw += "我自己的笔记。";
  n.raw = n.raw.replace("释义：  ", "释义：田地  ");
  await plugin.refresh();
  assert(f.raw.includes("[[ἀγρός]] | ἀγρῷ | 田地"));
  assert(g.raw.includes("| ἀγρόν |"));
  assert(g.raw.includes("[[" + ex.basename + "]]"));
  assert(g.raw.endsWith("我自己的笔记。"));
  const snapshot = g.raw;
  await plugin.refresh();
  assert.equal(g.raw, snapshot);

  // 模拟关闭原生自动更新后改名：同名空笔记不能抢走来源，重复块与缺失块都不强行绑定。
  const oldPath = f.path,
    otherPath = g.path,
    initial = n.raw,
    initialEx = ex.raw;
  await plugin.app.fileManager.renameFile(f, "01 Reading/新标题.md");
  await plugin.app.fileManager.renameFile(g, "01 Reading/跨句新标题.md");
  const duplicate = await vault.create("01 Reading/副本.md", f.raw);
  await plugin.repairSources(false);
  assert.equal(n.raw, initial);
  assert(ex.raw.includes("[[跨句新标题#^"));
  assert(ex.raw.includes('来源单元: "[[跨句新标题]]"'));
  files.delete(duplicate.path);
  const empty = await vault.create("新标题.md", "");
  plugin.rebuildPending = true;
  await plugin.refresh();
  assert(n.raw.includes("[[01 Reading/新标题#^"));
  assert(f.raw.includes("[[ἀγρός]] | ἀγρῷ | 田地"));
  assert.equal(empty.raw, "");
  files.delete(empty.path);
  await plugin.app.fileManager.renameFile(f, oldPath);
  await plugin.app.fileManager.renameFile(g, otherPath);
  await plugin.repairSources(false);
  assert.equal(ex.raw, initialEx);
  assert.equal(n.raw.replaceAll(oldPath.slice(0, -3), f.basename), initial);
  n.raw = initial;
  console.log("PASS: 课文改名、重名空笔记、重复块保护、跨句来源与改回原名");
  await plugin.extract(view(f, f.raw.indexOf("ἄνθρωπος")));
  await ok();
  const kn = await vault.create("04 Grammar/测试.md", "# 测试");
  await plugin.evidence(view(kn));
  controls().forEach((c) => (c.checked = true));
  await ok();
  assert.equal(kn.raw.match(/- \[\[/g).length, 2);
  await plugin.refresh();
  assert(g.raw.includes("[[测试]]"));
  await plugin.evidence(view(kn));
  controls().forEach((c) => (c.checked = false));
  await ok();
  assert(!kn.raw.includes("关联例句"));
  await plugin.refresh();
  assert(!g.raw.includes("[[测试]]"));
  files.delete(ex.path);
  await plugin.refresh();
  assert(!g.raw.includes(ex.basename));
  await vault.create(
    "02 Lexicon/τό.md",
    "---\nlemma: τό\n---\n| 格 | 单数 |\n|---|---|\n| 主格 | τό |\n| 宾格 | τό |",
  );
  const j = await paste("A4", "τό.");
  assert(!j.raw.includes("[[τό"));
  await plugin.word(view(j, j.raw.indexOf("τό")));
  sel = controls()[0];
  sel.selectedIndex = 1;
  sel.onchange();
  await new Promise((resolve) => setImmediate(resolve));
  assert(!controls().at(-1).parentElement.hidden);
  assert.equal(controls().at(-1).options.length, 3);
  controls().at(-1).selectedIndex = 2;
  await ok();
  assert(
    !j.raw.includes("[[τό") &&
      files.get("02 Lexicon/τό.md").raw.includes("宾格 · 单数"),
  );
  const before = j.raw;
  await plugin.scan(view(j));
  assert.equal(j.raw, before);
  // 测试同系统继承、显式覆盖、解除覆盖、反向汇总和已学词形边界。
  const verb = await vault.create(
    "02 Lexicon/οἰκέω.md",
    "---\n词性: 动词\nlemma: οἰκέω\n---\n| 人称 | 单数 | 复数 |\n|---|---|---|\n| 第一人称 | οἰκῶ | |\n| 第三人称 | οἰκεῖ | |",
  );
  const st = await vault.create(
    "03 Morphology/Stems/词干.md",
    "---\n形态系统: 现在系统\n---\n",
  );
  const para = await vault.create(
    "03 Morphology/Paradigms/Verbs/ε-缩约动词.md",
    "---\n形态系统: 现在系统\n---\nοἰκοῦμεν",
  );
  await vault.create(
    "03 Morphology/Paradigms/Verbs/另一范式.md",
    "---\n形态系统: 现在系统\n---\n",
  );
  const edges = await vault.create(
    "06 Relations/构词关系.md",
    "| [[οἰκέω]] | has_stem | [[词干]] | 现在系统 |\n",
  );
  const originalVerb = verb.raw,
    originalParadigm = para.raw;
  await plugin.paradigm(view(st));
  controls()[1].selectedIndex = 1;
  await ok();
  assert(edges.raw.includes("[[词干]] | follows_paradigm | [[ε-缩约动词]]"));
  assert.equal(verb.raw, originalVerb);
  assert.equal(para.raw, originalParadigm);
  await plugin.paradigm(view(verb));
  controls()[1].selectedIndex = 2;
  await ok();
  assert(edges.raw.includes("[[οἰκέω]] | follows_paradigm | [[另一范式]]"));
  assert(!para.raw.includes("[[οἰκέω]]"));
  await plugin.paradigm(view(verb));
  controls()[1].selectedIndex = 0;
  await ok();
  assert.equal(verb.raw, originalVerb);
  assert.equal(edges.raw.match(/follows_paradigm/g).length, 1);
  {
    const feature = await vault.create(
      "03 Morphology/Features/后置词.md",
      "# 后置词",
    );
    const lesson = await paste("父节点测试", "οἰκεῖ.");
    const at = view(lesson, lesson.raw.indexOf("οἰκεῖ"));
    await plugin.word(at, true);
    const before = edges.raw;
    assert.equal(box.querySelector("[data-parent]"),null);
    assert.equal(box.querySelector(".mousa-grid summary").firstChild.textContent,"词形变化");
    await ok();
    assert.equal(edges.raw,before);
    files.delete(lesson.path);
    files.delete(feature.path);
    console.log("PASS: 录入卡移除父节点，不改动已有关系");
  }
  const idx = await plugin.index();
  for (const f of ["οἰκέω", "οἰκῶ", "οἰκεῖ"])
    assert.equal(idx.get(f).length, 1);
  assert.equal(idx.get("οἰκοῦμεν").length, 0);
  const snapshot2 = verb.raw;
  await plugin.refresh();
  assert.equal(verb.raw, snapshot2);
  // 阅读视图高亮必须只改临时 DOM：保留原文字节，并跳过链接/代码及歧义词形。
  global.window = window;
  global.document = document;
  global.NodeFilter = window.NodeFilter;
  const reading = document.createElement("div");
  reading.innerHTML = "<p>παῖς</p><code>παῖς</code><a>παῖς</a>";
  const readingIndex = {
    resolveWord: ({ form }) =>
      form === "παῖς" ? { entry: { name: "παῖς" } } : undefined,
  };
  plugin.renderReading(reading, readingIndex);
  assert.equal(reading.querySelectorAll(".mousa-form-highlight").length, 1);
  assert.equal(reading.textContent, "παῖςπαῖςπαῖς");
  plugin.renderReading(reading, readingIndex);
  assert.equal(reading.querySelectorAll(".mousa-form-highlight").length, 1);
  // 复现同一课文中手工双链与普通文字并存，且释义位于 Markdown 正文的情况。
  plugin.app.metadataCache = {
    getFirstLinkpathDest: (name) => files.get(`02 Lexicon/${name}.md`),
  };
  verb.raw +=
    "\n## 释义\n\n**01**　释义：  居住，栖身\n英文释义： live, dwell ^sense-01\n";
  reading.innerHTML =
    '<a class="internal-link" data-href="οἰκέω" href="οἰκέω">οἰκεῖ</a> οἰκεῖ';
  document.body.append(reading);
  const oldAnchor = reading.querySelector("a");
  const restore = plugin.renderReading(reading, idx, "01 Reading/test.md");
  plugin.renderReading(reading, idx);
  // 模拟页面预览委托：鼠标所指节点及祖先不再有原生双链，普通词形和原双链均可跳转。
  const opened = [];
  plugin.app.workspace.openLinkText = async (...args) => opened.push(args);
  plugin.hover = { dispose() {} };
  const marks = reading.querySelectorAll(".mousa-form-highlight");
  assert.equal(marks.length, 2);
  for (const mark of marks) {
    assert.equal(mark.dataset.mousaPos, "verb");
    assert.equal(mark.closest("a.internal-link"), null);
    mark.click();
    assert.deepEqual(opened.at(-1), [verb.path, "01 Reading/test.md", false]);
    mark.dispatchEvent(new window.MouseEvent("click", { ctrlKey: true }));
    assert.deepEqual(opened.at(-1), [verb.path, "01 Reading/test.md", "tab"]);
    const n = opened.length;
    window.getSelection().selectAllChildren(mark);
    mark.click();
    assert.equal(opened.length, n);
    window.getSelection().removeAllRanges();
    await plugin.showPopover(mark);
    assert.match(plugin._popover.textContent, /第三人称 · 单数/);
    assert.equal(
      plugin._popover.querySelector(".mousa-hover-gloss").textContent,
      "居住，栖身",
    );
    assert.match(plugin._popover.textContent, /live, dwell/);
    assert.doesNotMatch(plugin._popover.textContent, /sense-01/);
  }
  // 模拟迟到的读取：两个词即使指向同一词条，旧锚点也不能在新卡挂载后重新生效。
  {
    const read = vault.cachedRead;
    let finish;
    vault.cachedRead = () => new Promise(resolve => { finish = resolve; });
    const slow = plugin.showPopover(marks[0]);
    vault.cachedRead = read;
    await plugin.showPopover(marks[1]);
    const current = plugin._popover;
    assert(current && marks[1].classList.contains("mousa-active"));
    finish(verb.raw);
    await slow;
    assert.equal(plugin._popover, current);
    assert(!marks[0].classList.contains("mousa-active"));
    assert.equal(document.querySelectorAll(".mousa-hover-card").length, 1);
    plugin.removePopover();
    assert(!current.isConnected && !marks[1].classList.contains("mousa-active"));
    console.log("PASS 悬浮卡片拒绝迟到的异步结果并清理旧锚点");
  }
  verb.raw = "## 释义\n**01**　释义：  \n英文释义： ^sense-01";
  await plugin.showPopover(marks[0]);
  assert.match(plugin._popover.textContent, /尚未填写释义/);
  plugin.removePopover();
  restore();
  assert.equal(reading.querySelector("a"), oldAnchor);
  assert.equal(reading.textContent, "οἰκεῖ οἰκεῖ");
  // 新词仅收录后，跨课可识别，卡片不猜形态；后续补格不再留下“已确认”伪候选。
  const one = await paste("B1", "οἶκον.");
  await plugin.word(view(one, one.raw.indexOf("οἶκον")));
  controls()[1].value = "οἶκος";
  await ok();
  const two = await paste("B2", "οἶκον.");
  const position = view(two, two.raw.indexOf("οἶκον"));
  reading.textContent = "οἶκον";
  plugin.renderReading(reading, await plugin.index());
  const mark = reading.querySelector(".mousa-form-highlight");
  await plugin.showPopover(mark);
  assert.match(plugin._popover.textContent, /οἶκον → οἶκος/);
  assert(!plugin._popover.querySelector(".mousa-hover-analysis"));
  await plugin.word(position);
  assert.equal(controls()[0].value, "οἶκος");
  assert(controls().at(-1).parentElement.hidden);
  chooseAcc();
  await ok();
  assert.equal((await plugin.index()).get("οἶκον").length, 1);
  await plugin.showPopover(mark);
  assert.match(plugin._popover.textContent, /宾格.*单数/);
  const previousBox = box;
  await plugin.word(position);
  assert.equal(previousBox, box);
  await plugin.word(position, true);
  assert.notEqual(previousBox, box);
  assert(!box.querySelector("[aria-pressed=true]"));
  // 同课同形：仅收录无论先后都让位于具体分析；不同分析各自保留，原始事件不丢失。
  {
    const unit = await paste("合并测试", "ὁ ὁ ὁ ὁ ὁ.");
    const id = unit.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    const entry = await vault.create(
      "02 Lexicon/测试冠词.md",
      `---\nlemma: ὁ\n词性: 冠词\n---\n`,
    );
    const labels = ["仅收录", "分析甲", "分析乙", "分析甲", "仅收录"];
    const events = labels
      .map(
        (label, i) =>
          `<!-- lexis:form ${JSON.stringify([id, i + 1, "ὁ", label])} -->`,
      )
      .join("\n");
    unit.raw = unit.raw.replace(
      "<!-- lexis:lesson -->",
      events + "\n<!-- lexis:lesson -->",
    );
    await plugin.refresh();
    assert(unit.raw.includes(events));
    assert(!unit.raw.includes("| 仅收录 |"));
    assert.equal(unit.raw.split("| 分析甲；分析乙 |").length, 2);
    // 旧事件仍可回退；一旦补上词条的真实格位，应覆盖旧说明。
    entry.raw += "## 变格\n| 格 | 单数 |\n|---|---|\n| 阳性 | ὁ |\n";
    await plugin.refresh();
    assert(unit.raw.includes("| 变格 · 阳性 · 单数 |"));
    assert(!unit.raw.includes("| 分析甲；分析乙 |"));
    const pick = {
      source: unit.path,
      first: { id, line: "ὁ ὁ ὁ ὁ ὁ.", at: 0 },
      last: { id, line: "ὁ ὁ ὁ ὁ ὁ.", at: 1 },
    };
    const manage = () => plugin.manageWord({ pick, editor: view(unit) });
    const click = async (text) =>
      [...box.querySelectorAll("button")]
        .find((b) => b.textContent === text)
        .onclick();
    await manage();
    const select = controls()[0];
    select.selectedIndex = 1;
    select.onchange();
    await click("修改这条学习记录");
    assert(unit.raw.includes(`"ὁ","变格 · 阳性 · 单数"`));
    await manage();
    await click("删除这条学习记录");
    const before = unit.raw + "\n编辑发生变化";
    unit.raw = before;
    await assert.rejects(ok(), /课文已改变/);
    assert.equal(unit.raw, before);
    await manage();
    await click("删除这条学习记录");
    await ok();
    assert.equal(unit.raw.match(/lexis:form/g).length, 4);
    assert(unit.raw.includes(events.slice(events.indexOf("\n") + 1)));
    files.delete(unit.path);
    files.delete(entry.path);
    console.log(
      "PASS: 汇总合并、保留多解、编辑模式修改与精确删除、过期快照保护",
    );
  }
  // 先学补充写法，后手动关联词典形。刷新只渲染，不能替用户制造学习事件。
  {
    const first = await paste("异形首见", "οὐκ οὐ οὐ.");
    const entry = await vault.create(
      "02 Lexicon/οὐ.md",
      `---
lemma: οὐ
词性: 副词
首见单元: "[[${first.basename}]]"
---
## 补充词形
| 词形 | 使用说明 |
|---|---|
| οὐκ | |`,
    );
    const id = first.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    first.raw = first.raw.replace(
      "<!-- lexis:lesson -->",
      `<!-- lexis:form ["${id}",1,"οὐκ","仅收录"] -->\n<!-- lexis:lesson -->`,
    );
    await plugin.refresh();
    assert(first.raw.includes("| [[οὐ]] | οὐ | — | 仅收录 |"));
    assert.equal(first.raw.match(/lexis:form/g).length, 1);
    for (const offset of [4, 7]) {
      await plugin.word(
        view(first, first.raw.indexOf("οὐκ οὐ") + offset),
        true,
      );
      await ok();
    }
    assert(first.raw.includes(`lexis:form ["${id}",2,"οὐ","仅收录"]`));
    assert.equal(first.raw.match(/lexis:form/g).length, 2);
    const later = await paste("异形复现", "οὐ.");
    await plugin.word(view(later, later.raw.indexOf("οὐ")), true);
    await ok();
    assert(!later.raw.includes("lexis:form"));
    for (const f of [entry, first, later]) files.delete(f.path);
    console.log("PASS: 补充词形先见、词典形主动补记、重复及跨课去重");
  }
  // 搜索只影响候选列表，不允许宽松检索绕过严格的词形识别。
  {
    const lesson = await paste("检索测试", "οὐκ. ἀλλὰ.");
    const spot = view(lesson, lesson.raw.indexOf("οὐκ"));
    const entry = await vault.create(
      "02 Lexicon/οὐ.md",
      "---\nlemma: οὐ\n词性: 副词\n---\n# οὐ\n",
    );
    assert(!(await plugin.index()).resolve("οὐκ"));
    await plugin.word(spot);
    const search = box.querySelector('input[type="search"]');
    search.value = "ou";
    search.oninput();
    const select = controls()[0];
    assert.equal(select.selectedIndex, -1);
    select.value = "οὐ";
    await select.onchange();
    const note = box.querySelector(".mousa-usage");
    assert(!note.disabled);
    note.value = "我的使用条件 | 例子";
    await ok();
    assert(entry.raw.includes("| 词形 | 使用说明 |"));
    assert.equal((await plugin.index()).resolve("οὐκ").entry.name, "οὐ");
    const before = lesson.raw;
    await plugin.word(spot, true);
    const lookup = box.querySelector('input[type="search"]');
    lookup.value = "ouk";
    lookup.oninput();
    assert([...controls()[0].options].some((o) => o.value === "οὐ"));
    controls()[0].value = "οὐ";
    await controls()[0].onchange();
    const edit = box.querySelector(".mousa-usage");
    assert.equal(edit.value, note.value);
    edit.value = "更新后的说明";
    await ok();
    assert.equal(lesson.raw, before);
    assert.equal(entry.raw.split("| οὐκ |").length, 2);
    const el = document.createElement("p");
    document.body.append(el);
    el.textContent = "οὐκ";
    plugin.renderReading(el, await plugin.index());
    await plugin.showPopover(el.firstChild);
    assert(plugin._popover.textContent.includes("更新后的说明"));
    assert(!plugin._popover.querySelector(".mousa-hover-analysis"));
    el.remove();
    await plugin.word(view(lesson, lesson.raw.indexOf("ἀλλὰ")));
    controls()[1].value = "ἀλλά";
    controls()[1].oninput();
    assert(box.querySelector(".mousa-usage").disabled);
    await ok();
    assert(!files.get("02 Lexicon/ἀλλά.md").raw.includes("补充词形"));
    files.delete("02 Lexicon/ἀλλά.md");
    files.delete(entry.path);
    files.delete(lesson.path);
    console.log(
      "PASS: 词典形与异形检索、使用说明读写及悬浮、锐重音去重、无重复事件",
    );
  }
  // 同一句中的两个词次独立绑定；后续修改译文不能覆盖义项首次创建的位置。
  {
    const lesson = await paste("义项卡片", "λόγῳ λόγῳ.");
    const at = (n) =>
      view(
        lesson,
        n === 1 ? lesson.raw.indexOf("λόγῳ") : lesson.raw.indexOf("λόγῳ") + 5,
      );
    const field = (k) => box.querySelector(`[data-field="${k}"]`);
    await plugin.word(at(1));
    controls()[1].value = "λόγος";
    controls()[1].oninput();
    field("性").value = "阳性";
    field("变格法").value = "第二变格法";
    field("释义").value = "测试一";
    field("英文释义").value = "one";
    box.querySelector(".mousa-usage").value = "示例条件";
    await ok();
    const entry = files.get("02 Lexicon/λόγος.md");
    assert.equal(yaml.parse(entry.raw.split("---")[1]).性, "阳性");
    assert(
      entry.raw.includes('<!-- mousa:first ["form","λόγῳ","义项卡片","lx-'),
    );
    assert(entry.raw.includes('<!-- mousa:first ["sense","01","义项卡片"'));
    await plugin.word(at(2), true);
    field("此处义项").value = "new";
    field("此处义项").onchange();
    field("释义").value = "测试二";
    await ok();
    assert(entry.raw.includes('<!-- mousa:first ["sense","02","义项卡片"'));
    assert(!entry.raw.includes("## 首见记录"));
    await plugin.refresh();
    assert(lesson.raw.includes("测试一；测试二"));
    assert.equal(lesson.raw.split("### 名词").length, 2);
    assert(lesson.raw.includes("阳性 | 第二变格法"));
    const idx = await plugin.index(),
      id = lesson.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    const el = document.createElement("p");
    document.body.append(el);
    const point = { id, line: "λόγῳ λόγῳ.", at: 5 };
    await plugin.showPopover(
      el,
      {
        pick: { source: lesson.path, first: point, last: { ...point, at: 9 } },
      },
      undefined,
      { ordinal: 2, form: "λόγῳ", target: "" },
      idx.resolve("λόγῳ", id, 2),
    );
    assert(plugin._popover.textContent.includes("测试二"));
    assert(!plugin._popover.textContent.includes("测试一"));
    el.remove();
    const occurrences = idx.resolve("λόγῳ", id, 1).entry.occurrences;
    assert.deepEqual(
      occurrences.map((o) => o.sense),
      ["01", "02"],
    );
    await plugin.word(at(2), true);
    assert.equal(field("此处义项").value, "02");
    assert.equal(field("释义").value, "测试二");
    field("此处义项").value = "01";
    field("此处义项").onchange();
    await ok();
    assert.equal(entry.raw.split("<!-- mousa:first").length, 4);
    await plugin.refresh();
    assert(lesson.raw.includes("测试一"));
    assert(!lesson.raw.includes("测试二"));
    assert.equal(
      (await plugin.index()).resolve("λόγῳ", id, 2).entry.occurrences[1].sense,
      "01",
    );
    await plugin.app.fileManager.renameFile(lesson, "01 Reading/改名义项.md");
    await plugin.repairSources(false);
    assert.equal(entry.raw.split(',"改名义项","lx-').length, 4);
    files.delete(lesson.path);
    files.delete(entry.path);
    console.log("PASS: 自动补充词形、双语义项、独立首见与同句词次重绑");
  }
  // 旧词形只在第二个词次引入新义项；自动扫描不应把第一个词次写成手动关联。
  {
    const lesson = await paste("新义复习", "λόγος λόγος.");
    const entry = await vault.create(
      "02 Lexicon/λόγος.md",
      `---
lemma: λόγος
词性: 名词
首见单元: "[[旧课]]"
---
## 释义

**01**　释义：言语
英文释义：speech ^sense-01
`,
    );
    const first = lesson.raw.indexOf("λόγος");
    const initial = entry.raw;
    await plugin.scan(view(lesson));
    assert.equal(entry.raw, initial);
    await plugin.word(view(lesson, first + 6), true);
    const fld = (k) => box.querySelector(`[data-field="${k}"]`);
    assert.equal(fld("此处义项").value, "01");
    fld("此处义项").value = "new";
    fld("此处义项").onchange();
    fld("释义").value = "道理";
    await ok();
    await plugin.refresh();
    assert(!lesson.raw.includes("lexis:form"));
    assert(!lesson.raw.includes("本课新增词形"));
    assert(lesson.raw.includes("[[λόγος]] | λόγος | 道理 |"));
    assert(!lesson.raw.includes("言语"));
    const point = {
      id: lesson.raw.match(/\^(lx-[\w-]+)/)[1],
      line: "λόγος λόγος.",
      at: 0,
    };
    const mark = document.createElement("p");
    document.body.append(mark);
    mark.textContent = point.line;
    const db = await plugin.relations();
    plugin.renderReading(
      mark,
      db.index,
      lesson.path,
      { ...point, offset: 0 },
      db,
    );
    assert.equal(mark.querySelectorAll(".mousa-new").length, 1);
    assert(!mark.firstElementChild.classList.contains("mousa-new"));
    mark.remove();
    await plugin.word(view(lesson, first), true);
    assert.equal(fld("此处义项").value, "01");
    assert.equal(fld("释义").value, "言语");
    entry.raw = entry.raw
      .replace("旧课", "新义复习")
      .replace(
        "## 释义",
        "| 格 | 单数 |\n|---|---|\n| 宾格 | λόγον |\n\n## 释义",
      );
    lesson.raw = lesson.raw.replace("λόγος λόγος.", "λόγος λόγος λόγον.");
    await plugin.refresh();
    assert(lesson.raw.includes("[[λόγος]] | λόγος | 言语；道理 |"));
    assert(lesson.raw.includes("|  | λόγον | 言语 |"));
    assert.equal(lesson.raw.split("[[λόγος]]").length, 2);
    files.delete(entry.path);
    files.delete(lesson.path);
    console.log("PASS: 默认 01、旧词新义单独高亮、同词多形连续汇总");
  }
  // 直接加载插件入口，测试实际注册的 Markdown 后处理器和 CodeMirror 扩展。
  // 所有写入仍然走上面的内存仓库，正式课文不参与测试。
  const { EditorState, StateField } = require("@codemirror/state");
  const { EditorView } = require("@codemirror/view");
  const sample = await paste("UI", "οἶκον δὲ γεωργεῖ. πονεῖ δὲ.");
  const spring = await vault.create(
    "02 Lexicon/πονέω.md",
    `---\nlemma: πονέω\n词性: 动词\n首见单元: "[[${sample.basename}]]"\n---\n| 人称 | 单数 |\n|---|---|\n| 第三人称 | πονεῖ |`,
  );
  const cmInfo = { file: sample, editor: view(sample).editor };
  mock.editorInfoField = StateField.define({
    create: () => cmInfo,
    update: (v) => v,
  });
  mock.MarkdownRenderChild = class {};
  const dispose = [],
    events = [];
  const noop = () => {};
  Object.assign(plugin, {
    register: (fn) => dispose.push(fn),
    registerEvent: noop,
    addRibbonIcon: noop,
    addCommand: (cmd) => {
      if (cmd.id === "new-structured-lexeme") plugin.newStructured = cmd.callback;
      if (cmd.id === "clean-legacy-indexes") plugin.cleanup = cmd.callback;
      if (cmd.id === "convert-reading") plugin.convertCommand = cmd.callback;
      if (cmd.id === "preview-markers") plugin.preview = cmd.callback;
    },
    registerEditorExtension: (ext) => (plugin.cmExt = ext),
    registerMarkdownCodeBlockProcessor: (lang, fn) => {
      assert.equal(lang, "mousa-morphology");
      plugin.renderForms = fn;
    },
    registerMarkdownPostProcessor: (fn) => (plugin.processSection = fn),
    registerDomEvent: (el, name, fn, options) => {
      el.addEventListener(name, fn, options);
      dispose.push(() => el.removeEventListener(name, fn, options));
    },
  });
  const modifyHooks = [];
  vault.on = (event, fn) => {
    if (event === "modify") modifyHooks.push(fn);
  };
  const fileHooks = [];
  const onFile = () => fileHooks.forEach((fn) => fn());
  plugin.app.workspace.on = (e, fn) => {
    if (e === "file-open") fileHooks.push(fn);
    events.push(e);
  };
  plugin.app.workspace.onLayoutReady = noop;
  await plugin.onload();
  // 走实际注册入口，验证内嵌的语言包、双数显示钩子、纯文本输出和出错时的可恢复性。
  {
    const el = document.createElement("div");
    const source = `schema: 1
spaces:
  - id: noun
    templateId: nominal
    templateVersion: "1"
    cells:
      - coordinate: {case: dative, number: plural}
        pattern: ἀγροῖς
        note: "<b>说明</b>"`;
    const fence = "```mousa-morphology\n" + source + "\n```";
    plugin.renderForms(source, el, {getSectionInfo: () => ({text: fence})});
    assert.equal(el.querySelector("tbody tr:nth-child(3) td:last-child").textContent, "ἀγροῖς");
    assert.equal(el.querySelector(".mousa-dual-cell").textContent, "双数");
    assert.equal(el.querySelector("td[title]").title, "<b>说明</b>");
    assert.equal(el.querySelector("b"), null);
    plugin.renderForms(source + `
views:
  摘录:
    - spaceId: noun
      coordinate: {case: dative, number: plural}
    - spaceId: noun
      coordinate: {case: nominative, number: singular}`, el, {});
    const summary = el.querySelector("table");
    assert.equal(summary.caption.textContent, "摘录");
    assert.equal(summary.rows[1].cells[1].textContent, "ἀγροῖς");
    assert.equal(summary.rows[2].cells[1].textContent, "");
    plugin.renderForms(`schema: 1
spaces:
  - id: words
    templateId: variant
    templateVersion: "1"
    openValues: {variant: [v-1]}
    cells:
      - {coordinate: {variant: lemma}, pattern: οὐ}
      - {coordinate: {variant: v-1}, pattern: οὐκ, note: 我的说明}`, el, {});
    assert.equal(el.querySelector("table").rows[2].cells[1].textContent, "我的说明");
    plugin.renderForms(source, el, {frontmatter: {languagePack: "other"}});
    assert.match(el.textContent, /未加载语言包/);
    plugin.renderForms(source, el, {getSectionInfo: () => ({text: fence + "\n" + fence})});
    assert.match(el.querySelector("[role=alert]").textContent, /多个形态块/);
    plugin.renderForms("<b>坏数据</b>", el, {});
    assert.equal(el.querySelector("pre").textContent, "<b>坏数据</b>");
    assert.equal(el.querySelector("b"), null);
    await assert.rejects(plugin.table({file:{path:"02 Lexicon/test.md"}, editor:{getValue:()=>"---\n词性: 动词\n---\n"+fence}}), /只读/);
    console.log("PASS 结构化词形只读投影、重复块保护与旧命令隔离");
  }
  // 从真实注册的命令与代码块按钮进入，不直接调用内部写入器。用合成文件验证整个保存周期。
  {
    const previous = active;
    const data = f => f.raw.split("```mousa-morphology")[1].split("```")[0].trim();
    const spaces = f => yaml.parse(data(f)).spaces;
    const choose = (label, value) => {
      const input = [...box.querySelectorAll("select")].find(e => e.parentElement.firstChild.textContent === label);
      assert(input, label);
      const option = [...input.options].find(o => o.textContent === value);
      assert(option, value);
      input.selectedIndex = option.index;
      input.onchange?.();
    };
    const byLabel = label => [...box.querySelectorAll("label")].find(el=>el.firstChild.textContent===label).querySelector("input,textarea");
    const start = (lemma, pos, pattern) => {
      plugin.newStructured();
      box.querySelector("input").value = lemma;
      choose("词性", pos);
      byLabel("填入词形").value = pattern;
      byLabel("填入词形").oninput();
      assert.equal(box.querySelector("summary").textContent,"词形变化");
      assert(!box.textContent.includes("用法说明"));
    };
    const append = async f => {
      const el = document.createElement("div");
      plugin.renderForms(data(f), el, {sourcePath:f.path});
      await el.querySelector("button").onclick();
    };
    const cell = label => box.querySelector(`button[aria-label="${label}"]`);
    start("ἰατρός", "名词", "ἰατρῷ");
    assert(byLabel("分析").readOnly);
    choose("性", "通性");
    choose("变格法", "第二变格法");
    await assert.rejects(ok(), /选择一个空格位/);
    cell("与格 · 单数").click();
    await ok();
    const noun = active;
    const meta = yaml.parse(noun.raw.split("---")[1]);
    assert.deepEqual(meta.properties.gender, ["masculine", "feminine"]);
    assert.equal(meta.properties.declension, "second");
    assert.equal(spaces(noun)[0].cells.length, 1);
    const snapshot = noun.raw;
    await append(noun);
    cell("主格 · 单数").click();
    await [...box.querySelectorAll("button")].find(b => b.textContent === "取消").onclick();
    assert.equal(noun.raw, snapshot);
    await append(noun);
    assert.equal(cell("与格 · 单数"), null);
    const saved = box.querySelector("tbody tr:nth-child(3) td");
    assert.equal(saved.textContent, "ἰατρῷ");
    assert.equal(saved.querySelector("button"), null);
    box.querySelector("input").value = "ἰατρός";
    cell("主格 · 单数").click();
    noun.raw += "\n外部修改";
    await assert.rejects(ok(), /笔记已变化/);
    assert.equal(noun.raw, snapshot + "\n外部修改");
    await append(noun);
    cell("主格 · 单数").click();
    box.querySelector("input").value = "ἰατρός";
    await ok();
    assert.equal(spaces(noun)[0].cells.length, 2);
    assert(noun.raw.endsWith("外部修改"));
    console.log("PASS 结构化名词通性单选、空格位保护、过期快照拒绝和局部追加");
    start("λύω", "动词", "λύεται");
    choose("语态", "中动");
    const middle = "现在 · 中动 · 直陈式 · 第三人称 · 单数";
    const input = byLabel("填入词形");
    const typePattern = text => {
      input.value = text;
      input.dispatchEvent(new window.Event("input"));
    };
    typePattern("");
    assert.equal(cell(middle).textContent, "＋");
    cell(middle).click();
    assert.equal(cell(middle).textContent, "✓");
    typePattern("λύεται");
    assert.equal(cell(middle).textContent, "λύεται");
    assert(cell(middle).classList.contains("mod-cta"));
    cell(middle).click();
    assert.equal(cell(middle).textContent, "＋");
    assert(!cell(middle).classList.contains("mod-cta"));
    cell(middle).click();
    choose("语态", "被动");
    cell(middle.replace("中动", "被动")).click();
    choose("语态", "中动");
    assert.equal(cell(middle).getAttribute("aria-pressed"), "true");
    assert.equal(cell(middle).textContent, "λύεται");
    await ok();
    const verb = active;
    assert.deepEqual(spaces(verb).map(s => s.cells.length), [2,0,0]);
    assert.deepEqual(spaces(verb)[0].cells.map(c=>c.coordinate.voice), ["middle","passive"]);
    await append(verb);
    choose("形态空间", "不定式");
    cell("现在 · 主动").click();
    box.querySelector("input").value = "λύειν";
    await ok();
    assert.deepEqual(spaces(verb).map(s => s.cells.length), [2,1,0]);
    start("καλός", "形容词", "καλόν");
    choose("性", "中性");
    cell("中性 · 主格 · 单数").click();
    cell("中性 · 宾格 · 单数").click();
    const selectedText = () => [...box.querySelectorAll('button[aria-pressed="true"]')].map(b => b.textContent);
    const adjectiveInput = byLabel("填入词形");
    for (const [draft, expected] of [["   ","✓"],["καλὸν","καλὸν"],["καλόν","καλόν"]]) {
      adjectiveInput.value = draft;
      adjectiveInput.dispatchEvent(new window.Event("input"));
      assert.deepEqual(selectedText(), [expected, expected]);
    }
    console.log("PASS 未选、空草稿、实时词形与已存格位四态，跨切片和多选同步");
    await ok();
    const adjective = active;
    assert.equal(spaces(adjective)[0].cells.length, 2);
    console.log("PASS 结构化动词跨语态多选、独立不定式、形容词同形多格");
    start("οὐ", "副词", "οὐκ");
    box.querySelector("input").oninput();
    assert.equal(box.querySelector("td[data-prototype]").textContent, "οὐ");
    assert(!byLabel("分析").readOnly);
    assert.equal(box.querySelector("table thead").textContent,"词形分析");
    box.querySelector("textarea").value = "用法笔记";
    await ok();
    const adverb = active;
    assert.deepEqual(spaces(adverb)[0].cells.map(c=>c.pattern), ["οὐ","οὐκ"]);
    assert.equal(spaces(adverb)[0].cells[1].note, "用法笔记");
    await append(adverb);
    box.querySelector("input").value = "Οὐκ";
    await assert.rejects(ok(), /不重复/);
    assert.equal(spaces(adverb)[0].cells.length, 2);
    start("καί", "连词", "καὶ");
    assert.equal(byLabel("分析").value,"原型");
    assert(byLabel("分析").readOnly);
    byLabel("释义").value="和";
    byLabel("英文释义").value="and";
    await ok();
    assert.equal(spaces(active)[0].cells.length, 1);
    assert.equal(spaces(active)[0].openValues, undefined);
    assert(active.raw.includes("释义：和<br>\n英文释义：and ^sense-01"));
    assert(!active.raw.includes("mousa:first"));
    // P4：沿真实课文入口选择已有格位，首见只在主动勾选时建立，不按拼写数量计数。
    const conjunction = active;
    noun.raw = noun.raw
      .replace("释义：<br>", "释义：第一义<br>")
      .replace(
        "## 形态",
        "**02**　释义：第二义<br>\n英文释义： ^sense-02\n\n## 形态",
      );
    const lesson = await paste("结构索引课", "ἰατρῷ ἰατρός.");
    const id = lesson.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    const at = lesson.raw.indexOf("ἰατρῷ");
    const db = await plugin.index();
    assert.deepEqual(db.issues, []);
    assert.equal(db.get("ἰατρῷ")[0].label, "与格 · 单数");
    assert.equal(db.get("καλὸν").filter((h) => h.entry.structured).length, 2);
    await plugin.refresh();
    assert(!lesson.raw.includes("[[ἰατρός]]"));
    const bind = async () => plugin.word(view(lesson, at, at + 5), true);
    await bind();
    const panel = [...box.querySelectorAll("fieldset")].find((p) =>
      p.textContent.includes("本课首次学习"),
    );
    assert(panel, box.textContent);
    const selects = panel.querySelectorAll("select");
    assert.equal(selects[1].value, "01");
    selects[1].value = "02";
    selects[1].onchange();
    panel.querySelectorAll("input").forEach((e) => (e.checked = true));
    await ok();
    assert(!noun.raw.includes("与格 · 单数"));
    assert.equal(noun.raw.split("<!-- mousa:first").length, 3);
    await plugin.refresh();
    assert(lesson.raw.includes("[[ἰατρός]]"), lesson.raw);
    assert(lesson.raw.includes("通性 | 第二变格法"));
    assert(lesson.raw.includes("第二义 | 与格 · 单数"));
    assert(!lesson.raw.includes("第一义"));
    const reading = await plugin.relations();
    plugin.readingDB = reading;
    const el = document.createElement("p");
    document.body.append(el);
    const line = "ἰατρῷ ἰατρός.";
    el.textContent = line;
    const cleanup = plugin.renderReading(
      el,
      reading.index,
      lesson.path,
      { line, id, offset: at },
      reading,
    );
    assert.equal(el.querySelectorAll(".mousa-new").length, 1);
    const point = { id, line, at: 0 };
    await plugin.showPopover(
      el.firstChild,
      { pick: { source: lesson.path, first: point, last: { ...point, at: 5 } } },
      undefined,
      { ordinal: 1, form: "ἰατρῷ", target: "" },
      reading.index.resolve("ἰατρῷ", id, 1),
    );
    for (const text of ["第二义", "通性", "第二变格法", "与格 · 单数"])
      assert(
        plugin._popover.textContent.includes(text),
        plugin._popover.textContent,
      );
    cleanup();
    el.remove();
    plugin.removePopover();
    await bind();
    noun.raw += "\n外部编辑";
    await assert.rejects(ok(), /已更新|变化/);
    const duplicate = await vault.create("02 Lexicon/冲突.md", noun.raw);
    assert.equal((await plugin.index()).get("ἰατρῷ").length, 0);
    await assert.rejects(plugin.refresh(), /重复词条/);
    files.delete(duplicate.path);
    const manage = () =>
      plugin.manageWord({
        pick: { source: lesson.path, first: point, last: { ...point, at: 5 } },
        editor: view(lesson),
      });
    await manage();
    const revoke = () =>
      [...box.querySelectorAll("button")].filter(
        (b) => b.textContent === "撤销这条首见",
      );
    assert.equal(revoke().length, 2);
    await revoke()[0].onclick();
    await ok();
    assert.equal(noun.raw.split("<!-- mousa:first").length, 2);
    assert(noun.raw.includes("<!-- mousa:word"));
    await plugin.refresh();
    assert(lesson.raw.includes("第二义 | 与格 · 单数"));
    files.delete(lesson.path);
    const homonym = await paste("形容词消歧课", "καλὸν καλόν.");
    const block = homonym.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    const selectFirst = async () => {
      const at = homonym.raw.indexOf("καλὸν");
      await plugin.word(view(homonym, at, at + 5), true);
      const field = [...box.querySelectorAll("fieldset")].find((e) =>
        e.textContent.includes("本课首次学习"),
      );
      assert(field, box.textContent);
      return field;
    };
    let field = await selectFirst();
    assert.equal(field.querySelector("select").value, "");
    assert(field.querySelector("input").disabled);
    await ok();
    assert.equal((await plugin.index()).resolve("καλὸν", block, 1).label, "");
    assert(!adjective.raw.includes("mousa:first"));
    field = await selectFirst();
    const slot = field.querySelector("select");
    slot.selectedIndex = [...slot.options].findIndex((o) =>
      o.textContent.includes("宾格"),
    );
    slot.onchange();
    field.querySelector("input").checked = true;
    await ok();
    const fresh = await plugin.index();
    assert(fresh.resolve("καλὸν", block, 1).label.includes("宾格"));
    assert.equal(fresh.resolve("καλόν", block, 2).label, "");
    await plugin.refresh();
    assert(homonym.raw.includes("中性 · 宾格 · 单数"));
    assert(!homonym.raw.includes("主格"));
    files.delete(homonym.path);
    console.log(
      "PASS 仅绑义项、同形多解逐词次确认、格位首见不串格、撤销首见与义项独立",
    );
    active = conjunction;
    console.log(
      "PASS 结构化词次关联、独立首见、实时汇总、高亮、悬浮和重复 ID 保护",
    );
    for (const f of [noun, verb, adjective, adverb, active]) files.delete(f.path);
    active = previous;
    console.log("PASS 一维原型初始化、额外拼写、用法说明和大小写重音去重");
  }
  // 模拟阅读模式完全没有编辑器：打开预览不写入，外部更改必须阻止提交。
  {
    const draft = await vault.create(
      "01 Reading/Athenaze/Book I/ATH-1-01β.md",
      "\n# ὁ Δικαιόπολις（β）\nὁ Δικαιόπολις πονεῖ.",
    );
    const original = draft.raw;
    plugin.app.workspace.getActiveViewOfType = () => ({
      file: draft,
      getMode: () => "preview",
    });
    await plugin.convertCommand();
    assert.equal(draft.raw, original);
    draft.raw += " ὁ ἥλιος.";
    await assert.rejects(ok(), /原稿已变化/);
    assert.equal(draft.raw, original + " ὁ ἥλιος.");
    await plugin.convertCommand();
    await ok();
    assert.equal(draft.raw.match(/\^lx-/g).length, 2);
    assert(draft.raw.includes("# ὁ Δικαιόπολις（β）"));
    files.delete(draft.path);
    console.log("PASS: 阅读模式命令、分句预览、并发修改保护和原地转换");
  }
  // 走真实 modify 监听和防抖定时器，不直接调用 refresh，避免掩盖自动刷新失效。
  {
    mock.MarkdownView = class {};
    const lesson = await paste("实时汇总", "πῦρ.");
    const entry = await vault.create(
      "02 Lexicon/πῦρ.md",
      `---
lemma: πῦρ
词性: 名词
首见单元: 实时汇总
释义: 火焰
---`,
    );
    const preview = Object.assign(new mock.MarkdownView(), {
      file: lesson,
      getMode: () => "preview",
      editor: { getValue: () => "旧的后台缓存" },
    });
    const leaves = [{ view: preview }];
    plugin.app.workspace.getLeavesOfType = () => leaves;
    const changed = async (file) => {
      modifyHooks.forEach((fn) => fn(file));
      await new Promise((resolve) => setTimeout(resolve, 650));
    };
    await changed(entry);
    assert(
      lesson.raw.includes("| 火焰 |"),
      "预览中的旧编辑器缓存不应阻止自动汇总",
    );
    let buffer = lesson.raw + "未保存的笔记";
    leaves.push({
      view: Object.assign(new mock.MarkdownView(), {
        file: lesson,
        getMode: () => "source",
        editor: { getValue: () => buffer },
      }),
    });
    entry.raw = entry.raw.replace("火焰", "火光");
    await changed(entry);
    assert(!lesson.raw.includes("火光"));
    lesson.raw = buffer.replace(/\n/g, "\r\n");
    await changed(lesson);
    assert(
      lesson.raw.includes("| 火光 |") && lesson.raw.includes("未保存的笔记"),
    );
    delete plugin.app.workspace.getLeavesOfType;
    for (const f of [lesson, entry]) files.delete(f.path);
    console.log(
      "PASS: 预览自动刷新、并排编辑未保存保护、保存后自动追更和 Windows 换行",
    );
  }
  // 自动汇总会同时更新其他已打开的课文，之后再截取工具栏测试的对照快照。
  const data = sample.raw,
    originalLines = data.split("\n");
  const rows = originalLines.filter((x) => x.includes(" ^lx-"));
  const rawWords = rows.map((x) => x.split(" ^lx-")[0]);
  // 从发布的 CSS 反读设置，确保每个选项都确实有对应规则，而非只在面板展示。
  plugin.preview();
  const samples = box.querySelectorAll(".mousa-new");
  assert.equal(samples.length, 12);
  const sheet = fs.readFileSync("styles.css", "utf8");
  const config = yaml.parse(
    sheet.split("/* @settings")[1].split("*/")[0],
  ).settings;
  const byId = new Map(config.map((v) => [v.id, v]));
  assert.equal(byId.size, config.length);
  assert.equal(byId.get("mousa-show-dual").default, true);
  const table = document.createElement("table");
  table.innerHTML =
    "<tr><th>格</th><th>单数</th><th>复数</th><th>双数</th></tr><tr><td>阳性 · 主格</td><td>ὁ</td><td>οἱ</td><td>τώ</td></tr>";
  plugin.processSection(table, { sourcePath: "02 Lexicon/ὁ.md" });
  assert.deepEqual(
    [...table.querySelectorAll(".mousa-dual-cell")].map((c) => c.textContent),
    ["双数", "τώ"],
  );
  console.log("PASS: 冠词 45 格、双数开关、非固定列序、仅收录事件");
  for (const word of samples) {
    const id = word.dataset.mousaPos;
    assert.equal(byId.get(`mousa-aid-${id}`).default, false);
    assert.equal(byId.get(`mousa-ink-${id}`).format, "rgb-values");
    const select = byId.get(`mousa-texture-${id}`);
    assert.equal(select.options.length, 8);
    assert(select.options.some((o) => o.value === select.default));
    for (const { value } of select.options)
      assert(
        sheet.includes(
          `body.mousa-aid-${id}.${value} .mousa-form-highlight[data-mousa-pos="${id}"]`,
        ),
      );
  }
  console.log("PASS: Style Settings 12 组独立开关、颜色、8 种纹理及预览命令");
  assert(!events.includes("editor-menu"));
  await plugin.loadReading();
  // 一个段落中混合有义项别名、未收录词与普通已知词。显式目标必须比自动匹配优先。
  const mixed = document.createElement("p");
  document.body.append(mixed);
  const mixedLine = "[[πονέω#^sense-01|πονεῖ]] ἀβγ οἶκον";
  mixed.innerHTML =
    '<a class="internal-link" data-href="πονέω#^sense-01">πονεῖ</a> ἀβγ οἶκον';
  const savedLink = mixed.firstChild;
  let child;
  plugin.processSection(mixed, {
    sourcePath: sample.path,
    addChild: (c) => (child = c),
    getSectionInfo: () => ({
      text: mixedLine + " ^lx-abcd",
      lineStart: 0,
      lineEnd: 0,
    }),
  });
  const mixedWords = mixed.querySelectorAll(".mousa-form-highlight");
  assert.equal(mixedWords.length, 3);
  assert.equal(mixedWords[0].dataset.mousaPos, "verb");
  assert(mixedWords[0].classList.contains("mousa-new"));
  assert.equal(mixedWords[1].dataset.mousaPos, "unknown");
  assert.equal(+mixedWords[1].dataset.mousaFrom, mixedLine.indexOf("ἀβγ"));
  mixedWords[0].click();
  assert.equal(opened.at(-1)[0], spring.path + "#^sense-01");
  child.onunload();
  assert.equal(mixed.firstChild, savedLink);
  mixed.remove();
  const corpus = document.createElement("p");
  corpus.textContent = "πονεῖ ἀβγ";
  plugin.processSection(corpus, {
    sourcePath: "07 Corpus/Sentences/测试.md",
    addChild: (c) => (child = c),
    getSectionInfo: () => null,
  });
  assert.equal(corpus.querySelectorAll(".mousa-form-highlight").length, 1);
  assert.equal(corpus.firstChild.dataset.mousaPos, "verb");
  child.onunload();
  console.log("PASS: 混合双链与文本、源码偏移、义项跳转、例句渲染与还原");
  const page = document.createElement("main");
  page.className = "markdown-preview-view";
  document.body.append(page);
  const paragraphs = rows.map((line, i) => {
    const el = document.createElement("section"),
      p = document.createElement("p");
    el.append(p);
    page.append(el);
    p.textContent = rawWords[i];
    const lineStart = originalLines.indexOf(line);
    plugin.processSection(el, {
      sourcePath: sample.path,
      addChild: noop,
      getSectionInfo: () => ({ text: data, lineStart, lineEnd: lineStart }),
    });
    return p;
  });
  let [oldWord, unknown, third, fresh] = page.querySelectorAll(
    ".mousa-form-highlight",
  );
  assert.equal(oldWord.dataset.mousaFile, "02 Lexicon/οἶκος.md");
  assert(!oldWord.classList.contains("mousa-new"));
  assert.equal(fresh.dataset.mousaFile, spring.path);
  assert.equal(fresh.dataset.mousaPos, "verb");
  assert(fresh.classList.contains("mousa-new"));
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  third.dispatchEvent(new window.MouseEvent("mouseenter"));
  await pause(410);
  assert.match(plugin._popover.textContent, /新建或关联词条/);
  assert(!plugin._popover.textContent.includes("管理关联"));
  assert(!plugin._popover.textContent.includes("摘录"));
  plugin._popover.querySelector("button").click();
  await pause(10);
  assert.equal(controls()[1].value, "γεωργεῖ");
  await ok();
  assert.equal(
    sample.raw.split("<!-- lexis:form")[0],
    data.split("<!-- lexis:lesson")[0],
  );
  assert(files.has("02 Lexicon/γεωργεῖ.md"));
  // 真实悬浮工具栏：删除学习事件不影响定位；取消定位不删除词形和原句。
  const managedEntry = files.get("02 Lexicon/γεωργεῖ.md");
  const openManager = async () => {
    await plugin.loadReading();
    const now = [...page.querySelectorAll(".mousa-form-highlight")].find(
      (el) => el.textContent === "γεωργεῖ",
    );
    now.dispatchEvent(new window.MouseEvent("mouseenter"));
    await pause(410);
    [...plugin._popover.querySelectorAll("button")]
      .find((b) => b.textContent === "管理关联")
      .click();
    await pause(10);
  };
  await openManager();
  await [...box.querySelectorAll("button")]
    .find((b) => b.textContent === "删除这条学习记录")
    .onclick();
  await ok();
  assert.equal(sample.raw, data);
  assert(managedEntry.raw.includes("mousa:word"));
  await openManager();
  await [...box.querySelectorAll("button")]
    .find((b) => b.textContent === "取消本次人工关联")
    .onclick();
  await ok();
  assert(!managedEntry.raw.includes("mousa:word"));
  assert((await plugin.index()).resolve("γεωργεῖ"));
  console.log("PASS: 悬浮关联管理、独立撤销、保留自动识别");
  [oldWord, unknown, third, fresh] = page.querySelectorAll(
    ".mousa-form-highlight",
  );
  const select = (a, x, b, y) => {
    const range = document.createRange();
    range.setStart(a, x);
    range.setEnd(b, y);
    window.Range.prototype.getClientRects = () => [
      new window.DOMRect(40, 30, 80, 20),
    ];
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    a.parentElement.dispatchEvent(
      new window.MouseEvent("mouseup", { bubbles: true }),
    );
  };
  select(oldWord.firstChild, 0, oldWord.firstChild, oldWord.textContent.length);
  await pause(5);
  assert.match(plugin._popover.textContent, /打开词条/);
  assert(!plugin._popover.textContent.includes("摘录"));
  select(unknown.firstChild, 0, fresh.firstChild, 3);
  assert.equal(plugin._popover.textContent, "摘录例句查看关联例句");
  plugin._popover.querySelector("button").click();
  await pause(10);
  assert(box.textContent.includes("δὲ γεωργεῖ."));
  assert(!box.textContent.includes("οἶκον"));
  await ok();
  window.getSelection().removeAllRanges();
  await plugin.loadReading();
  const waved = paragraphs.map((p) =>
    [...p.querySelectorAll(".mousa-example")]
      .map((el) => el.textContent)
      .join(""),
  );
  assert.deepEqual(waved, ["δὲ γεωργεῖ.", "πον"]);
  assert.deepEqual(
    paragraphs.map((p) => p.textContent),
    rawWords,
  );
  console.log(
    "PASS: 阅读模式悬停录入、跨单元词性色、单词/多词工具栏、跨句摘录与精确波浪线",
  );
  // 宿主只模拟 editorInfoField；装饰和事务使用真实的 CodeMirror 实现。
  global.MutationObserver = window.MutationObserver;
  global.Window = window.Window;
  window.requestAnimationFrame = () => 1;
  window.cancelAnimationFrame = noop;
  const cm = new EditorView({
    state: EditorState.create({
      doc: sample.raw,
      extensions: [mock.editorInfoField, plugin.cmExt],
    }),
    parent: document.body,
  });
  // 复现 01β：只给第一处 τῷ 登记新增格位。其他句的同形也常亮，旧词形 ὁ 不变。
  {
    const note = await vault.create(
      "02 Lexicon/测试冠词.md",
      '---\nlemma: ὁ\n词性: 冠词\n首见单元: "[[01α]]"\n---\n| 格 | 单数 |\n|---|---|\n| 与格 | τῷ |\n',
    );
    const body = "τῷ ὁ ^lx-123\nτῷ ^lx-124";
    const evt = '<!-- lexis:form ["lx-123",1,"τῷ","与格"] -->';
    const temp = await vault.create("01 Reading/01β.md", body + "\n" + evt);
    await plugin.loadReading();
    const section = document.createElement("div");
    section.innerHTML = "<p>τῷ ὁ</p><p>τῷ</p>";
    let child;
    plugin.processSection(section, {
      sourcePath: temp.path,
      addChild: (c) => (child = c),
      getSectionInfo: () => ({ text: body, lineStart: 0, lineEnd: 1 }),
    });
    const count = (el) =>
      el.querySelectorAll('.mousa-new[data-mousa-form="τῷ"]').length;
    assert.equal(count(section), 2);
    assert(!section.querySelector('.mousa-new[data-mousa-form="ὁ"]'));
    const editView = new EditorView({
      state: EditorState.create({
        doc: temp.raw,
        extensions: [mock.editorInfoField, plugin.cmExt],
      }),
      parent: document.body,
    });
    assert.equal(count(editView.dom), 2);
    editView.dispatch({ changes: { from: body.length, to: temp.raw.length } });
    assert.equal(count(editView.dom), 0);
    editView.destroy();
    temp.raw = body;
    await plugin.loadReading();
    assert.equal(count(section), 0);
    child.onunload();
    files.delete(temp.path);
    files.delete(note.path);
    await plugin.loadReading();
    console.log(
      "PASS: 旧词条新增词形跨句常亮、其他格位不串色、撤销后两种视图复原",
    );
  }
  const cmFresh = cm.dom.querySelector('[data-mousa-form="πονεῖ"]');
  assert(cmFresh?.classList.contains("mousa-new"));
  assert(cm.dom.querySelector(".mousa-example"));
  assert.equal(cm.state.doc.toString(), sample.raw);
  cmFresh.dispatchEvent(new window.MouseEvent("mouseover", { bubbles: true }));
  await pause(400);
  assert.match(plugin._popover.textContent, /打开词条/);
  cmFresh.dispatchEvent(
    new window.MouseEvent("click", { ctrlKey: true, bubbles: true }),
  );
  assert.deepEqual(opened.at(-1), [spring.path, sample.path, "tab"]);
  // 在编辑器保留原始光标/选区，用 CodeMirror 事务检查多词与单词之间的切换。
  Object.defineProperty(cm, "hasFocus", { value: true, configurable: true });
  cm.coordsAtPos = () => ({ left: 20, right: 20, top: 25, bottom: 45 });
  const begin = sample.raw.indexOf("οἶκον");
  cm.dispatch({ selection: { anchor: begin, head: begin + 8 } });
  await pause(130);
  assert.equal(plugin._popover.textContent, "摘录例句查看关联例句");
  cm.dispatch({ selection: { anchor: begin, head: begin + 5 } });
  await pause(130);
  assert.match(plugin._popover.textContent, /打开词条/);
  assert.equal(cm.state.doc.toString(), sample.raw);
  document.dispatchEvent(
    new window.KeyboardEvent("keydown", { key: "Escape" }),
  );
  assert.equal(plugin._popover, null);
  cm.destroy();
  // 用发布 bundle 的实际监听器验证两个并排打开的视图；仅模拟 Obsidian 页面外壳。
  {
    mock.MarkdownView = class {};
    const pane = (file, mode) => {
      const contentEl = document.createElement("div");
      contentEl.innerHTML =
        '<div class="markdown-preview-view"><div class="markdown-preview-sizer"><div class="mod-header"></div></div></div><div class="markdown-source-view"><div class="cm-sizer"><div class="inline-title"></div><div class="cm-content">手写文本</div></div></div>';
      return Object.assign(new mock.MarkdownView(), view(file), {
        contentEl,
        getMode: () => mode,
      });
    };
    const left = pane(verb, "preview"),
      right = pane(para, "source");
    const leaves = [left, right];
    plugin.app.workspace.getLeavesOfType = () =>
      leaves.map((view) => ({ view }));
    const show = async (file) => {
      left.file = file;
      onFile();
      await pause(80);
    };
    const bar = (v) => v.contentEl.querySelector(".mousa-rel");
    const add = (v, kind) =>
      bar(v).querySelector(`[aria-label="关联${kind}"]`).click();
    const click = async (text) => {
      const btn = [...box.querySelectorAll("button")].find(
        (b) => b.textContent === text,
      );
      assert(btn, text + " " + box.textContent);
      await btn.onclick();
    };
    const raw = (verb.raw = originalVerb + "\n");
    await show(verb);
    assert(left.contentEl.querySelector(".mod-header .mousa-rel"));
    assert(right.contentEl.querySelector(".inline-title + .mousa-rel"));
    assert.equal(
      right.contentEl.querySelector(".cm-content").textContent,
      "手写文本",
    );
    assert(bar(right).textContent.includes("οἰκέω"));
    assert(
      bar(left)
        .querySelector(".is-inherited button")
        .title.includes("οἰκέω → 词干 → ε-缩约动词"),
    );
    bar(left).querySelector(".is-inherited button + button").click();
    assert.equal(opened.at(-1)[0], st.path);
    add(left, "词根");
    box.querySelector("input").value = "οἰκ-";
    await click("＋ 新建词根");
    await click("创建并关联");
    await pause(190);
    const root = files.get("03 Morphology/Roots/ROOT-οἰκ.md");
    assert(root.raw.includes('词根形式: "οἰκ-"'));
    assert(edges.raw.includes("[[οἰκέω]] | has_root | [[ROOT-οἰκ]]"));
    await show(st);
    add(left, "词根");
    const query = box.querySelector("input");
    query.value = "oik";
    query.oninput();
    box.querySelector(".mousa-rel-results button").click();
    await pause(180);
    await show(verb);
    assert(bar(left).textContent.includes("去重"));
    [...bar(left).querySelectorAll("button")]
      .find((b) => b.textContent === "去重")
      .click();
    await click("确认解除");
    await pause(190);
    assert(!edges.raw.includes("[[οἰκέω]] | has_root"));
    assert(
      bar(left).querySelector(".is-inherited").textContent.includes("οἰκ-"),
    );
    await show(root);
    assert(bar(left).textContent.includes("οἰκέω"));
    add(left, "词干");
    await click("＋ 新建词干");
    box.querySelector("label input").value = "οἰκε-";
    await click("创建并关联");
    await pause(180);
    assert(edges.raw.includes("[[STEM-οἰκε-动词]] | has_root | [[ROOT-οἰκ]]"));
    assert(
      files
        .get("03 Morphology/Stems/STEM-οἰκε-动词.md")
        .raw.includes("现在系统"),
    );
    await show(verb);
    add(left, "范式");
    box.querySelector(".mousa-rel-results button:enabled").click();
    await pause(190);
    assert(!bar(right).textContent.includes("οἰκέω"));
    assert(bar(left).textContent.includes("另一范式"));
    bar(left)
      .querySelector('[aria-label*="解除关联：οἰκέω → 另一范式"]')
      .click();
    await click("确认解除");
    await pause(180);
    assert(bar(right).textContent.includes("οἰκέω"));
    assert.equal(verb.raw, raw);
    assert.equal(para.raw, originalParadigm);
    add(left, "范式");
    edges.raw += "\n外部编辑";
    box.querySelector(".mousa-rel-results button:enabled").click();
    await pause(30);
    assert(notices.pop().includes("关系表已更新"));
    assert(edges.raw.endsWith("外部编辑"));
    // 模拟同一标签页在课文、词条之间切换，不能重复创建按钮或影响并排的另一个视图。
    const actions = document.createElement("div");
    left.addAction = (icon, label, fn) => {
      assert.equal(icon, "highlighter");
      const el = actions.createEl("button");
      el.onclick = fn;
      return el;
    };
    const beforeToggle = sample.raw;
    await show(sample);
    assert(!bar(left));
    onFile();
    assert.equal(actions.children.length, 1);
    const toggle = actions.firstChild;
    toggle.click();
    assert.equal(toggle.getAttribute("aria-pressed"), "true");
    assert(left.contentEl.classList.contains("mousa-show-linked"));
    assert(!right.contentEl.classList.contains("mousa-show-linked"));
    toggle.click();
    assert.equal(toggle.getAttribute("aria-pressed"), "false");
    toggle.click();
    await show(verb);
    assert.equal(actions.children.length, 0);
    assert(!left.contentEl.classList.contains("mousa-show-linked"));
    assert.equal(sample.raw, beforeToggle);
    await show(sample);
    console.log("PASS: 课文顶栏关联高亮、独立切换、复用标签页清理、正文不变");
    const old =
      "<!-- lexis:paradigm -->\n\n## 变位范式关联\n\n- 现在系统：[[ε-缩约动词]]（继承自 [[词干]]）\n\n<!-- /lexis:paradigm -->\n";
    verb.raw = raw + old;
    const custom = old.replace("## 变位范式关联", "## 变位范式关联\n手写");
    st.raw += custom;
    await plugin.cleanup();
    await click("清理旧索引");
    assert.equal(verb.raw, raw);
    assert(st.raw.endsWith(custom));
    console.log(
      "PASS: 双视图构词关系栏、继承跳转、就地创建、反向关联、去重、替换、并发保护和旧索引清理",
    );
  }

  dispose.forEach((fn) => fn());
  assert(!page.querySelector(".mousa-form-highlight"));
  assert.deepEqual(
    paragraphs.map((p) => p.textContent),
    rawWords,
  );
  console.log("PASS: CodeMirror 词次装饰、例句区间、悬浮、Ctrl 跳转、卸载还原");
  console.log("PASS: 动态表单、跨课识别、补填格位、单解免弹窗与主动修正");
  console.log("PASS: 双链和纯文本共用正文中英文释义，保留跳转，空义项不串行");
  console.log("PASS: 阅读高亮仅作用于唯一词形，跳过代码/链接且不重复包裹");
  console.log("PASS: 范式覆盖、继承、反向查询、仅索引已学形式");
  console.log(
    "PASS: 导入、分句、占位、补正、重命名、词形增量、跨句摘录、整句、知识点多选与清空、消歧、重复扫描",
  );
})().catch((e) => {
  console.log(notices);
  console.error(e);
  process.exitCode = 1;
});
