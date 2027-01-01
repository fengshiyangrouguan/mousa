import { senses } from "./senses";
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
) {
  zh = zh.trim();
  en = en.trim();
  if (!selected) throw Error("请选择义项");
  const list = senses(raw),
    newSense = selected === "new";
  const old = newSense ? undefined : list.find((s) => s.id === selected);
  if (!newSense && !old) throw Error("义项位置已变化，请重新打开");
  if (!zh && !en) {
    if (old?.zh || old?.en) throw Error("请保留至少一条释义");
    if (!old || newSense) throw Error("请填写新义项的释义");
    return { raw, id: old.id };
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

  return { raw, id };
}
