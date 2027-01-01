import type { Variant } from "./pattern-compiler";
import { accentGroup, formKey } from "./normalization";
import { hostForm } from "./context-resolver";
/** 词形匹配只依赖拼写、引用和词次，不需要知道词条从什么文件恢复。离线预检也复用同一匹配规则。 */
export type LookupEntry = {
  structured?: { labels: Map<string, string> };
  name: string;
  // 只在词条侧记录首见位置或人工消歧。词序与原词必须同时吻合，避免改句后错配。
  occurrences: {
    id: string;
    ordinal: number;
    form: string;
    label: string;
    sense?: string;
  }[];
  firstUnit: string;
  senseUnits: Map<string, string>;
  pos: string;
  // 记住声明顺序而不是展开后各拼写的索引顺序。词典形优先，其余形式按模板顺序展示。
  formOrder: Map<string, number>;
  forms: Map<string, Map<string, Variant[]>>;
};
// 匹配只需要词序、原形和相邻词。语言包不依赖 Markdown 偏移或应用层的词条对象。
type Token = { form: string; ordinal: number; next?: string };
export type Hit<T extends LookupEntry> = {
  entry: T;
  label: string;
  ref: string;
  variants: Variant[];
  host?: string;
  candidateOnly?: boolean;
};
function loose(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ς/g, "σ");
}
export class Index<T extends LookupEntry> {
  exact = new Map<string, Hit<T>[]>();
  // 词次按块预索引，避免每次移动或滚动编辑器都为每个词遍历整本词典。
  // 仅为后附词建立重音对立候选，不作为直接命中；不忽略气符，也不扩大到普通词。
  private contrasts = new Map<string, Hit<T>[]>();
  private byBlock = new Map<string, T[]>();
  constructor(
    public entries: T[],
    public readonly issues: string[] = [],
  ) {
    for (const entry of entries)
      for (const id of new Set(entry.occurrences.map((o) => o.id))) {
        if (!this.byBlock.has(id)) this.byBlock.set(id, []);
        this.byBlock.get(id)!.push(entry);
      }
    for (const e of entries)
      for (const [form, labels] of e.forms) {
        if (!this.exact.has(form)) this.exact.set(form, []);
        for (const [label, variants] of labels)
          this.exact.get(form)!.push({
            entry: e,
            label: e.structured?.labels.get(label) ?? label,
            ref: label,
            variants,
          });
      }
    const groups = new Map<string, Hit<T>[]>();
    for (const [key, hits] of this.exact) {
      const bare = accentGroup(key);
      if (!groups.has(bare)) groups.set(bare, []);
      groups.get(bare)!.push(...hits);
    }
    for (const [key, hits] of this.exact) {
      const bare = accentGroup(key);
      const marked = (h: Hit<T>) => h.variants.some((v) => v.enclitic);
      const extras = groups
        .get(bare)!
        .filter(
          (h) =>
            !hits.some((d) => d.entry === h.entry) &&
            (marked(h) || hits.some(marked)),
        );
      if (extras.length)
        this.contrasts.set(
          key,
          extras.map((h) => ({ ...h, candidateOnly: true })),
        );
    }
  }
  get(s: string) {
    return this.exact.get(formKey(s)) || [];
  }
  candidates(s: string) {
    // 近似只供人工搜索；不推断未录入的屈折形式，前缀规则可能漏掉异干动词。
    const query = formKey(s),
      q = loose(query),
      hits = new Map<string, number>();
    for (const [f, items] of this.exact) {
      const a = loose(f);
      let n = 0;
      while (n < Math.min(q.length, a.length) && q[n] == a[n]) n++;
      const score =
        query === f
          ? 100
          : a == q
            ? 90
            : n >= 3 && Math.max(q.length, a.length) - n <= 4
              ? n
              : 0;
      if (score)
        for (const { entry } of items)
          hits.set(entry.name, Math.max(score, hits.get(entry.name) || 0));
    }
    return [...hits].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }
  // 本次选择只属于「块编号 + 词序 + 原形」。人工消歧从不改变全局词典。
  private picks(form: string, id: string, ordinal: number) {
    return (this.byBlock.get(id) || []).flatMap((entry) =>
      entry.occurrences
        .filter(
          (o) =>
            o.id === id &&
            o.ordinal === ordinal &&
            formKey(o.form) === formKey(form),
        )
        .map((o) => ({ entry, label: o.label })),
    );
  }
  // 一处统一生成候选，交互、渲染、汇总不再各自复刻匹配规则。
  matches(word: Token, id = ""): Hit<T>[] {
    const { form, ordinal, next } = word;
    const direct = [
      ...this.get(form),
      ...(this.contrasts.get(formKey(form)) || []),
    ];
    if (!next) return direct;
    const base = hostForm(form);
    if (!base) return direct;
    const picks = this.picks(next, id, ordinal + 1);
    if (picks.length > 1) return direct;
    const right = this.get(next).filter(
      (h) =>
        !picks.length ||
        (picks[0].entry === h.entry &&
          (!picks[0].label || picks[0].label === h.ref)),
    );
    if (!picks.length && this.contrasts.has(formKey(next))) return direct;
    if (
      new Set(right.map((h) => h.entry)).size !== 1 ||
      !right.every((h) => h.variants.every((v) => v.enclitic))
    )
      return direct;
    return [
      ...direct,
      ...(this.exact.get(base) || [])
        .filter(
          (h) => !direct.some((d) => d.entry === h.entry && d.ref === h.ref),
        )
        .map((h) => ({ ...h, host: next })),
    ];
  }
  resolveWord(word: Token, id = "") {
    const picks = this.picks(word.form, id, word.ordinal);
    if (picks.length > 1) return;
    const matches = this.matches(word, id);
    if (picks.length) {
      // 不能把已删除的格位自动改绑到同形的另一个格位。
      const { entry, label } = picks[0];
      if (!label && matches.some((h) => h.entry === entry))
        return { entry, label: "" };
      const chosen = matches.find((h) => h.entry === entry && h.ref === label);
      if (!chosen) return;
      return { entry, label: chosen.label };
    }
    if (
      !matches.some((h) => !h.candidateOnly) ||
      new Set(matches.map((h) => h.entry)).size !== 1
    )
      return;
    return { entry: matches[0].entry, label: "" };
  }
  resolve(form: string, id = "", ordinal = 0) {
    return this.resolveWord({ form, ordinal }, id);
  }
}
