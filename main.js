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

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => Mousa
});
module.exports = __toCommonJS(main_exports);

// coverage.ts
var import_obsidian = require("obsidian");
function mountCoverage(plugin, prefix) {
  const ws = plugin.app.workspace;
  const buttons = /* @__PURE__ */ new Map();
  const scope = "mousa-show-linked";
  let stopped = false;
  function sync() {
    if (stopped) return;
    const views = new Set(
      ws.getLeavesOfType("markdown").map((l) => l.view).filter(
        (v) => v instanceof import_obsidian.MarkdownView && !!v.file?.path.startsWith(prefix)
      )
    );
    for (const [view, button2] of buttons) {
      if (views.has(view) && button2.parentElement) continue;
      button2.remove();
      buttons.delete(view);
      if (!views.has(view)) view.contentEl.classList.remove(scope);
    }
    for (const view of views) {
      let update = function() {
        const enabled = view.contentEl.classList.contains(scope);
        button2.classList.toggle("is-active", enabled);
        button2.setAttribute("aria-pressed", String(enabled));
        button2.setAttribute(
          "aria-label",
          enabled ? "\u5DF2\u9AD8\u4EAE\u6240\u6709\u5173\u8054\u8BCD\u6C47 \xB7 \u70B9\u51FB\u6062\u590D\u4EC5\u672C\u8BFE\u751F\u8BCD" : "\u9AD8\u4EAE\u6240\u6709\u5DF2\u5173\u8054\u8BCD\u6C47"
        );
      };
      if (buttons.has(view)) continue;
      const button2 = view.addAction("highlighter", "\u9AD8\u4EAE\u6240\u6709\u5DF2\u5173\u8054\u8BCD\u6C47", () => {
        view.contentEl.classList.toggle(scope);
        update();
      });
      button2.classList.add("mousa-coverage");
      buttons.set(view, button2);
      update();
    }
  }
  for (const event of [
    "file-open",
    "layout-change",
    "active-leaf-change"
  ])
    plugin.registerEvent(ws.on(event, sync));
  ws.onLayoutReady(sync);
  plugin.register(() => {
    stopped = true;
    for (const [view, button2] of buttons) {
      view.contentEl.classList.remove(scope);
      button2.remove();
    }
    buttons.clear();
  });
}

