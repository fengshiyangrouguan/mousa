import { App, Modal, MarkdownView, Plugin, Notice, type TFile } from "obsidian";
import {
  GraphStore,
  kindOf,
  slots,
  connect,
  draft,
  type Item,
  type Draft,
  type Graph,
  type Slot,
} from "../../adapters/obsidian/relation-graph";
import { systems, relations, stripIndexes, type Edge } from "../../legacy/paradigm";
import { key } from "../../adapters/markdown/links";
import { searchKey } from "../../adapters/markdown/supplements";

const fail = (err: unknown) =>
  new Notice(
    "Moûsa · " + (err instanceof Error ? err.message : String(err)),
    7500,
  );
function button(
  el: HTMLElement,
  label: string,
  action: () => void,
  description = label,
) {
  const b = el.createEl("button", { text: label });
  b.type = "button";
  b.title = description;
  b.setAttribute("aria-label", description);
  b.onclick = action;
  return b;
}
function select(el: HTMLElement, title: string, options: string[]) {
  const field = el.createEl("label", { text: title }).createEl("select");
  for (const value of options) field.createEl("option", { value, text: value });
  return field;
}
type Save = (e: Edge, add: boolean, create?: Draft) => Promise<void>;
// 显式替换、解除和去重先预览后确认。继承边没有删除入口，必须回词干编辑。
function confirmChange(
  app: App,
  title: string,
  note: string,
  label: string,
  action: () => Promise<void>,
) {
  const modal = new Modal(app);
  modal.setTitle(title);
  modal.contentEl.createEl("p", { text: note });
  const row = modal.contentEl.createEl("div");
  row.addClass("mousa-rel-actions");
  button(row, "取消", () => modal.close());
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
function choose(
  store: GraphStore,
  g: Graph,
  source: Item,
  slot: Slot,
  save: Save,
) {
  const { kind, reverse } = slot,
    modal = new Modal(store.app),
    host = modal.contentEl;
  modal.setTitle(`关联${kind} · ${source.label}`);
  host.addClass("mousa-rel-picker");
  const input = host.createEl("input");
  input.type = "search";
  input.placeholder = `搜索${kind} · 希腊文、转写或说明`;
  input.setAttribute("aria-label", input.placeholder);
  const list = host.createEl("div");
  list.addClass("mousa-rel-results");
  const footer = host.createEl("div");
  let busy = false;
  const make = (target: Item) =>
    reverse ? connect(target, source) : connect(source, target);
  const options = [...g.items.values()]
    .filter((n) => n.kind === kind && make(n))
    .sort((a, b) => a.label.localeCompare(b.label, "el"));
  const submit = async (e: Edge, create?: Draft) => {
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
  const pick = (e: Edge, create?: Draft) => {
    const old = g.links.find(
      (r) =>
        !r.via &&
        r.edge.from === e.from &&
        r.edge.type === "follows_paradigm" &&
        e.type === r.edge.type &&
        r.edge.system === e.system,
    );
    if (old)
      confirmChange(
        store.app,
        "替换直接范式？",
        `${e.from} · ${e.system}：${old.edge.to} → ${e.to}。不修改变位表。`,
        "替换",
        () => submit(e, create),
      );
    else void submit(e, create);
  };
  // 新建与已有选项分离，搜索时按回车绝不会在库中意外创建文件。
  const form = () => {
    footer.replaceChildren();
    const entry = footer
      .createEl("label", { text: kind === "范式" ? "范式名称" : kind + "形式" })
      .createEl("input");
    entry.value = input.value.trim();
    const stem = kind === "词干";
    const pos = stem
      ? source.kind === "词条" && source.pos && source.pos !== "未分类"
        ? [source.pos]
        : source.kind === "范式"
          ? ["动词"]
          : ["动词", "名词", "形容词", "代词", "数词", "其他"]
      : [];
    const category =
      pos.length > 1 ? select(footer, "词干类型", pos) : undefined;
    const sys =
      kind === "范式" || stem
        ? select(
            footer,
            "形态系统",
            source.system && systems.includes(source.system)
              ? [source.system]
              : systems,
          )
        : undefined;
    const part = () => category?.value || pos[0] || "";
    const update = () => {
      if (sys) sys.parentElement!.hidden = stem && part() !== "动词";
    };
    if (category) category.onchange = update;
    update();
    const bar = footer.createEl("div");
    bar.addClass("mousa-rel-actions");
    button(bar, "返回", refresh);
    const create = button(bar, "创建并关联", async () => {
      create.disabled = true;
      try {
        const system =
          stem && part() !== "动词"
            ? ["名词", "形容词", "代词", "冠词", "数词"].includes(part())
              ? part() + "变格"
              : ""
            : sys?.value || "";
        const d = draft(
          kind,
          entry.value,
          part(),
          system,
          await store.template(kind),
        );
        if (g.items.has(d.item.name)) throw Error("已存在同名节点，请返回搜索");
        const edge = make(d.item);
        if (!edge) throw Error("节点不符合当前词性或形态系统");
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
    const q = searchKey(input.value);
    const hits = options.filter((n) =>
      searchKey([n.label, n.name, n.detail].join(" ")).includes(q),
    );
    for (const n of hits.slice(0, 60)) {
      const edge = make(n)!;
      const linked = g.links.find(
        (r) =>
          r.edge.from === edge.from &&
          r.edge.to === edge.to &&
          r.edge.type === edge.type,
      );
      const btn = button(
        list,
        n.label,
        () => pick(edge),
        [n.label, n.detail].filter(Boolean).join(" · "),
      );
      btn.disabled = !!linked && !linked.conflict;
      btn.createEl("small", {
        text: [
          linked
            ? linked.conflict
              ? "指定为直接范式"
              : linked.via
                ? "已继承"
                : "已关联"
            : "",
          n.detail,
        ]
          .filter(Boolean)
          .join(" · "),
      });
    }
    if (!hits.length) list.createEl("p", { text: "没有匹配的" + kind });
    if (hits.length > 60)
      list.createEl("small", { text: "仅显示前 60 项，请继续输入缩小范围。" });
    if (["词根", "词干", "范式"].includes(kind))
      button(footer, `＋ 新建${kind}`, form);
  }
  input.oninput = refresh;
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      list.querySelector<HTMLButtonElement>("button:enabled")?.click();
    }
  };
  refresh();
  modal.open();
  input.focus();
}

export function paint(
  el: HTMLElement,
  store: GraphStore,
  g: Graph,
  n: Item,
  refresh: () => void,
) {
  const save: Save = async (e, add, d) => {
    await store.commit(g, e, add, d);
    refresh();
  };
  const jump = (i: Item) =>
    void store.app.workspace.openLinkText(i.path, n.path, "tab").catch(fail);
  el.replaceChildren();
  el.addClass("mousa-rel");
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", "构词关系");
  el.contentEditable = "false";
  const all = slots(n);
  for (const slot of all) {
    const { kind, reverse } = slot;
    const links = g.links.filter((r) =>
      reverse
        ? r.edge.to === n.name && g.items.get(r.edge.from)?.kind === kind
        : r.edge.from === n.name && g.items.get(r.edge.to)?.kind === kind,
    );
    // 在词根、词干等页面把同词性的子词条放在一起，便于成组复习。
    if (reverse)
      links.sort((a, b) => {
        const left = g.items.get(a.edge.from)!,
          right = g.items.get(b.edge.from)!;
        return (
          left.pos.localeCompare(right.pos, "zh") ||
          left.label.localeCompare(right.label, "el")
        );
      });
    const row = el.createEl("div");
    row.addClass("mousa-rel-row");
    row.createEl("span", { text: kind }).addClass("mousa-rel-kind");
    const group = row.createEl("div");
    group.addClass("mousa-rel-group");
    for (const r of links) {
      const { edge, via, conflict, redundant } = r;
      const target = g.items.get(reverse ? edge.from : edge.to)!;
      const origin = via ? g.items.get(via) : undefined;
      const path = [
        g.items.get(edge.from)?.label,
        origin?.label,
        g.items.get(edge.to)?.label,
      ]
        .filter(Boolean)
        .join(" → ");
      const chip = group.createEl("span");
      chip.addClass("mousa-rel-chip");
      const info = [
        target.detail,
        edge.type === "follows_paradigm" && !target.detail.includes(edge.system)
          ? edge.system
          : "",
        conflict ? "候选冲突，请直接指定" : "",
        path,
      ]
        .filter(Boolean)
        .join("\n");
      const link = button(chip, target.label, () => jump(target), info);
      if (reverse && target.kind === "词条" && target.pos)
        link.createEl("small", { text: target.pos });
      if (conflict) chip.createEl("small", { text: "待指定" });
      if (origin) {
        chip.addClass("is-inherited");
        button(
          chip,
          "↗",
          () => jump(origin),
          "继承自 " + origin.label + " · " + path,
        );
      } else
        button(
          chip,
          redundant ? "去重" : "×",
          () =>
            confirmChange(
              store.app,
              redundant ? "改为由词干继承？" : "解除直接关联？",
              path +
                (redundant
                  ? "。移除重复的直接关系，保留继承路径。"
                  : "。只解除这条关系，不删除笔记。"),
              "确认解除",
              () => save(edge, false),
            ),
          redundant ? "已有相同的词干继承，检查重复关系" : "解除关联：" + path,
        );
    }
    button(
      group,
      "＋",
      () => choose(store, g, n, slot, save),
      "关联" + kind,
    ).addClass("mousa-rel-add");
  }
}

// 只挂载在 Obsidian 的页面头部，避开 CodeMirror 维护的 .cm-content 文档树。
// 阅读视图重新分页、切换模式或复用标签页时标题区会被替换，需要重新定位锚点。
export function place(view: MarkdownView, bar: HTMLElement) {
  const mode = view.getMode() === "preview",
    root = view.contentEl;
  const outer = root.querySelector<HTMLElement>(
    mode ? ".markdown-preview-view" : ".markdown-source-view",
  );
  if (!outer) return;
  const header = outer.querySelector<HTMLElement>(
    mode
      ? ".markdown-preview-sizer > .mod-header"
      : ".cm-sizer > .inline-title",
  );
  if (header) {
    if (mode) {
      if (bar.parentElement !== header) header.append(bar);
    } else if (header.nextElementSibling !== bar) header.after(bar);
  } else {
    // 关闭内联标题的主题也可用。优先放在滚动容器的正文外，不参与文本选择。
    const host =
      outer.querySelector<HTMLElement>(
        mode ? ".markdown-preview-sizer" : ".cm-sizer",
      ) || outer;
    if (bar.parentElement !== host) host.prepend(bar);
  }
}
export function mountRelations(plugin: Plugin) {
  const store = new GraphStore(plugin.app),
    ws = plugin.app.workspace;
  const mounted = new Map<
    MarkdownView,
    { bar: HTMLElement; observer: MutationObserver; path: string; data?: Graph }
  >();
  let snapshot: Graph | undefined,
    pending: Promise<Graph> | undefined,
    timer: number,
    stopped = false,
    revision = 0;
  function schedule(invalidate = false) {
    if (stopped) return;
    if (invalidate) {
      snapshot = undefined;
      pending = undefined;
      revision++;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(
      () => void draw().catch(fail),
      invalidate ? 120 : 25,
    );
  }
  async function draw() {
    const views = ws
      .getLeavesOfType("markdown")
      .map((l) => l.view)
      .filter(
        (v): v is MarkdownView =>
          v instanceof MarkdownView && !!v.file && !!kindOf(v.file.path),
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
      const request = (pending ??= store.load());
      let result;
      try {
        result = await request;
      } finally {
        if (request === pending) pending = undefined;
      }
      if (stopped || version !== revision) return;
      snapshot = result;
    }
    for (const v of views) {
      if (!v.file) continue;
      const node: Item | undefined = snapshot.items.get(key(v.file.basename));
      if (!node || node.path !== v.file.path) continue;
      let m = mounted.get(v);
      if (!m) {
        const doc = v.contentEl.ownerDocument,
          bar = doc.createElement("div");
        const observer = new doc.defaultView!.MutationObserver(() => {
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
    "active-leaf-change",
  ] as const)
    plugin.registerEvent(ws.on(evt as "file-open", () => schedule()));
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
  return (path: string, prev: string) => {
    if ([path, prev].some((p) => p === relations || kindOf(p))) schedule(true);
  };
}
// 手动迁移：不在启动、同步或查看词条时写入旧笔记。先列出数量，确认后逐份检查快照。
export async function cleanLegacy(app: App) {
  const store = new GraphStore(app),
    table = store.file(relations),
    v = app.vault,
    edges = await v.read(table);
  const plans: { f: TFile; raw: string; next: string }[] = [];
  for (const f of v.getMarkdownFiles().filter((f) => kindOf(f.path))) {
    const raw = await v.read(f);
    if (!/<!-- (lex-index:start|lexis:paradigm) -->/.test(raw)) continue;
    const next = stripIndexes(raw, key(f.basename), edges);
    if (raw !== next) plans.push({ f, raw, next });
  }
  if (!plans.length) {
    new Notice("没有可安全清理的旧索引");
    return;
  }
  confirmChange(
    app,
    "清理旧版自动索引？",
    `共 ${plans.length} 份笔记。仅移除可由当前关系表还原的「关联索引」和「变位范式关联」区块。含额外文字、未保存或已变化的内容会保留。`,
    "清理旧索引",
    async () => {
      let count = 0;
      for (const { f, raw, next } of plans) {
        if ((await v.read(table)) !== edges) break;
        if (
          app.workspace
            .getLeavesOfType("markdown")
            .some(
              (l) =>
                l.view instanceof MarkdownView &&
                l.view.file === f &&
                l.view.editor.getValue() !== raw,
            )
        )
          continue;
        await v.process(f, (now) => {
          if (now !== raw) return now;
          count++;
          return next;
        });
      }
      new Notice(`已清理 ${count} 份笔记，跳过 ${plans.length - count} 份`);
    },
  );
}
