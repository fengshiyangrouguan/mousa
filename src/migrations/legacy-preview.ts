import { referenceKey } from "../domain/morphology/form-index";
import { greekContext } from "../languages/ancient-greek/pack";
import { greekSpellings } from "../languages/ancient-greek/input";
import { createLexeme } from "../domain/lexicon/lexeme";
import { recordDraft } from "../domain/morphology/record-draft";
import { encodeMorphology } from "../adapters/markdown/morphology-codec";
import { GreekFormIndex } from "../languages/ancient-greek/structured-index";
import { parseLegacyEntry } from "../adapters/markdown/legacy-entry";
import type { Coordinate } from "../domain/morphology/space";
import type { CellReference } from "../domain/morphology/data";
import type { Doc } from "../legacy/lesson";

// 冻结旧版词汇表，不能通过当前 UI 的译文反推历史表格。解析只在迁移边界进行。
const parts: Record<string, string> = {
  名词: "noun",
  动词: "verb",
  形容词: "adjective",
  冠词: "article",
  代词: "pronoun",
  数词: "numeral",
  副词: "adverb",
  介词: "preposition",
  小品词: "particle",
  连词: "conjunction",
  感叹词: "interjection",
  未分类: "other",
};
const values: Record<string, Record<string, string>> = {
  gender: { 阳性: "masculine", 阴性: "feminine", 中性: "neuter" },
  declension: {
    第一变格法: "first",
    第二变格法: "second",
    第三变格法: "third",
    不变格: "indeclinable",
  },
  number: { 单数: "singular", 双数: "dual", 复数: "plural" },
  case: {
    主格: "nominative",
    属格: "genitive",
    与格: "dative",
    宾格: "accusative",
    呼格: "vocative",
  },
  person: { 第一人称: "first", 第二人称: "second", 第三人称: "third" },
  tense: {
    现在: "present",
    未完成过去: "imperfect",
    将来: "future",
    不定过去: "aorist",
    完成: "perfect",
    过去完成: "pluperfect",
    将来完成: "future-perfect",
  },
  voice: { 主动: "active", 中动: "middle", 被动: "passive" },
  mood: {
    直陈式: "indicative",
    虚拟式: "subjunctive",
    祈愿式: "optative",
    命令式: "imperative",
  },
};
function value(axis: string, text: string) {
  const id = values[axis][text];
  if (typeof id !== "string") throw Error(`无法识别 ${axis}：${text}`);
  return id;
}
interface Row {
  line: number;
  section: string;
  header: string[];
  cells: string[];
}
/** 先去掉示例围栏和注释；保留原始行号，报告可直接定位到用户填写的单元格。 */
export function* legacyRows(raw: string): Generator<Row> {
  let section = "",
    header: string[] | undefined,
    fence = "";
  const lines = raw
    .replace(/<!--[\s\S]*?(?:-->|$)/g, (m) => m.replace(/[^\n]/g, " "))
    .split(/\r?\n/);
  for (const [i, line] of lines.entries()) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) fence = "";
      continue;
    }
    if (marker) {
      fence = marker;
      header = undefined;
      continue;
    }
    if (/^#{2,4} /.test(line)) section = line.replace(/^#+ /, "").trim();
    if (!line.trim().startsWith("|")) {
      header = undefined;
      continue;
    }
    const cells = line
      .trim()
      .slice(1)
      .replace(/\|$/, "")
      .split(/(?<!\\)\|/)
      .map((s) => s.trim());
    if (!header) {
      if (
        /^(变格|变位|补充词形|六个主要形式|.+ · .+ · .+)$/.test(section) &&
        !["格", "人称", "系统", "词形", "形态"].includes(cells[0])
      )
        throw Error(`L${i + 1}：未知形态表头 ${cells[0]}`);
      header = cells;
      continue;
    }
    if (
      !["格", "人称", "系统", "词形", "形态"].includes(header[0]) ||
      cells.every((s) => /^:?-+:?$/.test(s))
    )
      continue;
    yield { line: i + 1, section, header, cells };
  }
}
function coordinate(row: Row, column: number): Coordinate {
  const number = value("number", row.header[column]);
  if (row.header[0] === "人称") {
    const axes = row.section.split(/\s*·\s*/);
    if (axes.length !== 3) throw Error(`变位标题不完整：${row.section}`);
    return {
      tense: value("tense", axes[0]),
      voice: value("voice", axes[1]),
      mood: value("mood", axes[2]),
      person: value("person", row.cells[0]),
      number,
    };
  }
  const names = row.cells[0]
    .replace(/\s+(Nom|Gen|Dat|Acc|Voc)\.?$/i, "")
    .split(/\s*·\s*/);
  if (names.length > 2) throw Error("格位标题不明确");
  return {
    ...(names.length === 2 ? { gender: value("gender", names[0]) } : {}),
    case: value("case", names.at(-1)!),
    number,
  };
}
export interface Findings {
  review: string[];
  errors: string[];
}
/** 在临时词条中演练；不生成正式 UUID，也不输出可直接覆盖笔记的 Markdown。 */
export function previewLegacy(
  doc: Doc,
  issues: Findings,
  id = `preview:${doc.name}`,
) {
  const { registry } = greekContext();
  const { lemma, 词性: pos, 性: gender, 变格法: declension } = doc.meta;
  if (
    typeof lemma !== "string" ||
    !lemma.trim() ||
    typeof parts[pos] !== "string"
  )
    throw Error("缺少有效词典形或词性");
  if (["待确认", "待补 lemma"].includes(doc.meta.状态))
    issues.review.push("词典形尚待确认");
  const properties =
    pos === "名词"
      ? {
          ...(gender
            ? {
                gender:
                  gender === "通性"
                    ? ["masculine", "feminine"]
                    : value("gender", gender),
              }
            : {}),
          ...(declension
            ? { declension: value("declension", declension) }
            : {}),
        }
      : {};
  if (pos !== "名词" && (gender || declension))
    issues.review.push("非名词保留旧性或变格法，需确认");
  const entry = createLexeme(registry, {
    id,
    lemma,
    partOfSpeech: parts[pos],
    properties,
  });
  const [space] = entry.morphology;
  const labels = new Map<string, string>();
  const refs: CellReference[] = [];
  const principal: Row[] = [];
  const extra: Row[] = [];
  const rows = [...legacyRows(doc.raw)];
  for (const row of rows) {
    const { header, cells, line } = row;
    if (
      cells.length !== header.length ||
      !cells[0] ||
      header.length < 2 ||
      (["系统", "词形", "形态"].includes(header[0]) && header.length !== 2)
    ) {
      issues.errors.push(`L${line}：表格列数或行名异常`);
      continue;
    }
    if (header[0] === "系统") {
      principal.push(row);
      continue;
    }
    if (["词形", "形态"].includes(header[0])) {
      extra.push(row);
      continue;
    }
    for (let i = 1; i < cells.length; i++) {
      const pattern = cells[i];
      if (!pattern) continue;
      try {
        if (/中[／/]被动/.test(row.section)) {
          issues.review.push(`L${line}：中被合并，不能拆成两个事实`);
          continue;
        }
        greekSpellings(pattern);
        const at = coordinate(row, i);
        space.record([{ coordinate: at, pattern }]);
        // 仅用旧表头建立一次性对照，不用新版本的本地化标签猜测历史选择。
        const label = [row.section, cells[0], header[i]]
          .filter(Boolean)
          .join(" · ");
        labels.set(
          label,
          referenceKey({
            lexemeId: entry.id,
            spaceId: space.id,
            coordinate: at,
          }),
        );
      } catch (e) {
        issues.errors.push(`L${line} ${pattern}：${String(e)}`);
      }
    }
  }
  // 主要形式只引用能确定的既有格位。缺少证据时保留原行，不按词头或表格位置补齐。
  for (const {
    cells: [system, pattern],
    line,
  } of principal) {
    if (!pattern) continue;
    const matches = space.cells.filter(
      (c) =>
        c.pattern === pattern &&
        c.coordinate.person === "first" &&
        c.coordinate.number === "singular" &&
        c.coordinate.mood === "indicative" &&
        Object.entries(values.tense).some(
          ([t, id]) =>
            id === c.coordinate.tense &&
            Object.entries(values.voice).some(
              ([v, voice]) => voice === c.coordinate.voice && t + v === system,
            ),
        ),
    );
    if (matches.length === 1)
      refs.push({ spaceId: space.id, coordinate: matches[0].coordinate });
    else
      issues.review.push(`L${line}：主要形式 ${system} 尚无唯一可引用的坐标`);
  }
  for (const {
    cells: [pattern, note],
    line,
    header,
  } of extra) {
    try {
      const keys = greekSpellings(pattern);
      if (space.template.id === "variant") {
        const result = recordDraft(
          [space],
          { spaceId: space.id, pattern, note, coordinates: [] },
          greekSpellings,
        );
        if (result === "covered" && note)
          issues.review.push(`L${line}：已有拼写附带独立分析，需合并`);
      } else {
        const matched = space.cells.filter((c) => {
          const spellings = greekSpellings(c.pattern);
          return [...keys].every((k) => spellings.has(k));
        });
        if (matched.length !== 1 || note)
          issues.review.push(
            `L${line}：${header[0]} ${pattern} 需要确认格位或说明`,
          );
      }
    } catch (e) {
      issues.errors.push(`L${line}：${String(e)}`);
    }
  }
  const yaml = encodeMorphology(
    {
      spaces: entry.morphology,
      views: refs.length ? { 主要形式: refs } : undefined,
    },
    registry,
  );
  const index = new GreekFormIndex([entry]);
  const old = parseLegacyEntry(doc.name, doc.raw, doc.meta)!;
  // 旧版自动添加的「词头」只是检索捷径，不是学习证据。移除它不计入迁移风险。
  // 只要同一拼写另有真实表格声明，就仍然必须检查，不能按是否等于 lemma 来排除。
  const lost = [...old.forms]
    .filter(
      ([key, slots]) =>
        [...slots.keys()].some((label) => label !== "词头") &&
        !index.lookup(key).length,
    )
    .map(([key]) => key);
  const gained = [...index.spellings()].filter((k) => !old.forms.has(k));
  if (lost.length)
    issues.review.push(
      `旧索引独有拼写：${lost.map((k) => old.forms.get(k)!.values().next().value![0].surface).join("、")}`,
    );
  if (gained.length) issues.review.push(`新增检索键 ${gained.length} 个`);
  return {
    entry,
    labels,
    rows: rows.length,
    cells: entry.morphology.reduce((n, s) => n + s.cells.length, 0),
    yaml,
    index,
  };
}