// morphology/pattern-parser.ts
function* patterns(cell2) {
  for (const part of cell2.split(/[,，、/／]/)) {
    const source = part.trim().normalize("NFC");
    const body = source.replace(/\\?\*$/u, "");
    const segments = [];
    let count = 0, at = 0;
    for (const m of body.matchAll(
      /\(((?:\p{Script=Greek}\p{M}*)+)\)|((?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?)/gu
    )) {
      if (m.index !== at) break;
      at += m[0].length;
      if (m[1] && ++count > 6) break;
      segments.push({ text: m[1] || m[2], optional: !!m[1] });
    }
    if (at === body.length && count <= 6 && segments.some((s) => !s.optional))
      yield { source, segments, enclitic: body !== source };
  }
}

// relation-graph.ts
var import_obsidian2 = require("obsidian");

// morphology/normalization.ts
var norm = (s) => s.trim().normalize("NFC");
var formKey = (s) => s.trim().normalize("NFD").toLowerCase().replace(/ς/g, "\u03C3").replace(/\u0300/g, "\u0301").normalize("NFC");

// morphology/context-resolver.ts
function hostForm(form) {
  const nfd = form.normalize("NFD");
  if (nfd.match(/[\u0300\u0301\u0342]/g)?.length !== 2) return;
  const pos = nfd.lastIndexOf("\u0301");
  if (pos < 0 || /[αεηιουω]/iu.test(nfd.slice(pos + 1))) return;
  const head = nfd.slice(0, pos);
  if (!/[αεηιουω]\p{M}*$/iu.test(head) || !/[\u0301\u0342]/.test(head)) return;
  return formKey(head + nfd.slice(pos + 1));
}

// markers.json
var markers_default = {
  \u540D\u8BCD: {
    id: "noun",
    color: "#4bb1fb",
    sample: "\u1F00\u03B3\u03C1\u03CC\u03C2"
  },
  \u52A8\u8BCD: {
    id: "verb",
    color: "#fca641",
    sample: "\u03BF\u1F30\u03BA\u03B5\u1FD6"
  },
  \u5F62\u5BB9\u8BCD: {
    id: "adj",
    color: "#3fc58c",
    sample: "\u03BA\u03B1\u03BB\u03CC\u03C2"
  },
  \u526F\u8BCD: {
    id: "adv",
    color: "#c87df5",
    sample: "\u1F00\u03B5\u03AF"
  },
  \u51A0\u8BCD: {
    id: "article",
    color: "#eb58c4",
    sample: "\u1F41"
  },
  \u4EE3\u8BCD: {
    id: "pron",
    color: "#38c4c6",
    sample: "\u1F10\u03B3\u03CE"
  },
  \u4ECB\u8BCD: {
    id: "prep",
    color: "#f06997",
    sample: "\u1F10\u03BD"
  },
  \u8FDE\u8BCD: {
    id: "conj",
    color: "#94c236",
    sample: "\u03BA\u03B1\u03AF"
  },
  \u5C0F\u54C1\u8BCD: {
    id: "particle",
    color: "#7e85f7",
    sample: "\u03B4\u03AD"
  },
  \u6570\u8BCD: {
    id: "number",
    color: "#c19955",
    sample: "\u03B4\u03CD\u03BF"
  },
  \u611F\u53F9\u8BCD: {
    id: "interj",
    color: "#f66757",
    sample: "\u1F66"
  },
  \u672A\u5206\u7C7B: {
    id: "other",
    color: "#9ca9b7",
    sample: "\u03BB\u03CC\u03B3\u03BF\u03C2"
  }
};

// origins.ts
function encodeOrigin(data) {
  return `<!-- mousa:first ${JSON.stringify(data).replace(/-->/g, "--\\u003e")} -->`;
}
function parseOrigin(text) {
  try {
    const v = JSON.parse(text);
    if (Array.isArray(v) && v.length === 5 && ["form", "sense"].includes(v[0]) && v.slice(1, 4).every((x) => typeof x === "string") && Number.isInteger(v[4]) && v[4] > 0)
      return v;
  } catch {
  }
}
function sourceLine(raw, kind, key2, source) {
  const pos = /^\[\[([^#\]]+)#\^(lx-[\w-]+)\]\] · 第 (\d+) 词$/.exec(source);
  if (!pos) throw Error("\u65E0\u6CD5\u786E\u5B9A\u539F\u53E5\uFF0C\u672A\u5199\u5165\u9996\u89C1\u8BB0\u5F55");
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->$/gm)) {
    const prev = parseOrigin(m[1]);
    if (prev?.[0] === kind && (kind === "form" ? formKey(prev[1]) === formKey(key2) : prev[1] === key2))
      return raw;
  }
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const at = raw.search(/^<!-- (?:lex-index:start|lexis:paradigm)/m), p = at < 0 ? raw.length : at;
  return raw.slice(0, p).trimEnd() + nl + nl + encodeOrigin([kind, key2, pos[1], pos[2], Number(pos[3])]) + nl + raw.slice(p);
}

// form-table.ts
var collectOnly = "\u4EC5\u6536\u5F55";
function showDual(doc) {
  const classes = doc.body.classList;
  return !classes.contains("css-settings-manager") || classes.contains("mousa-show-dual");
}
function markDual(root) {
  const tables = root.matches("table") ? [root] : root.querySelectorAll("table");
  for (const table3 of tables) {
    const headers = Array.from(
      table3.rows[0]?.cells ?? [],
      (cell2) => cell2.textContent?.trim()
    );
    const dual = ["\u683C", "\u4EBA\u79F0"].includes(headers[0] || "") ? headers.indexOf("\u53CC\u6570") : -1;
    for (const row of Array.from(table3.rows)) {
      for (const cell2 of Array.from(row.cells)) {
        const hiddenColumn = cell2.cellIndex === dual;
        if (cell2.classList.contains("mousa-dual-cell") !== hiddenColumn)
          cell2.classList.toggle("mousa-dual-cell", hiddenColumn);
      }
    }
  }
}

// word-card.ts
function senses(raw) {
  const section = /^## 释义[ \t]*\r?\n([\s\S]*?)(?=^##? |^<!-- (?:mousa:|lex-index:)|$(?![\s\S]))/m.exec(
    raw
  );
  if (!section) return [];
  return [
    ...section[0].matchAll(
      /^\*\*(\d+)\*\*[ \t　]*释义[：:]([^\r\n]*)\r?\n英文释义[：:]([^\r\n]*?)\s*\^sense-(\d+)[ \t]*$/gm
    )
  ].map((m) => ({
    id: m[4],
    zh: m[2].trim(),
    en: m[3].trim(),
    from: section.index + m.index,
    length: m[0].length
  }));
}
function insertSection(raw, block) {
  const at = raw.search(/^<!-- (?:lex-index:start|mousa:word|lexis:paradigm)/m);
  const p = at < 0 ? raw.length : at;
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  return raw.slice(0, p).trimEnd() + nl + nl + block + nl + nl + raw.slice(p);
}
function saveSense(raw, selected, zh, en, source) {
  zh = zh.trim();
  en = en.trim();
  if (!selected) return { raw, id: "" };
  const list = senses(raw), newSense = selected === "new";
  const old = newSense ? list.find((s) => !s.zh && !s.en) : list.find((s) => s.id === selected);
  if (!newSense && !old) throw Error("\u4E49\u9879\u4F4D\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
  if (!zh && !en) {
    if (old?.zh || old?.en) throw Error("\u8BF7\u4FDD\u7559\u81F3\u5C11\u4E00\u6761\u91CA\u4E49\uFF0C\u6216\u9009\u62E9\u4E0D\u7ED1\u5B9A");
    return { raw, id: "" };
  }
  if (old && old.zh === zh && old.en === en) return { raw, id: old.id };
  if (list.some((s) => s !== old && s.zh === zh && s.en === en))
    throw Error("\u5DF2\u6709\u76F8\u540C\u91CA\u4E49\uFF0C\u8BF7\u76F4\u63A5\u9009\u62E9\u5BF9\u5E94\u4E49\u9879");
  const next = Math.max(
    0,
    ...[...raw.matchAll(/\^sense-(\d+)/g)].map((m) => Number(m[1]))
  ) + 1;
  const id = old?.id || String(next).padStart(2, "0");
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const block = `**${id}**\u3000\u91CA\u4E49\uFF1A${zh}  ${nl}\u82F1\u6587\u91CA\u4E49\uFF1A${en} ^sense-${id}`;
  if (old)
    raw = raw.slice(0, old.from) + block + raw.slice(old.from + old.length);
  else if (list.length) {
    const last = list[list.length - 1], at = last.from + last.length;
    raw = raw.slice(0, at) + nl + nl + block + raw.slice(at);
  } else if (/^## 释义[ \t]*$/m.test(raw))
    raw = raw.replace(/^## 释义[ \t]*$/m, (h) => h + nl + nl + block);
  else raw = insertSection(raw, "## \u91CA\u4E49" + nl + nl + block);
  if (!old || !old.zh && !old.en) raw = sourceLine(raw, "sense", id, source);
  return { raw, id };
}
function gridDraft(raw, kind) {
  if (!["\u540D\u8BCD", "\u5F62\u5BB9\u8BCD", "\u4EE3\u8BCD", "\u51A0\u8BCD", "\u6570\u8BCD"].includes(kind) || /^\|\s*格\s*\|/m.test(raw))
    return raw;
  const genders = kind === "\u540D\u8BCD" ? [""] : ["\u9633\u6027 \xB7 ", "\u4E2D\u6027 \xB7 ", "\u9634\u6027 \xB7 "];
  const cases = ["\u4E3B\u683C Nom.", "\u5C5E\u683C Gen.", "\u4E0E\u683C Dat.", "\u5BBE\u683C Acc."];
  if (["\u540D\u8BCD", "\u5F62\u5BB9\u8BCD", "\u51A0\u8BCD"].includes(kind)) cases.push("\u547C\u683C Voc.");
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  return insertSection(
    raw,
    [
      "## \u53D8\u683C",
      "",
      "| \u683C | \u5355\u6570 | \u53CC\u6570 | \u590D\u6570 |",
      "|---|---|---|---|",
      ...genders.flatMap((g) => cases.map((c) => `| ${g}${c} |  |  |  |`))
    ].join(nl)
  );
}
function morphologyGrid(root, raw, form, changed) {
  root.empty();
  root.hidden = true;
  const selected = /* @__PURE__ */ new Set();
  let title2 = "", body, cols = [];
  const dual = showDual(root.ownerDocument);
  raw.split(/\r?\n/).forEach((line, i) => {
    if (line.startsWith("#")) title2 = line.replace(/^#+ /, "").trim();
    if (!line.startsWith("|")) {
      body = void 0;
      return;
    }
    const cells = line.split("|").slice(1, -1).map((x) => x.trim());
    if (!body) {
      if (!["\u683C", "\u4EBA\u79F0", "\u7CFB\u7EDF"].includes(cells[0])) return;
      root.hidden = false;
      cols = cells;
      const group = root.createEl("details");
      group.open = cells[0] === "\u683C" || cells[0] !== "\u7CFB\u7EDF" && root.childElementCount <= 2;
      group.createEl("summary", {
        text: (title2 || cells[0]) + " \xB7 \u53EF\u591A\u9009\uFF0C\u518D\u70B9\u53D6\u6D88"
      });
      const table3 = group.createEl("table");
      body = table3.createEl("tbody");
      const tr = table3.createEl("thead").createEl("tr");
      table3.prepend(tr.parentElement);
      cells.forEach((c) => {
        if (dual || c !== "\u53CC\u6570") tr.createEl("th", { text: c });
      });
      return;
    }
    if (!cells[0] || /^[-:]+$/.test(cells[0]) || cells.length !== cols.length)
      return;
    const row = body.createEl("tr");
    row.createEl("th", { text: cells[0] });
    cells.slice(1).forEach((val, n) => {
      const j = n + 1;
      if (!dual && cols[j] === "\u53CC\u6570") return;
      const cell2 = row.createEl("td");
      if (val) {
        cell2.textContent = val;
        if (formKey(val) === formKey(form)) cell2.addClass("mousa-current-cell");
        return;
      }
      const label = [title2, cells[0], cols[j]].filter(Boolean).join(" \xB7 ");
      const button2 = cell2.createEl("button", { text: "\uFF0B" });
      button2.type = "button";
      button2.title = label;
      button2.setAttribute("aria-label", label);
      button2.setAttribute("aria-pressed", "false");
      button2.dataset.slot = `${i}:${j + 1}`;
      button2.onclick = () => {
        if (selected.has(button2)) selected.delete(button2);
        else selected.add(button2);
        button2.setAttribute("aria-pressed", String(selected.has(button2)));
        button2.textContent = selected.has(button2) ? form : "\uFF0B";
        changed();
      };
    });
  });
  return () => [...selected];
}
var hasNominalFields = (kind) => ["\u540D\u8BCD", "\u6570\u8BCD"].includes(kind);
function cardFields(root, form) {
  const panel = root.createEl("div");
  panel.addClass("mousa-fields");
  function select2(label) {
    const el = panel.createEl("label", { text: label }).createEl("select");
    el.dataset.field = label;
    return el;
  }
  function input(label) {
    const el = panel.createEl("label", { text: label }).createEl("input");
    el.dataset.field = label;
    return el;
  }
  function fill(el, items, value) {
    el.empty();
    for (const item of /* @__PURE__ */ new Set([...items, value])) {
      const opt = el.createEl("option", { text: item || "\u2014" });
      opt.value = item;
    }
    el.value = value;
    el.dataset.initial = value;
  }
  const gender = select2("\u6027"), decl = select2("\u53D8\u683C\u6CD5"), sense = select2("\u6B64\u5904\u4E49\u9879"), zh = input("\u91CA\u4E49"), en = input("\u82F1\u6587\u91CA\u4E49");
  const tip = panel.createEl("small");
  const draft2 = /* @__PURE__ */ new Map();
  let key2 = "", prior = "", list = [], locked = false;
  function remember2() {
    if (key2 && prior) draft2.set(key2 + "\n" + prior, [zh.value, en.value]);
  }
  function switchSense() {
    remember2();
    prior = sense.value;
    const item = list.find((s) => s.id === prior);
    [zh.value, en.value] = draft2.get(key2 + "\n" + prior) ?? [
      item?.zh || "",
      item?.en || ""
    ];
    zh.parentElement.hidden = en.parentElement.hidden = !prior;
    tip.textContent = !prior ? "\u53D6\u6D88\u624B\u52A8\u6307\u5B9A\u540E\uFF0C\u6309\u9ED8\u8BA4\u4E49\u9879 01 \u663E\u793A\u3002" : item ? "\u4FEE\u6539\u8BD1\u6587\u5C06\u66F4\u65B0\u6574\u4E2A\u8BCD\u6761\uFF1B\u6B64\u5904\u9009\u62E9\u53EA\u5F71\u54CD\u8FD9\u4E00\u6B21\u51FA\u73B0\u3002" : "\u586B\u5199\u540E\u81EA\u52A8\u7ED1\u5B9A\u5F53\u524D\u8BCD\u6B21\uFF0C\u5E76\u4FDD\u5B58\u65B0\u4E49\u9879\u7684\u9996\u89C1\u539F\u53E5\u3002";
  }
  sense.onchange = switchSense;
  function load(name, kind, raw, meta2, bound, explicit) {
    remember2();
    key2 = name;
    prior = "";
    panel.hidden = false;
    const nominal = hasNominalFields(kind);
    gender.parentElement.hidden = !nominal;
    decl.parentElement.hidden = !nominal;
    fill(gender, ["", "\u9633\u6027", "\u4E2D\u6027", "\u9634\u6027", "\u901A\u6027"], String(meta2.\u6027 || ""));
    fill(
      decl,
      ["", "\u7B2C\u4E00\u53D8\u683C\u6CD5", "\u7B2C\u4E8C\u53D8\u683C\u6CD5", "\u7B2C\u4E09\u53D8\u683C\u6CD5", "\u4E0D\u53D8\u683C"],
      String(meta2.\u53D8\u683C\u6CD5 || "")
    );
    list = senses(raw);
    sense.empty();
    const option = (text, value) => {
      const o = sense.createEl("option", { text });
      o.value = value;
    };
    option("\u6062\u590D\u9ED8\u8BA4\uFF0801\uFF09", "");
    for (const s of list)
      if (s.zh || s.en) option(`${s.id} \xB7 ${s.zh || s.en}`, s.id);
    option("\uFF0B \u65B0\u589E\u4E49\u9879", "new");
    locked = !!explicit;
    const initial = explicit || bound || (list.some((s) => s.id === "01") ? "01" : "");
    if (initial && ![...sense.options].some((o) => o.value === initial))
      option(initial + " \xB7 \u672A\u586B\u5199", initial);
    sense.value = initial || (list.some((s) => s.zh || s.en) ? "" : "new");
    sense.disabled = locked;
    switchSense();
  }
  function apply(raw, source, field2) {
    for (const [k, el] of [
      ["\u6027", gender],
      ["\u53D8\u683C\u6CD5", decl]
    ]) {
      if (!el.parentElement.hidden && el.dataset.initial !== el.value)
        raw = field2(raw, k, el.value);
    }
    if (locked && !list.some((s) => s.id === sense.value))
      return { raw, id: "" };
    const result = saveSense(raw, sense.value, zh.value, en.value, source);
    return { raw: result.raw, id: locked ? "" : result.id };
  }
  return { panel, load, apply };
}

// word-records.ts
function records(raw, kind) {
  const pattern = /^<!-- (lexis:form|mousa:word) (.+) -->(?:\r?\n|$)/gm;
  return [...raw.matchAll(pattern)].flatMap((m) => {
    if (m[1] !== kind) return [];
    try {
      const values = JSON.parse(m[2]);
      if (!Array.isArray(values) || values.length !== 4 && !(kind === "mousa:word" && values.length === 5 && /^\d+$/.test(values[4])))
        return [];
      const [id, ordinal, form, label] = values;
      if (typeof id === "string" && Number.isInteger(ordinal) && ordinal > 0 && typeof form === "string" && typeof label === "string")
        return [
          {
            id,
            ordinal,
            form,
            label,
            sense: String(values[4] || ""),
            from: m.index,
            to: m.index + m[0].length
          }
        ];
    } catch {
    }
    return [];
  });
}
function sameOccurrence(id, word) {
  return (r) => r.id === id && r.ordinal === word.ordinal && formKey(r.form) === formKey(word.form);
}

// morphology/pattern-compiler.ts
function* compile(cell2) {
  for (const p of patterns(cell2)) {
    let expanded = [
      { surface: "", steps: [] }
    ];
    for (const { text, optional } of p.segments) {
      const included = expanded.map(({ surface, steps }) => ({
        surface: surface + text,
        steps: optional ? [...steps, `\u53EF\u9009\u7EC4 ${text}`] : steps
      }));
      expanded = optional ? [...expanded, ...included] : included;
    }
    for (const { surface, steps } of expanded) {
      if (!/^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u.test(surface)) continue;
      const base = { pattern: p.source, surface, enclitic: p.enclitic, steps };
      yield base;
      if (!p.enclitic) continue;
      const nfd = surface.normalize("NFD");
      if (nfd.match(/[\u0300\u0301\u0342]/g)?.length === 1)
        yield {
          ...base,
          surface: nfd.replace(/[\u0300\u0301\u0342]/, "").normalize("NFC"),
          steps: [...steps, "\u540E\u9644\u5931\u91CD\u97F3"]
        };
    }
  }
}

// morphology/form-index.ts
function loose(s) {
  return s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ς/g, "\u03C3");
}
var Index = class {
  constructor(entries) {
    this.entries = entries;
    for (const entry of entries)
      for (const id of new Set(entry.occurrences.map((o) => o.id))) {
        if (!this.byBlock.has(id)) this.byBlock.set(id, []);
        this.byBlock.get(id).push(entry);
      }
    for (const e of entries)
      for (const [form, labels] of e.forms) {
        if (!this.exact.has(form)) this.exact.set(form, []);
        for (const [label, variants] of labels)
          this.exact.get(form).push({ entry: e, label, variants });
      }
    const groups = /* @__PURE__ */ new Map();
    for (const [key2, hits] of this.exact) {
      const bare = key2.normalize("NFD").replace(/[\u0301\u0342]/g, "").normalize("NFC");
      if (!groups.has(bare)) groups.set(bare, []);
      groups.get(bare).push(...hits);
    }
    for (const [key2, hits] of this.exact) {
      const bare = key2.normalize("NFD").replace(/[\u0301\u0342]/g, "").normalize("NFC");
      const marked = (h) => h.variants.some((v) => v.enclitic);
      const extras = groups.get(bare).filter(
        (h) => !hits.some((d) => d.entry === h.entry) && (marked(h) || hits.some(marked))
      );
      if (extras.length)
        this.contrasts.set(
          key2,
          extras.map((h) => ({ ...h, candidateOnly: true }))
        );
    }
  }
  entries;
  exact = /* @__PURE__ */ new Map();
  // 词次按块预索引，避免每次移动或滚动编辑器都为每个词遍历整本词典。
  // 仅为后附词建立重音对立候选，不作为直接命中；不忽略气符，也不扩大到普通词。
  contrasts = /* @__PURE__ */ new Map();
  byBlock = /* @__PURE__ */ new Map();
  get(s) {
    return this.exact.get(formKey(s)) || [];
  }
  candidates(s) {
    const query = formKey(s), q2 = loose(query), hits = /* @__PURE__ */ new Map();
    for (const [f, items] of this.exact) {
      const a = loose(f);
      let n = 0;
      while (n < Math.min(q2.length, a.length) && q2[n] == a[n]) n++;
      const score = query === f ? 100 : a == q2 ? 90 : n >= 3 && Math.max(q2.length, a.length) - n <= 4 ? n : 0;
      if (score)
        for (const { entry } of items)
          hits.set(entry.name, Math.max(score, hits.get(entry.name) || 0));
    }
    return [...hits].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }
  // 本次选择只属于「块编号 + 词序 + 原形」。人工消歧从不改变全局词典。
  picks(form, id, ordinal) {
    return (this.byBlock.get(id) || []).flatMap(
      (entry) => entry.occurrences.filter(
        (o) => o.id === id && o.ordinal === ordinal && formKey(o.form) === formKey(form)
      ).map((o) => ({ entry, label: o.label }))
    );
  }
  // 一处统一生成候选，交互、渲染、汇总不再各自复刻匹配规则。
  matches(word, id = "") {
    const { form, ordinal, next } = word;
    const direct = [
      ...this.get(form),
      ...this.contrasts.get(formKey(form)) || []
    ];
    if (!next) return direct;
    const base = hostForm(form);
    if (!base) return direct;
    const picks = this.picks(next, id, ordinal + 1);
    if (picks.length > 1) return direct;
    const right = this.get(next).filter(
      (h) => !picks.length || picks[0].entry === h.entry && (!picks[0].label || picks[0].label === h.label)
    );
    if (!picks.length && this.contrasts.has(formKey(next))) return direct;
    if (new Set(right.map((h) => h.entry)).size !== 1 || !right.every((h) => h.variants.every((v) => v.enclitic)))
      return direct;
    return [
      ...direct,
      ...(this.exact.get(base) || []).filter(
        (h) => !direct.some((d) => d.entry === h.entry && d.label === h.label)
      ).map((h) => ({ ...h, host: next }))
    ];
  }
  resolveWord(word, id = "") {
    const picks = this.picks(word.form, id, word.ordinal);
    if (picks.length > 1) return;
    if (picks.length) return picks[0];
    const matches = this.matches(word, id);
    if (!matches.some((h) => !h.candidateOnly) || new Set(matches.map((h) => h.entry)).size !== 1)
      return;
    return { entry: matches[0].entry, label: "" };
  }
  resolve(form, id = "", ordinal = 0) {
    return this.resolveWord({ form, ordinal }, id);
  }
};

// core.ts
var greek = /\p{Script=Greek}/u;
var simple = /^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u;
var strip = (s) => s.replace(
  /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
  (_, name, alias) => alias ?? name.split("/").pop()
);
function cut(raw) {
  const clean = strip(
    raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "").replace(/^(```|~~~).*\n[\s\S]*?^\1.*$/gm, "").replace(/<!--[^]*?-->/g, "").replace(/!\[.*?\]\(.*?\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
  );
  const rows2 = [];
  for (let line of clean.split("\n")) {
    line = line.replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+[.)]\s+)/, "").replace(/\s+\^[\w-]+\s*$/, "").replace(/[*_`]/g, "").trim();
    if (!line) continue;
    for (const m of line.matchAll(
      /[^.;;··!?…]+(?:[.;;··!?…]+[”’»\)\]]*)?|[.;;··!?…]+/gu
    ))
      if (m[0].trim()) rows2.push(m[0].trim());
  }
  return rows2;
}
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
  for (let i = 1; i < result.length; i++) {
    const prev = result[i - 1], next = result[i];
    if (/^[ \t\u00a0\u3000]+$/.test(line.slice(prev.end, next.start)))
      prev.next = next.form;
  }
  return result;
}
function parseEntry(name, raw, meta2) {
  if (/^#结构示例\s*$/m.test(raw) || meta2.\u793A\u4F8B === true) return null;
  const forms = /* @__PURE__ */ new Map();
  const formOrder = /* @__PURE__ */ new Map();
  const lemmaKey = formKey(String(meta2.lemma || ""));
  function add(v, label) {
    for (const variant of compile(v)) {
      const k = formKey(variant.surface);
      const patternKey = formKey(variant.pattern);
      if (!formOrder.has(patternKey)) formOrder.set(patternKey, formOrder.size);
      if (k === lemmaKey || patternKey === lemmaKey)
        formOrder.set(patternKey, -1);
      if (!forms.has(k)) forms.set(k, /* @__PURE__ */ new Map());
      const slots2 = forms.get(k);
      if (!slots2.has(label)) slots2.set(label, []);
      slots2.get(label).push(variant);
    }
  }
  let section = "", head = [];
  const supplemental = [];
  for (const line of raw.split(/\r?\n/)) {
    if (/^#{2,4} /.test(line)) {
      section = line.replace(/^#+ /, "");
      head = [];
      continue;
    }
    if (!line.startsWith("|")) {
      head = [];
      continue;
    }
    const cells = line.split("|").slice(1, -1).map((x) => x.trim());
    if (!head.length) {
      head = cells;
      continue;
    }
    if (!["\u683C", "\u4EBA\u79F0", "\u7CFB\u7EDF", "\u8BCD\u5F62", "\u5F62\u6001"].includes(head[0]) || !cells[0] || /^[-:]+$/.test(cells[0]))
      continue;
    if (head[0] == "\u8BCD\u5F62") {
      if (head[1] === "\u4F7F\u7528\u8BF4\u660E") supplemental.push(cells[0]);
      else add(cells[0], cells[1] || "\u5DF2\u786E\u8BA4");
      continue;
    }
    cells.slice(1).forEach(
      (v, i) => add(v, [section, cells[0], head[i + 1]].filter(Boolean).join(" \xB7 "))
    );
  }
  for (const form of supplemental)
    if (!forms.has(formKey(form))) add(form, "\u5DF2\u786E\u8BA4");
  if (typeof meta2.lemma === "string" && !forms.has(formKey(meta2.lemma)))
    add(meta2.lemma, "\u8BCD\u5934");
  const senseUnits = /* @__PURE__ */ new Map();
  for (const m of raw.matchAll(/^<!-- mousa:first (.+) -->$/gm)) {
    const origin = parseOrigin(m[1]);
    if (origin?.[0] === "sense" && !senseUnits.has(origin[1]))
      senseUnits.set(origin[1], origin[2]);
  }
  return {
    name,
    senseUnits,
    occurrences: records(raw, "mousa:word"),
    firstUnit: String(meta2.\u9996\u89C1\u5355\u5143 || meta2.\u9996\u89C1\u4F8B\u53E5 || ""),
    pos: meta2.\u8BCD\u6027 || "",
    pending: !meta2.lemma || ["\u5F85\u8865 lemma", "\u5F85\u786E\u8BA4"].includes(meta2.\u72B6\u6001),
    formOrder,
    forms
  };
}
function sentences(raw) {
  return [...raw.matchAll(/^(.+?) +\^(lx-[a-z0-9-]+) *$/gm)].map((m) => ({
    line: m[1],
    id: m[2],
    offset: m.index
  }));
}
function excerpt(raw, start2, end2) {
  const picked = [];
  for (const { line, id, offset } of sentences(raw)) {
    const a = Math.max(0, start2 - offset), b = Math.min(end2 - offset, line.length);
    if (a >= b) continue;
    const visible = (pos) => {
      let n = pos;
      for (const w of tokens(line))
        if (w.target && pos > w.start) {
          const prefix = line.slice(w.start, w.end).lastIndexOf("|") + 1 || 2;
          n -= Math.min(pos, w.end) - w.start - Math.min(w.form.length, Math.max(0, pos - w.start - prefix));
        }
      return n;
    };
    const from = visible(a), to = visible(b), text = strip(line).slice(from, to);
    let linked = text;
    for (const w of tokens(line).reverse())
      if (w.target) {
        const left = visible(w.start), right = visible(w.end);
        if (left >= from && right <= to)
          linked = linked.slice(0, left - from) + line.slice(w.start, w.end) + linked.slice(right - from);
      }
    if (text.trim()) picked.push({ id, text: linked, from, to });
  }
  return picked;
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
var lessonFormKey = (name, form) => JSON.stringify([key(name), formKey(form)]);
function declaredForm(entry, word, id) {
  const slots2 = entry.forms.get(formKey(word.form)) ?? entry.forms.get(hostForm(word.form) || "");
  const pick = entry.occurrences.find(sameOccurrence(id, word))?.label;
  const choices = Array.from(slots2 || []);
  const selected = choices.find(([label]) => label === pick) ?? choices[0];
  const form = selected?.[1][0]?.pattern ?? word.form;
  const labels = choices.filter(
    ([label, variants]) => (!pick || !slots2?.has(pick) || label === pick) && variants.some((v) => formKey(v.pattern) === formKey(form))
  ).map(([label]) => label).filter(
    (label) => label !== "\u5DF2\u786E\u8BA4" && label !== "\u8BCD\u5934" && label !== collectOnly
  );
  return {
    form,
    labels,
    order: entry.formOrder.get(formKey(form)) ?? Infinity
  };
}
function occurrenceSense(entry, id, word) {
  return word.target.match(/#\^sense-(\d+)$/)?.[1] || entry.occurrences?.find(sameOccurrence(id, word))?.sense || "01";
}
function isLessonWord(entry, source, sense, form, learned) {
  const unit = key(source);
  return !!unit && (target(entry.firstUnit) === unit || target(entry.senseUnits?.get(sense)) === unit || !!learned?.has(lessonFormKey(entry.name, form)));
}
function* formEvents(raw, index, rows2 = sentences(raw.split(start, 1)[0])) {
  const byBlock = new Map(rows2.map((r) => [r.id, tokens(r.line)]));
  for (const { id, ordinal, form, label } of records(raw, "lexis:form")) {
    const w = byBlock.get(id)?.[ordinal - 1];
    if (!w || formKey(w.form) !== formKey(form)) continue;
    const entry = w.target ? index.entries.find((e) => key(e.name) === target(w.target)) : index.resolveWord(w, id)?.entry;
    if (!entry) continue;
    yield {
      group: lessonFormKey(entry.name, declaredForm(entry, w, id).form),
      label,
      id
    };
  }
}
function lessonForms(raw, index) {
  return new Set([...formEvents(raw, index)].map((event) => event.group));
}
var Relations = class {
  constructor(examples2, lex2, grammar2) {
    this.examples = examples2;
    this.lex = lex2;
    this.grammar = grammar2;
    this.index = new Index(
      lex2.flatMap((doc) => parseEntry(doc.name, doc.raw, doc.meta) ?? [])
    );
    for (const doc of examples2) {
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
  learned = /* @__PURE__ */ new Map();
  index;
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

## \u4E00\u3001\u8BFE\u6587

${body}

${start}
${end}

## \u4E94\u3001\u4E2A\u4EBA\u7B14\u8BB0\u4E0E\u7591\u95EE

`;
}
function cell(s) {
  return s.replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ").trim() || "\u2014";
}
function table(head, rows2) {
  return [
    "| " + head.join(" | ") + " |",
    "|" + head.map(() => "---").join("|") + "|",
    ...rows2.map(
      (r) => "| " + r.map((v) => v === "" ? "" : cell(v)).join(" | ") + " |"
    )
  ].join("\n");
}
function meaning(doc, english = false) {
  const body = doc.raw.replace(/<!--[^]*?-->/g, "").replace(/\r/g, "");
  const section = body.split(/^##[ \t]+释义[ \t]*$/m)[1]?.split(/^##? /m)[0] ?? body;
  const values = [
    ...section.matchAll(
      /^[ \t　]*(?:\*\*\d+\*\*[ \t　]*)?(英文)?释义[：:]([^\n]*)/gm
    )
  ].filter((m) => Boolean(m[1]) === english).map((m) => m[2].replace(/\^sense-\d+\s*$/, "").trim()).filter(Boolean);
  return values.join("\uFF1B") || String(
    english ? doc.meta.\u82F1\u6587\u91CA\u4E49 || "" : doc.meta.\u91CA\u4E49 || doc.meta.gloss || ""
  ).trim();
}
function links(raw) {
  return [...raw.matchAll(/\[\[([^\]#|\n]+)/g)].map((m) => key(m[1]));
}
function vocabulary(name, raw, db, rows2) {
  const entries = new Map(db.index.entries.map((e) => [key(e.name), e]));
  const docs = new Map(db.lex.map((d) => [key(d.name), d]));
  const events = /* @__PURE__ */ new Map();
  for (const { group, label, id } of formEvents(raw, db.index, rows2)) {
    if (!events.has(group)) events.set(group, /* @__PURE__ */ new Map());
    const labels = events.get(group);
    if (!labels.has(label)) labels.set(label, id);
  }
  const learned = new Set(events.keys());
  const words = /* @__PURE__ */ new Map();
  for (const { id, line } of rows2)
    for (const w of tokens(line)) {
      const entry = w.target ? entries.get(target(w.target)) : db.index.resolveWord(w, id)?.entry;
      if (!entry) continue;
      const sense = occurrenceSense(entry, id, w);
      const declared = declaredForm(entry, w, id);
      if (!isLessonWord(entry, name, sense, declared.form, learned)) continue;
      const k = key(entry.name), group = lessonFormKey(k, declared.form);
      if (!words.has(k)) words.set(k, /* @__PURE__ */ new Map());
      const forms = words.get(k);
      if (!forms.has(group)) {
        const labels = new Map(events.get(group));
        if (labels.size > 1) labels.delete(collectOnly);
        forms.set(group, {
          form: declared.form,
          order: declared.order,
          senses: /* @__PURE__ */ new Set(),
          analyses: /* @__PURE__ */ new Set(),
          // 旧笔记可能只有词条声明而没有学习事件；显示收录状态，不因刷新而写回历史。
          fallback: labels.size ? [...labels.keys()] : entry.forms.has(formKey(w.form)) ? [collectOnly] : [],
          origins: new Set(labels.values())
        });
      }
      const row = forms.get(group);
      row.senses.add(sense);
      if (!row.origins.size) row.origins.add(id);
      for (const label of declared.labels) row.analyses.add(label);
    }
  const groups = /* @__PURE__ */ new Map();
  for (const [k, forms] of words) {
    const doc = docs.get(k);
    const pos = String(doc.meta.\u8BCD\u6027 || "\u672A\u5206\u7C7B").trim();
    if (!groups.has(pos)) groups.set(pos, []);
    const list = senses(doc.raw);
    let first = true;
    for (const row of [...forms.values()].sort((a, b) => a.order - b.order)) {
      const gloss = [...row.senses].map((id) => {
        const s = list.find((x) => x.id === id);
        return s?.zh || s?.en || (!list.length && id === "01" ? meaning(doc) || meaning(doc, true) : "");
      }).filter(Boolean);
      const line = [
        first ? `[[${doc.name}]]` : "",
        row.form,
        [...new Set(gloss)].join("\uFF1B") || "\u2014",
        (row.analyses.size ? [...row.analyses] : row.fallback).join("\uFF1B") || "\u2014",
        [...row.origins].map((id) => `[[#^${id}|\u539F\u53E5]]`).join("\u3001")
      ];
      if (pos === "\u540D\u8BCD")
        line.push(
          first ? String(doc.meta.\u6027 || "\u2014") : "",
          first ? String(doc.meta.\u53D8\u683C\u6CD5 || "\u2014") : ""
        );
      groups.get(pos).push(line);
      first = false;
    }
  }
  const headers = ["\u8BCD\u6761", "\u8BCD\u5F62", "\u91CA\u4E49", "\u5206\u6790", "\u51FA\u5904"];
  return [.../* @__PURE__ */ new Set([...Object.keys(markers_default), ...groups.keys()])].filter((p) => groups.has(p)).map(
    (p) => `### ${p}

` + table(
      p === "\u540D\u8BCD" ? [...headers, "\u6027", "\u53D8\u683C\u6CD5"] : headers,
      groups.get(p)
    )
  ).join("\n\n") || "\u6682\u65E0\u8BB0\u5F55\u3002";
}
function summarize(name, raw, db) {
  if (raw.split(start).length !== 2 || raw.split(end).length !== 2 || raw.indexOf(end) < raw.indexOf(start) || !/^## [五六]、个人笔记与疑问[ \t]*$/m.test(raw.slice(raw.indexOf(end))))
    return raw;
  const before = raw.slice(0, raw.indexOf(start)), after = raw.slice(raw.indexOf(end)).replace(
    /^(<!-- \/lexis:lesson -->\s*)## 六、个人笔记与疑问/m,
    "$1## \u4E94\u3001\u4E2A\u4EBA\u7B14\u8BB0\u4E0E\u7591\u95EE"
  );
  const rows2 = sentences(before);
  const src = (x) => target(x.meta.\u9996\u89C1\u5355\u5143) === key(name) || target(x.meta.\u9996\u89C1\u4F8B\u53E5) === key(name);
  const words = vocabulary(name, raw, db, rows2);
  const examples2 = db.find(name);
  const exampleNames = new Set(examples2.map((e) => key(e.name))), byExample = new Set(examples2.flatMap((e) => links(e.raw)));
  const grammar2 = db.grammar.filter(
    (g) => src(g) || links(before + after).includes(key(g.name)) || byExample.has(key(g.name)) || links(g.raw).some((k) => exampleNames.has(k))
  ).map((g) => `- [[${g.name}]]`);
  const selections = examples2.map((e) => {
    const quote = strip(
      (e.raw.split(/^## 原句\s*$/m)[1] || "").split(/^## /m)[0].replace(/<!--[^]*?-->/g, "").trim().replace(/\s+/g, " ")
    );
    return `- [[${e.name}]]${quote ? "\u3000" + quote : ""}`;
  });
  const body = [
    "## \u4E8C\u3001\u672C\u8BFE\u751F\u8BCD",
    words,
    "## \u4E09\u3001\u672C\u8BFE\u8BED\u6CD5",
    grammar2.join("\n") || "\u6682\u65E0\u5173\u8054\u8BED\u6CD5\u3002",
    "## \u56DB\u3001\u91CD\u70B9\u4F8B\u53E5",
    selections.join("\n") || "\u5C1A\u672A\u6458\u5F55\u3002"
  ].join("\n\n");
  return before + start + "\n\n" + body + "\n\n" + after;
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
var roots = "03 Morphology/Roots/";
var features = "03 Morphology/Features/";
function rows(raw) {
  return raw.split(/\r?\n/).map((line) => {
    const cells = line.trim().split("|").map((x) => x.trim());
    const link = (i) => key(cells[i]?.match(/^\[\[([^\]|]+)\]\]$/)?.[1] || "");
    return {
      line,
      from: link(1),
      to: link(3),
      type: cells[2] || "",
      system: cells[4] || ""
    };
  });
}
var same = (a, b) => a.from === b.from && a.to === b.to && a.type === b.type && (a.type !== "follows_paradigm" || a.system === b.system);
function editEdge(raw, edge, add) {
  const { from, type, to, system } = edge;
  if (!from || from === to || [from, to, system].some((x) => /[\[\]|\r\n]/.test(x)))
    throw Error("\u8BF7\u6838\u5BF9\u5173\u7CFB\u7AEF\u70B9\u4E0E\u5F62\u6001\u7CFB\u7EDF");
  const data = rows(raw), lines = data.map((r) => r.line);
  const match = data.filter(
    (r) => r.from === from && r.type === type && (type === "follows_paradigm" ? r.system === system : r.to === to)
  );
  if (match.length > 1) throw Error("\u6709\u91CD\u590D\u7684\u6784\u8BCD\u5173\u7CFB\uFF0C\u8BF7\u5148\u6838\u5BF9\uFF1A" + from);
  const old = match[0];
  if (add && old?.to === to) return raw;
  if (!add && (!old || to && old.to !== to))
    throw Error("\u5173\u8054\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
  if (add && !to) throw Error("\u7F3A\u5C11\u5173\u7CFB\u76EE\u6807");
  const value = `| [[${from}]] | ${type} | [[${to}]] | ${system} |`;
  if (old) lines.splice(data.indexOf(old), 1, ...add ? [value] : []);
  else {
    let last = lines.findIndex(
      (l) => /^\s*\|\s*起点\s*\|\s*关系\s*\|\s*终点\s*\|/.test(l)
    );
    if (last < 0) last = data.findIndex((r) => r.from && r.to && r.type);
    if (last < 0) throw Error("\u6784\u8BCD\u5173\u7CFB\u7F3A\u5C11\u8868\u683C");
    while (lines[last + 1]?.trim().startsWith("|")) last++;
    lines.splice(last + 1, 0, value);
  }
  return lines.join(raw.includes("\r\n") ? "\r\n" : "\n");
}
function setEdge(raw, name, system, dest) {
  if (!dest && !rows(raw).some(
    (e) => e.from === name && e.type === "follows_paradigm" && e.system === system
  ))
    return raw;
  return editEdge(
    raw,
    { from: name, to: dest, type: "follows_paradigm", system },
    !!dest
  );
}
function routes(edges) {
  const out = /* @__PURE__ */ new Map();
  for (const e of edges) {
    if (!out.has(e.from)) out.set(e.from, []);
    out.get(e.from).push(e);
  }
  const result = [];
  for (const [name, own] of out) {
    const available = own.filter((e) => e.type === "has_stem").flatMap((s) => out.get(s.to) || []).filter((e) => ["has_root", "follows_paradigm"].includes(e.type));
    const inherited = available.filter(
      (e) => !own.some(
        (o) => o.type === e.type && (e.type === "has_root" ? o.to === e.to : o.system === e.system)
      )
    );
    const active = [...own, ...inherited];
    for (const e of active) {
      const conflict = e.type === "follows_paradigm" && active.some(
        (a) => a.type === e.type && a.system === e.system && a.to !== e.to
      );
      const redundant = e.from === name && available.some((a) => same({ ...a, from: name }, e)) && !available.some(
        (a) => a.type === "follows_paradigm" && e.type === a.type && e.system === a.system && a.to !== e.to
      );
      result.push({
        edge: { ...e, from: name },
        via: e.from === name ? void 0 : e.from,
        conflict,
        redundant
      });
    }
  }
  return result;
}
function parents(raw, name) {
  return routes(rows(raw).filter((r) => r.from && r.to)).filter(
    ({ edge }) => edge.from === key(name) && ["follows_paradigm", "has_feature"].includes(edge.type)
  ).map(({ edge, via }) => ({ ...edge, from: via || edge.from }));
}
function stripIndexes(raw, name, table3) {
  const edges = rows(table3).filter((r) => r.from && r.to);
  const allowed = /* @__PURE__ */ new Set();
  for (const e of edges) {
    if (e.type === "has_stem" || e.type === "has_root") {
      if (e.from === name)
        allowed.add(
          `- ${e.type === "has_stem" ? "\u8BCD\u5E72" : "\u8BCD\u6839"}\uFF1A[[${e.to}]]`
        );
      if (e.to === name)
        allowed.add(
          `- ${e.type === "has_stem" ? "\u8BCD\u6761" : "\u8BCD\u5E72"}\uFF1A[[${e.from}]]`
        );
    }
  }
  for (const { edge: e, via, conflict } of routes(edges)) {
    if (e.type !== "follows_paradigm" || conflict) continue;
    const src = via ? `\u7EE7\u627F\u81EA [[${via}]]` : "\u76F4\u63A5\u6307\u5B9A";
    if (e.from === name) allowed.add(`- ${e.system}\uFF1A[[${e.to}]]\uFF08${src}\uFF09`);
    if (e.to === name)
      allowed.add(
        `- ${e.from.startsWith("STEM-") ? "\u8BCD\u5E72" : "\u52A8\u8BCD"}\uFF1A[[${e.from}]] \xB7 ${e.system} \xB7 ${src}`
      );
  }
  return raw.replace(
    /^<!-- (lex-index:start|lexis:paradigm) -->\r?\n([\s\S]*?)^<!-- (lex-index:end|\/lexis:paradigm) -->[ \t]*(?:\r?\n|$)/gm,
    (block, begin, body, end2) => {
      const index = begin === "lex-index:start";
      const [heading2, ...lines] = body.split(/\r?\n/).filter(Boolean);
      return end2 === (index ? "lex-index:end" : "/lexis:paradigm") && heading2 === (index ? "## \u5173\u8054\u7D22\u5F15" : "## \u53D8\u4F4D\u8303\u5F0F\u5173\u8054") && lines.length && lines.every((s) => allowed.has(s)) ? "" : block;
    }
  );
}

// relation-graph.ts
var dirs = {
  \u8BCD\u6761: "02 Lexicon/",
  \u8BCD\u6839: roots,
  \u8BCD\u5E72: stems,
  \u8303\u5F0F: paradigms,
  \u7279\u5F81: features
};
var kindOf = (path) => Object.keys(dirs).find((k) => path.startsWith(dirs[k]));
var types = {
  \u8BCD\u6839: "has_root",
  \u8BCD\u5E72: "has_stem",
  \u8303\u5F0F: "follows_paradigm",
  \u7279\u5F81: "has_feature"
};
function describe(path, raw) {
  const kind = kindOf(path), name = key(path), meta2 = (0, import_obsidian2.parseYaml)(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};
  const pos = String(meta2.\u8BCD\u6027 || meta2.\u8BCD\u5E72\u7C7B\u578B?.replace(/词干$/, "") || "");
  const system = String(meta2.\u5F62\u6001\u7CFB\u7EDF || "");
  const label = String(meta2.\u8BCD\u6839\u5F62\u5F0F || meta2.\u8BCD\u5E72\u5F62\u5F0F || meta2.lemma || name);
  const gloss = kind === "\u8BCD\u6761" ? meaning({ name, meta: meta2, raw }) : meta2.\u6838\u5FC3\u542B\u4E49 || raw.split(/\r?\n---\r?\n/).pop()?.split(/\r?\n/).find((x) => /^[\p{L}]/u.test(x));
  return {
    kind,
    name,
    path,
    label,
    pos,
    system,
    detail: [meta2.\u8BCD\u5E72\u7C7B\u578B || pos, system, gloss].filter(Boolean).join(" \xB7 ").slice(0, 140)
  };
}
function slots(n) {
  const forward = n.kind === "\u8BCD\u6761" ? ["\u8BCD\u6839", "\u8BCD\u5E72", "\u7279\u5F81"] : n.kind === "\u8BCD\u5E72" ? ["\u8BCD\u6839"] : [];
  if (n.kind === "\u8BCD\u6761" && n.pos === "\u52A8\u8BCD" || n.kind === "\u8BCD\u5E72" && systems.includes(n.system))
    forward.push("\u8303\u5F0F");
  const back = n.kind === "\u8BCD\u6761" ? [] : ["\u8BCD\u6761"];
  if (n.kind === "\u8BCD\u6839" || n.kind === "\u8303\u5F0F") back.unshift("\u8BCD\u5E72");
  return [
    ...forward.map((kind) => ({ kind, reverse: false })),
    ...back.map((kind) => ({ kind, reverse: true }))
  ];
}
function connect(a, b) {
  if (b.kind === "\u8BCD\u6761" || !slots(a).some((s) => !s.reverse && s.kind === b.kind))
    return;
  if (b.kind === "\u8BCD\u5E72" && a.pos && a.pos !== "\u672A\u5206\u7C7B" && b.pos && b.pos !== a.pos)
    return;
  if (b.kind === "\u8303\u5F0F" && (!systems.includes(b.system) || a.kind === "\u8BCD\u5E72" && a.system !== b.system))
    return;
  return {
    from: a.name,
    to: b.name,
    type: types[b.kind],
    system: ["\u8303\u5F0F", "\u8BCD\u5E72"].includes(b.kind) ? b.system : ""
  };
}
function graph(raw, all) {
  const items = /* @__PURE__ */ new Map();
  for (const n of all) {
    if (items.has(n.name)) throw Error("\u5B58\u5728\u540C\u540D\u8282\u70B9\uFF0C\u65E0\u6CD5\u5B89\u5168\u5199\u5165\uFF1A" + n.name);
    items.set(n.name, n);
  }
  const edges = rows(raw).filter(
    (r) => items.has(r.from) && items.has(r.to) && Object.values(types).includes(r.type)
  );
  return { raw, items, links: routes(edges) };
}
function draft(kind, value, pos, system, template) {
  let text = value.trim().normalize("NFC");
  if (kind === "\u8BCD\u5E72" || kind === "\u8BCD\u6839") text = text.replace(/-+$/, "");
  if (!text || text.length > 90 || !/^([\p{L}\p{M}\d][\p{L}\p{M}\d ·()._-]*)$/u.test(text) || text.endsWith(".") || kind === "\u8BCD\u5E72" && !/^[\p{L}]{1,16}$/u.test(pos) || ["\u8BCD\u6761", "\u7279\u5F81"].includes(kind))
    throw Error("\u8BF7\u8F93\u5165\u6709\u6548\u7684\u8BCD\u6839\u3001\u8BCD\u5E72\u6216\u8303\u5F0F\u540D\u79F0");
  const stem = kind === "\u8BCD\u5E72", root = kind === "\u8BCD\u6839", form = text + "-";
  if ((kind === "\u8303\u5F0F" || stem && pos === "\u52A8\u8BCD") && !systems.includes(system))
    throw Error("\u8BF7\u9009\u62E9\u52A8\u8BCD\u7684\u5F62\u6001\u7CFB\u7EDF");
  const name = root ? "ROOT-" + text : stem ? `STEM-${text}-${pos}` + (pos === "\u52A8\u8BCD" && system !== systems[0] ? "-" + system : "") : text;
  const title2 = root ? `${form} \xB7 \u8BCD\u6839` : stem ? `${form} \xB7 ${pos}\u8BCD\u5E72` : text;
  const fields = root ? { \u8BCD\u6839\u5F62\u5F0F: form } : stem ? { \u8BCD\u5E72\u5F62\u5F0F: form, \u8BCD\u5E72\u7C7B\u578B: pos + "\u8BCD\u5E72", \u5F62\u6001\u7CFB\u7EDF: system } : { \u5F62\u6001\u7CFB\u7EDF: system };
  let body = template.replaceAll("{{title}}", title2).replace(
    "\u786E\u8BA4\u540E\u518D\u53BB\u6784\u8BCD\u5173\u7CFB\u8868\u6DFB\u52A0\u94FE\u63A5\u3002",
    "\u786E\u8BA4\u540E\u5728\u5173\u7CFB\u680F\u5173\u8054\u8BCD\u6839\u6216\u8303\u5F0F\u3002"
  );
  for (const [k, v] of Object.entries(fields)) {
    const field2 = new RegExp("^" + k + ":[^\\r\\n]*", "m");
    if (!field2.test(body)) throw Error("\u8BF7\u68C0\u67E5\u6A21\u677F\u5B57\u6BB5\uFF1A" + k);
    body = body.replace(field2, k + ": " + JSON.stringify(v));
  }
  const item = describe(dirs[kind] + name + ".md", body);
  return { item, body };
}
var GraphStore = class {
  constructor(app) {
    this.app = app;
  }
  app;
  file(path) {
    const f = this.app.vault.getAbstractFileByPath(path);
    if (!(f instanceof import_obsidian2.TFile)) throw Error("\u672A\u627E\u5230 " + path);
    return f;
  }
  async load() {
    const v = this.app.vault;
    const notes = v.getMarkdownFiles().filter((f) => kindOf(f.path));
    const raw = await v.read(this.file(relations));
    return graph(
      raw,
      await Promise.all(
        notes.map(async (f) => describe(f.path, await v.cachedRead(f)))
      )
    );
  }
  async template(kind) {
    if (kind === "\u8303\u5F0F")
      return "---\ntype: paradigm\n\u5F62\u6001\u7CFB\u7EDF:\n---\n\n# {{title}}\n\n## \u6211\u5B66\u8FC7\u7684\u89C4\u5F8B\n";
    return this.app.vault.read(this.file(`90 Templates/${kind}\u6A21\u677F.md`));
  }
  // 三个入口（关系栏、词条卡片、范式命令）都先检查编辑器缓冲区，再以磁盘快照为准提交。
  async check(raw) {
    const table3 = this.file(relations);
    if (this.app.workspace.getLeavesOfType?.("markdown").some(
      (l) => l.view instanceof import_obsidian2.MarkdownView && l.view.file === table3 && l.view.editor.getValue().replace(/\r\n/g, "\n") !== raw.replace(/\r\n/g, "\n")
    ))
      throw Error("\u8BF7\u5148\u4FDD\u5B58\u6784\u8BCD\u5173\u7CFB\u8868");
    if (await this.app.vault.read(table3) !== raw)
      throw Error("\u5173\u7CFB\u8868\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    return table3;
  }
  async update(raw, next) {
    if (next === raw) return;
    const table3 = await this.check(raw);
    await this.app.vault.process(table3, (current) => {
      if (current !== raw) throw Error("\u5173\u7CFB\u8868\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
      return next;
    });
  }
  async commit(g, e, add, create) {
    const v = this.app.vault;
    if (create) await this.check(g.raw);
    const next = editEdge(g.raw, e, add);
    const endpoints = [];
    for (const id of [e.from, e.to]) {
      if (create?.item.name === id) {
        if (g.items.has(id) || v.getAbstractFileByPath(create.item.path))
          throw Error("\u5DF2\u5B58\u5728\u540C\u540D\u8282\u70B9\uFF0C\u8BF7\u9009\u62E9\u5DF2\u6709\u8282\u70B9");
        endpoints.push(create.item);
        continue;
      }
      const n = g.items.get(id);
      if (!n) throw Error("\u8282\u70B9\u5DF2\u4E0D\u5B58\u5728");
      endpoints.push(describe(n.path, await v.read(this.file(n.path))));
    }
    const expected = connect(endpoints[0], endpoints[1]);
    if (add && (!expected || !same(expected, e) || expected.system !== e.system))
      throw Error("\u7C7B\u578B\u6216\u5F62\u6001\u7CFB\u7EDF\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    if (create) await v.create(create.item.path, create.body);
    try {
      await this.update(g.raw, next);
    } catch (error) {
      if (create)
        throw Error(
          "\u5DF2\u521B\u5EFA " + create.item.name + "\uFF0C\u4F46\u5199\u5165\u5173\u8054\u5931\u8D25\uFF0C\u8BF7\u4ECE\u5DF2\u6709\u8282\u70B9\u91CD\u65B0\u5173\u8054\u3002" + String(error)
        );
      throw error;
    }
  }
};

// relation-bar.ts
var import_obsidian3 = require("obsidian");

// supplements.ts
var title = "## \u8865\u5145\u8BCD\u5F62";
var header = "| \u8BCD\u5F62 | \u4F7F\u7528\u8BF4\u660E |";
function table2(raw) {
  const lines = raw.split(/\r?\n/);
  const start2 = lines.findIndex((s) => s.trim() === title);
  let head = start2 + 1;
  while (head < lines.length && !lines[head].trim()) head++;
  if (start2 < 0 || !/^\|\s*词形\s*\|\s*使用说明\s*\|\s*$/.test(lines[head] || "") || !/^\|[\s:|-]+\|$/.test(lines[head + 1] || ""))
    return;
  let end2 = head + 2;
  while (lines[end2]?.startsWith("|")) end2++;
  const rows2 = lines.slice(head + 2, end2).map((line, i) => {
    const match = line.match(/^\|([^|]+)\|(.+)\|\s*$/);
    return {
      at: head + 2 + i,
      key: formKey(match?.[1] || ""),
      note: (match?.[2] || "").trim().replace(/\\\|/g, "|")
    };
  });
  return { lines, start: start2, end: end2, rows: rows2 };
}
function usage(raw, form) {
  return table2(raw)?.rows.find((r) => r.key === formKey(form))?.note;
}
function supplement(raw, form, note) {
  const t = table2(raw), nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const matches = t?.rows.filter((r) => r.key === formKey(form)) || [];
  if (matches.length > 1) throw Error("\u8865\u5145\u8BCD\u5F62\u4E2D\u6709\u91CD\u590D\u884C\uFF0C\u8BF7\u5148\u5728\u8BCD\u6761\u4E2D\u6838\u5BF9");
  const row = matches[0];
  if (note === null && (!row || row.note)) return raw;
  const text = (note || "").trim().replace(/[\r\n]+/g, " ");
  if (row && note !== null && text === row.note) return raw;
  const line = `| ${form} | ${text.replace(/\|/g, "\\|")} |`;
  if (!t) {
    if (/^## 补充词形\s*$/m.test(raw))
      throw Error("\u8BF7\u5148\u68C0\u67E5\u8865\u5145\u8BCD\u5F62\u8868\uFF0C\u8868\u5934\u5E94\u4E3A\u300C\u8BCD\u5F62\u3001\u4F7F\u7528\u8BF4\u660E\u300D");
    const at = raw.search(/^<!-- (?:mousa:word|lex-index:start)/m);
    const before = at < 0 ? raw : raw.slice(0, at), after = at < 0 ? "" : raw.slice(at);
    return [
      before.trimEnd(),
      "",
      title,
      "",
      header,
      "|---|---|",
      line,
      "",
      after
    ].join(nl);
  }
  if (!row) t.lines.splice(t.end, 0, line);
  else if (note !== null) t.lines[row.at] = line;
  else if (t.rows.length > 1) t.lines.splice(row.at, 1);
  else t.lines.splice(t.start, t.end - t.start);
  return t.lines.join(nl);
}
var latin = {
  \u03B1: "a",
  \u03B2: "b",
  \u03B3: "g",
  \u03B4: "d",
  \u03B5: "e",
  \u03B6: "z",
  \u03B7: "e",
  \u03B8: "th",
  \u03B9: "i",
  \u03BA: "k",
  \u03BB: "l",
  \u03BC: "m",
  \u03BD: "n",
  \u03BE: "x",
  \u03BF: "o",
  \u03C0: "p",
  \u03C1: "r",
  \u03C3: "s",
  \u03C4: "t",
  \u03C5: "u",
  \u03C6: "ph",
  \u03C7: "kh",
  \u03C8: "ps",
  \u03C9: "o"
};
function searchKey(value) {
  return formKey(value).normalize("NFD").replace(/\p{M}/gu, "").replace(/[α-ω]/g, (c) => latin[c] || c);
}

// relation-bar.ts
var fail = (err) => new import_obsidian3.Notice(
  "Mo\xFBsa \xB7 " + (err instanceof Error ? err.message : String(err)),
  7500
);
function button(el, label, action, description = label) {
  const b = el.createEl("button", { text: label });
  b.type = "button";
  b.title = description;
  b.setAttribute("aria-label", description);
  b.onclick = action;
  return b;
}
function select(el, title2, options) {
  const field2 = el.createEl("label", { text: title2 }).createEl("select");
  for (const value of options) field2.createEl("option", { value, text: value });
  return field2;
}
function confirmChange(app, title2, note, label, action) {
  const modal = new import_obsidian3.Modal(app);
  modal.setTitle(title2);
  modal.contentEl.createEl("p", { text: note });
  const row = modal.contentEl.createEl("div");
  row.addClass("mousa-rel-actions");
  button(row, "\u53D6\u6D88", () => modal.close());
  const ok = button(row, label, async () => {
    ok.disabled = true;
    try {
      await action();
      modal.close();
    } catch (err) {
      fail(err);
      ok.disabled = false;
    }
  });
  ok.addClass("mod-cta");
  modal.open();
}
function choose(store, g, source, slot, save) {
  const { kind, reverse } = slot, modal = new import_obsidian3.Modal(store.app), host = modal.contentEl;
  modal.setTitle(`\u5173\u8054${kind} \xB7 ${source.label}`);
  host.addClass("mousa-rel-picker");
  const input = host.createEl("input");
  input.type = "search";
  input.placeholder = `\u641C\u7D22${kind} \xB7 \u5E0C\u814A\u6587\u3001\u8F6C\u5199\u6216\u8BF4\u660E`;
  input.setAttribute("aria-label", input.placeholder);
  const list = host.createEl("div");
  list.addClass("mousa-rel-results");
  const footer = host.createEl("div");
  let busy = false;
  const make = (target2) => reverse ? connect(target2, source) : connect(source, target2);
  const options = [...g.items.values()].filter((n) => n.kind === kind && make(n)).sort((a, b) => a.label.localeCompare(b.label, "el"));
  const submit = async (e, create) => {
    if (busy) return;
    busy = true;
    try {
      await save(e, true, create);
      modal.close();
    } catch (err) {
      fail(err);
    } finally {
      busy = false;
    }
  };
  const pick = (e, create) => {
    const old = g.links.find(
      (r) => !r.via && r.edge.from === e.from && r.edge.type === "follows_paradigm" && e.type === r.edge.type && r.edge.system === e.system
    );
    if (old)
      confirmChange(
        store.app,
        "\u66FF\u6362\u76F4\u63A5\u8303\u5F0F\uFF1F",
        `${e.from} \xB7 ${e.system}\uFF1A${old.edge.to} \u2192 ${e.to}\u3002\u4E0D\u4FEE\u6539\u53D8\u4F4D\u8868\u3002`,
        "\u66FF\u6362",
        () => submit(e, create)
      );
    else void submit(e, create);
  };
  const form = () => {
    footer.replaceChildren();
    const entry = footer.createEl("label", { text: kind === "\u8303\u5F0F" ? "\u8303\u5F0F\u540D\u79F0" : kind + "\u5F62\u5F0F" }).createEl("input");
    entry.value = input.value.trim();
    const stem = kind === "\u8BCD\u5E72";
    const pos = stem ? source.kind === "\u8BCD\u6761" && source.pos && source.pos !== "\u672A\u5206\u7C7B" ? [source.pos] : source.kind === "\u8303\u5F0F" ? ["\u52A8\u8BCD"] : ["\u52A8\u8BCD", "\u540D\u8BCD", "\u5F62\u5BB9\u8BCD", "\u4EE3\u8BCD", "\u6570\u8BCD", "\u5176\u4ED6"] : [];
    const category = pos.length > 1 ? select(footer, "\u8BCD\u5E72\u7C7B\u578B", pos) : void 0;
    const sys = kind === "\u8303\u5F0F" || stem ? select(
      footer,
      "\u5F62\u6001\u7CFB\u7EDF",
      source.system && systems.includes(source.system) ? [source.system] : systems
    ) : void 0;
    const part = () => category?.value || pos[0] || "";
    const update = () => {
      if (sys) sys.parentElement.hidden = stem && part() !== "\u52A8\u8BCD";
    };
    if (category) category.onchange = update;
    update();
    const bar = footer.createEl("div");
    bar.addClass("mousa-rel-actions");
    button(bar, "\u8FD4\u56DE", refresh);
    const create = button(bar, "\u521B\u5EFA\u5E76\u5173\u8054", async () => {
      create.disabled = true;
      try {
        const system = stem && part() !== "\u52A8\u8BCD" ? ["\u540D\u8BCD", "\u5F62\u5BB9\u8BCD", "\u4EE3\u8BCD", "\u51A0\u8BCD", "\u6570\u8BCD"].includes(part()) ? part() + "\u53D8\u683C" : "" : sys?.value || "";
        const d = draft(
          kind,
          entry.value,
          part(),
          system,
          await store.template(kind)
        );
        if (g.items.has(d.item.name)) throw Error("\u5DF2\u5B58\u5728\u540C\u540D\u8282\u70B9\uFF0C\u8BF7\u8FD4\u56DE\u641C\u7D22");
        const edge = make(d.item);
        if (!edge) throw Error("\u8282\u70B9\u4E0D\u7B26\u5408\u5F53\u524D\u8BCD\u6027\u6216\u5F62\u6001\u7CFB\u7EDF");
        pick(edge, d);
      } catch (err) {
        fail(err);
      } finally {
        create.disabled = false;
      }
    });
    create.addClass("mod-cta");
    entry.focus();
  };
  function refresh() {
    list.replaceChildren();
    footer.replaceChildren();
    const q2 = searchKey(input.value);
    const hits = options.filter(
      (n) => searchKey([n.label, n.name, n.detail].join(" ")).includes(q2)
    );
    for (const n of hits.slice(0, 60)) {
      const edge = make(n);
      const linked = g.links.find(
        (r) => r.edge.from === edge.from && r.edge.to === edge.to && r.edge.type === edge.type
      );
      const btn = button(
        list,
        n.label,
        () => pick(edge),
        [n.label, n.detail].filter(Boolean).join(" \xB7 ")
      );
      btn.disabled = !!linked && !linked.conflict;
      btn.createEl("small", {
        text: [
          linked ? linked.conflict ? "\u6307\u5B9A\u4E3A\u76F4\u63A5\u8303\u5F0F" : linked.via ? "\u5DF2\u7EE7\u627F" : "\u5DF2\u5173\u8054" : "",
          n.detail
        ].filter(Boolean).join(" \xB7 ")
      });
    }
    if (!hits.length) list.createEl("p", { text: "\u6CA1\u6709\u5339\u914D\u7684" + kind });
    if (hits.length > 60)
      list.createEl("small", { text: "\u4EC5\u663E\u793A\u524D 60 \u9879\uFF0C\u8BF7\u7EE7\u7EED\u8F93\u5165\u7F29\u5C0F\u8303\u56F4\u3002" });
    if (["\u8BCD\u6839", "\u8BCD\u5E72", "\u8303\u5F0F"].includes(kind))
      button(footer, `\uFF0B \u65B0\u5EFA${kind}`, form);
  }
  input.oninput = refresh;
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      list.querySelector("button:enabled")?.click();
    }
  };
  refresh();
  modal.open();
  input.focus();
}
function paint(el, store, g, n, refresh) {
  const save = async (e, add, d) => {
    await store.commit(g, e, add, d);
    refresh();
  };
  const jump = (i) => void store.app.workspace.openLinkText(i.path, n.path, "tab").catch(fail);
  el.replaceChildren();
  el.addClass("mousa-rel");
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", "\u6784\u8BCD\u5173\u7CFB");
  el.contentEditable = "false";
  const all = slots(n);
  for (const slot of all) {
    const { kind, reverse } = slot;
    const links2 = g.links.filter(
      (r) => reverse ? r.edge.to === n.name && g.items.get(r.edge.from)?.kind === kind : r.edge.from === n.name && g.items.get(r.edge.to)?.kind === kind
    );
    if (reverse)
      links2.sort((a, b) => {
        const left = g.items.get(a.edge.from), right = g.items.get(b.edge.from);
        return left.pos.localeCompare(right.pos, "zh") || left.label.localeCompare(right.label, "el");
      });
    const row = el.createEl("div");
    row.addClass("mousa-rel-row");
    row.createEl("span", { text: kind }).addClass("mousa-rel-kind");
    const group = row.createEl("div");
    group.addClass("mousa-rel-group");
    for (const r of links2) {
      const { edge, via, conflict, redundant } = r;
      const target2 = g.items.get(reverse ? edge.from : edge.to);
      const origin = via ? g.items.get(via) : void 0;
      const path = [
        g.items.get(edge.from)?.label,
        origin?.label,
        g.items.get(edge.to)?.label
      ].filter(Boolean).join(" \u2192 ");
      const chip = group.createEl("span");
      chip.addClass("mousa-rel-chip");
      const info = [
        target2.detail,
        edge.type === "follows_paradigm" && !target2.detail.includes(edge.system) ? edge.system : "",
        conflict ? "\u5019\u9009\u51B2\u7A81\uFF0C\u8BF7\u76F4\u63A5\u6307\u5B9A" : "",
        path
      ].filter(Boolean).join("\n");
      const link = button(chip, target2.label, () => jump(target2), info);
      if (reverse && target2.kind === "\u8BCD\u6761" && target2.pos)
        link.createEl("small", { text: target2.pos });
      if (conflict) chip.createEl("small", { text: "\u5F85\u6307\u5B9A" });
      if (origin) {
        chip.addClass("is-inherited");
        button(
          chip,
          "\u2197",
          () => jump(origin),
          "\u7EE7\u627F\u81EA " + origin.label + " \xB7 " + path
        );
      } else
        button(
          chip,
          redundant ? "\u53BB\u91CD" : "\xD7",
          () => confirmChange(
            store.app,
            redundant ? "\u6539\u4E3A\u7531\u8BCD\u5E72\u7EE7\u627F\uFF1F" : "\u89E3\u9664\u76F4\u63A5\u5173\u8054\uFF1F",
            path + (redundant ? "\u3002\u79FB\u9664\u91CD\u590D\u7684\u76F4\u63A5\u5173\u7CFB\uFF0C\u4FDD\u7559\u7EE7\u627F\u8DEF\u5F84\u3002" : "\u3002\u53EA\u89E3\u9664\u8FD9\u6761\u5173\u7CFB\uFF0C\u4E0D\u5220\u9664\u7B14\u8BB0\u3002"),
            "\u786E\u8BA4\u89E3\u9664",
            () => save(edge, false)
          ),
          redundant ? "\u5DF2\u6709\u76F8\u540C\u7684\u8BCD\u5E72\u7EE7\u627F\uFF0C\u68C0\u67E5\u91CD\u590D\u5173\u7CFB" : "\u89E3\u9664\u5173\u8054\uFF1A" + path
        );
    }
    button(
      group,
      "\uFF0B",
      () => choose(store, g, n, slot, save),
      "\u5173\u8054" + kind
    ).addClass("mousa-rel-add");
  }
}
function place(view, bar) {
  const mode = view.getMode() === "preview", root = view.contentEl;
  const outer = root.querySelector(
    mode ? ".markdown-preview-view" : ".markdown-source-view"
  );
  if (!outer) return;
  const header2 = outer.querySelector(
    mode ? ".markdown-preview-sizer > .mod-header" : ".cm-sizer > .inline-title"
  );
  if (header2) {
    if (mode) {
      if (bar.parentElement !== header2) header2.append(bar);
    } else if (header2.nextElementSibling !== bar) header2.after(bar);
  } else {
    const host = outer.querySelector(
      mode ? ".markdown-preview-sizer" : ".cm-sizer"
    ) || outer;
    if (bar.parentElement !== host) host.prepend(bar);
  }
}
function mountRelations(plugin) {
  const store = new GraphStore(plugin.app), ws = plugin.app.workspace;
  const mounted = /* @__PURE__ */ new Map();
  let snapshot, pending, timer, stopped = false, revision = 0;
  function schedule(invalidate = false) {
    if (stopped) return;
    if (invalidate) {
      snapshot = void 0;
      pending = void 0;
      revision++;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(
      () => void draw().catch(fail),
      invalidate ? 120 : 25
    );
  }
  async function draw() {
    const views = ws.getLeavesOfType("markdown").map((l) => l.view).filter(
      (v) => v instanceof import_obsidian3.MarkdownView && !!v.file && !!kindOf(v.file.path)
    );
    for (const [v, m] of mounted)
      if (!views.includes(v) || m.path !== v.file?.path) {
        m.observer.disconnect();
        m.bar.remove();
        mounted.delete(v);
      }
    if (!views.length) return;
    const version = revision;
    if (!snapshot) {
      const request = pending ??= store.load();
      let result;
      try {
        result = await request;
      } finally {
        if (request === pending) pending = void 0;
      }
      if (stopped || version !== revision) return;
      snapshot = result;
    }
    for (const v of views) {
      if (!v.file) continue;
      const node = snapshot.items.get(key(v.file.basename));
      if (!node || node.path !== v.file.path) continue;
      let m = mounted.get(v);
      if (!m) {
        const doc = v.contentEl.ownerDocument, bar = doc.createElement("div");
        const observer = new doc.defaultView.MutationObserver(() => {
          if (v.file?.path !== node.path) schedule();
          else place(v, bar);
        });
        observer.observe(v.contentEl, { childList: true, subtree: true });
        m = { observer, bar, path: node.path };
        mounted.set(v, m);
      }
      if (m.data !== snapshot) {
        paint(m.bar, store, snapshot, node, () => schedule(true));
        m.data = snapshot;
      }
      place(v, m.bar);
    }
  }
  for (const evt of [
    "file-open",
    "layout-change",
    "active-leaf-change"
  ])
    plugin.registerEvent(ws.on(evt, () => schedule()));
  ws.onLayoutReady(() => schedule());
  plugin.register(() => {
    stopped = true;
    window.clearTimeout(timer);
    for (const m of mounted.values()) {
      m.observer.disconnect();
      m.bar.remove();
    }
    mounted.clear();
  });
  return (path, prev) => {
    if ([path, prev].some((p) => p === relations || kindOf(p))) schedule(true);
  };
}
async function cleanLegacy(app) {
  const store = new GraphStore(app), table3 = store.file(relations), v = app.vault, edges = await v.read(table3);
  const plans = [];
  for (const f of v.getMarkdownFiles().filter((f2) => kindOf(f2.path))) {
    const raw = await v.read(f);
    if (!/<!-- (lex-index:start|lexis:paradigm) -->/.test(raw)) continue;
    const next = stripIndexes(raw, key(f.basename), edges);
    if (raw !== next) plans.push({ f, raw, next });
  }
  if (!plans.length) {
    new import_obsidian3.Notice("\u6CA1\u6709\u53EF\u5B89\u5168\u6E05\u7406\u7684\u65E7\u7D22\u5F15");
    return;
  }
  confirmChange(
    app,
    "\u6E05\u7406\u65E7\u7248\u81EA\u52A8\u7D22\u5F15\uFF1F",
    `\u5171 ${plans.length} \u4EFD\u7B14\u8BB0\u3002\u4EC5\u79FB\u9664\u53EF\u7531\u5F53\u524D\u5173\u7CFB\u8868\u8FD8\u539F\u7684\u300C\u5173\u8054\u7D22\u5F15\u300D\u548C\u300C\u53D8\u4F4D\u8303\u5F0F\u5173\u8054\u300D\u533A\u5757\u3002\u542B\u989D\u5916\u6587\u5B57\u3001\u672A\u4FDD\u5B58\u6216\u5DF2\u53D8\u5316\u7684\u5185\u5BB9\u4F1A\u4FDD\u7559\u3002`,
    "\u6E05\u7406\u65E7\u7D22\u5F15",
    async () => {
      let count = 0;
      for (const { f, raw, next } of plans) {
        if (await v.read(table3) !== edges) break;
        if (app.workspace.getLeavesOfType("markdown").some(
          (l) => l.view instanceof import_obsidian3.MarkdownView && l.view.file === f && l.view.editor.getValue() !== raw
        ))
          continue;
        await v.process(f, (now) => {
          if (now !== raw) return now;
          count++;
          return next;
        });
      }
      new import_obsidian3.Notice(`\u5DF2\u6E05\u7406 ${count} \u4EFD\u7B14\u8BB0\uFF0C\u8DF3\u8FC7 ${plans.length - count} \u4EFD`);
    }
  );
}

// parent-picker.ts
function parentPicker(panel, raw, nodes, name, kind) {
  panel.empty();
  const linked = parents(raw, name);
  const boxes = [];
  for (const node of nodes) {
    if (node.system && kind !== "\u52A8\u8BCD") continue;
    const edge = linked.find(
      (e) => e.to === node.name && (node.system ? e.system === node.system : e.type === "has_feature")
    );
    const inherited = edge && edge.from !== name;
    const label = panel.createEl("label");
    const box = label.createEl("input");
    box.type = "checkbox";
    box.dataset.parent = node.name;
    box.checked = !!edge;
    box.disabled = !!inherited;
    label.appendText(node.name + (inherited ? `\uFF08\u7EE7\u627F\u81EA ${edge.from}\uFF09` : ""));
    boxes.push({ node, box, prior: box.checked });
    box.onchange = () => {
      if (!node.system) return;
      const group = boxes.filter((x) => x.node.system === node.system);
      if (box.checked) {
        for (const item of group)
          if (item.box !== box) item.box.checked = false;
      }
      if (!group.some((x) => !x.box.disabled && x.box.checked)) {
        for (const item of group)
          if (item.box.disabled) item.box.checked = item.prior;
      }
    };
  }
  panel.hidden = !boxes.length;
  if (boxes.length)
    panel.prepend(panel.createEl("legend", { text: "\u5173\u8054\u7236\u8282\u70B9 \xB7 \u53EF\u9009" }));
  return (entry) => {
    let result = raw;
    for (const sys of new Set(
      boxes.map((x) => x.node.system).filter(Boolean)
    )) {
      const choices = boxes.filter(
        (x) => x.node.system === sys && !x.box.disabled
      );
      if (choices.some((x) => x.prior !== x.box.checked))
        result = setEdge(
          result,
          entry,
          sys,
          choices.find((x) => x.box.checked)?.node.name || ""
        );
    }
    for (const { node, box, prior } of boxes) {
      if (node.system || box.checked === prior) continue;
      result = editEdge(
        result,
        { from: entry, type: "has_feature", to: node.name, system: "" },
        box.checked
      );
    }
    return result;
  };
}

// interaction.ts
var markers = markers_default;
var colors = Object.fromEntries(
  Object.entries(markers).map(([label, item]) => [label, item.id])
);
function highlightData(entry, source, fresh = !!entry && target(entry.firstUnit) === key(source)) {
  return {
    class: `mousa-form-highlight${fresh ? " mousa-new" : ""}`,
    "data-mousa-pos": entry ? colors[String(entry.pos || "").trim()] || "other" : "unknown"
  };
}
function wordData(index, source, id, word, learned) {
  const hit = index.resolveWord(word, id);
  const entry = word.target ? index.entries.find((e) => key(e.name) === target(word.target)) : hit?.entry;
  const anchor = word.target.includes("#") ? word.target.slice(word.target.indexOf("#")) : "";
  const file = entry ? `02 Lexicon/${entry.name}.md` : "";
  return {
    ...highlightData(
      entry,
      source,
      entry && isLessonWord(
        entry,
        source,
        occurrenceSense(entry, id, word),
        learned?.size ? declaredForm(entry, word, id).form : word.form,
        learned
      )
    ),
    "data-mousa-key": `${id}:${word.ordinal}:${word.form}`,
    "data-mousa-file": file,
    "data-mousa-form": word.form,
    "data-mousa-analysis": hit?.entry === entry ? hit?.label || "" : "",
    "data-mousa-anchor": anchor,
    "data-mousa-from": String(word.start),
    "data-mousa-to": String(word.end),
    "data-mousa-id": id
  };
}
function waves(db, source, row) {
  const spans = (db.origins.get(key(source)) || []).map((x) => x.span).filter((s) => s.id === row.id && s.from < row.line.length && s.to > s.from).sort((a, b) => a.from - b.from);
  const out = [];
  for (const span of spans) {
    const to = Math.min(row.line.length, span.to), prev = out.at(-1);
    if (prev && span.from <= prev.to) prev.to = Math.max(prev.to, to);
    else out.push({ from: Math.max(0, span.from), to });
  }
  return out;
}
function locate(raw, pick) {
  const rows2 = sentences(raw);
  const offset = (p) => {
    const found = rows2.filter((r) => r.id === p.id);
    if (found.length !== 1 || found[0].line !== p.line || p.at < 0 || p.at > p.line.length)
      throw Error("\u539F\u53E5\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    return found[0].offset + p.at;
  };
  const a = offset(pick.first), z = offset(pick.last);
  if (z <= a) throw Error("\u9009\u533A\u4F4D\u7F6E\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
  return { a, z, rows: rows2, row: rows2.find((r) => r.id === pick.first.id) };
}
function selectedWord(pick) {
  if (pick.first.id !== pick.last.id) return;
  const matches = tokens(pick.first.line).filter(
    (w) => w.start < pick.last.at && w.end > pick.first.at
  );
  return matches.length === 1 ? matches[0] : void 0;
}
function pickWord(source, row, el) {
  const { line, id } = row;
  return {
    source,
    first: { line, id, at: Number(el.dataset.mousaFrom) },
    last: { line, id, at: Number(el.dataset.mousaTo) }
  };
}
function selectionFromDOM(range, blocks) {
  const endPoint = (node, n, end2 = false) => {
    const el = (node.nodeType === 1 ? node : node.parentElement)?.closest("[data-mousa-block]");
    const info = el && blocks.get(el);
    if (!el || !info) return;
    const before = el.ownerDocument.createRange();
    before.selectNodeContents(el);
    before.setEnd(node, n);
    const length = before.toString().length;
    const positions = info.positions;
    const at = positions ? end2 && length ? (positions[length - 1] ?? length - 1) + 1 : positions[length] ?? info.row.line.length : length;
    return {
      root: el.closest(".markdown-preview-view") || el.getRootNode(),
      source: info.source,
      point: {
        line: info.row.line,
        id: info.row.id,
        at
      }
    };
  };
  const a = endPoint(range.startContainer, range.startOffset), z = endPoint(range.endContainer, range.endOffset, true);
  if (!a || !z || a.source !== z.source || a.root !== z.root) return;
  return { source: a.source, first: a.point, last: z.point };
}

// reading-renderer.ts
function projection(line) {
  const text = strip(line), positions = [];
  let cursor = 0;
  for (const m of line.matchAll(
    /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g
  )) {
    for (; cursor < m.index; cursor++) positions.push(cursor);
    const shown = m[2] ?? m[1], start2 = m.index + (m[2] === void 0 ? 2 : m[0].lastIndexOf("|") + 1);
    for (let i = 0; i < shown.length; i++) positions.push(start2 + i);
    cursor = m.index + m[0].length;
  }
  for (; cursor < line.length; cursor++) positions.push(cursor);
  return { text, positions };
}
function plan(index, source, row, db, learned = db?.learned?.get(source)) {
  const map = projection(row.line);
  const code = [...row.line.matchAll(/`+[^`]*`+/g)];
  const words = tokens(row.line).filter(
    (w) => simple.test(w.form) && !code.some(
      (m) => w.start >= m.index && w.start < m.index + m[0].length
    )
  ).map((word) => {
    const prefix = word.target ? row.line.slice(word.start, word.end).lastIndexOf("|") + 1 || 2 : 0;
    const raw = word.start + prefix;
    const start2 = map.positions.indexOf(raw);
    return {
      word,
      start: start2,
      end: start2 + word.form.length,
      raw,
      attrs: wordData(index, source, row.id, word, learned)
    };
  }).filter((w) => w.start >= 0);
  return { ...map, words, spans: db ? waves(db, source, row) : [] };
}
function renderBlock(el, index, source, hooks, row, db) {
  const noop = () => {
  };
  if (el.closest("a,pre,code,.metadata-container,.mousa-form-highlight") || el.querySelector(".mousa-form-highlight") || el.hasAttribute("data-mousa-block"))
    return noop;
  const doc = el.ownerDocument, content = el.textContent || "";
  let visible = "";
  const walker = doc.createTreeWalker(el, 4), leaves = [];
  let offset = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const skip = node.parentElement?.closest(
      "code,pre,textarea,button,script,style,.metadata-container,.mousa-hover-card,.internal-embed,a:not(.internal-link)"
    );
    if (!skip) leaves.push({ node, offset });
    visible += skip ? "\xB7".repeat(node.length) : node.data;
    offset += node.length;
  }
  const current = row ?? { id: "", line: visible, offset: 0 };
  const model = plan(index, source, current, db);
  if (row && content.trimEnd() !== model.text.trimEnd()) return noop;
  const undo = [];
  if (row) el.dataset.mousaBlock = row.id;
  function append2(parent, from, to) {
    let at = from;
    for (const s of model.spans) {
      const left = Math.max(s.from, from), right = Math.min(to, s.to);
      if (left >= right) continue;
      if (left > at)
        parent.appendChild(doc.createTextNode(content.slice(at, left)));
      const wave = doc.createElement("span");
      wave.className = "mousa-example";
      wave.textContent = content.slice(left, right);
      parent.appendChild(wave);
      at = right;
    }
    if (at < to) parent.appendChild(doc.createTextNode(content.slice(at, to)));
  }
  for (const { node, offset: offset2 } of leaves) {
    const anchor = node.parentElement?.closest("a");
    const dest = anchor?.dataset.href;
    const file = dest && hooks.link(dest.split("#")[0]);
    if (anchor && (!file || anchor.textContent !== node.data || !simple.test(node.data)))
      continue;
    const end2 = offset2 + node.length;
    const original = anchor || node, frag = doc.createDocumentFragment();
    let at = offset2;
    for (const item of model.words) {
      if (item.start < offset2 || item.end > end2) continue;
      const attrs = file ? wordData(
        index,
        source,
        current.id,
        {
          ...item.word,
          target: file.slice("02 Lexicon/".length, -3) + (dest?.includes("#") ? dest.slice(dest.indexOf("#")) : "")
        },
        db?.learned?.get(source)
      ) : item.attrs;
      if (!attrs["data-mousa-file"] && (!row || item.word.target)) continue;
      append2(frag, at, item.start);
      const mark = doc.createElement("span");
      for (const [k, v] of Object.entries(attrs)) mark.setAttribute(k, v);
      append2(mark, item.start, item.end);
      hooks.bind(mark, pickWord(source, current, mark));
      frag.append(mark);
      at = item.end;
    }
    if (at === offset2 && !model.spans.some((s) => s.from < end2 && s.to > offset2))
      continue;
    append2(frag, at, end2);
    const nodes = Array.from(frag.childNodes);
    original.replaceWith(frag);
    undo.push(() => {
      if (!nodes[0]?.parentNode) return;
      nodes[0].replaceWith(original);
      for (const n of nodes.slice(1)) n.remove();
    });
  }
  return () => {
    if (row) delete el.dataset.mousaBlock;
    for (const restore of undo) restore();
  };
}

// source-index.ts
var SourceIndex = class {
  blocks = /* @__PURE__ */ new Map();
  counts = /* @__PURE__ */ new Map();
  readings = /* @__PURE__ */ new Map();
  constructor(paths) {
    for (const path of paths) {
      const name = key(path).toLowerCase();
      this.counts.set(name, (this.counts.get(name) ?? 0) + 1);
    }
  }
  add(path, raw) {
    const name = key(path).toLowerCase();
    this.readings.set(name, (this.readings.get(name) ?? 0) + 1);
    if (!raw.includes(start)) return;
    for (const { id } of sentences(raw.split(start)[0]))
      this.blocks.set(id, this.blocks.has(id) ? null : path);
  }
  // 只处理 Moûsa 写入的单行属性和「原文位置」，不碰译文、正文链接、个人笔记及词形分析。
  // 返回 null 表示有锚点但无法安全决定来源；跨句例句必须全部指向同一篇课文。
  repair(raw, example) {
    const head = raw.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0];
    if (!head) return raw;
    if (!example)
      raw = raw.replace(/^<!-- mousa:first (.+) -->$/gm, (line, text) => {
        const data = parseOrigin(text);
        if (!data) return line;
        const [kind, ref, prev2, id, ordinal] = data;
        const path2 = this.blocks.get(id);
        if (!path2 || /[#|\[\]"']/.test(path2)) return line;
        const name2 = key(path2).toLowerCase();
        if (this.readings.get(name2) !== 1) return line;
        const dest = prev2.includes("/") || this.counts.get(name2) !== 1 ? path2.slice(0, -3) : path2.split("/").pop().slice(0, -3);
        return encodeOrigin([kind, ref, dest, id, ordinal]);
      });
    const area = example ? raw.match(/^## 原文位置[ \t]*\r?\n[\s\S]*?(?=^## |(?![\s\S]))/m)?.[0] : head.match(/^首见例句:[^\r\n]*/m)?.[0];
    if (!area) return raw;
    const link = /\[\[([^\]#|\r\n]+)#\^(lx-[\w-]+)(?=\||\]\])/g;
    const hits = [...area.matchAll(link)];
    if (!hits.length) return raw;
    const path = this.blocks.get(hits[0][2]);
    if (!path || hits.some((m) => this.blocks.get(m[2]) !== path)) return null;
    const name = key(path);
    if (this.readings.get(name.toLowerCase()) !== 1 || /[#|\[\]"']/.test(path))
      return null;
    const redirect = (old) => {
      const full = old.includes("/") || this.counts.get(name.toLowerCase()) !== 1 ? path.slice(0, -3) : path.split("/").pop().slice(0, -3);
      return full + (old.endsWith(".md") ? ".md" : "");
    };
    const unit = example ? "\u6765\u6E90\u5355\u5143" : "\u9996\u89C1\u5355\u5143";
    const field2 = new RegExp(
      `^(${unit}:[ \\t]*["']?\\[\\[)([^#|\\]\\r\\n]+)(?=\\||\\]\\])`,
      "m"
    );
    const prev = head.match(field2)?.[2];
    if (prev && key(prev) !== name && !hits.some((m) => key(m[1]) === key(prev)))
      return null;
    const fixed = area.replace(
      link,
      (_, old, id) => `[[${redirect(old)}#^${id}`
    );
    const body = example ? raw.slice(head.length).replace(area, () => fixed) : raw.slice(head.length);
    const header2 = example ? head : head.replace(area, () => fixed);
    return header2.replace(field2, (_, prefix, old) => prefix + redirect(old)) + body;
  }
};

// editor-bridge.ts
var import_view = require("@codemirror/view");
var import_state = require("@codemirror/state");
var import_obsidian4 = require("obsidian");
function readLine(doc, at, corpus = false) {
  const line = doc.lineAt(at);
  if (corpus) {
    if (/^(#|---|<!--|```|~~~|\s*[-*] \[\[.*#\^lx-)/.test(line.text)) return;
    return { id: "", line: line.text, offset: line.from };
  }
  const row = sentences(line.text)[0];
  if (!row) return;
  return { ...row, offset: line.from };
}
var skipped = /* @__PURE__ */ new WeakMap();
function excludedLines(doc) {
  const cached = skipped.get(doc);
  if (cached) return cached;
  const lines = /* @__PURE__ */ new Set();
  let fence = "", yaml = false, comment = false;
  for (let i = 1; i <= doc.lines; i++) {
    const s = doc.line(i).text.trim();
    if (i === 1 && s === "---") yaml = true;
    if (yaml) {
      lines.add(i);
      if (i > 1 && s === "---") yaml = false;
      continue;
    }
    if (fence) {
      lines.add(i);
      if (s.startsWith(fence)) fence = "";
      continue;
    }
    if (comment || s.includes("<!--")) {
      lines.add(i);
      comment = !s.includes("-->");
      continue;
    }
    fence = s.match(/^(?:`{3,}|~{3,})/)?.[0] || "";
    if (fence) lines.add(i);
  }
  skipped.set(doc, lines);
  return lines;
}
function editorBridge(host) {
  const refresh = import_state.StateEffect.define();
  const views = /* @__PURE__ */ new Set();
  const infoFor = (view) => view.state.field(import_obsidian4.editorInfoField, false);
  const snapshots = /* @__PURE__ */ new WeakMap();
  function decorate(view) {
    const source = infoFor(view)?.file?.path, db = host.db();
    const corpus = source?.startsWith("07 Corpus/Sentences/");
    if (!source || !source.startsWith("01 Reading/") && !corpus || !db)
      return import_view.Decoration.none;
    const excluded = corpus ? excludedLines(view.state.doc) : void 0;
    const doc = view.state.doc;
    if (!corpus && snapshots.get(doc)?.db !== db)
      snapshots.set(doc, { db, forms: lessonForms(doc.toString(), db.index) });
    const learned = corpus ? void 0 : snapshots.get(doc)?.forms;
    const marks = [];
    let last = -1;
    for (const visible of view.visibleRanges) {
      for (let p = visible.from; p <= visible.to; ) {
        const line = view.state.doc.lineAt(p);
        p = line.to + 1;
        if (line.number <= last) continue;
        last = line.number;
        if (excluded?.has(last)) continue;
        const row = readLine(view.state.doc, line.from, corpus);
        if (!row) continue;
        const model = plan(db.index, source, row, db, learned);
        for (const { word, raw, attrs } of model.words) {
          if ((corpus || word.target) && !attrs["data-mousa-file"]) continue;
          const { class: cls, ...attributes } = attrs;
          marks.push(
            import_view.Decoration.mark({ class: cls, attributes }).range(
              line.from + raw,
              line.from + raw + word.form.length
            )
          );
        }
        for (const span of model.spans) {
          const from = model.positions[span.from], to = model.positions[Math.min(span.to, model.positions.length) - 1];
          if (from !== void 0 && to !== void 0 && from <= to)
            marks.push(
              import_view.Decoration.mark({ class: "mousa-example" }).range(
                line.from + from,
                line.from + to + 1
              )
            );
        }
      }
    }
    return import_view.Decoration.set(marks, true);
  }
  const hit = (event) => event.target?.closest(".mousa-form-highlight");
  const extension = import_view.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.view = view;
        this.syncTables();
        views.add(view);
        this.decorations = decorate(view);
      }
      view;
      decorations = import_view.Decoration.none;
      timer;
      dragging = false;
      // 实时预览的表格是异步生成的组件。只在词条编辑器观察其结构和文本变化，
      // 不监听 class，避免我们自己添加的展示类再次触发观察器。
      tableObserver;
      syncTables() {
        const root = this.view.contentDOM;
        if (!infoFor(this.view)?.file?.path.startsWith("02 Lexicon/")) {
          this.tableObserver?.disconnect();
          this.tableObserver = void 0;
          return;
        }
        if (this.tableObserver) return;
        const Observer = root.ownerDocument.defaultView.MutationObserver;
        this.tableObserver = new Observer(() => markDual(root));
        this.tableObserver.observe(root, {
          childList: true,
          subtree: true,
          characterData: true
        });
        markDual(root);
      }
      destroy() {
        this.tableObserver?.disconnect();
        views.delete(this.view);
        this.view.dom.ownerDocument.defaultView.clearTimeout(this.timer);
      }
      update(u) {
        this.syncTables();
        if (u.docChanged || u.viewportChanged || infoFor(u.view)?.file?.path !== u.startState.field(import_obsidian4.editorInfoField, false)?.file?.path || u.transactions.some((t) => t.effects.some((e) => e.is(refresh))))
          this.decorations = decorate(this.view);
        if (u.docChanged || u.selectionSet) {
          this.view.dom.ownerDocument.defaultView.clearTimeout(this.timer);
          if (!this.dragging && !u.docChanged && !this.view.state.selection.main.empty)
            this.schedule();
          else if (this.view.hasFocus) host.close();
        }
      }
      // 等编辑器提交选区后再读取，工具栏鼠标按下时不夺走编辑焦点。
      schedule() {
        const v = this.view;
        v.dom.ownerDocument.defaultView.clearTimeout(this.timer);
        this.timer = v.dom.ownerDocument.defaultView.setTimeout(() => {
          const info = infoFor(v), source = info?.file?.path;
          const { main, ranges } = v.state.selection;
          if (!v.hasFocus || !info?.editor || !source?.startsWith("01 Reading/") || ranges.length !== 1 || main.empty)
            return;
          const a = readLine(v.state.doc, main.from), z = readLine(v.state.doc, main.to);
          const rect = v.coordsAtPos(main.head);
          if (!a || !z || !rect) return;
          host.selection(
            v.dom,
            {
              source,
              first: {
                ...a,
                at: Math.min(a.line.length, main.from - a.offset)
              },
              last: { ...z, at: Math.min(z.line.length, main.to - z.offset) }
            },
            new v.dom.ownerDocument.defaultView.DOMRect(
              rect.left,
              rect.top,
              rect.right - rect.left,
              rect.bottom - rect.top
            ),
            info
          );
        }, 90);
      }
    },
    {
      decorations: (p) => p.decorations,
      eventHandlers: {
        mousedown() {
          this.dragging = true;
          host.close();
        },
        mouseup() {
          this.dragging = false;
          this.schedule();
        },
        mouseover(e, v) {
          const el = hit(e), info = infoFor(v), source = info?.file?.path;
          if (!el || !info?.editor || !source || e.buttons || !v.state.selection.main.empty)
            return;
          const row = readLine(
            v.state.doc,
            v.posAtDOM(el),
            source.startsWith("07 Corpus/Sentences/")
          );
          if (row && row.id === el.dataset.mousaId)
            host.hover(el, pickWord(source, row, el), info);
        },
        mouseout(e) {
          const el = hit(e);
          if (el && !el.contains(e.relatedTarget))
            host.leave(el);
        },
        click(e, v) {
          const file = hit(e)?.dataset.mousaFile, source = infoFor(v)?.file?.path;
          if (!file || !source || !(e.ctrlKey || e.metaKey) || !v.state.selection.main.empty)
            return false;
          e.preventDefault();
          host.jump(file + (hit(e)?.dataset.mousaAnchor || ""), source);
          return true;
        }
      }
    }
  );
  return {
    extension,
    refresh: () => {
      for (const v of views) v.dispatch({ effects: refresh.of() });
    }
  };
}

// selection-position.ts
function positionSelectionPill(anchor, pill, viewport, offset) {
  const clamp = (value, extent, size) => Math.max(6, Math.min(value, extent - size - 6));
  return {
    left: clamp(anchor.left + offset.x, viewport.width, pill.width),
    top: clamp(anchor.bottom + 6 + offset.y, viewport.height, pill.height)
  };
}
function positionBrowserSelectionPill(rect, pill, viewport, offset) {
  const left = rect.left + (rect.width - pill.width) / 2;
  const bottom = offset.y === 0 && rect.bottom + 6 + pill.height > viewport.height - 6 ? rect.top - pill.height - 12 : rect.bottom;
  return positionSelectionPill({ left, bottom }, pill, viewport, offset);
}

// reader-frame-geometry.ts
function overlayAnchorFor(element) {
  let anchor = element;
  while (anchor.ownerDocument.defaultView?.frameElement) {
    anchor = anchor.ownerDocument.defaultView.frameElement;
  }
  return anchor;
}
function overlayDocumentFor(element) {
  return overlayAnchorFor(element).ownerDocument;
}
function readerRectInDocument(rect, source, destination) {
  let result = rect;
  let current = source;
  while (current !== destination) {
    const frame = current.defaultView?.frameElement;
    if (!frame) break;
    const bounds = frame.getBoundingClientRect();
    const scaleX = frame.offsetWidth ? bounds.width / frame.offsetWidth : 1;
    const scaleY = frame.offsetHeight ? bounds.height / frame.offsetHeight : 1;
    const left = bounds.left + (frame.clientLeft + result.left) * scaleX;
    const top = bounds.top + (frame.clientTop + result.top) * scaleY;
    const width = result.width * scaleX, height = result.height * scaleY;
    result = { left, top, width, height, right: left + width, bottom: top + height };
    current = frame.ownerDocument;
  }
  return result;
}

// reader-hover.ts
var ReaderHover = class {
  constructor(host, clock = window) {
    this.host = host;
    this.clock = clock;
  }
  host;
  clock;
  showing = null;
  hiding = null;
  target = null;
  surfaceTarget = null;
  // 指针停留达到延迟后才显示；快速扫过词形时不弹卡片。
  enter(target2, delay) {
    this.keepOpen();
    if (this.target === target2) return;
    if (this.host._popover) this.host.removePopover();
    this.cancelOpen();
    this.target = target2;
    const open = () => {
      this.showing = null;
      if (this.target === target2 && target2.isConnected)
        void this.host.showPopover(target2).catch((error) => console.error("Mo\xFBsa\uFF1A\u60AC\u6D6E\u5361\u7247\u8BFB\u53D6\u5931\u8D25", error));
    };
    if (delay) {
      const clock = overlayDocumentFor(target2).defaultView || this.clock;
      this.showing = { clock, id: clock.setTimeout(open, delay) };
    } else open();
  }
  // 鼠标离开目标后延迟关闭，给用户移动到卡片上的时间。
  leave(target2) {
    if (this.target === target2) {
      this.cancelOpen();
      if (!this.host._popover) this.host.removePopover();
    }
    if (this.host._popover?.dataset.mousaKey === target2.dataset.mousaKey)
      this.scheduleHide();
  }
  // 更新卡片表面目标，避免同一目标重复触发进入/离开处理。
  move(target2, insidePopover) {
    if (target2 === this.surfaceTarget) return false;
    if (this.surfaceTarget) {
      this.cancelOpen();
      if (!insidePopover) this.scheduleHide();
    }
    this.surfaceTarget = target2;
    return true;
  }
  keepOpen() {
    if (this.hiding) this.hiding.clock.clearTimeout(this.hiding.id);
    this.hiding = null;
  }
  scheduleHide() {
    this.keepOpen();
    const clock = this.host._popover?.ownerDocument.defaultView || this.clock;
    this.hiding = {
      clock,
      id: clock.setTimeout(() => {
        this.hiding = null;
        const popover = this.host._popover;
        if (popover?.dataset.mousaResizing !== "1" && popover?.dataset.mousaEditing !== "1")
          this.host.removePopover();
      }, 220)
    };
  }
  cancelOpen() {
    if (this.showing) this.showing.clock.clearTimeout(this.showing.id);
    this.showing = null;
    this.target = null;
  }
  dispose() {
    this.cancelOpen();
    this.keepOpen();
    this.surfaceTarget = null;
  }
};

// main.ts
var import_obsidian5 = require("obsidian");
var lex = "02 Lexicon/";
var texts = "01 Reading/";
var examples = "07 Corpus/Sentences/";
var courses = "01 Reading/Athenaze/";
var grammar = "04 Grammar/";
var day = () => {
  const t = /* @__PURE__ */ new Date();
  return new Date(t.valueOf() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
var uid = () => crypto.randomUUID().slice(0, 12);
var meta = (raw) => (0, import_obsidian5.parseYaml)(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};
var safe = (s) => {
  s = norm(s);
  if (!s || /[\\/:*?"<>|#^[\]\r\n]/.test(s) || s.endsWith("."))
    throw Error("\u8BF7\u4F7F\u7528\u4E0D\u542B\u8DEF\u5F84\u3001\u6362\u884C\u548C\u7279\u6B8A\u7B26\u53F7\u7684\u540D\u79F0");
  return s;
};
var states = ["\u5F85\u786E\u8BA4", "\u5DF2\u786E\u8BA4"];
var q = JSON.stringify;
function field(raw, key2, value) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw Error("\u7B14\u8BB0\u7F3A\u5C11 YAML \u5C5E\u6027");
  const row = key2 + ": " + (value ? q(value) : ""), re = new RegExp("^" + key2 + ":.*$", "m");
  return (re.test(m[0]) ? m[0].replace(re, () => row) : m[0].replace(/\n---$/, "\n" + row + "\n---")) + raw.slice(m[0].length);
}
var Box = class extends import_obsidian5.Modal {
  busy = false;
  constructor(app, title2) {
    super(app);
    this.setTitle(title2);
    this.contentEl.addClass("lexis-box");
  }
  note(text) {
    return this.contentEl.createEl("p", { text });
  }
  input(label, value = "", multi = false) {
    const l = this.contentEl.createEl("label", { text: label });
    const e = multi ? l.createEl("textarea") : l.createEl("input");
    e.value = value;
    return e;
  }
  select(label, items) {
    const s = this.contentEl.createEl("label", { text: label }).createEl("select");
    for (const text of items) s.createEl("option", { text, value: text });
    return s;
  }
  button(label, fn, stay = false) {
    const b = this.contentEl.createEl("button", {
      text: label,
      cls: stay ? "" : "mod-cta"
    });
    b.onclick = async () => {
      if (this.busy) return;
      this.busy = true;
      try {
        await fn();
        if (!stay) this.close();
      } catch (e) {
        problem(e);
      } finally {
        this.busy = false;
      }
    };
    return b;
  }
};
function problem(e) {
  new import_obsidian5.Notice("Mo\xFBsa \xB7 " + (e instanceof Error ? e.message : String(e)), 8e3);
}
function remember(raw, id, n, form, label, sense = "") {
  const prefix = "<!-- mousa:word " + JSON.stringify([id, n]).slice(0, -1) + ",";
  const line = "<!-- mousa:word " + JSON.stringify([id, n, form, label, ...sense ? [sense] : []]) + " -->";
  if (!raw.includes(prefix)) return append(raw, line);
  return raw.split("\n").map((x) => x.startsWith(prefix) ? line : x).join("\n");
}
function verbTable(title2, imperative = false) {
  return `

### ${title2}

| \u4EBA\u79F0 | \u5355\u6570 | \u590D\u6570 |
|---|---|---|
` + ["\u7B2C\u4E00", "\u7B2C\u4E8C", "\u7B2C\u4E09"].slice(imperative ? 1 : 0).map((v) => `| ${v}\u4EBA\u79F0 |  |  |`).join("\n") + "\n";
}
function record(raw, form, slots2) {
  const lines = raw.split(/\r?\n/);
  for (const slot of slots2) {
    const [i, j] = slot.split(":").map(Number), cells = lines[i]?.split("|");
    if (!cells || !j || j >= cells.length - 1 || cells[j].trim())
      throw Error("\u683C\u4F4D\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    cells[j] = " " + form + " ";
    lines[i] = cells.join("|");
  }
  const filled = lines.join(raw.includes("\r\n") ? "\r\n" : "\n");
  return supplement(filled, form, null);
}
function analyses(labels) {
  return [...new Set(labels)].filter(
    (label) => !["\u8BCD\u5934", "\u5DF2\u786E\u8BA4", collectOnly].includes(label)
  );
}
function append(raw, s) {
  const i = raw.indexOf("<!-- lex-index:start -->");
  return i < 0 ? raw.trimEnd() + "\n\n" + s + "\n" : raw.slice(0, i).trimEnd() + "\n\n" + s + "\n\n" + raw.slice(i);
}
var Mousa = class extends import_obsidian5.Plugin {
  // 阅读模式中只添加临时 DOM 装饰，不写回课文 Markdown。
  _popover = null;
  hover;
  cardVersion = 0;
  // 两种视图只负责采集位置；以下操作不依赖活动标签页、全局光标或当前 DOM 选区。
  blocks = /* @__PURE__ */ new WeakMap();
  intents = /* @__PURE__ */ new WeakMap();
  readingDB;
  refreshEditor;
  sections = /* @__PURE__ */ new Set();
  dataVersion = 0;
  cardAnchor;
  closeTools = () => {
    this.hover.dispose();
    this.removePopover();
  };
  async loadReading() {
    const version = ++this.dataVersion;
    const db = await this.relations();
    await Promise.all(
      this.files(texts).map(async (file) => {
        db.learned.set(
          file.path,
          lessonForms(await this.v().cachedRead(file), db.index)
        );
      })
    );
    if (this.readingStopped || version !== this.dataVersion) return;
    this.closeTools();
    this.readingDB = db;
    for (const draw of this.sections) draw(db);
    this.refreshEditor?.();
  }
  enterWord(node, pick, editor) {
    if (node.ownerDocument.getSelection()?.isCollapsed === false) return;
    if (pick.first.id) this.intents.set(node, { pick, editor });
    this.hover.enter(node, 360);
  }
  selectTools(node, pick, rect, editor) {
    this.closeTools();
    if (pick.first.id === pick.last.id && pick.last.at <= pick.first.at) return;
    const word = selectedWord(pick);
    if (!word && pick.first.id === pick.last.id && tokens(pick.first.line.slice(pick.first.at, pick.last.at)).length < 2)
      return;
    const hit = word && this.readingDB?.index.resolveWord(word, pick.first.id);
    if (word?.target && !this.readingDB?.index.entries.some(
      (e) => key(e.name) === target(word.target)
    ))
      return;
    const intent = { pick, editor };
    void this.showPopover(node, intent, rect, word, hit).catch(problem);
  }
  async intentContext(intent) {
    const { pick, editor } = intent, f = this.file(pick.source);
    if (!f.path.startsWith(texts)) throw Error("\u8BF7\u5728\u8BFE\u6587\u4E2D\u9009\u62E9");
    const ed = editor?.editor;
    if (editor && (!ed || editor.file !== f)) throw Error("\u539F\u6587\u5DF2\u5207\u6362\uFF0C\u8BF7\u91CD\u9009");
    const raw = ed ? ed.getValue() : await this.v().read(f);
    const located = locate(raw, pick);
    const check = async () => {
      if (this.readingStopped || f.path !== pick.source || this.v().getAbstractFileByPath(f.path) !== f)
        throw Error("\u539F\u6587\u5DF2\u5173\u95ED\u6216\u6539\u540D\uFF0C\u8BF7\u91CD\u9009");
      if (ed && (editor?.file !== f || ed.getValue() !== raw))
        throw Error("\u8BFE\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
      if (!ed) {
        const dirty = this.hasPendingEdits(f, raw);
        if (dirty || await this.v().read(f) !== raw)
          throw Error("\u8BFE\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u4FDD\u5B58\u540E\u91CD\u65B0\u9009\u62E9");
      }
    };
    await check();
    const addEvent = async (event) => {
      if (ed) return this.insertEvent(ed, event);
      await this.v().process(f, (now) => {
        if (now !== raw) throw Error("\u8BFE\u6587\u5DF2\u53D8\u5316\uFF0C\u672A\u8FFD\u52A0\u5B66\u4E60\u8BB0\u5F55");
        const at = now.indexOf(start);
        return at < 0 || now.includes(event) ? now : now.slice(0, at) + event + "\n" + now.slice(at);
      });
    };
    return { ...located, raw, f, unit: `[[${f.basename}]]`, check, addEvent };
  }
  insertEvent(ed, event) {
    const now = ed.getValue(), at = now.indexOf(start);
    if (at >= 0 && !now.includes(event))
      ed.replaceRange(event + "\n", ed.offsetToPos(at), ed.offsetToPos(at));
  }
  async runTool(intent, action) {
    const context = await this.intentContext(intent);
    if (action === "extract") return this.extractAt(context);
    if (action === "related") return this.relatedAt(context);
    return this.wordAt(context, action === "edit");
  }
  // 关联管理以单个词次为边界。即使同一句中重复出现相同词形，也不批量操作。
  async manageWord(intent) {
    const ctx = await this.intentContext(intent);
    const w = selectedWord(intent.pick);
    if (!ctx.row || !w) throw Error("\u8BF7\u91CD\u65B0\u9009\u62E9\u4E00\u4E2A\u8BCD");
    const id = ctx.row.id;
    const match = sameOccurrence(id, w);
    const index = await this.index();
    const manual = index.entries.filter((e) => e.occurrences.some(match));
    const events = records(ctx.raw, "lexis:form").filter(match);
    const current = target(w.target) || index.resolveWord(w, id)?.entry.name;
    const b = new Box(this.app, `\u7BA1\u7406\u5173\u8054 \xB7 ${w.form} \xB7 \u7B2C ${w.ordinal} \u8BCD`);
    b.note(strip(ctx.row.line));
    b.note(current ? `\u5F53\u524D\u8BCD\u6761\uFF1A${current}` : "\u5F53\u524D\u6CA1\u6709\u552F\u4E00\u5339\u914D\u7684\u8BCD\u6761");
    const patch = async (file, snapshot, rec, replacement = "") => {
      await ctx.check();
      const ed = file === ctx.f ? intent.editor?.editor : void 0;
      if (ed) {
        ed.replaceRange(
          replacement,
          ed.offsetToPos(rec.from),
          ed.offsetToPos(rec.to)
        );
      } else {
        const dirty = this.hasPendingEdits(file, snapshot);
        if (dirty || this.v().getAbstractFileByPath(file.path) !== file)
          throw Error("\u7B14\u8BB0\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u4FDD\u5B58\u540E\u91CD\u65B0\u9009\u62E9");
        await this.v().process(file, (now) => {
          if (now !== snapshot) throw Error("\u7B14\u8BB0\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
          return now.slice(0, rec.from) + replacement + now.slice(rec.to);
        });
      }
    };
    const remove = (title2, detail, file, snapshot, rec) => {
      b.button(title2, async () => {
        const confirm = new Box(this.app, title2);
        confirm.note(`${w.form} \xB7 ${rec.label || "\u4EC5\u6307\u5B9A\u8BCD\u6761"}
${detail}`);
        confirm.button("\u53D6\u6D88", async () => {
        });
        confirm.button("\u786E\u8BA4" + title2, async () => {
          await patch(file, snapshot, rec);
          new import_obsidian5.Notice(`\u5DF2${title2}\uFF0C\u8BCD\u6761\u548C\u8BCD\u5F62\u8868\u672A\u6539\u52A8`);
        });
        confirm.open();
      });
    };
    b.contentEl.createEl("h4", { text: "\u672C\u6B21\u4EBA\u5DE5\u5173\u8054" });
    if (w.target)
      b.note(
        "\u539F\u6587\u542B\u663E\u5F0F\u53CC\u94FE\uFF0C\u53D6\u6D88\u4EBA\u5DE5\u5173\u8054\u4E0D\u4F1A\u5220\u9664\u53CC\u94FE\u3002\u8BF7\u5728\u539F\u6587\u4FEE\u6539\u94FE\u63A5\u76EE\u6807\u3002"
      );
    if (!manual.length) b.note("\u6CA1\u6709\u4EBA\u5DE5\u6307\u5B9A\uFF0C\u6309\u539F\u6587\u94FE\u63A5\u6216\u8BCD\u5F62\u8868\u5339\u914D\u3002");
    for (const entry of manual) {
      const file = this.file(lex + entry.name + ".md");
      const raw = await this.v().read(file);
      for (const rec of records(raw, "mousa:word").filter(match)) {
        b.note(
          `${entry.name} \xB7 ${rec.label || "\u4EC5\u6307\u5B9A\u8BCD\u6761"}${rec.sense ? " \xB7 \u4E49\u9879 " + rec.sense : ""}`
        );
        remove(
          "\u53D6\u6D88\u672C\u6B21\u4EBA\u5DE5\u5173\u8054",
          `\u79FB\u9664\u5BF9 ${entry.name} \u7684\u672C\u6B21\u6307\u5B9A\uFF0C\u6062\u590D\u81EA\u52A8\u5339\u914D\u3002\u4E0D\u4F1A\u5220\u9664\u5B66\u4E60\u8BB0\u5F55\uFF0C\u4ECD\u53EF\u80FD\u9AD8\u4EAE\u3002`,
          file,
          raw,
          rec
        );
      }
    }
    b.button("\u4FEE\u6539\u5206\u6790\u6216\u8865\u5145\u5F62\u6001", async () => {
      await ctx.check();
      await this.wordAt(ctx, true);
    });
    b.contentEl.createEl("h4", { text: "\u672C\u6B21\u5B66\u4E60\u8BB0\u5F55" });
    if (!events.length)
      b.note("\u8FD9\u6B21\u51FA\u73B0\u6CA1\u6709\u5B66\u4E60\u8BB0\u5F55\u3002\u5176\u4ED6\u4F4D\u7F6E\u7684\u8BB0\u5F55\u4E0D\u4F1A\u5728\u8FD9\u91CC\u663E\u793A\u3002");
    const labels = analyses(
      index.matches(w, id).filter((h) => h.entry.name === current).map((h) => h.label)
    );
    for (const rec of events) {
      const options = [.../* @__PURE__ */ new Set([rec.label, collectOnly, ...labels])];
      if (options.length > 1) {
        const select2 = b.select("\u672C\u8BFE\u6C47\u603B\u4E2D\u7684\u5206\u6790", options);
        const save = b.button("\u4FEE\u6539\u8FD9\u6761\u5B66\u4E60\u8BB0\u5F55", async () => {
          const ending = ctx.raw.slice(rec.from, rec.to).match(/\r?\n$/)?.[0] || "";
          const line = "<!-- lexis:form " + JSON.stringify([rec.id, rec.ordinal, rec.form, select2.value]) + " -->" + ending;
          await patch(ctx.f, ctx.raw, rec, line);
          new import_obsidian5.Notice("\u5DF2\u4FEE\u6539\u5B66\u4E60\u8BB0\u5F55\uFF0C\u4E0D\u5F71\u54CD\u672C\u6B21\u4EBA\u5DE5\u5206\u6790");
        });
        save.disabled = true;
        select2.onchange = () => {
          save.disabled = select2.value === rec.label;
        };
      } else b.note(rec.label);
      remove(
        "\u5220\u9664\u8FD9\u6761\u5B66\u4E60\u8BB0\u5F55",
        "\u53EA\u5220\u9664\u6B64\u5904\u7684\u5B66\u4E60\u4E8B\u4EF6\uFF0C\u4E0D\u53D6\u6D88\u4EBA\u5DE5\u5173\u8054\u3002\u5176\u4ED6\u51FA\u73B0\u4F4D\u7F6E\u4ECD\u53EF\u80FD\u4EA7\u751F\u6C47\u603B\u884C\u3002",
        ctx.f,
        ctx.raw,
        rec
      );
    }
    await ctx.check();
    b.open();
  }
  async showPopover(target2, selection, anchor, selected, hit) {
    this.removePopover();
    const version = this.cardVersion, intent = selection || this.intents.get(target2);
    const sentence = !!selection && !selected;
    const path = selection ? selected?.target ? `${lex}${target(selected.target)}.md` : hit ? `${lex}${hit.entry.name}.md` : "" : target2.dataset.mousaFile;
    const form = selected?.form || target2.dataset.mousaForm;
    const activeWord = selected || intent && selectedWord(intent.pick);
    const matches = (activeWord && intent ? this.readingDB?.index.matches(activeWord, intent.pick.first.id) : this.readingDB?.index.get(form || "")) || [];
    const file = path && this.v().getAbstractFileByPath(path);
    if (!(file instanceof import_obsidian5.TFile) && !intent) return;
    const hostDoc = overlayDocumentFor(target2), hostWin = hostDoc.defaultView || window;
    const card = hostDoc.createElement("div");
    card.className = "mousa-hover-card";
    card.dataset.mousaKey = target2.dataset.mousaKey || "";
    const actions = hostDoc.createElement("div");
    actions.className = "mousa-tools";
    actions.setAttribute("role", "toolbar");
    actions.setAttribute("aria-label", sentence ? "\u4F8B\u53E5\u64CD\u4F5C" : "\u8BCD\u6C47\u64CD\u4F5C");
    const button2 = (label, fn) => {
      const button3 = hostDoc.createElement("button");
      button3.type = "button";
      button3.textContent = label;
      button3.addEventListener("mousedown", (ev) => ev.preventDefault());
      button3.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.closeTools();
        void fn().catch(problem);
      });
      actions.append(button3);
    };
    const anchorLink = selected?.target?.includes("#") ? selected.target.slice(selected.target.indexOf("#")) : target2.dataset.mousaAnchor || "";
    const openEntry = (file2) => anchorLink ? this.app.workspace.openLinkText(
      file2.path + anchorLink,
      intent?.pick.source || "",
      "tab"
    ) : this.openFile(file2);
    if (intent) {
      if (sentence) {
        button2("\u6458\u5F55\u4F8B\u53E5", () => this.runTool(intent, "extract"));
        button2("\u67E5\u770B\u5173\u8054\u4F8B\u53E5", () => this.runTool(intent, "related"));
      } else if (file instanceof import_obsidian5.TFile) {
        button2("\u6253\u5F00\u8BCD\u6761", () => openEntry(file));
        const labels = analyses(
          matches.filter((h) => h.entry.name === file.basename).map((h) => h.label)
        );
        button2(
          labels.length > 1 ? "\u8BCD\u5F62\u6D88\u6B67\u4E0E\u4E49\u9879" : "\u7F16\u8F91\u8BCD\u6761",
          () => this.runTool(intent, "edit")
        );
      } else {
        const names = [...new Set(matches.map((h) => h.entry.name))];
        const ambiguous = names.length > 1;
        if (ambiguous) {
          const hint = hostDoc.createElement("div");
          hint.className = "mousa-hover-meta";
          hint.textContent = "\u5019\u9009\uFF1A" + names.join(" / ") + " \xB7 \u6216\u65B0\u5EFA\u8BCD\u6761";
          card.append(hint);
        }
        button2(
          ambiguous ? "\u9009\u62E9\u8BCD\u6761" : "\u65B0\u5EFA\u6216\u5173\u8054\u8BCD\u6761",
          () => this.runTool(intent, "word")
        );
      }
      if (!sentence && activeWord && (file instanceof import_obsidian5.TFile || this.readingDB?.index.entries.some(
        (e) => e.occurrences.some(
          sameOccurrence(intent.pick.first.id, activeWord)
        )
      )))
        button2("\u7BA1\u7406\u5173\u8054", () => this.manageWord(intent));
      card.append(actions);
    }
    if (file instanceof import_obsidian5.TFile) {
      const raw = await this.v().cachedRead(file), data = meta(raw);
      const entry = { name: file.basename, raw, meta: data };
      const lemma = data.lemma || file.basename;
      const bound = anchorLink.match(/^#\^sense-(\d+)$/)?.[1] || (intent && activeWord ? records(raw, "mousa:word").find(
        sameOccurrence(intent.pick.first.id, activeWord)
      )?.sense : "");
      const list = senses(raw);
      const selectedSense = list.find((s) => s.id === (bound || "01"));
      const zh = selectedSense ? selectedSense.zh : list.length ? "" : meaning(entry), en = selectedSense ? selectedSense.en : list.length ? "" : meaning(entry, true);
      const line = (text, cls) => {
        const el = hostDoc.createElement("div");
        el.className = cls;
        el.textContent = text;
        card.append(el);
      };
      line(
        form && form !== lemma ? `${form} \u2192 ${lemma}` : lemma,
        "mousa-hover-form"
      );
      const edgeFile = this.v().getAbstractFileByPath(relations);
      const parentNames = edgeFile instanceof import_obsidian5.TFile ? parents(await this.v().cachedRead(edgeFile), file.basename).map(
        (e) => e.to
      ) : [];
      const info = [
        data.\u8BCD\u6027,
        ...hasNominalFields(data.\u8BCD\u6027) ? [data.\u6027, data.\u53D8\u683C\u6CD5] : [],
        ...new Set(parentNames),
        selectedSense ? `\u4E49\u9879 ${selectedSense.id}` : ""
      ].filter(Boolean).join(" \xB7 ");
      if (info) line(info, "mousa-hover-meta");
      if (zh || !en) line(zh || "\uFF08\u5C1A\u672A\u586B\u5199\u91CA\u4E49\uFF09", "mousa-hover-gloss");
      if (en) line(en, "mousa-hover-meta");
      const explanation = usage(raw, form || "");
      if (explanation) line("\u4F7F\u7528\u8BF4\u660E\uFF1A" + explanation, "mousa-hover-meta");
      const evidence = matches.filter((h) => h.entry.name === file.basename);
      const labels = analyses(
        evidence.length ? evidence.map((h) => h.label) : parseEntry(file.basename, raw, data)?.forms.get(formKey(form || ""))?.keys() || []
      );
      const chosen = selection ? hit?.label : target2.dataset.mousaAnalysis;
      const shown = chosen && labels.includes(chosen) ? [chosen] : labels;
      if (shown.length)
        line(
          (shown.length > 1 ? "\u5019\u9009\uFF1A" : "") + shown.join(" / "),
          "mousa-hover-analysis"
        );
      const relevant = evidence.filter(
        (h) => !h.candidateOnly && (!chosen || !labels.includes(chosen) || h.label === chosen)
      );
      const paths = relevant.flatMap((h) => h.variants);
      if (paths.length && paths.every((v) => v.enclitic))
        line(
          "\u540E\u9644\u8BCD \xB7 Enclitic" + (paths.every((v) => v.steps.includes("\u540E\u9644\u5931\u91CD\u97F3")) ? " \xB7 \u5931\u91CD\u97F3" : ""),
          "mousa-hover-meta"
        );
      if (relevant.length && relevant.every((h) => h.host))
        line("\u9644\u52A0\u9510\u97F3 \xB7 \u540E\u63A5 " + relevant[0].host, "mousa-hover-meta");
      card.classList.add("has-entry");
      if (!intent) card.addEventListener("click", () => void openEntry(file));
    }
    if (!target2.isConnected || version !== this.cardVersion || this.readingStopped)
      return;
    this._popover = card;
    if (!selection) {
      this.cardAnchor = target2;
      target2.classList.add("mousa-active");
    }
    hostDoc.body.append(card);
    card.addEventListener("mouseenter", () => this.hover.keepOpen());
    card.addEventListener("mouseleave", () => this.hover.scheduleHide());
    const rect = readerRectInDocument(
      anchor || target2.getBoundingClientRect(),
      target2.ownerDocument,
      hostDoc
    );
    const pos = positionBrowserSelectionPill(
      rect,
      card.getBoundingClientRect(),
      { width: hostWin.innerWidth, height: hostWin.innerHeight },
      { x: 0, y: 0 }
    );
    card.style.left = `${pos.left}px`;
    card.style.top = `${pos.top}px`;
  }
  removePopover() {
    this.cardVersion++;
    this.cardAnchor?.classList.remove("mousa-active");
    this.cardAnchor = void 0;
    this._popover?.remove();
    this._popover = null;
  }
  bindWord(node, pick) {
    node.addEventListener("mouseenter", (e) => {
      if (!e.buttons) this.enterWord(node, pick);
    });
    node.addEventListener("mouseleave", () => this.hover.leave(node));
    const file = node.dataset.mousaFile;
    if (!file) return;
    node.tabIndex = 0;
    node.setAttribute("role", "link");
    const open = (e) => {
      if (node.ownerDocument.getSelection()?.isCollapsed === false) return;
      e.preventDefault();
      this.closeTools();
      void this.app.workspace.openLinkText(
        file + (node.dataset.mousaAnchor || ""),
        pick.source,
        e.ctrlKey || e.metaKey || e.type === "auxclick" ? "tab" : false
      ).catch(problem);
    };
    node.addEventListener("click", open);
    node.addEventListener("auxclick", (e) => {
      if (e.button === 1) open(e);
    });
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter") open(e);
    });
  }
  // 每个渲染片段独立回收；插件热关闭时也要归还 Obsidian 原来的链接节点。
  readingStopped = false;
  readingCleanups = /* @__PURE__ */ new Set();
  // 课文、例句和双链共用渲染器。只有有稳定句块的课文才注册可写选区。
  renderReading(el, index, source = "", row, db) {
    const clean = renderBlock(
      el,
      index,
      source,
      {
        bind: (node, pick) => this.bindWord(node, pick),
        link: (target2) => {
          const f = this.app.metadataCache?.getFirstLinkpathDest(
            target2,
            source
          );
          return f?.path.startsWith(lex) ? f.path : void 0;
        }
      },
      row,
      db
    );
    if (row && el.dataset.mousaBlock === row.id)
      this.blocks.set(el, {
        source,
        row,
        positions: projection(row.line).positions
      });
    return () => {
      this.blocks.delete(el);
      clean();
    };
  }
  v() {
    return this.app.vault;
  }
  file(path) {
    const f = this.v().getAbstractFileByPath((0, import_obsidian5.normalizePath)(path));
    if (!(f instanceof import_obsidian5.TFile)) throw Error("\u672A\u627E\u5230 " + path);
    return f;
  }
  files(prefix) {
    return this.v().getMarkdownFiles().filter((f) => f.path.startsWith(prefix));
  }
  async index() {
    const entries = [];
    for (const f of this.files(lex)) {
      const raw = await this.v().cachedRead(f), e = parseEntry(f.basename, raw, meta(raw));
      if (e) entries.push(e);
    }
    return new Index(entries);
  }
  async openFile(f) {
    await this.app.workspace.getLeaf("tab").openFile(f);
  }
  // 所有查询和汇总共用按需构建的关系索引。只访问学习目录，不读取日记或其他仓库。
  async relations() {
    const docs = async (dir) => Promise.all(
      this.files(dir).map(async (f) => {
        const raw = await this.v().cachedRead(f);
        return { name: f.basename, raw, meta: meta(raw) };
      })
    );
    return new Relations(
      await docs(examples),
      await docs(lex),
      await docs(grammar)
    );
  }
  // 阅读模式的后台编辑器可能为空，也可能还是切换前的旧文本，不能用它判断是否有未保存的输入。
  // 遍历所有分栏，只要有一个源码或实时预览编辑器正在改同一文件，就让保存事件接手下一次刷新。
  // CodeMirror 以 LF 返回文本，Windows 文件可能是 CRLF；只在比较时统一换行，不改写原文。
  hasPendingEdits(file, snapshot) {
    return this.app.workspace.getLeavesOfType?.("markdown").some(({ view }) => {
      if (!(view instanceof import_obsidian5.MarkdownView) || view.file !== file || view.getMode() !== "source")
        return false;
      const buffer = view.editor.getValue();
      return buffer !== snapshot && buffer.replace(/\r\n/g, "\n") !== snapshot.replace(/\r\n/g, "\n");
    }) ?? false;
  }
  timer;
  running = false;
  again = false;
  schedule() {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.refresh().catch(problem), 300);
  }
  async paradigm(v) {
    const f = v.file;
    await v.save();
    const info = meta(await this.v().read(f));
    const stem = f.path.startsWith(stems);
    if (!stem && !(f.path.startsWith(lex) && info.\u8BCD\u6027 === "\u52A8\u8BCD"))
      throw Error("\u8BF7\u6253\u5F00\u52A8\u8BCD\u6216\u52A8\u8BCD\u8BCD\u5E72");
    if (stem && !systems.includes(info.\u5F62\u6001\u7CFB\u7EDF))
      throw Error("\u8BF7\u5148\u5728\u8BCD\u5E72\u7684\u300C\u5F62\u6001\u7CFB\u7EDF\u300D\u586B\u5199\u73B0\u5728\u7CFB\u7EDF\u7B49\u52A8\u8BCD\u7CFB\u7EDF");
    const file = this.file(relations), old = await this.v().read(file), b = new Box(this.app, "\u53D8\u4F4D\u8303\u5F0F \xB7 " + f.basename);
    const sys = b.select("\u5F62\u6001\u7CFB\u7EDF", stem ? [info.\u5F62\u6001\u7CFB\u7EDF] : systems), opt = b.select("\u76F4\u63A5\u6307\u5B9A", []);
    const all = [];
    for (const p of this.files(paradigms))
      all.push({
        name: p.basename,
        system: meta(await this.v().read(p)).\u5F62\u6001\u7CFB\u7EDF
      });
    const fill = () => {
      opt.empty();
      opt.createEl("option", {
        text: stem ? "\u672A\u6307\u5B9A" : "\u7EE7\u627F\u540C\u7CFB\u7EDF\u8BCD\u5E72\uFF08\u65E0\u5219\u7559\u7A7A\uFF09",
        value: ""
      });
      for (const p of all)
        if (!p.system || p.system === sys.value)
          opt.createEl("option", { text: p.name, value: p.name });
      opt.value = rows(old).find(
        (r) => r.from === norm(f.basename) && r.type === "follows_paradigm" && r.system === sys.value
      )?.to || "";
    };
    sys.onchange = fill;
    fill();
    b.note("\u76F4\u63A5\u6307\u5B9A\u4F18\u5148\u3002\u4E0D\u4F1A\u586B\u5145\u53D8\u4F4D\u8868\uFF0C\u4E5F\u4E0D\u4F1A\u5C06\u8303\u5F0F\u4E2D\u7684\u5F62\u5F0F\u5F53\u4F5C\u5DF2\u5B66\u3002");
    b.button("\u4FDD\u5B58\u8303\u5F0F\u5173\u7CFB", async () => {
      await new GraphStore(this.app).update(
        old,
        setEdge(old, norm(f.basename), sys.value, opt.value)
      );
    });
    b.open();
  }
  // 重命名由 Obsidian 先更新普通双链；延迟到同一轮汇总前，再按稳定块编号检查遗留旧地址。
  rebuildPending = false;
  reportPending = false;
  async repairSources(report) {
    const vault = this.v();
    const files = vault.getMarkdownFiles();
    const index = new SourceIndex(files.map((f) => f.path));
    const readings = this.files(texts).map((file) => ({
      file,
      path: file.path
    }));
    for (const { file, path } of readings)
      index.add(path, await vault.cachedRead(file));
    let changed = 0;
    const skipped2 = [];
    for (const file of [...this.files(lex), ...this.files(examples)]) {
      const raw = await vault.cachedRead(file);
      const updated = index.repair(raw, file.path.startsWith(examples));
      if (updated === raw) continue;
      if (updated === null || this.hasPendingEdits(file, raw)) {
        skipped2.push(file.basename);
        continue;
      }
      if (this.readingStopped || readings.some((r) => r.path !== r.file.path))
        return;
      await vault.process(file, (current) => {
        if (current !== raw) {
          skipped2.push(file.basename);
          return current;
        }
        changed++;
        return updated;
      });
    }
    if (this.hover && !this.readingStopped) await this.loadReading();
    if (report || changed || skipped2.length)
      new import_obsidian5.Notice(
        `Mo\xFBsa \xB7 \u5DF2\u4FEE\u590D ${changed} \u7BC7\u6765\u6E90` + (skipped2.length ? `\uFF0C\u8DF3\u8FC7 ${skipped2.length} \u7BC7\uFF08\u6765\u6E90\u4E0D\u552F\u4E00\u3001\u7F3A\u5931\u6216\u6B63\u5728\u7F16\u8F91\uFF09\uFF1A${skipped2.slice(0, 4).join("\u3001")}` : "")
      );
  }
  async refresh() {
    if (this.running) {
      this.again = true;
      return;
    }
    this.running = true;
    try {
      if (this.rebuildPending) {
        const report = this.reportPending;
        this.rebuildPending = this.reportPending = false;
        await this.repairSources(report);
      }
      const db = await this.relations();
      for (const f of this.files(texts)) {
        const raw = await this.v().cachedRead(f);
        if (!raw.includes(start)) continue;
        const updated = summarize(f.basename, raw, db);
        if (updated === raw) continue;
        const dirty = this.hasPendingEdits(f, raw);
        if (!dirty)
          await this.v().process(
            f,
            (current) => current === raw ? updated : current
          );
      }
    } finally {
      this.running = false;
      if (this.again) {
        this.again = false;
        this.schedule();
      }
    }
  }
  async related(v) {
    return this.relatedAt(this.context(v));
  }
  async relatedAt({ row, raw, f, a, z }) {
    const ranges = a === z ? row ? [{ id: row.id, from: 0, to: Infinity }] : [] : excerpt(raw, a, z);
    if (!ranges.length) throw Error("\u8BF7\u5C06\u5149\u6807\u653E\u56DE\u539F\u53E5\u6216\u9009\u62E9\u6B63\u6587\u7247\u6BB5");
    const matches = (await this.relations()).find(f.basename, ranges);
    if (!matches.length) {
      new import_obsidian5.Notice("\u6CA1\u6709\u8986\u76D6\u6B64\u5904\u7684\u4F8B\u53E5");
      return;
    }
    if (matches.length === 1)
      return this.openFile(this.file(examples + matches[0].name + ".md"));
    const b = new Box(this.app, "\u5173\u8054\u4F8B\u53E5 \xB7 " + matches.length);
    for (const m of matches)
      b.button(
        m.name,
        () => this.openFile(this.file(examples + m.name + ".md"))
      );
    b.open();
  }
  async onload() {
    this.readingStopped = false;
    this.addCommand({
      id: "preview-markers",
      name: "\u9884\u89C8\u8BCD\u6027\u8367\u5149\u7B14",
      callback: () => {
        const box = new Box(this.app, "\u8BCD\u6027\u8367\u5149\u7B14");
        box.note(
          "\u5728 Style Settings \u2192 Mo\xFBsa \xB7 \u8BCD\u6027\u8367\u5149\u7B14 \u4E2D\u8C03\u6574\u3002\u4E0B\u65B9\u6A21\u62DF\u672C\u8BFE\u751F\u8BCD\uFF0C\u60AC\u505C\u53EF\u67E5\u770B\u52A0\u6DF1\u6548\u679C\u3002"
        );
        const grid = box.contentEl.createEl("div");
        grid.addClass("mousa-marker-grid");
        for (const [label, { id, sample }] of Object.entries(markers)) {
          const row = grid.createEl("div", { text: label + "\u3000" });
          const word = row.createEl("span", { text: sample });
          word.classList.add("mousa-form-highlight", "mousa-new");
          word.dataset.mousaPos = id;
        }
        box.open();
      }
    });
    this.hover = new ReaderHover(this);
    this.register(() => window.clearTimeout(this.timer));
    this.register(() => {
      this.readingStopped = true;
      this.hover?.dispose();
      this.removePopover();
      for (const restore of this.readingCleanups) restore();
      this.readingCleanups.clear();
    });
    let repaint;
    this.register(() => window.clearTimeout(repaint));
    const updateGraph = mountRelations(this);
    mountCoverage(this, texts);
    this.addCommand({
      id: "clean-legacy-indexes",
      name: "\u6E05\u7406\u65E7\u7248\u6784\u8BCD\u7D22\u5F15\uFF08\u5148\u9884\u89C8\u6570\u91CF\uFF09",
      callback: () => cleanLegacy(this.app).catch(problem)
    });
    const watch = (f, prev = "") => {
      updateGraph(f.path, prev);
      if ([lex, examples, texts].some(
        (d) => f.path.startsWith(d) || prev.startsWith(d)
      )) {
        window.clearTimeout(repaint);
        repaint = window.setTimeout(
          () => this.loadReading().catch(problem),
          160
        );
      }
      if ([texts, lex, grammar, examples].some(
        (d) => f.path.startsWith(d) || prev.startsWith(d)
      ))
        this.schedule();
    };
    for (const event of ["modify", "delete", "create"])
      this.registerEvent(this.v().on(event, (file) => watch(file)));
    this.registerEvent(
      this.v().on("rename", (file, prev) => {
        if ([prev, file.path].some((path) => path.startsWith(texts)))
          this.rebuildPending = true;
        watch(file, prev);
      })
    );
    this.registerEvent(
      this.v().on("create", (file) => {
        if (file.path.startsWith(texts)) this.rebuildPending = true;
      })
    );
    const bridge = editorBridge({
      db: () => this.readingDB,
      hover: (el, pick, info) => this.enterWord(el, pick, info),
      leave: (el) => this.hover.leave(el),
      selection: (el, pick, rect, info) => this.selectTools(el, pick, rect, info),
      close: this.closeTools,
      jump: (file, source) => {
        this.closeTools();
        void this.app.workspace.openLinkText(file, source, "tab").catch(problem);
      }
    });
    this.refreshEditor = bridge.refresh;
    this.registerEditorExtension(bridge.extension);
    const listen = (doc) => {
      this.registerDomEvent(doc, "keydown", (e) => {
        if (e.key === "Escape") this.closeTools();
      });
      this.registerDomEvent(
        doc,
        "mousedown",
        (e) => {
          if (!this._popover?.contains(e.target))
            this.closeTools();
        },
        true
      );
      this.registerDomEvent(
        doc,
        "scroll",
        (e) => {
          if (!this._popover?.contains(e.target))
            this.closeTools();
        },
        true
      );
      this.registerDomEvent(doc, "mouseup", (e) => {
        if (e.button !== 0 || this._popover?.contains(e.target))
          return;
        const selection = doc.getSelection();
        if (!selection || selection.isCollapsed || selection.rangeCount !== 1)
          return;
        const range = selection.getRangeAt(0), pick = selectionFromDOM(range, this.blocks);
        if (!pick) return;
        const rects = Array.from(range.getClientRects()).filter(
          (r) => r.width > 0
        );
        const rect = rects.at(-1) || range.getBoundingClientRect();
        this.selectTools(doc.body, pick, rect);
      });
    };
    listen(document);
    this.registerEvent(
      this.app.workspace.on("window-open", (_, win) => listen(win.document))
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", this.closeTools)
    );
    this.registerMarkdownPostProcessor((el, context) => {
      const source = context.sourcePath;
      if (source.startsWith(lex)) return markDual(el);
      if (!source.startsWith(texts) && !source.startsWith(examples)) return;
      const child = new import_obsidian5.MarkdownRenderChild(el);
      let restore;
      const part = context.getSectionInfo(el);
      const section = part?.text.split("\n").slice(part.lineStart, part.lineEnd + 1).join("\n") || "";
      const rows2 = sentences(section);
      if (!rows2.length && part && part.text.split("\n").length <= part.lineEnd - part.lineStart + 2)
        rows2.push(...sentences(part.text));
      const draw = (db) => {
        restore?.();
        restore = void 0;
        const paragraphs = el.matches("p") ? [el] : Array.from(el.querySelectorAll("p"));
        const undo = [];
        const pending = [...rows2];
        for (const p of paragraphs.length ? paragraphs : [el]) {
          if (p.hasAttribute("data-mousa-block")) continue;
          const i = pending.findIndex(
            (r) => strip(r.line).trimEnd() === p.textContent?.trimEnd()
          );
          const row = i < 0 || source.startsWith(examples) ? void 0 : pending.splice(i, 1)[0];
          if (source.startsWith(texts) && !row) continue;
          undo.push(this.renderReading(p, db.index, source, row, db));
        }
        restore = () => undo.forEach((fn) => fn());
      };
      const cleanup = () => {
        restore?.();
        restore = void 0;
        this.sections.delete(draw);
        this.readingCleanups.delete(cleanup);
      };
      child.onunload = cleanup;
      context.addChild(child);
      this.sections.add(draw);
      this.readingCleanups.add(cleanup);
      if (this.readingDB) draw(this.readingDB);
    });
    this.app.workspace.onLayoutReady(() => {
      this.app.workspace.trigger?.("parse-style-settings");
      if (!this.readingStopped) {
        this.rebuildPending = true;
        void this.loadReading().catch(problem);
        this.schedule();
      }
    });
    this.addCommand({
      id: "rebuild-sources",
      name: "\u91CD\u5EFA\u8BFE\u6587\u5173\u8054\u4E0E\u6C47\u603B",
      callback: () => {
        this.rebuildPending = this.reportPending = true;
        this.schedule();
      }
    });
    this.addCommand({
      id: "refresh-lessons",
      name: "\u5237\u65B0\u9605\u8BFB\u7B14\u8BB0\u6C47\u603B",
      callback: () => this.refresh().then(() => new import_obsidian5.Notice("\u9605\u8BFB\u6C47\u603B\u5DF2\u68C0\u67E5")).catch(problem)
    });
    const action = (id, name, fn) => this.addCommand({
      id,
      name,
      editorCallback: (_, view) => {
        if (view instanceof import_obsidian5.MarkdownView) fn(view).catch(problem);
      }
    });
    this.addCommand({
      id: "import",
      name: "\u5BFC\u5165\u8BFE\u6587\uFF08\u7C98\u8D34 / Markdown\uFF09",
      callback: () => this.importer()
    });
    this.addRibbonIcon("book-open", "Mo\xFBsa \xB7 \u5BFC\u5165\u8BFE\u6587", () => this.importer());
    this.addCommand({
      id: "convert-reading",
      name: "\u539F\u5730\u8F6C\u6362\u4E3A\u9605\u8BFB\u7B14\u8BB0\uFF08Mo\xFBsa \u8BFE\u6587\uFF09",
      callback: () => {
        const view = this.app.workspace.getActiveViewOfType(import_obsidian5.MarkdownView);
        if (!view?.file)
          return void new import_obsidian5.Notice("\u8BF7\u5148\u6253\u5F00 01 Reading \u5185\u7684\u8BFE\u6587\u539F\u7A3F");
        return this.convert(view).catch(problem);
      }
    });
    action("word", "\u9009\u8BCD\uFF1A\u6536\u5F55\u8BCD\u5F62\u6216\u6D88\u6B67", (v) => this.word(v));
    action("edit-form", "\u9009\u8BCD\uFF1A\u4FEE\u6B63\u5173\u8054\u6216\u8865\u5145\u5F62\u6001", (v) => this.word(v, true));
    action("sentence", "\u6458\u5F55\u4F8B\u53E5\uFF1A\u9009\u533A\u6216\u5F53\u524D\u6574\u53E5", (v) => this.extract(v));
    action("related", "\u67E5\u770B\u5173\u8054\u4F8B\u53E5\uFF08\u5F53\u524D\u53E5\u6216\u9009\u533A\uFF09", (v) => this.related(v));
    action("scan", "\u91CD\u65B0\u5339\u914D\u5DF2\u586B\u8BCD\u5F62", (v) => this.scan(v));
    action("review", "\u56DE\u987E\u672C\u7BC7\u8BFE\u6587", (v) => this.review(v));
    action("paradigm", "\u9009\u62E9\u53D8\u4F4D\u8303\u5F0F", (v) => this.paradigm(v));
    action("status", "\u8BBE\u7F6E\u8BCD\u5178\u5F62\u786E\u8BA4\u72B6\u6001", (v) => this.status(v));
    action("lemma", "\u8865\u5168\u6216\u4FEE\u6B63 lemma", (v) => this.lemma(v));
    action("table", "\u8FFD\u52A0\u52A8\u8BCD\u53D8\u4F4D\u7A7A\u8868", (v) => this.table(v));
    action("evidence", "\u4E3A\u77E5\u8BC6\u70B9\u9009\u62E9\u4F8B\u53E5\uFF08\u53EF\u591A\u9009\uFF09", (v) => this.evidence(v));
  }
  // 直接转换当前编辑器，不创建第二份阅读文件。仅处理纯文本，复杂 Markdown 交由用户先划分正文。
  async convert(v) {
    const f = v.file;
    if (!f?.path.startsWith(texts))
      throw Error("\u8BF7\u5148\u5728 01 Reading \u5185\u6253\u5F00\u539F\u6587\u7B14\u8BB0");
    const path = f.path, preview = v.getMode?.() === "preview";
    const raw = preview ? await this.v().read(f) : v.editor.getValue();
    if (raw.includes(start) || sentences(raw).length)
      throw Error("\u5DF2\u6709\u9605\u8BFB\u7ED3\u6784\u6216\u53E5\u5757\uFF0C\u4E0D\u91CD\u590D\u8F6C\u6362");
    if (this.v().getMarkdownFiles().some((x) => x !== f && norm(x.basename) === norm(f.basename)))
      throw Error("\u6709\u540C\u540D\u7B14\u8BB0\uFF0C\u8BF7\u5148\u6539\u540D\u4EE5\u514D\u6765\u6E90\u94FE\u63A5\u6B67\u4E49");
    const front = raw.match(/^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0] || "";
    if (!front && raw.startsWith("---")) throw Error("\u8BF7\u68C0\u67E5\u6587\u9996\u5C5E\u6027\u533A");
    const info = meta(raw), body = raw.slice(front.length).trim(), h = body.match(/^# +([^\n]+)(?:\n|$)/);
    const content = body.slice(h?.[0].length || 0).trim();
    if (!content) throw Error("\u5148\u7C98\u8D34\u8BFE\u6587\u6B63\u6587");
    if (/\[\[|```|~~~|<!--|^#{1,6} |\[.*?\]\(|\^[\w-]+\s*$/m.test(content))
      throw Error(
        "\u6B63\u6587\u5DF2\u6709\u94FE\u63A5\u3001\u5757\u6807\u8BB0\u6216\u5176\u4ED6\u7AE0\u8282\uFF0C\u8BF7\u4F7F\u7528\u7EAF\u539F\u6587\u7B14\u8BB0\uFF0C\u907F\u514D\u4E22\u5931\u6807\u6CE8"
      );
    const b = new Box(this.app, "\u539F\u5730\u8F6C\u6362 \xB7 " + f.basename), unit = b.input("\u5355\u5143\u7F16\u53F7", String(info.\u5355\u5143 || f.basename));
    const area = b.input(
      "\u5206\u53E5\u9884\u89C8 \xB7 \u53EF\u5408\u5E76\u6216\u62C6\u884C\uFF0C\u6BCF\u884C\u4E00\u4E2A\u53E5\u5757",
      cut(content).join("\n"),
      true
    );
    b.note(
      "\u786E\u8BA4\u540E\u66F4\u65B0\u5F53\u524D\u6587\u4EF6\uFF0C\u539F\u8DEF\u5F84\u3001\u6587\u9996\u5C5E\u6027\u548C\u4E00\u7EA7\u6807\u9898\u4FDD\u7559\u3002\u6B63\u6587\u5C06\u6309\u9884\u89C8\u66FF\u6362\uFF0C\u539F\u7A3F\u53E6\u5B58\u5230\u63D2\u4EF6\u5907\u4EFD\u76EE\u5F55\u3002"
    );
    b.button("\u786E\u8BA4\u539F\u5730\u8F6C\u6362", async () => {
      const lines = area.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (!lines.length) throw Error("\u8BF7\u4FDD\u7559\u6B63\u6587");
      const code = safe(unit.value), date = String(info.\u5B66\u4E60\u65E5\u671F || day()).slice(0, 10);
      const db = await this.relations();
      let result = page(
        code,
        lines.map((s) => s + " ^lx-" + uid()).join("\n\n"),
        date
      );
      if (h) result = result.replace(/^# .+$/m, () => h[0].trim());
      if (front) {
        let header2 = field(front, "\u5355\u5143", code);
        if (!info.\u5B66\u4E60\u65E5\u671F) header2 = field(header2, "\u5B66\u4E60\u65E5\u671F", date);
        result = result.replace(/^---\n[\s\S]*?\n---/, () => header2);
      }
      result = summarize(f.basename, result, db);
      const check = () => {
        if (v.file !== f || f.path !== path || v.getMode?.() === "preview" !== preview || !preview && v.editor.getValue() !== raw)
          throw Error("\u9884\u89C8\u671F\u95F4\u539F\u7A3F\u6216\u89C6\u56FE\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u8F6C\u6362");
      };
      check();
      const dir = this.manifest.dir + "/backups", adapter = this.v().adapter;
      if (!await adapter.exists(dir)) await adapter.mkdir(dir);
      await adapter.write(dir + "/" + f.basename + "-" + uid() + ".txt", raw);
      check();
      if (preview) {
        await this.v().process(f, (current) => {
          check();
          if (current !== raw) throw Error("\u9884\u89C8\u671F\u95F4\u539F\u7A3F\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u8F6C\u6362");
          return result;
        });
      } else {
        const ed = v.editor;
        ed.replaceRange(result, ed.offsetToPos(0), ed.offsetToPos(raw.length));
        await v.save();
      }
      new import_obsidian5.Notice(`\u5DF2\u539F\u5730\u8F6C\u6362 ${lines.length} \u4E2A\u53E5\u5757`);
    });
    b.open();
  }
  importer() {
    const b = new Box(this.app, "\u5BFC\u5165\u53E4\u5E0C\u814A\u8BED\u8BFE\u6587");
    const unit = b.input("\u5355\u5143\u7F16\u53F7\uFF0C\u5982 ATH-1-01A"), title2 = b.input("\u9605\u8BFB\u7B14\u8BB0\u6587\u4EF6\u540D\uFF08\u9ED8\u8BA4\u4F7F\u7528\u5355\u5143\u7F16\u53F7\uFF09");
    const source = b.select("\u4ECE\u4ED3\u5E93\u4E2D\u7684 Markdown \u8BFB\u53D6", [
      "\u7C98\u8D34\u6587\u672C",
      ...this.v().getMarkdownFiles().map((f) => f.path)
    ]);
    const pick = b.contentEl.createEl("input", {
      attr: { type: "file", accept: ".md,.markdown,.txt" }
    });
    const area = b.input("\u539F\u6587 \xB7 \u5BFC\u5165\u751F\u6210\u65B0\u526F\u672C\uFF0C\u539F\u6587\u4EF6\u4E0D\u53D8", "", true);
    pick.onchange = () => {
      pick.files?.[0]?.text().then((s) => area.value = s).catch(problem);
    };
    source.onchange = () => {
      if (source.selectedIndex)
        this.v().read(this.file(source.value)).then((s) => area.value = s).catch(problem);
    };
    b.note(
      "\u5BFC\u5165\u7EAF\u6B63\u6587\u3002\u7C97\u5207\u540E\u6BCF\u884C\u4E00\u53E5\uFF0C\u53EF\u624B\u52A8\u5408\u5E76\u6216\u62C6\u5F00\uFF1B\u4E0D\u4F1A\u7ED9\u6574\u7BC7\u8BFE\u6587\u521B\u5EFA\u8BCD\u6761\u6216\u4F8B\u53E5\u3002"
    );
    let preview = "";
    pick.addEventListener("change", () => preview = "");
    source.addEventListener("change", () => preview = "");
    b.button(
      "\u7C97\u5207\u9884\u89C8",
      async () => {
        area.value = cut(area.value).join("\n");
        preview = area.value;
      },
      true
    );
    b.button("\u786E\u8BA4\u5BFC\u5165", async () => {
      const u = safe(unit.value), t = safe(title2.value || u);
      const lines = preview ? area.value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : cut(area.value);
      if (!lines.length) throw Error("\u8BF7\u5148\u653E\u5165\u8BFE\u6587");
      if (this.v().getMarkdownFiles().some((f2) => norm(f2.basename) === norm(t)))
        throw Error("\u540C\u540D\u8BFE\u6587\u5DF2\u5B58\u5728\uFF0C\u4E0D\u4F1A\u8986\u76D6");
      const body = lines.map((s) => s + " ^lx-" + uid()).join("\n\n");
      const f = await this.v().create(
        courses + t + ".md",
        summarize(t, page(u, body, day()), await this.relations())
      );
      await this.openFile(f);
      new import_obsidian5.Notice(
        `\u5DF2\u5BFC\u5165 ${lines.length} \u4E2A\u53E5\u5757\uFF0C${lines.flatMap(tokens).length} \u4E2A\u5E0C\u814A\u8BED\u8BCD\u6B21\u3002`
      );
    });
    b.open();
  }
  async template(kind, title2) {
    return (await this.v().read(this.file("90 Templates/" + kind + "\u6A21\u677F.md"))).replaceAll("{{title}}", title2).replaceAll("{{date}}", day());
  }
  context(v) {
    const f = v.file, ed = v.editor, raw = ed.getValue(), rows2 = sentences(raw);
    if (!f.path.startsWith(texts) || !rows2.length)
      throw Error("\u8BF7\u5728\u5DF2\u5BFC\u5165\u7684\u8BFE\u6587\u7F16\u8F91\u6A21\u5F0F\u4E2D\u4F7F\u7528");
    const a = ed.posToOffset(ed.getCursor("from")), z = ed.posToOffset(ed.getCursor("to")), row = rows2.find((r) => a >= r.offset && a <= r.offset + r.line.length);
    const check = () => {
      if (v.file !== f || ed.getValue() != raw)
        throw Error("\u8BFE\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
    };
    return {
      raw,
      ed,
      rows: rows2,
      row,
      f,
      a,
      z,
      check,
      addEvent: (event) => this.insertEvent(ed, event),
      unit: `[[${f.basename}]]`
    };
  }
  async scan(v) {
    const { rows: rows2 } = this.context(v), idx = await this.index();
    const count = rows2.reduce(
      (n, r) => n + tokens(r.line).filter((w) => idx.resolveWord(w, r.id)).length,
      0
    );
    new import_obsidian5.Notice(`\u5339\u914D\u5230 ${count} \u4E2A\u8BCD\u6B21\uFF0C\u672A\u5199\u5165\u6B63\u6587\u3002`);
  }
  async word(v, edit = false) {
    return this.wordAt(this.context(v), edit);
  }
  async wordAt({ row, f, a, z, check, unit, addEvent, raw }, edit = false) {
    if (!row) throw Error("\u8BF7\u5728\u53E5\u5185\u9009\u8BCD");
    const words = tokens(row.line);
    const ws = words.filter(
      (w2) => z > a ? w2.end > a - row.offset && w2.start < z - row.offset : w2.start <= a - row.offset && w2.end >= a - row.offset
    );
    if (ws.length !== 1) throw Error("\u8BF7\u53EA\u9009\u4E00\u4E2A\u8BCD\uFF0C\u6216\u628A\u5149\u6807\u653E\u5728\u8BCD\u5185");
    const w = ws[0], idx = await this.index(), hits = idx.matches(w, row.id), candidates = idx.candidates(w.form);
    const resolved = idx.resolveWord(w, row.id);
    const current = target(w.target) || resolved?.entry.name || "";
    const exact = [...new Set(hits.map((h) => h.entry.name))];
    const known = analyses(hits.map((h) => h.label));
    if (!edit && exact.length === 1 && current === exact[0] && known.length === 1) {
      new import_obsidian5.Notice(
        `${w.form} \u2192 ${current} \xB7 ${known[0]}\u3002\u5982\u9700\u66F4\u6539\uFF0C\u8BF7\u4F7F\u7528\u300C\u9009\u8BCD\uFF1A\u4FEE\u6B63\u5173\u8054\u6216\u8865\u5145\u5F62\u6001\u300D\u3002`
      );
      return;
    }
    const b = new Box(this.app, `${w.form} \xB7 \u7B2C ${w.ordinal} \u8BCD`);
    b.contentEl.addClass("mousa-word-card");
    const contextLine = b.note(strip(row.line.slice(0, w.start)));
    contextLine.createEl("mark", { text: w.form });
    contextLine.appendText(strip(row.line.slice(w.end)));
    contextLine.addClass("mousa-context");
    const search = b.input("\u68C0\u7D22\u8BCD\u6761");
    search.setAttribute("type", "search");
    search.placeholder = "\u8F93\u5165\u8BCD\u5178\u5F62\u3001\u5DF2\u5F55\u5165\u8BCD\u5F62\u6216\u62C9\u4E01\u8F6C\u5199";
    const names = [
      "\u65B0\u5EFA\u8BCD\u6761",
      .../* @__PURE__ */ new Set([
        ...exact,
        ...candidates,
        ...this.files(lex).map((f2) => f2.basename)
      ])
    ];
    const existing = b.select("\u5173\u8054\u8BCD\u6761", names);
    existing.addClass("mousa-entry-list");
    const keys = new Map(
      idx.entries.map((e) => [
        e.name,
        [e.name, ...e.forms.keys()].map(searchKey)
      ])
    );
    if (current) existing.value = current;
    if (!current && exact.length > 1) {
      existing.selectedIndex = -1;
    }
    const initialForm = w.form.normalize("NFD").replace(/\u0300/g, "\u0301").normalize("NFC");
    const lemma = b.input("\u8BCD\u5178\u5F62 lemma", initialForm), status = b.select("\u8BCD\u5178\u5F62\u786E\u8BA4\u72B6\u6001", [...states]), pos = b.select("\u8BCD\u6027", Object.keys(colors));
    const info = b.note("");
    const fields = cardFields(b.contentEl, w.form);
    const parentPanel = b.contentEl.createEl("fieldset");
    parentPanel.addClass("mousa-parents");
    const edgeFile = this.v().getAbstractFileByPath(relations);
    const edgeRaw = edgeFile instanceof import_obsidian5.TFile ? await this.v().read(edgeFile) : "";
    const nodes = this.files(features).map((f2) => ({
      name: f2.basename
    }));
    for (const file of this.files(paradigms)) {
      const system = meta(await this.v().cachedRead(file)).\u5F62\u6001\u7CFB\u7EDF;
      if (system) nodes.push({ name: file.basename, system });
    }
    let changedEdges = (name) => edgeRaw;
    const written = b.input("\u586B\u5165\u5F62\u5F0F \xB7 \u53EF\u4FEE\u6539\uFF0C\u539F\u6587\u4E0D\u53D8", initialForm);
    written.dataset.field = "\u586B\u5165\u5F62\u5F0F";
    const grid = b.contentEl.createEl("div");
    grid.addClass("mousa-grid");
    const analysis = b.select("\u6B64\u5904\u7684\u5F62\u6001 \xB7 \u4EC5\u672C\u6B21\u51FA\u73B0", []);
    let selectedCells = () => [];
    let priorSense = "", priorAnalysis = "", recognized = false, gridSource = "";
    const route = b.note("");
    route.addClass("mousa-route");
    const description = b.input("\u8865\u5145\u8BCD\u5F62 \xB7 \u4F7F\u7528\u8BF4\u660E\uFF08\u53EF\u9009\uFF09", "", true);
    description.placeholder = "\u8BB0\u5F55\u8FD9\u4E2A\u8BCD\u5F62\u5728\u4EC0\u4E48\u6761\u4EF6\u4E0B\u4F7F\u7528";
    description.addClass("mousa-usage");
    status.value = states[1];
    let dictionary = "";
    const drafts = /* @__PURE__ */ new Map();
    description.oninput = () => drafts.set(existing.value, description.value);
    let knownLabels = [];
    const updateDescription = () => {
      const head = existing.selectedIndex > 0 ? dictionary : lemma.value;
      const cells = selectedCells(), form = recognized && !cells.length ? w.form : norm(written.value);
      for (const cell2 of cells) cell2.textContent = form || "\u2026";
      const different = formKey(head) !== formKey(form);
      const visible = different && !cells.length && (!recognized || usage(original, w.form) !== void 0);
      show(description, visible);
      show(written, !!cells.length || !recognized);
      route.textContent = cells.length ? `${form} \u2192 ${cells.map((c) => c.title).join("\uFF1B")}` : visible ? `${form} \u2192 \u8865\u5145\u8BCD\u5F62` : recognized ? `${w.form} \xB7 \u5DF2\u5728\u8BCD\u6761\u4E2D\uFF0C\u6CBF\u7528\u73B0\u6709\u5F62\u5F0F` : `${form} \xB7 \u4E0E\u8BCD\u5178\u5F62\u76F8\u540C\uFF0C\u4E0D\u91CD\u590D\u5EFA\u8868`;
      const candidates2 = [
        .../* @__PURE__ */ new Set([...knownLabels, ...cells.map((c) => c.title)])
      ];
      const previous = analysis.value;
      analysis.empty();
      if (candidates2.length > 1) {
        analysis.createEl("option", { text: "\u6682\u4E0D\u786E\u5B9A", value: "" });
        for (const label of candidates2)
          analysis.createEl("option", { text: label, value: label });
        if (candidates2.includes(previous)) analysis.value = previous;
        else if (!previous && candidates2.includes(priorAnalysis) && !analysis.dataset.manual)
          analysis.value = priorAnalysis;
      }
      show(analysis, candidates2.length > 1);
    };
    analysis.onchange = () => {
      analysis.dataset.manual = "1";
    };
    written.oninput = updateDescription;
    lemma.oninput = () => {
      if (!lemma.value.trim()) status.value = states[0];
      updateDescription();
    };
    let original = "", seq = 0, ready = false;
    let mode = "new";
    const show = (control, visible) => {
      control.parentElement.hidden = !visible;
      control.disabled = !visible;
    };
    const change = async () => {
      const id = ++seq;
      ready = false;
      show(description, false);
      parentPanel.hidden = fields.panel.hidden = grid.hidden = route.hidden = true;
      if (existing.selectedIndex < 0) {
        for (const control of [lemma, status, pos, analysis, written])
          show(control, false);
        info.hidden = false;
        info.textContent = "\u8BF7\u9009\u62E9\uFF1A" + exact.join(" / ") + "\uFF0C\u6216\u65B0\u5EFA\u8BCD\u6761\u3002";
        save.disabled = true;
        return;
      }
      save.disabled = false;
      const old = existing.selectedIndex > 0;
      for (const field2 of [lemma, status, pos]) show(field2, !old);
      show(analysis, false);
      const data = old ? await this.v().read(this.file(lex + existing.value + ".md")) : await this.template(
        // 优先使用同名专用模板。没有模板的词性共用基础词条，后续新增模板无需改代码。
        this.v().getAbstractFileByPath(
          `90 Templates/${pos.value}\u6A21\u677F.md`
        ) instanceof import_obsidian5.TFile ? pos.value : "\u8BCD\u6761",
        "{{title}}"
      );
      if (seq !== id) return;
      original = data;
      dictionary = String(meta(data).lemma || "");
      description.value = drafts.get(existing.value) ?? usage(data, w.form) ?? "";
      const entry = old ? parseEntry(existing.value, data, meta(data)) : null;
      const related = hits.filter((h) => h.entry.name === existing.value);
      const labels = analyses(related.map((h) => h.label));
      mode = !old ? "new" : labels.length > 1 ? "choose" : (labels.length || related.some((h) => h.candidateOnly || h.host) || exact.length > 1 && related.length) && !edit ? "known" : "add";
      info.textContent = old ? [
        entry?.pos,
        hasNominalFields(entry?.pos || "") ? meta(data).\u6027 : "",
        mode === "known" ? labels[0] : ""
      ].filter(Boolean).join(" \xB7 ") : exact.length > 1 ? "\u8BE5\u5199\u6CD5\u5BF9\u5E94\u591A\u4E2A\u8BCD\u6761\uFF0C\u8BF7\u5148\u9009\u62E9\u5BF9\u5E94\u7684\u8BCD\u6761\u3002" : "";
      info.hidden = !info.textContent;
      analysis.empty();
      delete analysis.dataset.manual;
      const prior = entry?.occurrences.find(sameOccurrence(row.id, w));
      priorSense = prior?.sense || "";
      priorAnalysis = prior?.label || "";
      recognized = !!entry?.forms.has(formKey(w.form)) || related.some((h) => h.candidateOnly || h.host);
      fields.load(
        existing.value,
        entry?.pos || pos.value,
        data,
        meta(data),
        priorSense,
        w.target.match(/#\^sense-(\d+)$/)?.[1] || ""
      );
      changedEdges = parentPicker(
        parentPanel,
        edgeRaw,
        edgeRaw ? nodes : [],
        old ? existing.value : "",
        entry?.pos || pos.value
      );
      gridSource = gridDraft(data, entry?.pos || pos.value);
      knownLabels = labels;
      selectedCells = morphologyGrid(
        grid,
        gridSource,
        w.form,
        updateDescription
      );
      route.hidden = false;
      if (mode === "choose") {
        updateDescription();
        if (resolved?.entry.name === existing.value && labels.includes(resolved.label))
          analysis.value = resolved.label;
        show(analysis, true);
      }
      save.textContent = old ? "\u4FDD\u5B58\u8BCD\u6761\u4E0E\u672C\u6B21\u5173\u8054" : "\u521B\u5EFA\u8BCD\u6761";
      ready = true;
      updateDescription();
    };
    search.oninput = () => {
      const query = searchKey(search.value), prior = existing.value;
      existing.empty();
      for (const name of names)
        if (!query || name === names[0] || (keys.get(name) || [searchKey(name)]).some((k) => k.includes(query)))
          existing.createEl("option", { text: name, value: name });
      existing.size = query ? Math.min(6, Math.max(2, existing.options.length)) : 1;
      if (query) existing.selectedIndex = -1;
      else existing.value = prior || names[0];
      void change().catch(problem);
      if (query && existing.options.length === 1)
        info.textContent = "\u672A\u627E\u5230\u5339\u914D\u7684\u8BCD\u6761\uFF0C\u53EF\u4EE5\u65B0\u5EFA\u3002";
    };
    search.onkeydown = (e) => {
      if (!e.isComposing && e.key === "Enter" && existing.options.length === 2 && search.value.trim()) {
        e.preventDefault();
        existing.selectedIndex = 1;
        void change().catch(problem);
      }
    };
    existing.onchange = pos.onchange = () => change().catch(problem);
    const save = b.button("\u521B\u5EFA\u8BCD\u6761", async () => {
      await check();
      if (!ready) throw Error("\u6B63\u5728\u8BFB\u53D6\u6A21\u677F");
      const old = existing.selectedIndex > 0, l = norm(lemma.value), name = old ? existing.value : l || "\u5F85\u8865-" + norm(w.form) + "-" + uid().slice(0, 5);
      safe(name);
      const other = (await this.index()).entries.find(
        (e) => e.name !== name && e.occurrences.some(sameOccurrence(row.id, w))
      );
      if (other)
        throw Error(
          `\u6B64\u5904\u5DF2\u6307\u5B9A ${other.name}\uFF0C\u8BF7\u5148\u5728\u300C\u7BA1\u7406\u5173\u8054\u300D\u4E2D\u53D6\u6D88\u539F\u5173\u8054\u3002`
        );
      await check();
      if (!old && !l && hits.length)
        throw Error("\u8BE5\u8BCD\u5F62\u5DF2\u88AB\u6536\u5F55\u3002\u8BF7\u9009\u5DF2\u6709\u8BCD\u6761\uFF0C\u6216\u4E3A\u540C\u5F62\u8BCD\u586B\u5199\u4E0D\u540C\u7684\u8BCD\u5934\u3002");
      if (!old && l && !simple.test(l))
        throw Error("lemma \u8BF7\u586B\u4E00\u4E2A\u5E0C\u814A\u8BED\u5355\u8BCD\uFF0C\u6216\u7559\u7A7A");
      const cells = selectedCells(), form = recognized && !cells.length ? w.form : norm(written.value);
      const different = formKey(old ? dictionary : l) !== formKey(form);
      const source = `[[${f.basename}#^${row.id}]] \xB7 \u7B2C ${w.ordinal} \u8BCD`;
      let data = original;
      if (!written.disabled && (![...patterns(form)].length || /[,，、/／]/.test(form)))
        throw Error("\u8BF7\u586B\u5199\u4E00\u4E2A\u5E0C\u814A\u8BED\u8BCD\u5F62\uFF0C\u53EF\u4F7F\u7528\u53EF\u9009\u7EC4\u548C\u672B\u5C3E *");
      if (cells.length)
        data = record(
          gridSource,
          form,
          cells.map((c) => c.dataset.slot)
        );
      else if (different && (!recognized || usage(original, w.form) !== void 0)) {
        const value = recognized ? w.form : form;
        data = supplement(data, value, description.value);
        if (!recognized) data = sourceLine(data, "form", value, source);
      }
      const firstLemma = old && !different && !cells.length && hits.some(
        (h) => h.entry.name === name && h.label === "\u8BCD\u5934" && target(h.entry.firstUnit) === key(f.basename)
      ) && !lessonForms(raw, idx).has(lessonFormKey(name, w.form));
      const changedForm = cells.length ? data !== original : !old || !recognized || firstLemma;
      const updatedEdges = changedEdges(name);
      const store = new GraphStore(this.app);
      if (updatedEdges !== edgeRaw) await store.check(edgeRaw);
      const result = fields.apply(data, source, field);
      data = result.raw;
      const selected = !analysis.disabled ? analysis.value : cells[0]?.title || priorAnalysis;
      if (!old || selected || current !== name || !analysis.disabled || result.id !== priorSense)
        data = remember(data, row.id, w.ordinal, w.form, selected, result.id);
      if (old) {
        const file = this.file(lex + name + ".md");
        if (data !== original)
          await this.v().process(file, (s) => {
            if (s !== original) throw Error("\u8BCD\u6761\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
            return data;
          });
      } else {
        if (this.files(lex).some((e) => norm(e.basename) == norm(name)))
          throw Error("\u8BCD\u6761\u5DF2\u5B58\u5728\uFF0C\u8BF7\u9009\u62E9\u5173\u8054");
        data = data.replaceAll("{{title}}", name);
        for (const [k, val] of Object.entries({
          lemma: l,
          \u8BCD\u6027: pos.value,
          \u9996\u89C1\u5355\u5143: unit,
          \u9996\u89C1\u4F8B\u53E5: `[[${f.basename}#^${row.id}]]`,
          \u5B66\u4E60\u65E5\u671F: day()
        }))
          data = field(data, k, val);
        if (!l && status.value === states[1])
          throw Error("\u5DF2\u786E\u8BA4\u7684\u8BCD\u6761\u9700\u8981\u586B\u5199 lemma");
        data = field(data, "\u72B6\u6001", status.value);
        await this.v().create(lex + name + ".md", data);
      }
      await check();
      if (changedForm) {
        const events = (cells.length ? cells.map((c) => c.title) : [collectOnly]).map(
          (choice) => "<!-- lexis:form " + JSON.stringify([row.id, w.ordinal, w.form, choice]) + " -->"
        );
        await addEvent(events.join("\n"));
      }
      try {
        await store.update(edgeRaw, updatedEdges);
      } catch (e) {
        throw Error("\u8BCD\u6761\u5DF2\u4FDD\u5B58\uFF0C\u8BF7\u91CD\u65B0\u52FE\u9009\u7236\u8282\u70B9\uFF1A" + String(e));
      }
      new import_obsidian5.Notice("\u5DF2\u5173\u8054 " + name);
    });
    await change();
    b.open();
  }
  async extract(v) {
    return this.extractAt(this.context(v));
  }
  async extractAt({ row, f, a, z, raw, unit, check }) {
    const parts = excerpt(
      raw,
      a === z && row ? row.offset : a,
      a === z && row ? row.offset + row.line.length : z
    );
    if (!parts.length) throw Error("\u8BF7\u9009\u53D6\u6B63\u6587\u7247\u6BB5\uFF0C\u6216\u5C06\u5149\u6807\u653E\u5728\u76EE\u6807\u53E5\u5185");
    const b = new Box(this.app, "\u6458\u5F55\u4F8B\u53E5 \xB7 " + parts.length + " \u4E2A\u53E5\u5757"), name = b.input("\u4F8B\u53E5\u540D", f.basename + "-" + uid().slice(0, 6));
    b.note(parts.map((p) => p.text).join("\n"));
    b.button("\u4FDD\u5B58\u4F8B\u53E5", async () => {
      await check();
      const t = safe(name.value);
      let data = await this.template("\u4F8B\u53E5", t);
      data = field(data, "\u6765\u6E90\u5355\u5143", unit);
      const origins = parts.map(
        (p) => `- [[${f.basename}#^${p.id}|\u56DE\u5230\u539F\u53E5]] \xB7 \u5B57\u7B26 ${p.from + 1}\u2013${p.to}`
      ).join("\n");
      data = data.replace(
        "## \u539F\u53E5",
        "## \u539F\u6587\u4F4D\u7F6E\n\n" + origins + "\n\n## \u539F\u53E5\n\n" + parts.map((p) => p.text).join("\n\n")
      );
      await this.v().create(examples + t + ".md", data);
      new import_obsidian5.Notice("\u5DF2\u6458\u5F55 " + t + "\uFF0C\u53EF\u7EE7\u7EED\u9605\u8BFB\u3002");
    });
    b.open();
  }
  async status(v) {
    const f = v.file;
    if (!f?.path.startsWith(lex)) throw Error("\u8BF7\u5728\u8BCD\u6761\u4E2D\u6267\u884C");
    await v.save();
    const raw = await this.v().read(f), info = meta(raw);
    const b = new Box(this.app, "\u8BCD\u5178\u5F62\u786E\u8BA4\u72B6\u6001 \xB7 " + f.basename), choice = b.select("\u8BCD\u5178\u5F62\u786E\u8BA4\u72B6\u6001", [...states]);
    choice.value = info.\u72B6\u6001 === states[1] ? states[1] : states[0];
    b.button("\u4FDD\u5B58\u72B6\u6001", async () => {
      if (choice.value === states[1] && (!info.lemma || !simple.test(info.lemma)))
        throw Error("\u8BF7\u5148\u7528\u300C\u8865\u5168\u6216\u4FEE\u6B63 lemma\u300D\u586B\u5199\u5E0C\u814A\u8BED\u8BCD\u5934");
      await this.v().process(f, (text) => {
        if (text !== raw) throw Error("\u8BCD\u6761\u5DF2\u4FEE\u6539\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
        return field(text, "\u72B6\u6001", choice.value);
      });
    });
    b.open();
  }
  async lemma(v) {
    const f = v.file;
    if (!f.path.startsWith(lex)) throw Error("\u8BF7\u6253\u5F00\u9700\u8981\u8865\u6B63\u7684\u8BCD\u6761");
    await v.save();
    const raw = await this.v().read(f), old = f.basename, b = new Box(this.app, "\u8865\u6B63 lemma \xB7 " + old), inbox = b.input("\u65B0\u8BCD\u5934", meta(raw).lemma || ""), choice = b.select("\u8BCD\u5178\u5F62\u786E\u8BA4\u72B6\u6001", [...states]);
    choice.value = states[1];
    b.note("\u4FDD\u7559\u539F\u6587\u663E\u793A\u3001\u5B66\u4E60\u65E5\u671F\u548C\u6765\u6E90\u3002\u91CD\u540D\u65F6\u505C\u6B62\uFF0C\u4E0D\u5408\u5E76\u8986\u76D6\u3002");
    b.button("\u786E\u8BA4\u8865\u6B63", async () => {
      const name = safe(inbox.value);
      if (!simple.test(name)) throw Error("\u8BF7\u586B\u4E00\u4E2A\u5E0C\u814A\u8BED\u8BCD\u5934");
      const dest = lex + name + ".md";
      if (f.path !== dest && this.v().getAbstractFileByPath(dest))
        throw Error("\u5DF2\u6709\u540C\u540D\u8BCD\u6761\uFF0C\u8BF7\u5148\u6838\u5BF9");
      if (await this.v().read(f) !== raw) throw Error("\u8BCD\u6761\u5DF2\u53D1\u751F\u53D8\u5316");
      if (this.v().getMarkdownFiles().some(
        (other) => other !== f && [norm(old), norm(name)].includes(norm(other.basename))
      ))
        throw Error("\u5B58\u5728\u540C\u540D\u6587\u4EF6\uFF0C\u5148\u6D88\u9664\u6B67\u4E49\u518D\u8865\u6B63\u3002");
      const prev = f.path;
      if (dest !== prev) await this.app.fileManager.renameFile(f, dest);
      await this.v().process(f, (s) => {
        const prior = String(meta(s).lemma || "");
        const seen = records(s, "mousa:word").find(
          (r) => prior && formKey(r.form) === formKey(prior)
        );
        let updated = supplement(
          field(field(s, "lemma", name), "\u72B6\u6001", choice.value),
          name,
          null
        );
        if (seen && !parseEntry(name, updated, meta(updated))?.forms.has(
          formKey(seen.form)
        )) {
          updated = supplement(updated, seen.form, "");
          const first = String(meta(s).\u9996\u89C1\u4F8B\u53E5 || "");
          if (first.endsWith(`#^${seen.id}]]`))
            updated = sourceLine(
              updated,
              "form",
              seen.form,
              `${first} \xB7 \u7B2C ${seen.ordinal} \u8BCD`
            );
        }
        return updated.replace("# " + old + "\n", "# " + name + "\n");
      });
      if (dest !== prev)
        for (const note of this.v().getMarkdownFiles().filter((n) => !n.path.startsWith("90 Templates/"))) {
          const patch = (s) => s.replace(
            /```[^]*?```|`[^`\n]*`|\[\[([^\]#|\n]+)(?=[#|\]])/g,
            (whole, k) => k === old ? "[[" + name : k === prev.slice(0, -3) ? "[[" + dest.slice(0, -3) : whole
          );
          const src = await this.v().read(note);
          if (patch(src) !== src) await this.v().process(note, patch);
        }
      new import_obsidian5.Notice("\u5DF2\u66F4\u65B0\u8BCD\u5934\uFF0C\u539F\u6587\u663E\u793A\u5F62\u5F0F\u4FDD\u7559\u3002");
    });
    b.open();
  }
  async table(v) {
    if (!v.file?.path.startsWith(lex) || meta(v.editor.getValue()).\u8BCD\u6027 != "\u52A8\u8BCD")
      throw Error("\u8BF7\u5148\u6253\u5F00\u52A8\u8BCD\u8BCD\u6761");
    const b = new Box(this.app, "\u8FFD\u52A0\u53D8\u4F4D\u7A7A\u8868"), tense = b.select("\u65F6\u6001", [
      "\u73B0\u5728",
      "\u672A\u5B8C\u6210\u8FC7\u53BB",
      "\u5C06\u6765",
      "\u4E0D\u5B9A\u8FC7\u53BB",
      "\u5B8C\u6210",
      "\u8FC7\u53BB\u5B8C\u6210",
      "\u5C06\u6765\u5B8C\u6210"
    ]), voice = b.select("\u8BED\u6001", ["\u4E3B\u52A8", "\u4E2D\u52A8", "\u88AB\u52A8", "\u4E2D\uFF0F\u88AB\u52A8"]), mood = b.select("\u8BED\u6C14", ["\u76F4\u9648\u5F0F", "\u865A\u62DF\u5F0F", "\u7948\u613F\u5F0F", "\u547D\u4EE4\u5F0F"]);
    b.button("\u63D2\u5165", async () => {
      if (["\u672A\u5B8C\u6210\u8FC7\u53BB", "\u8FC7\u53BB\u5B8C\u6210"].includes(tense.value) && mood.selectedIndex !== 0 || tense.value.startsWith("\u5C06\u6765") && [1, 3].includes(mood.selectedIndex))
        throw Error("\u8BF7\u6838\u5BF9\u65F6\u6001\u4E0E\u8BED\u6C14\u7684\u7EC4\u5408");
      const title2 = [tense.value, voice.value, mood.value].join(" \xB7 "), s = v.editor.getValue();
      if (s.includes("### " + title2)) throw Error("\u5DF2\u6709\u8FD9\u5F20\u8868");
      v.editor.setValue(
        append(s, verbTable(title2, mood.selectedIndex === 3).trim())
      );
    });
    b.open();
  }
  async evidence(v) {
    const file = v.file;
    if (!file.path.startsWith(grammar))
      throw Error("\u8BF7\u5728 04 Grammar \u7684\u77E5\u8BC6\u70B9\u7B14\u8BB0\u4E2D\u6267\u884C");
    const b = new Box(this.app, "\u5173\u8054\u4F8B\u53E5 \xB7 " + file.basename), raw = v.editor.getValue();
    const section = /<!-- lexis:evidence -->[\s\S]*?<!-- \/lexis:evidence -->/, prev = raw.match(section)?.[0] || "";
    const choices = this.files(examples).map((f) => {
      const label = b.contentEl.createEl("label");
      const c = label.createEl("input", { attr: { type: "checkbox" } });
      c.checked = prev.includes("[[" + f.basename + "]]");
      label.appendText(f.basename);
      return { c, f };
    });
    if (!choices.length) b.note("\u8FD8\u6CA1\u6709\u4FDD\u5B58\u4F8B\u53E5\u3002\u53EF\u5148\u56DE\u5230\u8BFE\u6587\u6458\u5F55\u3002");
    b.button("\u4FDD\u5B58\u9009\u62E9", async () => {
      if (v.editor.getValue() !== raw) throw Error("\u7B14\u8BB0\u5DF2\u6539\u53D8");
      const refs = choices.filter((x) => x.c.checked).map((x) => "- [[" + x.f.basename + "]]");
      const block = refs.length ? "<!-- lexis:evidence -->\n\n### \u5173\u8054\u4F8B\u53E5\n\n" + refs.join("\n") + "\n\n<!-- /lexis:evidence -->" : "";
      v.editor.setValue(
        prev ? raw.replace(section, () => block) : block ? append(raw, block) : raw
      );
    });
    b.open();
  }
  async review(v) {
    const { rows: rows2, f, ed, check } = this.context(v), idx = await this.index(), b = new Box(this.app, "\u56DE\u987E \xB7 " + f.basename);
    const all = rows2.flatMap(
      (r) => tokens(r.line).map((w) => ({
        w: {
          ...w,
          target: w.target || idx.resolveWord(w, r.id)?.entry.name || ""
        },
        r
      }))
    ), unknown = all.filter((x) => !x.w.target);
    b.note(
      `${rows2.length} \u4E2A\u53E5\u5757 \xB7 ${all.length} \u8BCD\u6B21 \xB7 ${unknown.length} \u672A\u8FDE\u63A5\uFF08\u542B\u9700\u6D88\u6B67\uFF09`
    );
    const jump = (file) => b.button(file.basename, () => this.openFile(file));
    b.note("\u672C\u7BC7\u521B\u5EFA\u7684\u8BCD\u6761\uFF08\u542B\u5F85\u8865\uFF09");
    for (const file of this.files(lex)) {
      const data = meta(await this.v().cachedRead(file));
      if (target(data.\u9996\u89C1\u4F8B\u53E5) === key(f.basename)) jump(file);
    }
    b.note("\u5DF2\u6458\u5F55\u7684\u4F8B\u53E5");
    const origins = (await this.relations()).origins.get(key(f.basename)) || [];
    const linked = new Set(origins.map(({ doc }) => doc.name));
    for (const file of this.files(examples))
      if (linked.has(file.basename)) jump(file);
    b.note("\u5DF2\u8FDE\u63A5\u8BCD\u6761");
    for (const target2 of new Set(
      all.map((x) => x.w.target.split("#")[0]).filter(Boolean)
    )) {
      const entry = this.files(lex).find((x) => x.basename === target2);
      if (entry) jump(entry);
    }
    b.note("\u672A\u8FDE\u63A5\u8BCD\u6B21 \xB7 \u70B9\u51FB\u5B9A\u4F4D\u5E76\u5904\u7406");
    for (const { w, r } of unknown) {
      const hits = idx.matches(w, r.id);
      b.button(
        `${rows2.indexOf(r) + 1}.${w.ordinal} ${w.form} \xB7 ${hits.length > 1 ? "\u6D88\u6B67" : hits.length ? "\u5F85\u5339\u914D" : idx.candidates(w.form).length ? "\u6709\u5019\u9009" : "\u672A\u8BC6\u522B"}`,
        async () => {
          check();
          ed.setSelection(
            ed.offsetToPos(r.offset + w.start),
            ed.offsetToPos(r.offset + w.end)
          );
          ed.scrollIntoView(
            { from: ed.getCursor("from"), to: ed.getCursor("to") },
            true
          );
          await this.word(v);
        }
      );
    }
    b.open();
  }
};
