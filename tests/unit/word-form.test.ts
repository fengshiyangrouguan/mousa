import { expandTemplate } from "../../src/adapters/markdown/workspace-template";
import assert from "node:assert/strict";
import { WordForm } from "../../src/ui/lexicon/word-form";
import { DocumentSession } from "../../src/application/document-session";
import {
  tagFields,
  workspaceTags,
} from "../../src/adapters/markdown/workspace-tags";
import { senses } from "../../src/adapters/markdown/senses";
import {
  saveWorkspaceNote,
  loadWorkspaceNote,
} from "../../src/adapters/markdown/workspace-save";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import { WorkspacePanel } from "../../src/ui/morphology/workspace-panel";
const { JSDOM } = require("jsdom");
const { window: win } = new JSDOM("<main></main>");
const root = win.document.querySelector("main") as HTMLElement;
Object.assign(win.HTMLElement.prototype, {
  createEl(this: HTMLElement, tag: string, opts: Record<string, string> = {}) {
    const el = this.ownerDocument.createElement(tag);
    for (const [k, v] of Object.entries(opts))
      if (k === "text") el.textContent = v;
      else el.setAttribute(k, v);
    this.appendChild(el);
    return el;
  },
  createDiv(this: HTMLElement) {
    return this.createEl("div");
  },
  empty(this: HTMLElement) {
    this.replaceChildren();
  },
  setText(this: HTMLElement, text: string) {
    this.textContent = text;
  },
});
const rules = { ...greekContext(), spellings: greekSpellings };
const notes =
  "## 个人笔记\n\n这不是 #动词。[[构词]]\n\n> [!note] 保留我的笔记\n";
const text =
  "---\n学习日期: 2026-12-30\n---\n\n# ἀγρός\n\n#名词 #阳性 [[第二变格法]]\n\n## 释义\n\n**01**　释义：土地<br>\n英文释义：field ^sense-01\n\n" +
  notes;
async function test() {
  // P5 原始属性必须逐字保留，尤其不能让多行的旧标签遗留在下一条属性之前。
  for (const nl of ["\n", "\r\n"]) {
    const header = [
      "---",
      "tags:",
      "  - 自学",
      "  - 名词",
      "# 原属性注释",
      "properties: { gender: masculine }",
      "---",
      "# δοκιμή",
      "",
    ].join(nl);
    const changed = tagFields(header, false).write(["名词", "阳性"]);
    assert.deepEqual(tagFields(changed, false).tags, ["名词", "阳性"]);
    assert(changed.endsWith(header.slice(header.indexOf("# 原属性注释"))));
  }
  const first = {
    id: "a",
    label: "ἀγρός",
    keys: ["ἀγρός"],
    senseId: "01",
    ...loadWorkspaceNote(text, rules.registry, rules),
  };
  const next = {
    id: "b",
    label: "新建",
    keys: [],
    isNew: true,
    text: "# καί\n",
  };
  const session = new DocumentSession();
  const body = root.createDiv();
  const panel = new WorkspacePanel(
    root,
    { ...rules, formAxis: "mood" },
    "ἀγρῷ",
  );
  const form = new WordForm(body, session, [first, next], (draft) =>
    panel.update(draft),
  );
  await form.show(first);
  assert(!session.current!.dirty);
  assert(!body.querySelector("textarea"));
  const tag = body.querySelector<HTMLInputElement>('[aria-label="标签"]')!;
  const key = (key: string, isComposing = false) =>
    tag.dispatchEvent(
      new win.KeyboardEvent("keydown", { key, isComposing, cancelable: true }),
    );
  tag.value = "形容词";
  key("Enter", true);
  assert.equal(tag.value, "形容词");
  key("Enter");
  assert.equal(tag.value, "");
  assert(root.textContent?.includes("#形容词"));
  tag.value = "#形容词";
  key("Enter");
  key("Backspace");
  tag.value = "学习/第一课";
  key("Enter");
  body
    .querySelector<HTMLButtonElement>('[aria-label="移除标签 阳性"]')!
    .click();
  const add = Array.from(body.querySelectorAll("button")).find(
    (b) => b.textContent === "新增义项",
  )!;
  add.click();
  const fields = body.querySelectorAll<HTMLInputElement>(
    "label>input[type=text]",
  );
  fields[1].value = "田野";
  fields[2].value = "land";
  await form.show(next);
  assert.deepEqual(session.otherChanges, ["a"]);
  await form.show(first);
  const draft = form.snapshot();
  const result = saveWorkspaceNote(text, text, draft, rules);
  assert.deepEqual(tagFields(result).tags, [
    "名词",
    "第二变格法",
    "学习/第一课",
  ]);
  assert.deepEqual(
    [...workspaceTags(result, true).tags],
    tagFields(result).tags,
  );
  assert(result.includes(notes));
  assert(result.includes("[[第二变格法]]"));
  assert(!result.includes("#名词"));
  assert.equal(draft.senseId, "02");
  assert.deepEqual(
    senses(result).map((s) => s.zh),
    ["土地", "田野"],
  );
  assert.equal(tagFields(result).write(tagFields(result).tags), result);
  assert.throws(() => tagFields("---\ntags: [错误\n---\n# 示例"));
  const raw = expandTemplate(
    "# {{lemma}}\n\n## 释义\n\n{{sense}}\n\n## 个人笔记\n",
    "οἰκεῖ",
  );
  await form.show({ ...next, id: "fresh", text: raw, senseId: "01" });
  const newTag = body.querySelector<HTMLInputElement>('[aria-label="标签"]')!;
  newTag.value = "动词";
  newTag.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter" }));
  const lemma = body.querySelector<HTMLInputElement>("label>input[type=text]")!;
  lemma.value = "οἰκέω";
  lemma.dispatchEvent(new win.Event("input"));
  const fresh = saveWorkspaceNote(raw, raw, form.snapshot(), rules);
  assert.deepEqual(tagFields(fresh).tags, ["动词"]);
  assert(fresh.includes("# οἰκέω\n"));
  assert(fresh.includes("## 个人笔记"));
  assert(!fresh.includes("```mousa-morphology"));
  console.log("PASS: 无属性的新模板可通过标签开表并更正词典形，空表不落盘");
  form.release();
  assert(!session.current);
  console.log(
    "PASS: 词条表单支持输入法、连续录入、去重、删除、多词性表、候选切换和义项保存，保留个人正文与原双链",
  );
}
void test();
