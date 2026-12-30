var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target2, all) => {
  for (var name in all)
    __defProp(target2, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// lesson.ts
var lesson_exports = {};
__export(lesson_exports, {
  Relations: () => Relations,
  end: () => end,
  heading: () => heading,
  key: () => key,
  page: () => page,
  start: () => start,
  summarize: () => summarize,
  target: () => target
});
module.exports = __toCommonJS(lesson_exports);

// core.ts
var greek = /\p{Script=Greek}/u;
var strip = (s) => s.replace(
  /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
  (_, name, alias) => alias ?? name.split("/").pop()
);
function tokens(line) {
  const result = [];
  for (const m of line.matchAll(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?/gu
  )) {
    const form = m[2] ?? (m[1] ? strip(m[0]) : m[0]);
    if (!greek.test(form)) continue;
    result.push({
      start: m.index,
      end: m.index + m[0].length,
      form,
      target: m[1] || "",
      ordinal: result.length + 1
    });
  }
  return result;
}
function sentences(raw) {
  return [...raw.matchAll(/^(.+?) +\^(lx-[a-z0-9-]+) *$/gm)].map((m) => ({
    line: m[1],
    id: m[2],
    offset: m.index
  }));
}

// lesson.ts
function key(path) {
  return path.trim().split("/").pop().replace(/\.md$/, "").normalize("NFC");
}
function target(s) {
  return key(
    String(s || "").replace(/^\[\[/, "").split(/[\]#|]/)[0]
  );
}
var Relations = class {
  constructor(examples, lex, grammar) {
    this.examples = examples;
    this.lex = lex;
    this.grammar = grammar;
    for (const doc of examples) {
      const area = doc.raw.split(/^## 原文位置\s*$/m)[1]?.split(/^## /m)[0] || "";
      for (const hit of area.matchAll(
        /\[\[([^#\]\n]+)#\^(lx-[\w-]+)(?:\|[^\]\n]*)?\]\][ \t]*(?:·[ \t]*字符[ \t]*(\d+)[–—-](\d+))?/g
      )) {
        const name = key(hit[1]);
        if (!this.origins.has(name)) this.origins.set(name, []);
        this.origins.get(name).push({
          doc,
          span: {
            id: hit[2],
            from: hit[3] ? Number(hit[3]) - 1 : 0,
            to: hit[4] ? Number(hit[4]) : Infinity
          }
        });
      }
    }
  }
  examples;
  lex;
  grammar;
  origins = /* @__PURE__ */ new Map();
  // 区间为左闭右开，端点相接不算重叠。同一例句引用多个块只返回一次。
  find(name, ranges) {
    const hits = /* @__PURE__ */ new Map();
    for (const { doc, span: s } of this.origins.get(key(name)) || [])
      if (!ranges || ranges.some((r) => r.id === s.id && r.from < s.to && r.to > s.from))
        hits.set(doc.name, doc);
    return [...hits.values()];
  }
};
var start = "<!-- lexis:lesson -->";
var end = "<!-- /lexis:lesson -->";
function heading(id) {
  const m = id.match(/^ATH-(\d+)-(\d+)([AB])$/i);
  return m ? `Athenaze ${["", "I", "II"][Number(m[1])] || m[1]} \xB7 ${m[2]}${m[3].toUpperCase() === "A" ? "\u03B1" : "\u03B2"}` : id;
}
function page(unit, body, date) {
  return `---
\u5355\u5143: ${JSON.stringify(unit)}
\u5B66\u4E60\u65E5\u671F: ${date}
---

# ${heading(unit)}

**\u5B66\u4E60\u65E5\u671F\uFF1A** ${date}

## \u4E00\u3001\u8BFE\u6587

${body}

${start}
${end}

## \u516D\u3001\u4E2A\u4EBA\u7B14\u8BB0\u4E0E\u7591\u95EE

`;
}
function cell(s) {
  return s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim() || "\u2014";
}
function table(head, rows) {
  return [
    "| " + head.join(" | ") + " |",
    "|" + head.map(() => "---").join("|") + "|",
    ...rows.map((r) => "| " + r.map(cell).join(" | ") + " |")
  ].join("\n");
}
function meaning(doc) {
  return doc.meta.\u91CA\u4E49 || [...doc.raw.matchAll(/^(?!英文).*?释义[：:][ \t]*([^\n]*?)[ \t]*$/gm)].map((m) => m[1].replace(/\^sense-\d+$/, "").trim()).filter(Boolean).join("\uFF1B");
}
function links(raw) {
  return [...raw.matchAll(/\[\[([^\]#|\n]+)/g)].map((m) => key(m[1]));
}
function summarize(name, raw, db) {
  if (raw.split(start).length !== 2 || raw.split(end).length !== 2 || raw.indexOf(end) < raw.indexOf(start) || !raw.slice(raw.indexOf(end)).includes("## \u516D\u3001\u4E2A\u4EBA\u7B14\u8BB0\u4E0E\u7591\u95EE"))
    return raw;
  const before = raw.slice(0, raw.indexOf(start)), after = raw.slice(raw.indexOf(end));
  const rows = sentences(before);
  const order = /* @__PURE__ */ new Map(), first = /* @__PURE__ */ new Map();
  for (const r of rows)
    for (const w of tokens(r.line)) {
      const k = target(w.target);
      if (k && !order.has(k)) {
        order.set(k, order.size);
        first.set(k, w.form);
      }
    }
  const src = (x) => target(x.meta.\u9996\u89C1\u5355\u5143) === key(name) || target(x.meta.\u9996\u89C1\u4F8B\u53E5) === key(name);
  const words = db.lex.filter(src).sort(
    (a, b) => (order.get(a.name) ?? Infinity) - (order.get(b.name) ?? Infinity)
  ).map((x) => [
    `[[${x.name}]]`,
    x.meta.\u521D\u89C1\u8BCD\u5F62 || first.get(x.name) || "",
    meaning(x)
  ]);
  const forms = [];
  const seen = /* @__PURE__ */ new Set();
  for (const m of raw.matchAll(/^<!-- lexis:form (.+) -->$/gm)) {
    try {
      const [id, i, form, label] = JSON.parse(m[1]);
      const row = rows.find((r) => r.id === id);
      if (!row) continue;
      const w = tokens(row.line)[i - 1];
      if (!w || !w.target || w.form !== form) continue;
      const k = target(w.target);
      const sig = JSON.stringify([k, form, label]);
      if (!seen.has(sig)) {
        seen.add(sig);
        forms.push([`[[${k}]]`, form, label, `[[#^${id}|\u539F\u53E5]]`]);
      }
    } catch {
    }
  }
  const examples = db.find(name);
  const exampleNames = new Set(examples.map((e) => key(e.name))), byExample = new Set(examples.flatMap((e) => links(e.raw)));
  const grammar = db.grammar.filter(
    (g) => src(g) || links(before + after).includes(key(g.name)) || byExample.has(key(g.name)) || links(g.raw).some((k) => exampleNames.has(k))
  ).map((g) => `- [[${g.name}]]`);
  const selections = examples.map((e) => {
    const quote = strip(
      (e.raw.split(/^## 原句\s*$/m)[1] || "").split(/^## /m)[0].replace(/<!--[^]*?-->/g, "").trim().replace(/\s+/g, " ")
    );
    return `- [[${e.name}]]${quote ? "\u3000" + quote : ""}`;
  });
  const body = [
    "## \u4E8C\u3001\u672C\u8BFE\u751F\u8BCD",
    table(["\u8BCD\u6761", "\u9996\u89C1\u8BCD\u5F62", "\u91CA\u4E49"], words),
    "## \u4E09\u3001\u672C\u8BFE\u65B0\u589E\u8BCD\u5F62",
    table(["\u8BCD\u6761", "\u8BCD\u5F62", "\u5206\u6790", "\u51FA\u5904"], forms),
    "## \u56DB\u3001\u672C\u8BFE\u8BED\u6CD5",
    grammar.join("\n") || "\u6682\u65E0\u5173\u8054\u8BED\u6CD5\u3002",
    "## \u4E94\u3001\u91CD\u70B9\u4F8B\u53E5",
    selections.join("\n") || "\u5C1A\u672A\u6458\u5F55\u3002"
  ].join("\n\n");
  return before + start + "\n\n" + body + "\n\n" + after;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Relations,
  end,
  heading,
  key,
  page,
  start,
  summarize,
  target
});
