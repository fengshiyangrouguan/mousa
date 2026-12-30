import { formKey } from "./morphology/normalization";
import { showDual } from "./form-table";

// 义项的身份只由稳定块号决定，不能依赖译文、排序或当前下拉框序号。
export function senses(raw: string) {
  const section =
    /^## 释义[ \t]*\r?\n([\s\S]*?)(?=^##? |^<!-- (?:mousa:|lex-index:)|$(?![\s\S]))/m.exec(
      raw,
    );
  if (!section) return [];
  return [
    ...section[0].matchAll(
      /^\*\*(\d+)\*\*[ \t　]*释义[：:]([^\r\n]*)\r?\n英文释义[：:]([^\r\n]*?)\s*\^sense-(\d+)[ \t]*$/gm,
    ),
  ].map((m) => ({
    id: m[4],
    zh: m[2].trim(),
    en: m[3].trim(),
    from: section.index + m.index!,
    length: m[0].length,
  }));
}
export function sourceLine(raw: string, key: string, source: string) {
  // 首见是首次主动记录的来源。后续编辑说明、重复遇到同词形均不覆盖它。
  if (raw.split(/\r?\n/).some((line) => line.startsWith(`- ${key} · [[`)))
    return raw;
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const line = `- ${key} · ${source}`;
  const section = /^## 首见记录[ \t]*\r?\n/m.exec(raw);
  if (section) {
    const at = section.index + section[0].length;
    return raw.slice(0, at) + line + nl + raw.slice(at);
  }
  return insertSection(raw, `## 首见记录${nl}${line}`);
}
function insertSection(raw: string, block: string) {
  const at = raw.search(/^<!-- (?:lex-index:start|mousa:word|lexis:paradigm)/m);
  const p = at < 0 ? raw.length : at;
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  return raw.slice(0, p).trimEnd() + nl + nl + block + nl + nl + raw.slice(p);
}
export function saveSense(
  raw: string,
  selected: string,
  zh: string,
  en: string,
  source: string,
) {
  zh = zh.trim();
  en = en.trim();
  if (!selected) return { raw, id: "" };
  const list = senses(raw),
    newSense = selected === "new";
  const old = newSense
    ? list.find((s) => !s.zh && !s.en)
    : list.find((s) => s.id === selected);
  if (!newSense && !old) throw Error("义项位置已变化，请重新打开");
  if (!zh && !en) {
    if (old?.zh || old?.en) throw Error("请保留至少一条释义，或选择不绑定");
    return { raw, id: "" };
  }
  if (old && old.zh === zh && old.en === en) return { raw, id: old.id };
  if (list.some((s) => s !== old && s.zh === zh && s.en === en))
    throw Error("已有相同释义，请直接选择对应义项");
  const next =
    Math.max(
      0,
      ...[...raw.matchAll(/\^sense-(\d+)/g)].map((m) => Number(m[1])),
    ) + 1;
  const id = old?.id || String(next).padStart(2, "0");
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const block = `**${id}**　释义：${zh}  ${nl}英文释义：${en} ^sense-${id}`;
  if (old)
    raw = raw.slice(0, old.from) + block + raw.slice(old.from + old.length);
  else if (list.length) {
    const last = list[list.length - 1],
      at = last.from + last.length;
    raw = raw.slice(0, at) + nl + nl + block + raw.slice(at);
  } else if (/^## 释义[ \t]*$/m.test(raw))
    raw = raw.replace(/^## 释义[ \t]*$/m, (h) => h + nl + nl + block);
  else raw = insertSection(raw, "## 释义" + nl + nl + block);
  if (!old || (!old.zh && !old.en))
    raw = sourceLine(raw, `义项 [[#^sense-${id}|${id}]]`, source);
  return { raw, id };
}

// 特征是词形级的手工注解，不参与严格匹配，也不替代词形表中的 * 和可选组。
function featureRow(raw: string, form: string) {
  return [...raw.matchAll(/^- 词形特征 · ([^·\r\n]+) · ([^\r\n]+)$/gm)].find(
    (m) => formKey(m[1]) === formKey(form),
  );
}
export function feature(raw: string, form: string) {
  return featureRow(raw, form)?.[2] || "";
}
export function setFeature(raw: string, form: string, text: string) {
  const old = featureRow(raw, form),
    line = text ? `- 词形特征 · ${form} · ${text}` : "";
  if (old)
    return (
      raw.slice(0, old.index) + line + raw.slice(old.index! + old[0].length)
    );
  return line ? insertSection(raw, line) : raw;
}

// 某些旧词条只有基本模板。缺表时先在内存预览空格位，只有用户点选才真正加入笔记。
// 绝不为范式生成词形，也不在已经有变格表的词条里追加第二张表。
export function gridDraft(raw: string, kind: string) {
  if (
    !["名词", "形容词", "代词", "冠词", "数词"].includes(kind) ||
    /^\|\s*格\s*\|/m.test(raw)
  )
    return raw;
  const genders = kind === "名词" ? [""] : ["阳性 · ", "中性 · ", "阴性 · "];
  const cases = ["主格 Nom.", "属格 Gen.", "与格 Dat.", "宾格 Acc."];
  if (["名词", "形容词"].includes(kind)) cases.push("呼格 Voc.");
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  return insertSection(
    raw,
    [
      "## 变格",
      "",
      "| 格 | 单数 | 双数 | 复数 |",
      "|---|---|---|---|",
      ...genders.flatMap((g) => cases.map((c) => `| ${g}${c} |  |  |  |`)),
    ].join(nl),
  );
}

// 从词条的真实表格生成可点击格位。坐标只在当前快照有效，保存前仍需核对文件。
export function morphologyGrid(
  root: HTMLElement,
  raw: string,
  form: string,
  changed: () => void,
) {
  root.empty();
  root.hidden = true;
  let selected: HTMLButtonElement | undefined,
    title = "",
    body: HTMLElement | undefined,
    cols: string[] = [];
  const dual = showDual(root.ownerDocument);
  raw.split(/\r?\n/).forEach((line, i) => {
    if (line.startsWith("#")) title = line.replace(/^#+ /, "").trim();
    if (!line.startsWith("|")) {
      body = undefined;
      return;
    }
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((x) => x.trim());
    if (!body) {
      if (!["格", "人称", "系统"].includes(cells[0])) return;
      root.hidden = false;
      cols = cells;
      const group = root.createEl("details");
      group.open =
        cells[0] !== "系统" &&
        root.childElementCount <= 2 &&
        !raw.includes("阳性 · 主格");
      group.createEl("summary", {
        text: (title || cells[0]) + " · 点击格位，再点取消",
      });
      const table = group.createEl("table");
      body = table.createEl("tbody");
      const tr = table.createEl("thead").createEl("tr");
      table.prepend(tr.parentElement!);
      cells.forEach((c) => {
        if (dual || c !== "双数") tr.createEl("th", { text: c });
      });
      return;
    }
    if (!cells[0] || /^[-:]+$/.test(cells[0]) || cells.length !== cols.length)
      return;
    const row = body.createEl("tr");
    row.createEl("th", { text: cells[0] });
    cells.slice(1).forEach((val, n) => {
      const j = n + 1;
      if (!dual && cols[j] === "双数") return;
      const cell = row.createEl("td");
      if (val) {
        cell.textContent = val;
        if (formKey(val) === formKey(form)) cell.addClass("mousa-current-cell");
        return;
      }
      const label = [title, cells[0], cols[j]].filter(Boolean).join(" · ");
      const button = cell.createEl("button", { text: "＋" });
      button.type = "button";
      button.title = label;
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-pressed", "false");
      button.dataset.slot = `${i}:${j + 1}`;
      button.onclick = () => {
        const prior = selected;
        if (prior) {
          prior.setAttribute("aria-pressed", "false");
          prior.textContent = "＋";
        }
        selected = prior === button ? undefined : button;
        if (selected) {
          button.setAttribute("aria-pressed", "true");
          button.textContent = form;
        }
        changed();
      };
    });
  });
  return () => selected;
}

// 同一张卡片既能新建词条，也能给已有词条增补义项。控件用词性声明驱动，
// 切换词性时不向新模板写入上一类词的隐藏字段。
export function cardFields(root: HTMLElement, form: string) {
  const panel = root.createEl("div");
  panel.addClass("mousa-fields");
  function select(label: string) {
    const el = panel.createEl("label", { text: label }).createEl("select");
    el.dataset.field = label;
    return el;
  }
  function input(label: string) {
    const el = panel.createEl("label", { text: label }).createEl("input");
    el.dataset.field = label;
    return el;
  }
  function fill(el: HTMLSelectElement, items: string[], value: string) {
    el.empty();
    for (const item of new Set([...items, value])) {
      const opt = el.createEl("option", { text: item || "—" });
      opt.value = item;
    }
    el.value = value;
    el.dataset.initial = value;
  }
  const gender = select("性"),
    decl = select("变格法"),
    trait = select("本词形特征"),
    sense = select("此处义项"),
    zh = input("释义"),
    en = input("英文释义");
  const tip = panel.createEl("small");
  const draft = new Map<string, [string, string]>();
  let key = "",
    prior = "",
    list: ReturnType<typeof senses> = [],
    locked = false;
  function remember() {
    if (key && prior) draft.set(key + "\n" + prior, [zh.value, en.value]);
  }
  function switchSense() {
    remember();
    prior = sense.value;
    const item = list.find((s) => s.id === prior);
    [zh.value, en.value] = draft.get(key + "\n" + prior) ?? [
      item?.zh || "",
      item?.en || "",
    ];
    zh.parentElement!.hidden = en.parentElement!.hidden = !prior;
    tip.textContent = !prior
      ? "不指定义项时，悬浮卡片展示全部释义。"
      : item
        ? "修改译文将更新整个词条；此处选择只影响这一次出现。"
        : "填写后自动绑定当前词次，并保存新义项的首见原句。";
  }
  sense.onchange = switchSense;
  function load(
    name: string,
    kind: string,
    raw: string,
    meta: Record<string, unknown>,
    bound: string,
    explicit: string,
  ) {
    remember();
    key = name;
    prior = "";
    panel.hidden = false;
    const nominal = ["名词", "形容词", "代词", "数词"].includes(kind);
    gender.parentElement!.hidden = !nominal;
    decl.parentElement!.hidden = !nominal;
    fill(gender, ["", "阳性", "中性", "阴性", "通性"], String(meta.性 || ""));
    fill(
      decl,
      ["", "第一变格法", "第二变格法", "第三变格法", "不变格"],
      String(meta.变格法 || ""),
    );
    const options = [""];
    if (["动词", "名词", "形容词"].includes(kind))
      options.push("缩约", "非缩约");
    if (["小品词", "连词", "副词", "介词", "未分类"].includes(kind))
      options.push("后置词");
    options.push("前附词", "后附词");
    fill(trait, options, feature(raw, form));
    list = senses(raw);
    sense.empty();
    const option = (text: string, value: string) => {
      const o = sense.createEl("option", { text });
      o.value = value;
    };
    option("不指定", "");
    for (const s of list)
      if (s.zh || s.en) option(`${s.id} · ${s.zh || s.en}`, s.id);
    option("＋ 新增义项", "new");
    locked = !!explicit;
    const initial = explicit || bound;
    if (initial && ![...sense.options].some((o) => o.value === initial))
      option(initial + " · 未填写", initial);
    sense.value = initial || (list.some((s) => s.zh || s.en) ? "" : "new");
    sense.disabled = locked;
    switchSense();
  }
  function apply(
    raw: string,
    source: string,
    field: (s: string, k: string, v: string) => string,
  ) {
    for (const [k, el] of [
      ["性", gender],
      ["变格法", decl],
    ] as const) {
      if (!el.parentElement!.hidden && el.dataset.initial !== el.value)
        raw = field(raw, k, el.value);
    }
    if (trait.value !== feature(raw, form))
      raw = setFeature(raw, form, trait.value);
    if (locked && !list.some((s) => s.id === sense.value))
      return { raw, id: "" };
    const result = saveSense(raw, sense.value, zh.value, en.value, source);
    return { raw: result.raw, id: locked ? "" : result.id };
  }
  return { panel, load, apply };
}
