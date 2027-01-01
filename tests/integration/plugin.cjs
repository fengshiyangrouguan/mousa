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
  // 集成样本使用与正式词库一样的标签、稀疏坐标和稳定身份。所有引用都从真实索引取得，
  // 不在测试中手写一套坐标编码。旧 Markdown 表只用于验证隔离和离线迁移。
  let serial = 0;
  function noteText(lemma, cells, unit = "", tag = "名词", gloss = "") {
    const [part, templateId] = {
      名词: ["noun", "nominal"],
      动词: ["verb", "finite-verb"],
      冠词: ["article", "gendered-nominal"],
    }[tag];
    const space = {
      id: `pos:${part}:${templateId}`,
      templateId,
      templateVersion: "1",
      cells,
    };
    return [
      "---",
      `tags: [${tag}]`,
      `首见单元: ${JSON.stringify(unit)}`,
      "---",
      "## 释义",
      `**01**　释义：  ${gloss}`,
      "英文释义： ^sense-01",
      "## 形态",
      "```mousa-morphology",
      yaml.stringify({ schema: 1, spaces: [space] }).trimEnd(),
      "```",
      `<!-- mousa:id sample-${++serial} -->`,
      "",
    ].join("\n");
  }
  const nominal = (
    pattern,
    k = "nominative",
    number = "singular",
    extra = {},
  ) => ({ pattern, coordinate: { case: k, number, ...extra } });
  const finite = (pattern, person = "third") => ({
    pattern,
    coordinate: {
      tense: "present",
      voice: "active",
      mood: "indicative",
      person,
      number: "singular",
    },
  });
  // 直接通过插件的真实索引和汇总验证，测试资料不写入用户仓库。
  {
    const path = "02 Lexicon/ἀγρός.md";
    const item = await vault.create(
      path,
      noteText(
        "ἀγρός",
        [
          nominal("ἀγρός / Ἀγρὸς"),
          nominal("οὐ", "genitive"),
          nominal("ᾧ", "dative"),
        ],
        "重音课",
      ),
    );
    let db = await plugin.index();
    item.raw += `<!-- mousa:word ${JSON.stringify(["lx-123", 1, "ἀγρός", db.get("ἀγρός")[0].ref, "01"])} -->\n`;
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
<!-- mousa:lesson -->
<!-- /mousa:lesson -->
## 六、个人笔记与疑问`,
    );
    await plugin.refresh();
    assert(
      lesson.raw.includes("| [[ἀγρός]] | ἀγρός / Ἀγρὸς | — | 主格 · 单数 |"),
    );
    const other = await vault.create(
      "02 Lexicon/另一条.md",
      noteText("Ἀγρὸς", [nominal("Ἀγρὸς")]),
    );
    db = await plugin.index();
    assert.equal(db.resolve("ἀγρός"), undefined);
    assert.equal(db.resolve("Ἀγρὸς", "lx-123", 1)?.label, "主格 · 单数");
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
      noteText(
        "κλῆρος",
        [
          nominal("κλῆρον", "accusative"),
          nominal("κλήρου", "genitive"),
          nominal("κλῆροι", "nominative", "plural"),
          nominal("κλῆρος"),
        ],
        "归并课",
      ),
    );
    const verb = await vault.create(
      "02 Lexicon/εἰμί.md",
      noteText("εἰμί", [finite("ἐστί(ν)*")], "归并课", "动词"),
    );
    const lesson = await vault.create(
      "01 Reading/归并课.md",
      `κλῆρον κλήρου κλῆροι κλῆρός ἐστιν κλῆρος ἐστι ^lx-123
<!-- mousa:lesson -->
<!-- /mousa:lesson -->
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
    assert(rows[3].includes("宾格 · 单数"));
    assert(rows[4].includes("第三人称 · 单数"));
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
        noteText(name, [nominal(cell)]),
      );
      temp.push(item);
      return item;
    }
    const verb = await add("εἰμί", "ἐστί(ν)* / εἶ");
    await add("ἄνθρωπος", "ἄνθρωπος / παῖδες");
    await add("δοκιμή", "οὕτω(ς) / (α)β(γδ) / ἤ(τε)*");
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
    assert(box.querySelector("button"));
    const confirmed = await plugin.index();
    assert(!confirmed.resolve("τις", "lx-03", 1));
    assert(!confirmed.resolve("τις", "lx-03", 2));
    assert(!interrog.raw.includes("补充词形"));
    assert(verb.raw.includes("ἐστί(ν)*"));
    for (const f of temp) files.delete(f.path);
    console.log(
      "PASS: 通用可选组、星号分支、无词头特例、附加锐音、标点边界、歧义人工选择",
    );
  }
  // 从课文直接创建，所有词性都使用语言包的默认空间，不再读取库中的词条模板。
  const control = (label) =>
    [...box.querySelectorAll("label")]
      .find((el) => el.firstChild.textContent === label)
      ?.querySelector("select,input,textarea");
  const set = (label, value) => {
    const el = control(label);
    assert(el, label);
    const option = [...(el.options || [])].find((o) => o.textContent === value);
    el.value = option?.value ?? value;
    el.onchange?.();
    el.oninput?.();
  };
  // 从真实 P5 表单走键盘确认，不向保存器直接注入分类结果。
  const tag = (value) => {
    const el = control("标签");
    assert(el);
    el.value = value;
    el.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    assert.equal(el.value, "");
  };
  const removeTag = (text) =>
    box.querySelector(`[aria-label="移除标签 ${text}"]`).click();
  const slot = (title) => {
    const el = box.querySelector(`button[aria-label="${title}"]`);
    assert(el, title);
    el.click();
  };
  const atWord = (file, text, offset = 0) =>
    plugin.word(view(file, file.raw.indexOf(text, offset)), true);
  {
    const lesson = await paste("语态测试", "λύεται λύεται λύεται.");
    const block = lesson.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    await atWord(lesson, "λύεται");
    assert(!control("词性"));
    set("词典形", "λύω");
    tag("动词");
    for (const voice of ["中动", "被动"]) {
      set("语态", voice);
      slot(`现在 · ${voice} · 直陈式 · 第三人称 · 单数`);
    }
    await ok();
    const verb = files.get("02 Lexicon/λύω.md");
    assert.equal((verb.raw.match(/mousa:first \["form"/g) || []).length, 2);
    assert.equal((await plugin.index()).resolve("λύεται", block, 1).label, "");
    for (const [i, v] of ["中动", "被动"].entries()) {
      await atWord(lesson, "λύεται", i ? lesson.raw.indexOf("λύεται") + 1 : 0);
      set("本次分析", `现在 · ${v} · 直陈式 · 第三人称 · 单数`);
      await ok();
      assert(
        (await plugin.index())
          .resolve("λύεται", block, i + 1)
          .label.includes(v),
      );
    }
    assert.equal((await plugin.index()).resolve("λύεται", block, 3).label, "");
    assert(!lesson.raw.includes("lexis:form"));
    files.delete(verb.path);
    files.delete(lesson.path);
    console.log("PASS: 结构化动词跨语态录入、首见和逐词次消歧");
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
  await assert.rejects(plugin.convert(view(draft)), /已有词形|不重复/);
  // 两个词性即使指向同一模板，也应独立保存；折叠表格后拼写和说明仍可填写。
  {
    const lesson = await paste("多词性侧栏", "καθαρός καθαρόν.");
    await atWord(lesson, "καθαρός");
    tag("形容词");
    tag("冠词");
    tag("自学/复习");
    set("释义", "第一义");
    box.querySelector(".mousa-add-sense").click();
    set("释义", "第二义");
    const tabs = () => [...box.querySelectorAll(".mousa-part-tabs button")];
    assert.deepEqual(
      tabs().map((b) => b.textContent),
      ["形容词", "冠词"],
    );
    slot("阳性 · 主格 · 单数");
    await ok();
    const item = files.get("02 Lexicon/καθαρός.md");
    assert.deepEqual(yaml.parse(item.raw.split("---")[1]).tags, [
      "形容词",
      "冠词",
      "自学/复习",
    ]);
    assert(!item.raw.includes("pos:article:"));
    assert(item.raw.includes("第一义") && item.raw.includes("第二义"));
    assert(
      item.raw.includes('mousa:first ["sense","02"') &&
        !item.raw.includes('mousa:first ["sense","01"'),
    );
    await atWord(lesson, "καθαρόν");
    set("关联词条", "καθαρός");
    tabs()[1].click();
    assert.equal(tabs()[1].getAttribute("aria-current"), "true");
    slot("阳性 · 主格 · 单数");
    box.querySelector("details").open = false;
    assert(
      !control("填入词形").closest("details") &&
        !control("分析").closest("details"),
    );
    await ok();
    assert(item.raw.includes("pos:article:"));
    await atWord(lesson, "καθαρόν");
    assert.equal(tabs()[1].getAttribute("aria-current"), "true");
    assert.equal(control("填入词形").value, "καθαρόν");
    tabs()[0].click();
    assert(box.querySelector(".mousa-grid").textContent.includes("καθαρός"));
    files.delete(lesson.path);
    files.delete(item.path);
    console.log("PASS: P5 标签侧栏同模板分开保存、重开定位、折叠不隐藏输入区");
  }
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
  await assert.rejects(ok(), /词性标签/);
  tag("名词");
  await assert.rejects(ok(), /空格位/);
  slot("与格 · 单数");
  await ok();
  assert(!f.raw.includes("lexis:form"));
  await plugin.refresh();
  assert(f.raw.includes("与格 · 单数"));
  assert(!box.textContent.includes("仅本次关联"));
  let n = plugin.files("02 Lexicon/")[0];
  assert.deepEqual(
    Object.keys(yaml.parse(n.raw.split("---")[1])).sort(),
    ["tags", "首见单元", "首见例句", "学习日期"].sort(),
  );
  assert.doesNotMatch(n.raw, /^# /m);
  const beforeRename = n.raw;
  assert.match(n.raw, /<!-- mousa:id /);
  assert.doesNotMatch(n.raw, /初见词形:|首见时间:/);
  assert.match(n.raw, /A1#\^lx-/);
  await plugin.lemma(view(n));
  controls()[0].value = "ἀγρός";
  await ok();
  assert(f.raw.includes("ὁ ἀγρῷ· ^lx-") && !f.raw.includes("|ἀγρῷ]]"));
  assert.equal(n.raw, beforeRename);
  assert.equal(n.basename, "ἀγρός");
  assert(!n.raw.includes("状态:"));
  assert.doesNotMatch(n.raw, /初见词形:|首见时间:/);
  const g = await paste("A2", "ἀγρῷ ἀγρός ἀγρόν. λόγος.");
  assert(!g.raw.includes("[[ἀγρός"));
  assert(!g.raw.includes("|ἀγρῷ"));
  assert(!g.raw.includes("|ἀγρόν"));
  await plugin.word(view(g, g.raw.indexOf("ἀγρόν")));
  set("关联词条", "ἀγρός");
  slot("宾格 · 单数");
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
  n.raw = n.raw.replace("释义：<br>", "释义：田地<br>");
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
  // 双链写在哪一端都应参与汇总，删除后不留下缓存关系。
  const refs = plugin.files("07 Corpus/Sentences/");
  assert.equal(refs.length, 2);
  kn.raw += refs.map((file) => `\n- [[${file.basename}]]`).join("");
  await plugin.refresh();
  assert(g.raw.includes("[[测试]]"));
  kn.raw = "# 测试";
  await plugin.refresh();
  assert(!g.raw.includes("[[测试]]"));
  const savedExample = ex.raw;
  ex.raw += "\n[[测试]]";
  await plugin.refresh();
  assert(g.raw.includes("[[测试]]"));
  ex.raw = savedExample;
  files.delete(ex.path);
  await plugin.refresh();
  assert(!g.raw.includes(ex.basename));
  const j = await paste("A4", "τό.");
  await vault.create(
    "02 Lexicon/τό.md",
    "---\nlemma: τό\n---\n| 格 | 单数 |\n|---|---|\n| 主格 | τό |\n| 宾格 | τό |",
  );
  assert(!j.raw.includes("[[τό"));
  await plugin.word(view(j, j.raw.indexOf("τό")));
  set("关联词条", "τό");
  assert.match(box.textContent, /只读/);
  assert(!box.querySelector("button"));

  await assert.rejects(
    plugin.lemma(view(files.get("02 Lexicon/τό.md"))),
    /迁移/,
  );
  await assert.rejects(plugin.refresh(), /索引不完整/);
  files.delete("02 Lexicon/τό.md");
  const before = j.raw;
  await plugin.scan(view(j));
  assert.equal(j.raw, before);
  // 测试同系统继承、显式覆盖、解除覆盖、反向汇总和已学词形边界。
  const verb = await vault.create(
    "02 Lexicon/οἰκέω.md",
    noteText(
      "οἰκέω",
      [finite("οἰκῶ / οἰκέω", "first"), finite("οἰκεῖ")],
      "",
      "动词",
    ),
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
    assert.equal(box.querySelector("[data-parent]"), null);
    assert.doesNotMatch(box.textContent, /只读/);
    assert.equal(verb.raw, originalVerb);
    assert.equal(edges.raw, before);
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
  const childNote = await vault.create(
    "02 Lexicon/παῖς.md",
    noteText("παῖς", [nominal("παῖς")]),
  );
  const readingIndex = await plugin.index();
  files.delete(childNote.path);
  plugin.renderReading(reading, readingIndex);
  assert.equal(reading.querySelectorAll(".mousa-form-highlight").length, 1);
  assert.equal(reading.textContent, "παῖςπαῖςπαῖς");
  plugin.renderReading(reading, readingIndex);
  assert.equal(reading.querySelectorAll(".mousa-form-highlight").length, 1);
  // 复现同一课文中手工双链与普通文字并存，且释义位于 Markdown 正文的情况。
  plugin.app.metadataCache = {
    getFirstLinkpathDest: (name) => files.get(`02 Lexicon/${name}.md`),
  };
  verb.raw = originalVerb.replace(
    "释义：  \n英文释义： ",
    "释义：  居住，栖身\n英文释义： live, dwell ",
  );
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
    vault.cachedRead = () =>
      new Promise((resolve) => {
        finish = resolve;
      });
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
    assert(
      !current.isConnected && !marks[1].classList.contains("mousa-active"),
    );
    console.log("PASS 悬浮卡片拒绝迟到的异步结果并清理旧锚点");
  }
  verb.raw = originalVerb;
  await plugin.showPopover(marks[0]);
  assert.match(plugin._popover.textContent, /尚未填写释义/);
  plugin.removePopover();
  restore();
  assert.equal(reading.querySelector("a"), oldAnchor);
  assert.equal(reading.textContent, "οἰκεῖ οἰκεῖ");
  // 词典形只供检索，不给词头凭空添加主格。跨课绑定不重复产生首见。
  const one = await paste("B1", "οἶκον.");
  await atWord(one, "οἶκον");
  tag("名词");
  set("词典形", "οἶκος");
  slot("宾格 · 单数");
  await ok();
  const house = files.get("02 Lexicon/οἶκος.md");
  assert(!(await plugin.index()).resolve("οἶκος"));
  const two = await paste("B2", "οἶκον.");
  await atWord(two, "οἶκον");
  await ok();
  assert.equal(house.raw.match(/mousa:first/g).length, 2);
  assert(!two.raw.includes("lexis:form"));
  reading.textContent = "οἶκον";
  plugin.renderReading(reading, await plugin.index());
  const mark = reading.querySelector(".mousa-form-highlight");
  await plugin.showPopover(mark);
  assert.match(plugin._popover.textContent, /οἶκον → οἶκος/);
  assert.match(plugin._popover.textContent, /宾格.*单数/);
  // 从已录入格位直接纠错。取消原格本身不允许删除；一旦移动，所有旧引用必须仍可解析。
  {
    const lesson = await paste("录错格", "λόγον λόγον.");
    const id = lesson.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    await atWord(lesson, "λόγον");
    set("词典形", "λόγος");
    tag("名词");
    tag("通性");
    tag("第二变格法");
    set("释义", "话语");
    slot("主格 · 单数");
    await ok();
    const item = files.get("02 Lexicon/λόγος.md");
    const second = lesson.raw.indexOf("λόγον") + 1;
    await atWord(lesson, "λόγον", second);
    await ok();
    const old = item.raw;
    await atWord(lesson, "λόγον", second);
    assert.equal(control("释义").value, "话语");
    assert(box.querySelector(`[aria-label="移除标签 通性"]`));
    removeTag("通性");
    tag("阳性");
    slot("主格 · 单数");
    await assert.rejects(ok(), /改格/);
    assert.equal(item.raw, old);
    slot("宾格 · 单数");
    assert.match(box.textContent, /2 条/);
    await ok();
    const idx = await plugin.index();
    assert.equal(idx.get("λόγον").length, 1);
    for (const n of [1, 2])
      assert.equal(idx.resolve("λόγον", id, n).label, "宾格 · 单数");
    const hit = idx.get("λόγον")[0];
    assert.equal(hit.entry.structured.origins.get(hit.ref)[4], 1);
    assert.equal(hit.entry.structured.gender, "阳性");
    assert.equal(item.raw.match(/mousa:first/g).length, 2);
    assert(!item.raw.includes("nominative"));
    await atWord(lesson, "λόγον", second);
    for (const key of ["词典形", "标签", "填入词形", "释义", "英文释义"]) {
      assert(!control(key).disabled && !control(key).readOnly, key);
    }
    assert(!box.querySelector("fieldset"));
    set("词典形", "οἶκος");
    await assert.rejects(ok(), /同名/);
    set("词典形", "λόγον");
    set("填入词形", "λόγο(ν)");
    removeTag("名词");
    tag("形容词");
    set("分析", "本句作宾语");
    await ok();
    assert.equal(item.path, "02 Lexicon/λόγον.md");
    assert.doesNotMatch(item.raw, /^# /m);
    const result = (await plugin.index()).get("λόγον")[0];
    assert.equal(result.entry.structured.lexeme.lemma, "λόγον");
    assert.equal(
      result.entry.structured.lexeme.id,
      hit.entry.structured.lexeme.id,
    );
    assert.equal(
      result.entry.structured.facts.get(hit.ref).cell.pattern,
      "λόγο(ν)",
    );
    assert.equal(result.entry.structured.origins.get(hit.ref)[4], 1);
    await atWord(lesson, "λόγον", second);
    assert(box.querySelector(`[aria-label="移除标签 形容词"]`));
    assert(!control("词典形确认状态"));
    assert.equal(control("分析").value, "本句作宾语");
    files.delete(item.path);
    files.delete(lesson.path);
    console.log("PASS: 同一张表改格保留首见和其他词次、属性载入和更正");
  }
  // 新添同形格位不能覆盖原来的词次，也不应该更改原来保存的格位。
  {
    const lesson = await paste("同形补格", "δῶρον δῶρον.");
    await atWord(lesson, "δῶρον");
    tag("名词");
    tag("中性");
    slot("主格 · 单数");
    await ok();
    await atWord(lesson, "δῶρον", lesson.raw.indexOf("δῶρον") + 1);
    assert.equal(control("词典形").value, "δῶρον");
    assert(!box.textContent.includes("补充同形格位"));
    assert.equal(
      box
        .querySelector('[aria-label="主格 · 单数"]')
        .getAttribute("aria-pressed"),
      "true",
    );
    set("填入词形", "δῶρα");
    slot("宾格 · 单数");
    await assert.rejects(ok(), /不能匹配/);
    set("填入词形", "δῶρον");
    await ok();
    const idx = await plugin.index(),
      id = lesson.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    assert.equal(idx.resolve("δῶρον", id, 1).label, "主格 · 单数");
    assert.equal(idx.resolve("δῶρον", id, 2).label, "宾格 · 单数");
    assert.equal(idx.get("δῶρα").length, 0);
    // 两个格已存在，直接点另一个已填格只重绑本句，不移动词典事实。
    await atWord(lesson, "δῶρον");
    slot("宾格 · 单数");
    await ok();
    const rebound = await plugin.index();
    assert.equal(rebound.get("δῶρον").length, 2);
    assert.equal(rebound.resolve("δῶρον", id, 1).label, "宾格 · 单数");
    files.delete("02 Lexicon/δῶρον.md");
    files.delete(lesson.path);
    console.log("PASS: 已知词补同形格位、错误拼写不落盘、保留前一次消歧");
  }
  {
    const lesson = await paste("词性检查", "ἀλλὰ.");
    await atWord(lesson, "ἀλλὰ");
    assert.equal(control("词典形").value, "ἀλλά");
    assert.equal(control("填入词形").value, "ἀλλά");
    for (const part of [
      "名词",
      "动词",
      "形容词",
      "冠词",
      "代词",
      "副词",
      "连词",
      "介词",
      "小品词",
      "感叹词",
      "数词",
      "未分类",
    ]) {
      tag(part);
      assert(!box.querySelector("details").hidden);
      assert(!control("填入词形").closest("details"));
      assert(!control("分析").closest("details"));
      assert(!box.textContent.includes("取消本表选择"));
      assert(!control("变格法"));
      removeTag(part);
    }
    const search = box.querySelector("input[type=search]");
    // οἶκος 和已录入的 οἶκον 中间都有 κ，但不能据此命中单字母。
    for (const [input, expected] of [
      ["κ", false],
      ["κον", true],
    ]) {
      search.value = input;
      search.oninput();
      const list = control("关联词条");
      assert.equal(list.options[0].value, "新建词条");
      assert.equal(
        Array.from(list.options).some((o) => o.value === "οἶκος"),
        expected,
      );
      assert.equal(list.selectedIndex, -1);
    }
    search.value = "oikon";
    search.oninput();
    assert.equal(control("关联词条").selectedIndex, -1);
    assert.equal(control("关联词条").options[1].value, "οἶκος");
    assert(!box.querySelector("button"));
    files.delete(lesson.path);
    console.log(
      "PASS: 课文钝音预填、十二词性属性切换、拉丁转写只筛选不自动提交",
    );
  }
  // 旧学习注释只作为原文保留，不参与着色、分析或管理关联。
  {
    const unit = await paste("旧事件", "ὁ.");
    const id = unit.raw.match(/\^(lx-[a-z0-9-]+)/)[1];
    const entry = await vault.create(
      "02 Lexicon/测试冠词.md",
      noteText(
        "ὁ",
        [nominal("ὁ", "nominative", "singular", { gender: "masculine" })],
        "前课",
        "冠词",
      ),
    );
    const event = `<!-- lexis:form ${JSON.stringify([id, 1, "ὁ", "历史分析"])} -->`;
    unit.raw = unit.raw.replace(
      "<!-- mousa:lesson -->",
      event + "\n<!-- mousa:lesson -->",
    );
    await plugin.refresh();
    assert(unit.raw.includes(event));
    assert(!unit.raw.includes("[[测试冠词]]"));
    const pick = {
      source: unit.path,
      first: { id, line: "ὁ.", at: 0 },
      last: { id, line: "ὁ.", at: 1 },
    };
    await plugin.manageWord({ pick, editor: view(unit) });
    assert.match(box.textContent, /这次出现没有学习记录/);
    files.delete(unit.path);
    files.delete(entry.path);
    console.log("PASS: 旧课文事件不再参与汇总或撤销，保留原文");
  }
  {
    const first = await paste("异形首见", "οὐκ οὐ οὐ.");
    await atWord(first, "οὐκ");
    tag("副词");
    set("词典形", "οὐ");
    set("释义", "不");
    set("分析", "元音前");
    await ok();
    const item = files.get("02 Lexicon/οὐ.md");
    assert.match(item.raw, /note: 元音前/);
    await atWord(first, "οὐκ");
    assert.equal(control("分析").value, "元音前");
    set("分析", "修订说明");
    await ok();
    assert.match(item.raw, /note: 修订说明/);
    assert(!item.raw.includes("补充词形"));
    assert.equal(item.raw.match(/mousa:first/g).length, 2);
    await atWord(first, "οὐ ", first.raw.indexOf("οὐκ") + 1);
    await ok();
    assert.equal(item.raw.match(/mousa:first/g).length, 3);
    const second = await paste("新义", "οὐ οὐ.");
    const pos = second.raw.indexOf("οὐ") + 2;
    await atWord(second, "οὐ", pos);
    box.querySelector(".mousa-add-sense").click();
    assert.equal(control("本次义项").value, "02");
    set("释义", "第二义");
    set("英文释义", "second");
    await ok();
    await plugin.refresh();
    assert.match(second.raw, /第二义/);
    assert(!second.raw.includes("lexis:form"));
    assert.match(item.raw, /second \^sense-02/);
    const prior = item.raw.match(/<!-- mousa:first \["sense","02".*-->/)[0];
    await atWord(second, "οὐ", pos);
    assert.equal(control("本次义项").value, "02");
    set("释义", "修订义");
    await ok();
    assert(item.raw.includes(prior));
    assert.equal(item.raw.match(/mousa:first/g).length, 4);
    await atWord(second, "οὐ");
    assert.equal(control("本次义项").value, "01");
    const before = item.raw;
    second.raw += "外部修改";
    await assert.rejects(ok(), /课文已改变/);
    assert.equal(item.raw, before);
    files.delete(item.path);
    files.delete(first.path);
    files.delete(second.path);
    console.log(
      "PASS: 一维原型、异形说明、跨课新义、编辑译文保留来源、过期课文保护",
    );
  }
  // 直接加载插件入口，测试实际注册的 Markdown 后处理器和 CodeMirror 扩展。
  // 所有写入仍然走上面的内存仓库，正式课文不参与测试。
  const { EditorState, StateField } = require("@codemirror/state");
  const { EditorView } = require("@codemirror/view");
  const sample = await paste("UI", "οἶκον δὲ γεωργεῖ. πονεῖ δὲ.");
  const spring = await vault.create(
    "02 Lexicon/πονέω.md",
    noteText("πονέω", [finite("πονεῖ")], sample.basename, "动词"),
  );
  const cmInfo = { file: sample, editor: view(sample).editor };
  mock.editorInfoField = StateField.define({
    create: () => cmInfo,
    update: (v) => v,
  });
  mock.MarkdownRenderChild = class {
    register() {}
  };
  mock.MarkdownView = class {};
  const dispose = [],
    editorMenus = [];
  const noop = () => {};
  Object.assign(plugin, {
    register: (fn) => dispose.push(fn),
    registerEvent: noop,
    addRibbonIcon: noop,
    addCommand: (cmd) => {
      if (cmd.id === "new-structured-lexeme")
        plugin.newStructured = cmd.callback;
      assert(!["clean-legacy-indexes", "evidence"].includes(cmd.id));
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
    if (e === "editor-menu") editorMenus.push(fn);
  };
  plugin.app.workspace.onLayoutReady = noop;
  vault.adapter.read = async path => {
    assert.equal(path, "mock/note-targets.yaml");
    return fs.readFileSync("note-targets.yaml", "utf8");
  };
  vault.createFolder = async (path) => assert.equal(path, "03 Morphology/Stems");
  plugin.app.metadataCache.fileToLinktext = file => file.basename;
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
    plugin.renderForms(source, el, { getSectionInfo: () => ({ text: fence }) });
    assert.equal(
      el.querySelector("tbody tr:nth-child(3) td:last-child").textContent,
      "ἀγροῖς",
    );
    assert.equal(el.querySelector(".mousa-dual-cell").textContent, "双数");
    assert.equal(el.querySelector("td[title]").title, "<b>说明</b>");
    assert.equal(el.querySelector("b"), null);
    plugin.renderForms(
      source +
        `
views:
  摘录:
    - spaceId: noun
      coordinate: {case: dative, number: plural}
    - spaceId: noun
      coordinate: {case: nominative, number: singular}`,
      el,
      {},
    );
    const summary = el.querySelector("table");
    assert.equal(summary.caption.textContent, "摘录");
    assert.equal(summary.rows[1].cells[1].textContent, "ἀγροῖς");
    assert.equal(summary.rows[2].cells[1].textContent, "");
    plugin.renderForms(
      `schema: 1
spaces:
  - id: words
    templateId: variant
    templateVersion: "1"
    openValues: {variant: [v-1]}
    cells:
      - {coordinate: {variant: lemma}, pattern: οὐ}
      - {coordinate: {variant: v-1}, pattern: οὐκ, note: 我的说明}`,
      el,
      {},
    );
    assert.equal(
      el.querySelector("table").rows[2].cells[1].textContent,
      "我的说明",
    );
    plugin.renderForms(source, el, { frontmatter: { languagePack: "other" } });
    assert.match(el.textContent, /离线迁移/);
    plugin.renderForms(source, el, {
      getSectionInfo: () => ({ text: fence + "\n" + fence }),
    });
    assert.match(el.querySelector("[role=alert]").textContent, /多个形态块/);
    plugin.renderForms("<b>坏数据</b>", el, {});
    assert.equal(el.querySelector("pre").textContent, "<b>坏数据</b>");
    assert.equal(el.querySelector("b"), null);
    assert.equal(plugin.table, undefined);
    console.log("PASS 结构化词形只读投影、重复块保护与旧命令隔离");
  }
  // 从真实注册的命令与代码块按钮进入，不直接调用内部写入器。用合成文件验证整个保存周期。
  {
    const previous = active;
    const data = (f) =>
      f.raw.split("```mousa-morphology")[1].split("```")[0].trim();
    const spaces = (f) => yaml.parse(data(f)).spaces;
    const choose = (label, value) => {
      const input = [...box.querySelectorAll("select")].find(
        (e) => e.parentElement.firstChild.textContent === label,
      );
      assert(input, label);
      const option = [...input.options].find((o) => o.textContent === value);
      assert(option, value);
      input.selectedIndex = option.index;
      input.onchange?.();
    };
    const byLabel = (label) =>
      [...box.querySelectorAll("label")]
        .find((el) => el.firstChild.textContent === label)
        .querySelector("input,textarea");
    const start = (lemma, pos, pattern) => {
      plugin.newStructured();
      box.querySelector("input").value = lemma;
      tag(pos);
      byLabel("填入词形").value = pattern;
      byLabel("填入词形").oninput();
      assert.equal(box.querySelector("summary").textContent, "词形变化");
      assert(!box.textContent.includes("用法说明"));
    };
    // 从词条页操作，不依赖旧的围栏底部追加按钮。
    const append = async (f, inline = false) => {
      const root = document.createElement("div");
      const el = root.createEl("div");
      const pane = Object.assign(new mock.MarkdownView(), view(f), {
        containerEl: root,
        save: async () => {},
        getMode: () => "preview",
        addAction: (icon, title, fn) => {
          const btn = root.createEl("button");
          btn.onclick = fn;
          btn.title = title;
          return btn;
        },
      });
      plugin.app.workspace.getLeavesOfType = () => [{ view: pane }];
      onFile();
      plugin.renderForms(data(f), el, { sourcePath: f.path, addChild() {} });
      assert(!el.querySelector("button"));
      assert(el.querySelector("td[tabindex]"), el.textContent);
      if (inline) {
        // 在真实注册的围栏中编辑空格；验证经由宿主保存而不是只改了 DOM。
        const workspace = plugin.app.workspace;
        const before = workspace.getActiveViewOfType,
          raf = window.requestAnimationFrame;
        workspace.getActiveViewOfType = () => pane;
        window.requestAnimationFrame = () => 1;
        const target = el.querySelector('td[aria-label="填写词形"]');
        target.click();
        const input = target.querySelector("input");
        input.value = "ἰατροί";
        await input.onkeydown(
          new window.KeyboardEvent("keydown", { key: "Enter" }),
        );
        workspace.getActiveViewOfType = before;
        window.requestAnimationFrame = raf;
        assert(
          spaces(f)[0].cells.some((c) => c.pattern === "ἰατροί"),
          notices.at(-1),
        );
      } else
        await root.querySelector('button[title="打开词条工作台"]').onclick();
      plugin.app.workspace.getLeavesOfType = () => [];
    };
    const cell = (label) => box.querySelector(`button[aria-label="${label}"]`);
    start("ἰατρός", "名词", "ἰατρῷ");
    assert(!byLabel("分析").readOnly);
    tag("通性");
    tag("第二变格法");
    await assert.rejects(ok(), /选择一个空格位/);
    cell("与格 · 单数").click();
    await ok();
    const noun = active;
    const meta = yaml.parse(noun.raw.split("---")[1]);
    assert.deepEqual(meta.tags, ["名词", "通性", "第二变格法"]);
    assert.deepEqual(
      [...noun.raw.matchAll(/^## (.*)$/gm)].map((m) => m[1]),
      ["释义", "词源与构词", "搭配", "个人笔记", "形态"],
    );
    assert.equal(spaces(noun)[0].cells.length, 1);
    const snapshot = noun.raw;
    await append(noun);
    cell("主格 · 单数").click();
    await [...box.querySelectorAll("button")]
      .find((b) => b.textContent === "取消")
      .onclick();
    assert.equal(noun.raw, snapshot);
    await append(noun);
    assert.equal(cell("与格 · 单数"), null);
    const saved = box.querySelector("tbody tr:nth-child(3) td");
    assert.equal(saved.textContent, "ἰατρῷ");
    assert.equal(saved.querySelector("button"), null);
    byLabel("填入词形").value = "ἰατρός";
    cell("主格 · 单数").click();
    noun.raw += "\n外部修改";
    await assert.rejects(ok(), /笔记已变化/);
    assert.equal(noun.raw, snapshot + "\n外部修改");
    await append(noun);
    cell("主格 · 单数").click();
    byLabel("填入词形").value = "ἰατρός";
    await ok();
    assert.equal(spaces(noun)[0].cells.length, 2);
    assert(noun.raw.endsWith("外部修改"));
    await append(noun, true);
    assert.equal(spaces(noun)[0].cells.length, 3);
    assert(noun.raw.includes("外部修改"));
    console.log("PASS 结构化名词通性单选、空格位保护、过期快照拒绝和局部追加");
    start("λύω", "动词", "λύεται");
    // 通过实际 P5 导航切换，确认不可用的组合不会成为可点击的空白答案。
    choose("形式", "命令式");
    const tenseOption = (id) =>
      box.querySelector(`.mousa-axes option[value="${id}"]`);
    assert(tenseOption("imperfect").disabled && tenseOption("future").disabled);
    assert(!box.querySelector('button[aria-label*="第一人称"]'));
    assert(box.querySelector('button[aria-label*="第二人称"]'));
    choose("形式", "祈愿式");
    assert(!tenseOption("future").disabled);
    choose("形式", "直陈式");
    assert(!tenseOption("imperfect").disabled);
    console.log("PASS P6 编辑器形式联动与命令式人称过滤");
    choose("语态", "中动");
    const middle = "现在 · 中动 · 直陈式 · 第三人称 · 单数";
    const input = byLabel("填入词形");
    const typePattern = (text) => {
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
    assert.deepEqual(
      spaces(verb).map((s) => s.cells.length),
      [2],
    );
    assert.deepEqual(
      spaces(verb)[0].cells.map((c) => c.coordinate.voice),
      ["middle", "passive"],
    );
    await append(verb);
    choose("形式", "不定式");
    cell("现在 · 主动").click();
    byLabel("填入词形").value = "λύειν";
    await ok();
    assert.deepEqual(
      spaces(verb).map((s) => s.cells.length),
      [2, 1],
    );
    start("καλός", "形容词", "καλόν");
    choose("性", "中性");
    cell("中性 · 主格 · 单数").click();
    cell("中性 · 宾格 · 单数").click();
    const selectedText = () =>
      [...box.querySelectorAll('button[aria-pressed="true"]')].map(
        (b) => b.textContent,
      );
    const adjectiveInput = byLabel("填入词形");
    for (const [draft, expected] of [
      ["   ", "✓"],
      ["καλὸν", "καλὸν"],
      ["καλόν", "καλόν"],
    ]) {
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
    assert.equal(box.querySelector("table thead").textContent, "词形分析");
    box.querySelector("textarea").value = "用法笔记";
    await ok();
    const adverb = active;
    assert.deepEqual(
      spaces(adverb)[0].cells.map((c) => c.pattern),
      ["οὐ", "οὐκ"],
    );
    assert.equal(spaces(adverb)[0].cells[1].note, "用法笔记");
    await append(adverb);
    byLabel("填入词形").value = "Οὐκ";
    await assert.rejects(ok(), /已有词形|不重复/);
    assert.equal(spaces(adverb)[0].cells.length, 2);
    start("καί", "连词", "καὶ");
    assert.equal(byLabel("分析").placeholder, "原型");
    byLabel("分析").value = "并列";
    assert(!byLabel("分析").readOnly);
    byLabel("释义").value = "和";
    byLabel("英文释义").value = "and";
    await ok();
    assert.equal(spaces(active)[0].cells.length, 1);
    assert.equal(spaces(active)[0].openValues, undefined);
    assert.equal(spaces(active)[0].cells[0].note, "并列");
    assert(active.raw.includes("释义：和<br>\n英文释义：and ^sense-01"));
    assert(!active.raw.includes("mousa:first"));
    // P4：沿真实课文入口选择已有格位，首见只在主动提交时建立，不按拼写数量计数。
    const conjunction = active;
    noun.raw = noun.raw
      .replace("释义：<br>", "释义：第一义<br>")
      .replace(
        "## 词源与构词",
        "**02**　释义：第二义<br>\n英文释义： ^sense-02\n\n## 词源与构词",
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
    assert(!box.querySelector("fieldset"));
    assert.equal(control("本次义项").value, "01");
    control("本次义项").value = "02";
    control("本次义项").onchange();
    assert(!box.querySelector("input[type=checkbox]"));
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
      {
        pick: { source: lesson.path, first: point, last: { ...point, at: 5 } },
      },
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
      assert(!box.querySelector("fieldset"));
      return control("本次分析");
    };
    const field = await selectFirst();
    assert.equal(field.value, "");
    assert(!box.querySelector("input[type=checkbox]"));
    await ok();
    assert.equal((await plugin.index()).resolve("καλὸν", block, 1).label, "");
    assert(!adjective.raw.includes(`mousa:first ["form"`));
    const slot = await selectFirst();
    slot.selectedIndex = [...slot.options].findIndex((o) =>
      o.textContent.includes("宾格"),
    );
    slot.dispatchEvent(new window.Event("change"));

    await ok();
    const fresh = await plugin.index();
    assert(fresh.resolve("καλὸν", block, 1).label.includes("宾格"));
    assert.equal(fresh.resolve("καλόν", block, 2).label, "");
    await plugin.refresh();
    assert(homonym.raw.includes("中性 · 宾格 · 单数"));
    assert.equal(adjective.raw.match(/mousa:first \["form"/g).length, 1);
    files.delete(homonym.path);
    console.log(
      "PASS 仅绑义项、同形多解逐词次确认、格位首见不串格、撤销首见与义项独立",
    );
    active = conjunction;
    console.log(
      "PASS 结构化词次关联、独立首见、实时汇总、高亮、悬浮和重复 ID 保护",
    );
    for (const f of [noun, verb, adjective, adverb, active])
      files.delete(f.path);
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
      noteText("πῦρ", [nominal("πῦρ")], "实时汇总", "名词", "火焰"),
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
  console.log("PASS: 双数开关、非固定列序");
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
  global.MutationObserver = window.MutationObserver;
  global.Window = window.Window;
  window.requestAnimationFrame = () => 1;
  window.cancelAnimationFrame = noop;
  // 使用真实注册入口和内存仓库；右键位置不能随弹窗打开后的光标变化。
  {
    const source = await vault.create("右键测试.md", "例：γραφ 后文");
    const actions = (v) => {
      const items = new Map();
      function menu(map) {
        return { addItem(build) {
          let title;
          build({
            setTitle(t) { title = t; return this; },
            setIcon() { return this; },
            onClick(fn) { map.set(title, fn); return this; },
            setSubmenu() {
              const children = new Map();
              map.set(title, children);
              return menu(children);
            },
          });
        }};
      }
      Object.assign(v.editor, {setCursor: noop, focus: noop});
      for (const register of editorMenus) register(menu(items), v.editor, v);
      assert.deepEqual([...items.keys()], ["插入一条注释", "新建并链接笔记"]);
      return items.get("新建并链接笔记");
    };
    const v = view(source, 2, 6);
    const entries = actions(v);
    assert.deepEqual([...entries.keys()], ["词干", "词根", "特征", "知识点", "词缀", "语音规律"]);
    v.editor.getCursor = () => 0;
    entries.get("词干")();
    assert.equal(controls()[0].value, "γραφ");
    controls()[0].value = "γραφ-.md";
    await ok();
    assert.equal(source.raw, "例：[[γραφ-|γραφ]] 后文");
    const dest = files.get("03 Morphology/Stems/γραφ-.md");
    assert.match(dest.raw, /^---\n学习日期: \d{4}-\d{2}-\d{2}\ntags:\n  - 词干\n---\n$/);
    dest.raw = "我自己的记录";
    // jsdom 没有布局引擎，替代坐标测量；CM 视图查找、编辑器匹配和事件捕获走正式路径。
    const clicked = view(source, 0);
    const cmTest = new EditorView({
      parent: document.body,
      state: EditorState.create({ doc: source.raw, extensions: [mock.editorInfoField.init(() => clicked)] }),
    });
    cmTest.posAtCoords = ({ x, y }) => x === 50 && y === 30 ? 2 : null;
    cmTest.contentDOM.dispatchEvent(new window.MouseEvent("contextmenu", {
      bubbles: true, button: 2, clientX: 50, clientY: 30,
    }));
    actions(clicked).get("词干")();
    controls()[0].value = "γραφ-";
    await ok();
    cmTest.destroy();
    assert.equal(dest.raw, "我自己的记录");
    assert.ok(source.raw.startsWith("例：[[γραφ-]]"));
    actions(view(source)).get("知识点")();
    controls()[0].value = "禁止错位";
    source.raw = "已经改过原文";
    await assert.rejects(ok, /原笔记已改变/);
    assert.equal(source.raw, "已经改过原文");
    assert(!files.has("04 Grammar/禁止错位.md"));
    files.delete(source.path);
    files.delete(dest.path);
    console.log("PASS: 右键子菜单、选区别名、最小属性、同名复用与原文变更保护");
  }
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
  assert.equal(control("词典形").value, "γεωργεῖ");
  tag("动词");
  slot("现在 · 主动 · 直陈式 · 第三人称 · 单数");
  await ok();
  assert.equal(sample.raw, data);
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
    .find((b) => b.textContent === "撤销这条首见")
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
      noteText(
        "ὁ",
        [
          nominal("τῷ", "dative", "singular", { gender: "masculine" }),
          nominal("ὁ", "nominative", "singular", { gender: "masculine" }),
        ],
        "01α",
        "冠词",
      ),
    );
    const body = "τῷ ὁ ^lx-123\nτῷ ^lx-124";
    const original = note.raw;
    const ref = (await plugin.index()).get("τῷ")[0].ref;
    note.raw += `<!-- mousa:first ${JSON.stringify(["form", ref, "01β", "lx-123", 1])} -->\n`;
    const temp = await vault.create("01 Reading/01β.md", body);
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
    // 两个并排窗口必须各自声明来源，否则新格位会被错误地按另一课判断。
    const editView = new EditorView({
      state: EditorState.create({
        doc: temp.raw,
        extensions: [
          mock.editorInfoField.init(() => ({
            file: temp,
            editor: view(temp).editor,
          })),
          plugin.cmExt,
        ],
      }),
      parent: document.body,
    });
    assert.equal(count(editView.dom), 2);
    note.raw = original;
    await plugin.loadReading();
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
      "PASS: 词条坐标首见使新增词形跨句常亮、其他格位不串色、撤销后两种视图复原",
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

    const raw = (verb.raw = originalVerb + "\n");
    await show(verb);
    assert(!bar(left) && !bar(right));
    assert.equal(verb.raw, raw);
    // 模拟同一标签页在课文、词条之间切换，不能重复创建按钮或影响并排的另一个视图。
    const actions = document.createElement("div");
    left.addAction = (icon, label, fn) => {
      assert.equal(icon, left.file === verb ? "notebook-pen" : "highlighter");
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
    assert.equal(actions.children.length, 1);
    assert(!left.contentEl.classList.contains("mousa-show-linked"));
    assert.equal(sample.raw, beforeToggle);
    await show(sample);
    console.log("PASS: 课文顶栏关联高亮、独立切换、复用标签页清理、正文不变");
  }

  dispose.forEach((fn) => fn());
  assert(!page.querySelector(".mousa-form-highlight"));
  assert.deepEqual(
    paragraphs.map((p) => p.textContent),
    rawWords,
  );
  console.log("PASS: CodeMirror 词次装饰、例句区间、悬浮、Ctrl 跳转、卸载还原");
  console.log("PASS: 动态表单、跨课识别、补填格位与主动修正");
  console.log("PASS: 双链和纯文本共用正文中英文释义，保留跳转，空义项不串行");
  console.log("PASS: 阅读高亮仅作用于唯一词形，跳过代码/链接且不重复包裹");
  console.log("PASS: 范式覆盖、继承、反向查询、仅索引已学形式");
  console.log(
    "PASS: 导入、分句、占位、补正、重命名、词形增量、跨句摘录、整句、语法与例句双向链接、消歧、重复扫描",
  );
})().catch((e) => {
  console.log(notices);
  console.error(e);
  process.exitCode = 1;
});
