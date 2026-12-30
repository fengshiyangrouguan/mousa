import {
  App,
  Plugin,
  Modal,
  Notice,
  TFile,
  MarkdownView,
  Editor,
  parseYaml,
  normalizePath,
} from "obsidian";
import {
  Index,
  parseEntry,
  cut,
  tokens,
  sentences,
  excerpt,
  simple,
  norm,
  strip,
  Entry,
} from "./core";
const lex = "02 Lexicon/",
  texts = "07 Corpus/Texts/",
  examples = "07 Corpus/Sentences/",
  courses = "01 Courses/Athenaze/",
  grammar = "04 Grammar/";
const day = () => {
  const t = new Date();
  return new Date(t.valueOf() - t.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const uid = () => crypto.randomUUID().slice(0, 12);
const meta = (raw: string) =>
  parseYaml(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "") || {};
const safe = (s: string) => {
  s = norm(s);
  if (!s || /[\\/:*?"<>|#^[\]\r\n]/.test(s) || s.endsWith("."))
    throw Error("请使用不含路径、换行和特殊符号的名称");
  return s;
};
const q = JSON.stringify;
function field(raw: string, key: string, value: string) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw Error("笔记缺少 YAML 属性");
  const row = key + ": " + (value ? q(value) : ""),
    re = new RegExp("^" + key + ":.*$", "m");
  return (
    (re.test(m[0])
      ? m[0].replace(re, () => row)
      : m[0].replace(/\n---$/, "\n" + row + "\n---")) + raw.slice(m[0].length)
  );
}
// 只使用 Obsidian 自带对话框；不启动后台服务，不接触其他仓库。
class Box extends Modal {
  busy = false;
  constructor(app: App, title: string) {
    super(app);
    this.setTitle(title);
    this.contentEl.addClass("lexis-box");
  }
  note(text: string) {
    return this.contentEl.createEl("p", { text });
  }
  input(label: string, value = "", multi = false) {
    const l = this.contentEl.createEl("label", { text: label });
    const e = multi ? l.createEl("textarea") : l.createEl("input");
    e.value = value;
    return e;
  }
  select(label: string, items: string[]) {
    const s = this.contentEl
      .createEl("label", { text: label })
      .createEl("select");
    for (const text of items) s.createEl("option", { text, value: text });
    return s;
  }
  button(label: string, fn: () => Promise<any>, stay = false) {
    const b = this.contentEl.createEl("button", {
      text: label,
      cls: stay ? "" : "mod-cta",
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
}
function problem(e: unknown) {
  new Notice("Lexis · " + (e instanceof Error ? e.message : String(e)), 8000);
}
function rawAnnotation(
  raw: string,
  origin: string,
  label: string,
  surface: string,
) {
  const prefix = "- " + origin;
  const items = raw.split("\n");
  const pos = items.findIndex((x) => x.startsWith(prefix));
  const line = prefix + surface + " · " + label;
  if (pos >= 0) {
    if (label) items[pos] = line;
    else items.splice(pos, 1);
    return items.join("\n");
  }
  if (!label) return raw;
  const header = "## 词形消歧";
  return raw.includes(header)
    ? raw.replace(header, header + "\n" + line)
    : raw.trimEnd() + "\n\n" + header + "\n" + line + "\n";
}
function verbTable(title: string, imperative = false) {
  return (
    `\n\n### ${title}\n\n| 人称 | 单数 | 复数 |\n|---|---|---|\n` +
    ["第一", "第二", "第三"]
      .slice(imperative ? 1 : 0)
      .map((v) => `| ${v}人称 |  |  |`)
      .join("\n") +
    "\n"
  );
}
// 仅写入选定词形格位；已填的另一种形式不得静默覆盖。未确定具体分析时可先单独收录。
function record(raw: string, form: string, slot: string) {
  if (slot == "仅本次关联") return raw;
  if (slot == "已确认词形（暂不分析）") {
    const header = "## 补充词形\n\n| 词形 | 分析 |\n|---|---|";
    const line = `| ${form} | 已确认 |`;
    if (raw.includes(line)) return raw;
    if (raw.includes(header)) return raw.replace(header, header + "\n" + line);
    return append(raw, header + "\n" + line);
  }
  const [i, j] = slot.split(":").map(Number),
    lines = raw.split("\n"),
    cells = lines[i].split("|");
  if (cells[j].trim() && norm(cells[j]) != norm(form))
    throw Error("该格已有其他内容，请手动核对。");
  cells[j] = " " + form + " ";
  lines[i] = cells.join("|");
  return lines.join("\n");
}
function slots(raw: string) {
  const map = new Map([
    ["仅本次关联", "仅本次关联"],
    ["已确认词形（暂不分析）", "已确认词形（暂不分析）"],
  ]);
  let title = "",
    head: string[] = [];
  raw.split("\n").forEach((line, i) => {
    if (line.startsWith("#")) title = line.replace(/^#+ /, "");
    if (!line.startsWith("|")) {
      head = [];
      return;
    }
    const c = line.split("|").map((x) => x.trim());
    if (!head.length) {
      head = c;
      return;
    }
    if (
      !["人称", "格", "系统"].includes(head[1]) ||
      !c[1] ||
      /^[-:]+$/.test(c[1])
    )
      return;
    for (let j = 2; j < c.length - 1; j++)
      if (!c[j]) map.set(`${title} · ${c[1]} · ${head[j]}`, `${i}:${j}`);
  });
  return map;
}
function append(raw: string, s: string) {
  const i = raw.indexOf("<!-- lex-index:start -->");
  return i < 0
    ? raw.trimEnd() + "\n\n" + s + "\n"
    : raw.slice(0, i).trimEnd() + "\n\n" + s + "\n\n" + raw.slice(i);
}
export default class Lexis extends Plugin {
  v() {
    return this.app.vault;
  }
  file(path: string) {
    const f = this.v().getAbstractFileByPath(normalizePath(path));
    if (!(f instanceof TFile)) throw Error("未找到 " + path);
    return f;
  }
  files(prefix: string) {
    return this.v()
      .getMarkdownFiles()
      .filter((f) => f.path.startsWith(prefix));
  }
  async index() {
    const entries: Entry[] = [];
    for (const f of this.files(lex)) {
      const raw = await this.v().cachedRead(f),
        e = parseEntry(f.basename, raw, meta(raw));
      if (e) entries.push(e);
    }
    return new Index(entries);
  }
  async openFile(f: TFile) {
    await this.app.workspace.getLeaf("tab").openFile(f);
  }
  async onload() {
    const action = (
      id: string,
      name: string,
      fn: (v: MarkdownView) => Promise<any>,
    ) =>
      this.addCommand({
        id,
        name,
        editorCallback: (_, view) => {
          if (view instanceof MarkdownView) fn(view).catch(problem);
        },
      });
    this.addCommand({
      id: "import",
      name: "导入课文（粘贴 / Markdown）",
      callback: () => this.importer(),
    });
    this.addRibbonIcon("book-open", "Lexis · 导入课文", () => this.importer());
    action("word", "选词：新建、占位或关联已有词条", (v) => this.word(v));
    action("sentence", "摘录例句：选区或当前整句", (v) => this.extract(v));
    action("scan", "重新匹配已填词形", (v) => this.scan(v));
    action("review", "回顾本篇课文", (v) => this.review(v));
    action("lemma", "补全或修正 lemma", (v) => this.lemma(v));
    action("table", "追加动词变位空表", (v) => this.table(v));
    action("evidence", "为知识点选择例句（可多选）", (v) => this.evidence(v));
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, ed, v) => {
        if (!(v instanceof MarkdownView) || !v.file?.path.startsWith(texts))
          return;
        for (const [title, fn] of [
          ["选词与关联", this.word],
          ["摘录选区或整句", this.extract],
          ["课文回顾", this.review],
        ] as const)
          menu.addItem((i) =>
            i.setTitle("Lexis · " + title).onClick(() => {
              fn.call(this, v).catch(problem);
            }),
          );
      }),
    );
  }
  importer() {
    const b = new Box(this.app, "导入古希腊语课文");
    const unit = b.input("单元名（已有单元请用相同文件名）"),
      title = b.input("课文名（默认：单元名-Text）");
    const source = b.select("从仓库中的 Markdown 读取", [
      "粘贴文本",
      ...this.v()
        .getMarkdownFiles()
        .map((f) => f.path),
    ]);
    const pick = b.contentEl.createEl("input", {
      attr: { type: "file", accept: ".md,.markdown,.txt" },
    });
    const area = b.input("原文 · 导入生成新副本，原文件不变", "", true);
    pick.onchange = () => {
      pick.files?.[0]
        ?.text()
        .then((s) => (area.value = s))
        .catch(problem);
    };
    source.onchange = () => {
      if (source.selectedIndex)
        this.v()
          .read(this.file(source.value))
          .then((s) => (area.value = s))
          .catch(problem);
    };
    b.note(
      "导入纯正文。粗切后每行一句，可手动合并或拆开；不会给整篇课文创建词条或例句。",
    );
    let preview = "";
    pick.addEventListener("change", () => (preview = ""));
    source.addEventListener("change", () => (preview = ""));
    b.button(
      "粗切预览",
      async () => {
        area.value = cut(area.value).join("\n");
        preview = area.value;
      },
      true,
    );
    b.button("确认导入", async () => {
      const u = safe(unit.value),
        t = safe(title.value || u + "-Text");
      const lines = preview
        ? area.value
            .split(/\r?\n/)
            .map((x) => x.trim())
            .filter(Boolean)
        : cut(area.value);
      if (!lines.length) throw Error("请先放入课文");
      if (this.v().getAbstractFileByPath(texts + t + ".md"))
        throw Error("同名课文已存在，不会覆盖");
      const idx = await this.index();
      const body = lines.map((s) => idx.link(s) + " ^lx-" + uid()).join("\n\n");
      if (u === t) throw Error("课文和单元请用不同名称");
      if (!this.v().getAbstractFileByPath(courses + u + ".md"))
        await this.v().create(
          courses + u + ".md",
          await this.template("单元", u),
        );
      const f = await this.v().create(
        texts + t + ".md",
        `---\n来源单元: ${q("[[" + u + "]]")}\n学习日期: ${day()}\n---\n\n# ${t}\n\n${body}\n`,
      );
      await this.openFile(f);
      new Notice(
        `已导入 ${lines.length} 个句块，${lines.flatMap(tokens).length} 个希腊语词次。`,
      );
    });
    b.open();
  }
  async template(kind: string, title: string) {
    return (await this.v().read(this.file("90 Templates/" + kind + "模板.md")))
      .replaceAll("{{title}}", title)
      .replaceAll("{{date}}", day());
  }
  context(v: MarkdownView) {
    const f = v.file!,
      ed = v.editor,
      raw = ed.getValue(),
      rows = sentences(raw);
    if (!f.path.startsWith(texts) || !rows.length)
      throw Error("请在已导入的课文编辑模式中使用");
    const a = ed.posToOffset(ed.getCursor("from")),
      z = ed.posToOffset(ed.getCursor("to")),
      row = rows.find(
        (r) => a >= r.offset && a <= r.offset + r.line.length + 16,
      );
    const check = () => {
      if (v.file !== f || ed.getValue() != raw)
        throw Error("课文已改变，请重新选择");
    };
    return {
      raw,
      ed,
      rows,
      row,
      f,
      a,
      z,
      check,
      unit: meta(raw).来源单元 || "",
    };
  }
  async scan(v: MarkdownView) {
    const { ed, raw, rows, check } = this.context(v),
      idx = await this.index();
    let updated = raw;
    for (const r of rows.reverse())
      updated =
        updated.slice(0, r.offset) +
        idx.link(r.line) +
        updated.slice(r.offset + r.line.length);
    check();
    if (updated !== raw) ed.setValue(updated);
    new Notice("匹配完成，已保留人工链接。");
  }
  async word(v: MarkdownView) {
    const { row, f, a, z, ed, check, unit } = this.context(v);
    if (!row) throw Error("请在句内选词");
    const words = tokens(row.line);
    const ws = words.filter((w) =>
      z > a
        ? w.end > a - row.offset && w.start < z - row.offset
        : w.start <= a - row.offset && w.end >= a - row.offset,
    );
    if (ws.length !== 1) throw Error("请只选一个词，或把光标放在词内");
    const w = ws[0],
      idx = await this.index(),
      hits = idx.get(w.form),
      candidates = idx.candidates(w.form),
      b = new Box(this.app, `${w.form} · 第 ${w.ordinal} 词`);
    const current = w.target.split("#")[0];
    if (current && !candidates.includes(current)) candidates.unshift(current);
    b.note("点击已有词条下拉框可查找候选；同形多解时请选定该词及本次分析。");
    b.note(
      hits.length
        ? hits.map((h) => h.entry.name + " · " + h.label).join("；")
        : candidates.length
          ? "以下是拼写候选，不是自动形态分析。"
          : "没有匹配，可以直接占位。",
    );
    const existing = b.select("已有词条（优先列出候选）", [
      "新建词条",
      ...new Set([...candidates, ...this.files(lex).map((f) => f.basename)]),
    ]);
    if (current) existing.value = current;
    else if (hits.length === 1) existing.selectedIndex = 1;
    const lemma = b.input("新词 lemma · 不确定请留空，创建待补词条"),
      pos = b.select("新词词性", ["名词", "动词", "形容词", "介词", "词条"]);
    const analysis = b.select("本次词形分析（只影响这个位置）", []);
    const slot = b.select("形态处理", []);
    let original = "",
      map = new Map<string, string>(),
      seq = 0,
      ready = false;
    const change = async () => {
      const id = ++seq;
      ready = false;
      const old = existing.selectedIndex > 0;
      lemma.disabled = pos.disabled = old;
      const data = old
        ? await this.v().read(this.file(lex + existing.value + ".md"))
        : await this.template(pos.value, "{{title}}");
      if (seq !== id) return;
      original = data;
      // 相同词形可能对应不同格或人称。将本次选择记在句块和词序上，而不是给整个词条指定唯一解释。
      analysis.empty();
      analysis.createEl("option", { text: "不指定", value: "" });
      for (const hit of hits)
        if (old && hit.entry.name === existing.value)
          analysis.createEl("option", { text: hit.label, value: hit.label });
      analysis.parentElement!.hidden = analysis.options.length < 2;
      map = slots(original);
      slot.empty();
      for (const key of map.keys())
        slot.createEl("option", { text: key, value: key });
      ready = true;
    };
    existing.onchange = pos.onchange = () => {
      change().catch(problem);
    };
    await change();
    b.button("保存并连接", async () => {
      check();
      if (!ready) throw Error("正在读取模板");
      const old = existing.selectedIndex > 0,
        l = norm(lemma.value),
        name = old
          ? existing.value
          : l || "待补-" + norm(w.form) + "-" + uid().slice(0, 5);
      safe(name);
      if (!old && !l && hits.length)
        throw Error("该词形已被收录。请选已有词条，或为同形词填写不同的词头。");
      if (!old && l && !simple.test(l))
        throw Error("lemma 请填一个希腊语单词，或留空");
      let data = record(original, w.form, map.get(slot.value)!);
      if (old) {
        const file = this.file(lex + name + ".md");
        if (data !== original)
          await this.v().process(file, (s) => {
            if (s !== original) throw Error("词条已更新，请重试");
            return data;
          });
      } else {
        if (this.files(lex).some((e) => norm(e.basename) == norm(name)))
          throw Error("词条已存在，请选择关联");
        data = data.replaceAll("{{title}}", name);
        for (const [k, val] of Object.entries({
          lemma: l,
          首见单元: unit,
          首见例句: `[[${f.basename}#^${row.id}]]`,
          学习日期: day(),
          初见词形: w.form,
          首见时间: new Date().toISOString(),
        }))
          data = field(data, k, val);
        if (!l) data = field(data, "状态", "待补 lemma");
        await this.v().create(lex + name + ".md", data);
      }
      check();
      const origin = `[[#^${row.id}|原句]] · 第 ${w.ordinal} 词 · `;
      const annotation =
        analysis.value || (slot.selectedIndex > 1 ? slot.value : "");
      if (annotation || current !== name) {
        const note = rawAnnotation(ed.getValue(), origin, annotation, w.form);
        if (note !== ed.getValue()) ed.setValue(note);
      }
      if (current !== name)
        ed.replaceRange(
          `[[${name}|${w.form}]]`,
          ed.offsetToPos(row.offset + w.start),
          ed.offsetToPos(row.offset + w.end),
        );
      new Notice("已关联 " + name);
    });
    b.open();
  }
  async extract(v: MarkdownView) {
    const { row, f, a, z, raw, unit, check } = this.context(v);
    const parts = excerpt(
      raw,
      a === z && row ? row.offset : a,
      a === z && row ? row.offset + row.line.length : z,
    );
    if (!parts.length) throw Error("请选取正文片段，或将光标放在目标句内");
    const b = new Box(this.app, "摘录例句 · " + parts.length + " 个句块"),
      name = b.input("例句名", f.basename + "-" + uid().slice(0, 6));
    b.note(parts.map((p) => p.text).join("\n"));
    b.button("保存例句", async () => {
      check();
      const t = safe(name.value);
      let data = await this.template("例句", t);
      data = field(data, "来源单元", unit);
      // 原文位置保存每个块的双向链接和可见文字范围；快照不会因后续改写课文而变动。
      const origins = parts
        .map(
          (p) =>
            `- [[${f.basename}#^${p.id}|回到原句]] · 字符 ${p.from + 1}–${p.to}`,
        )
        .join("\n");
      data = data.replace(
        "## 原句",
        "## 原文位置\n\n" +
          origins +
          "\n\n## 原句\n\n" +
          parts.map((p) => p.text).join("\n\n"),
      );
      await this.v().create(examples + t + ".md", data);
      new Notice("已摘录 " + t + "，可继续阅读。");
    });
    b.open();
  }
  async lemma(v: MarkdownView) {
    const f = v.file!;
    if (!f.path.startsWith(lex)) throw Error("请打开需要补正的词条");
    await v.save();
    const raw = await this.v().read(f),
      old = f.basename,
      b = new Box(this.app, "补正 lemma · " + old),
      inbox = b.input("新词头", meta(raw).lemma || "");
    b.note("保留初见词形、日期和来源。重名时停止，不合并覆盖。");
    b.button("确认补正", async () => {
      const name = safe(inbox.value);
      if (!simple.test(name)) throw Error("请填一个希腊语词头");
      const dest = lex + name + ".md";
      if (f.path !== dest && this.v().getAbstractFileByPath(dest))
        throw Error("已有同名词条，请先核对");
      if ((await this.v().read(f)) !== raw) throw Error("词条已发生变化");
      if (
        this.v()
          .getMarkdownFiles()
          .some(
            (other) =>
              other !== f &&
              [norm(old), norm(name)].includes(norm(other.basename)),
          )
      )
        throw Error("存在同名文件，先消除歧义再补正。");
      const prev = f.path;
      if (dest !== prev) await this.app.fileManager.renameFile(f, dest);
      await this.v().process(f, (s) =>
        field(s, "lemma", name)
          .replace(/^状态: ["']?待补 lemma["']?\r?\n/m, "")
          .replace("# " + old + "\n", "# " + name + "\n"),
      );
      // 如果用户关闭了自动更新链接，只修复本仓库中仍指向旧词头的明确维基链接，保留原词形和义项锚点。
      if (dest !== prev)
        for (const note of this.v()
          .getMarkdownFiles()
          .filter((n) => !n.path.startsWith("90 Templates/"))) {
          const patch = (s: string) =>
            s.replace(
              /```[^]*?```|`[^`\n]*`|\[\[([^\]#|\n]+)(?=[#|\]])/g,
              (whole, k) =>
                k === old
                  ? "[[" + name
                  : k === prev.slice(0, -3)
                    ? "[[" + dest.slice(0, -3)
                    : whole,
            );
          const src = await this.v().read(note);
          if (patch(src) !== src) await this.v().process(note, patch);
        }
      new Notice("已更新词头，原文显示形式保留。");
    });
    b.open();
  }
  async table(v: MarkdownView) {
    if (
      !v.file?.path.startsWith(lex) ||
      meta(v.editor.getValue()).词性 != "动词"
    )
      throw Error("请先打开动词词条");
    const b = new Box(this.app, "追加变位空表"),
      tense = b.select("时态", [
        "现在",
        "未完成过去",
        "将来",
        "不定过去",
        "完成",
        "过去完成",
        "将来完成",
      ]),
      voice = b.select("语态", ["主动", "中动", "被动", "中／被动"]),
      mood = b.select("语气", ["直陈式", "虚拟式", "祈愿式", "命令式"]);
    b.button("插入", async () => {
      if (
        (["未完成过去", "过去完成"].includes(tense.value) &&
          mood.selectedIndex !== 0) ||
        (tense.value.startsWith("将来") && [1, 3].includes(mood.selectedIndex))
      )
        throw Error("请核对时态与语气的组合");
      const title = [tense.value, voice.value, mood.value].join(" · "),
        s = v.editor.getValue();
      if (s.includes("### " + title)) throw Error("已有这张表");
      v.editor.setValue(
        append(s, verbTable(title, mood.selectedIndex === 3).trim()),
      );
    });
    b.open();
  }
  async evidence(v: MarkdownView) {
    const file = v.file!;
    if (!file.path.startsWith(grammar))
      throw Error("请在 04 Grammar 的知识点笔记中执行");
    const b = new Box(this.app, "关联例句 · " + file.basename),
      raw = v.editor.getValue();
    const section = /<!-- lexis:evidence -->[\s\S]*?<!-- \/lexis:evidence -->/,
      prev = raw.match(section)?.[0] || "";
    const choices = this.files(examples).map((f) => {
      const label = b.contentEl.createEl("label");
      const c = label.createEl("input", { attr: { type: "checkbox" } });
      c.checked = prev.includes("[[" + f.basename + "]]");
      label.appendText(f.basename);
      return { c, f };
    });
    if (!choices.length) b.note("还没有保存例句。可先回到课文摘录。");
    b.button("保存选择", async () => {
      if (v.editor.getValue() !== raw) throw Error("笔记已改变");
      const refs = choices
        .filter((x) => x.c.checked)
        .map((x) => "- [[" + x.f.basename + "]]");
      const block = refs.length
        ? "<!-- lexis:evidence -->\n\n### 关联例句\n\n" +
          refs.join("\n") +
          "\n\n<!-- /lexis:evidence -->"
        : "";
      v.editor.setValue(
        prev
          ? raw.replace(section, () => block)
          : block
            ? append(raw, block)
            : raw,
      );
    });
    b.open();
  }
  async review(v: MarkdownView) {
    const { rows, f, ed, check } = this.context(v),
      idx = await this.index(),
      b = new Box(this.app, "回顾 · " + f.basename);
    const all = rows.flatMap((r) => tokens(r.line).map((w) => ({ w, r }))),
      unknown = all.filter((x) => !x.w.target);
    b.note(
      `${rows.length} 个句块 · ${all.length} 词次 · ${unknown.length} 未连接（含需消歧）`,
    );
    const jump = (file: TFile) =>
      b.button(file.basename, () => this.openFile(file));
    b.note("本篇创建的词条（含待补）");
    for (const file of this.files(lex)) {
      const data = meta(await this.v().cachedRead(file));
      if (String(data.首见例句).includes("[[" + f.basename + "#")) jump(file);
    }
    b.note("已摘录的例句");
    for (const file of this.files(examples))
      if ((await this.v().cachedRead(file)).includes("[[" + f.basename + "#"))
        jump(file);
    b.note("已连接词条");
    for (const target of new Set(
      all.map((x) => x.w.target.split("#")[0]).filter(Boolean),
    )) {
      const entry = this.files(lex).find((x) => x.basename === target);
      if (entry) jump(entry);
    }
    b.note("未连接词次 · 点击定位并处理");
    for (const { w, r } of unknown) {
      const hits = idx.get(w.form);
      b.button(
        `${rows.indexOf(r) + 1}.${w.ordinal} ${w.form} · ${hits.length > 1 ? "消歧" : hits.length ? "待匹配" : idx.candidates(w.form).length ? "有候选" : "未识别"}`,
        async () => {
          check();
          ed.setSelection(
            ed.offsetToPos(r.offset + w.start),
            ed.offsetToPos(r.offset + w.end),
          );
          ed.scrollIntoView(
            { from: ed.getCursor("from"), to: ed.getCursor("to") },
            true,
          );
          await this.word(v);
        },
      );
    }
    b.open();
  }
}
