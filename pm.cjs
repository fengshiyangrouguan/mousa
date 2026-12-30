var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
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

// paradigm.ts
var paradigm_exports = {};
__export(paradigm_exports, {
  paradigms: () => paradigms,
  relations: () => relations,
  render: () => render,
  resolve: () => resolve,
  rows: () => rows,
  setEdge: () => setEdge,
  stems: () => stems,
  systems: () => systems
});
module.exports = __toCommonJS(paradigm_exports);

// lesson.ts
function key(path) {
  return path.trim().split("/").pop().replace(/\.md$/, "").normalize("NFC");
}

// paradigm.ts
var stems = "03 Morphology/Stems/";
var paradigms = "03 Morphology/Paradigms/Verbs/";
var relations = "06 Relations/\u6784\u8BCD\u5173\u7CFB.md";
var systems = [
  "\u73B0\u5728\u7CFB\u7EDF",
  "\u5C06\u6765\u7CFB\u7EDF",
  "\u4E0D\u5B9A\u8FC7\u53BB\u7CFB\u7EDF",
  "\u5B8C\u6210\u7CFB\u7EDF",
  "\u5B8C\u6210\u4E2D\u88AB\u52A8\u7CFB\u7EDF",
  "\u4E0D\u5B9A\u8FC7\u53BB\u88AB\u52A8\u7CFB\u7EDF"
];
function rows(raw) {
  return raw.split(/\r?\n/).map((line) => {
    const cells = line.trim().split("|").map((s) => s.trim());
    const links = [...line.matchAll(/\[\[([^\]|]+)\]\]/g)].map(
      (m) => key(m[1])
    );
    return {
      line,
      from: links[0],
      to: links[1],
      type: cells[2],
      system: cells[4]
    };
  });
}
function setEdge(raw, name, system, dest) {
  let found = false;
  const line = `| [[${name}]] | follows_paradigm | [[${dest}]] | ${system} |`;
  const lines = rows(raw).flatMap((r) => {
    if (r.from !== name || r.type !== "follows_paradigm" || r.system !== system)
      return [r.line];
    if (found) throw Error("\u540C\u7CFB\u7EDF\u91CD\u590D\u6307\u5B9A\u8303\u5F0F\uFF0C\u8BF7\u5148\u68C0\u67E5\u6784\u8BCD\u5173\u7CFB\u8868");
    found = true;
    return dest ? [line] : [];
  });
  if (!found && dest) {
    const i = lines.map((s) => s.trim().startsWith("|")).lastIndexOf(true);
    if (i < 0) throw Error("\u6784\u8BCD\u5173\u7CFB\u7F3A\u5C11\u8868\u683C");
    lines.splice(i + 1, 0, line);
  }
  return lines.join("\n");
}
function resolve(raw, nodes) {
  const types = new Map(nodes.map((n) => [n.name, n]));
  const data = rows(raw);
  const views = /* @__PURE__ */ new Map();
  function put(name, item) {
    if (!views.has(name)) views.set(name, /* @__PURE__ */ new Set());
    views.get(name).add(item);
  }
  const direct = data.filter((r) => r.type === "follows_paradigm");
  for (const r of direct) {
    const n = types.get(r.from), p = types.get(r.to);
    if (!n || n.kind === "paradigm" || p?.kind !== "paradigm" || !r.system)
      throw Error("\u68C0\u67E5\u8303\u5F0F\u5173\u7CFB\uFF1A" + r.line);
    if (p.system && p.system !== r.system || n.kind === "stem" && n.system !== r.system)
      throw Error("\u8303\u5F0F\u4E0E\u5F62\u6001\u7CFB\u7EDF\u4E0D\u5339\u914D\uFF1A" + r.line);
  }
  for (const n of nodes) {
    if (n.kind === "paradigm") continue;
    const parents = new Set(
      data.filter((r) => r.type === "has_stem" && r.from === n.name).map((r) => r.to)
    );
    for (const system of new Set(direct.map((d) => d.system))) {
      const own = direct.filter(
        (r) => r.from === n.name && r.system === system
      );
      if (own.length > 1) throw Error(n.name + " \u7684 " + system + " \u6709\u91CD\u590D\u6307\u5B9A");
      const chosen = own.length ? own : direct.filter(
        (r) => parents.has(r.from) && types.get(r.from)?.kind === "stem" && r.system === system
      );
      const conflict = new Set(chosen.map((r) => r.to)).size > 1;
      for (const r of chosen) {
        const src = own.length ? "\u76F4\u63A5\u6307\u5B9A" : `\u7EE7\u627F\u81EA [[${r.from}]]`;
        put(
          n.name,
          `- ${system}\uFF1A[[${r.to}]]\uFF08${conflict ? "\u5019\u9009\u51B2\u7A81\uFF0C\u5F85\u6307\u5B9A\uFF1B" : ""}${src}\uFF09`
        );
        if (!conflict)
          put(
            r.to,
            `- ${n.kind === "stem" ? "\u8BCD\u5E72" : "\u52A8\u8BCD"}\uFF1A[[${n.name}]] \xB7 ${system} \xB7 ${src}`
          );
      }
    }
  }
  return views;
}
function render(raw, items) {
  const a = "<!-- lexis:paradigm -->", b = "<!-- /lexis:paradigm -->";
  const block = items?.size ? [a, "", "## \u53D8\u4F4D\u8303\u5F0F\u5173\u8054", "", ...[...items].sort(), "", b].join("\n") : "";
  if (!raw.includes(a) && !raw.includes(b))
    return block ? raw.trimEnd() + "\n\n" + block + "\n" : raw;
  if (raw.split(a).length !== 2 || raw.split(b).length !== 2 || raw.indexOf(a) > raw.indexOf(b))
    throw Error("\u8303\u5F0F\u7D22\u5F15\u6807\u8BB0\u4E0D\u5B8C\u6574");
  return raw.slice(0, raw.indexOf(a)) + block + raw.slice(raw.indexOf(b) + b.length);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  paradigms,
  relations,
  render,
  resolve,
  rows,
  setEdge,
  stems,
  systems
});
