import assert from "node:assert/strict";
import {
  interceptDraftLinks,
  wikiTarget,
} from "../../src/adapters/obsidian/draft-links";
const { JSDOM } = require("jsdom");
const line = "[[甲|同名]] ἀγρός [[第二变格法#名词|同名]]";
assert.equal(wikiTarget(line, line.lastIndexOf("同名")), "第二变格法#名词");
assert.equal(wikiTarget(line, line.indexOf("ἀ")), undefined);
const { window } = new JSDOM(
  '<div><span class="cm-hmd-internal-link"><span>第二变格法</span></span><a class="internal-link" data-href="甲">别名</a><b>正文</b></div>',
);
const root = window.document.querySelector("div");
const seen: string[] = [];
const dispose = interceptDraftLinks(
  root,
  () => undefined,
  (link) => seen.push(link),
);
let native = 0;
root.addEventListener("click", () => native++);
function send(selector: string, type = "click") {
  return root
    .querySelector(selector)
    .dispatchEvent(
      new window.MouseEvent(type, { bubbles: true, cancelable: true }),
    );
}
assert(!send("span span", "mousedown"));
assert(!send("span span"));
assert(!send("a"));
assert(send("b"));
assert.deepEqual(seen, ["第二变格法", "甲"]);
assert.equal(native, 1);
dispose();
assert(send("a"));
assert.equal(native, 2);
console.log("PASS: 双链捕获不触发原生跳转、别名按位置解析、正文不拦截且可卸载");
