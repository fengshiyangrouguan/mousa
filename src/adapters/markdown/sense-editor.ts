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
  const id = old?.id || nextSenseId(raw);
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  // 原有模板使用 <br> 时保留其换行习惯，历史两空格换行也不必为了改译文而重排。
  const br = old
    ? (/<br\s*\/?>[ \t]*\r?\n/i
        .exec(raw.slice(old.from, old.from + old.length))?.[0]
        .trim() ?? "  ")
    : "<br>";
  const block = `**${id}**　释义：${zh}${br}${nl}英文释义：${en} ^sense-${id}`;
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

// 不复用仍然出现在历史链接中的块号。空块只存在于草稿，不能绕开 saveSense 的保存校验。
export function nextSenseId(raw: string) {
  let max = 0;
  for (const hit of raw.matchAll(/\^sense-(\d+)/g))
    max = Math.max(max, Number(hit[1]));
  if (!Number.isSafeInteger(max + 1)) throw Error("义项编号超出范围");
  return String(max + 1).padStart(2, "0");
}

/** 新建词条与手动新增义项共用相同的空白格式和稳定锚点。 */
export function blankSense(id: string, nl = "\n") {
  const prefix = `**${id}**　释义：`;
  return {
    text: prefix + `<br>${nl}英文释义： ^sense-${id}`,
    cursor: prefix.length,
  };
}

/** 只返回一次局部插入，避免整篇 setValue 清空撤销栈或改动周围的个人笔记。 */
export function planBlankSense(raw: string) {
  const list = senses(raw);
  const heading = [...raw.matchAll(/^## 释义[ \t]*(?=\r?$)/gm)];
  if (heading.length > 1) throw Error("存在多个释义章节，请先合并");
  const id = nextSenseId(raw);
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const last = list.at(-1);
  const tail = raw.search(
    /^<!-- (?:lex-index:start|mousa:word|lexis:paradigm)/m,
  );
  const at = last
    ? last.from + last.length
    : heading.length
      ? heading[0].index! + heading[0][0].length
      : tail < 0
        ? raw.length
        : tail;
  const prefix =
    (at ? nl + nl : "") + (heading.length ? "" : "## 释义" + nl + nl);
  const blank = blankSense(id, nl);
  const insert =
    prefix + blank.text + (!heading.length && tail >= 0 ? nl + nl : "");
  return { id, at, insert, cursor: at + prefix.length + blank.cursor };
}
