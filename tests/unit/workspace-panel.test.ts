import { legacySample } from "../lab/legacy-sample";
import { loadWorkspaceNote } from "../../src/adapters/markdown/workspace-save";
import { workspaceSpace } from "../../src/application/workspace-morphology";
import assert from "node:assert/strict";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { workspaceTags } from "../../src/adapters/markdown/workspace-tags";
import { workspaceBody } from "../../src/adapters/markdown/workspace-body";
import { DocumentDraft } from "../../src/application/document-session";
import { WorkspacePanel } from "../../src/ui/morphology/workspace-panel";
import { encodeOrigin } from "../../src/adapters/markdown/origins";

const sample = [
  "---",
  "tags: [名词, '#阳性']",
  "---",
  "#名词 #形容词 #个人/动词",
  "`#动词` [[某词 #副词]]",
  "````md",
  "```",
  "#数词",
  "````",
  "%% #冠词",
  "#副词 %% #代词",
  "<!-- #动词 -->",
].join("\n");
assert.deepEqual(
  [...workspaceTags(sample).tags],
  ["名词", "阳性", "形容词", "个人/动词", "代词"],
);
assert(workspaceTags("---\ntags: [\n---\n#动词").warning);
assert(workspaceTags("---\ntags: [\n---\n#动词").tags.has("动词"));
console.log("PASS: 属性与正文标签去重，排除围栏、行内代码、双链和注释");
const context = greekContext();
for (const nl of ["\n", "\r\n"]) {
  const body = ["# ἀγρός", "## 自己写的章节", "私人笔记  ", ""].join(nl);
  const block = [
    "```mousa-morphology",
    "schema: 1",
    "spaces:",
    "  - id: nominal",
    "    templateId: nominal",
    '    templateVersion: "1"',
    "    cells: []",
    "```",
    encodeOrigin(["sense", "01", "a", "b", 1]),
    '<!-- mousa:word ["b",1,"a","ref","01"] -->',
  ].join(nl);
  const raw = body + block;
  const split = workspaceBody(raw, context.registry);
  assert.equal(split.body, body);
  assert.equal(split.join(body, raw), raw);
  assert.equal(split.join("新正文", raw), "新正文" + nl + block);
  assert.throws(() => split.join("新正文", raw + "!"), /已经变化/);
  assert.throws(() => split.join("````", raw), /遮蔽/);
  const mixed = raw + nl + "个人章节";
  const parsed = workspaceBody(mixed, context.registry);
  assert.equal(parsed.body, body + "个人章节");
  const sorted = parsed.join(parsed.body, mixed);
  assert.equal(sorted, body + "个人章节" + nl + block + nl);
  const again = workspaceBody(sorted, context.registry);
  assert.equal(again.join(again.body, sorted), sorted);
  assert.throws(
    () => workspaceBody("````" + nl + raw + nl + "````", context.registry),
    /遮蔽/,
  );
}
console.log("PASS: 夹层记录保存时归尾且幂等，拒绝围栏遮蔽及并发覆盖");

// 用最少的 Obsidian DOM 辅助方法复现工作台，不模拟业务逻辑。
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
const panel = new WorkspacePanel(
  root,
  { ...context, formAxis: "mood" },
  "ἀγρῷ",
);
const draft = new DocumentDraft({ id: "field", text: "#名词 #动词 #形容词" });
panel.update(draft);
const click = (name: string) =>
  Array.from(root.querySelectorAll("button"))
    .find((b) => b.textContent === name)!
    .click();
const select = () => root.querySelector("select")!;
const form = (title: string) => {
  const el = select();
  el.value = [...el.options].find((o) => o.text === title)!.value;
  el.dispatchEvent(new win.Event("change"));
};
assert(!draft.dirty);
click("＋");
click("#动词");
assert.equal(root.querySelectorAll("select").length, 3);
form("不定式");
assert.equal(root.querySelectorAll("select").length, 1);
form("分词");
assert.equal(root.querySelectorAll("select").length, 4);
click("#形容词");
assert.equal(root.querySelectorAll("select").length, 1);
click("#名词");
assert.equal(
  root.querySelector('td button[aria-pressed="true"]')?.textContent,
  "ἀγρῷ",
);
draft.text = "#动词";
panel.update(draft);
assert.match(root.textContent!, /已保留/);
draft.text = "#名词";
panel.update(draft);
click("ἀγρῷ");
assert.deepEqual(draft.editedParts, []);
console.log("PASS: 标签侧栏与紧凑选表、切换恢复、多选与移除标签不丢草稿");

// 直接点击已存按钮，确认未更改时不产生提交。再次点击才开始移格。
const stored = workspaceSpace(context.registry, "noun", "nominal");
const at = { case: "nominative", number: "singular" };
stored.record([{ coordinate: at, pattern: "ἀγρός" }]);
const loaded = new DocumentDraft({
  id: "existing",
  text: "#名词",
  morphology: { spaces: [stored] },
});
panel.update(loaded);
click("ἀγρός");
assert.equal(root.querySelector("input")!.value, "ἀγρός");
assert(!loaded.dirty);
click("ἀγρός");
assert(loaded.form("noun", stored.id)?.source?.move);
root
  .querySelectorAll<HTMLButtonElement>("tbody tr")[1]
  .querySelector("button")!
  .click();
assert.equal(loaded.form("noun", stored.id)?.coordinates[0].case, "genitive");
click("取消本表选择");
assert(!loaded.dirty);
assert.equal(root.querySelector("input")!.value, "ἀγρῷ");
console.log("PASS: 点击已存格载入原词，取消再选新格，退出不改动已存数据");

const legacy = new DocumentDraft({
  id: "sample",
  ...loadWorkspaceNote(legacySample, context.registry, context),
});
panel.update(legacy);
assert.match(root.textContent!, /#名词 #阳性/);
click("λόγῳ");
click("λόγῳ");
root.querySelectorAll("tbody tr")[2].querySelector("button")!.click();
assert.equal(legacy.form("noun", "nominal")?.coordinates[0].case, "dative");
assert.equal(legacy.form("noun", "pos:noun:nominal"), undefined);
console.log("PASS: 原属性调出旧空间，界面改格不新建第二份同模板空间");

// 多词性、非默认语气和切片同时定位，首次单击进入移格，再点恢复。
const verb = workspaceSpace(context.registry, "verb", "finite-verb");
const coordinate = {
  tense: "future",
  voice: "middle",
  mood: "optative",
  person: "second",
  number: "plural",
};
verb.record([{ coordinate, pattern: "λύετε" }]);
const linked = new DocumentDraft({
  id: "linked",
  text: "#名词 #动词",
  morphology: { spaces: [stored, verb] },
  initialCell: { spaceId: verb.id, coordinate },
});
panel.update(linked);
assert.equal(
  root.querySelector('td button[aria-pressed="true"]')?.textContent,
  "λύετε",
);
assert(!linked.dirty);
click("λύετε");
assert(linked.form("verb", verb.id)?.source?.move);
root.querySelector<HTMLButtonElement>("button[data-saved]")!.click();
assert(!linked.dirty);
console.log(
  "PASS: 课文已知坐标预定位词性、语气、时态和语态，单击取消、再点恢复",
);
