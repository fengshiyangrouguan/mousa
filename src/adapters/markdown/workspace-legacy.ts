import { parseDocument } from "yaml";
import type { TemplateRegistry } from "../../domain/schema/templates";
import type { MorphologyData } from "../../domain/morphology/data";
import { inspectOwnership } from "../../application/workspace-morphology";
import {
  normalizeProperties,
  type Properties,
} from "../../domain/lexicon/properties";
import { featureLabel, type Labels } from "../../presentation/localization";
import { records } from "./word-records";
import { originRecords } from "./origins";
import { referenceKey } from "../../domain/morphology/form-index";
import { senses } from "./senses";

/** 旧词条的 YAML 仍是属性的唯一来源。仅在工作台内投影词性、性等信息，
 * 保留原始头部字节，不把语言包 ID、系统编号和首见位置交给用户反复维护。 */
export function legacyHeader(
  body: string,
  registry: TemplateRegistry,
  data?: MorphologyData,
) {
  const match =
    /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(body);
  if (!match) return;
  const doc = parseDocument(match[1]);
  if (doc.errors.length) throw Error("无法解析原属性，请检查 YAML");
  const meta = doc.toJS({ maxAliasCount: 0 });
  if (!meta || meta.languagePack === undefined) return;
  if (
    meta.languagePack !== registry.features.languageId ||
    typeof meta.id !== "string" ||
    !meta.id.trim() ||
    typeof meta.partOfSpeech !== "string" ||
    typeof meta.lemma !== "string" ||
    !meta.lemma.trim()
  )
    throw Error("旧版词条属性不完整");
  if (!data) throw Error("旧版词条缺少形态块，不能视为零事实笔记");
  const part = registry.part(meta.partOfSpeech);
  const properties = normalizeProperties(
    part.properties,
    (meta.properties ?? {}) as Properties,
  );
  const owners = inspectOwnership(registry, part.id, data);
  const header = match[0];
  const id: string = meta.id;
  const text = body.slice(header.length);
  const title = /^#[ \t]+(.+)$/m.exec(text)?.[1]?.trim();
  return { header, id, owners, text, part: part.id, properties, title };
}
export type LegacyHeader = NonNullable<ReturnType<typeof legacyHeader>>;
export function legacyTags(
  old: LegacyHeader,
  name: (id: string) => string,
  labels: Labels,
) {
  const tags = [name(old.part)];
  if (old.properties.gender)
    tags.push(featureLabel(labels, labels, "gender", old.properties.gender));
  return tags;
}

/** 移格前后分别校验，防止未知记录或失效引用在保存时悄悄变成另一条知识。 */
export function verifyLegacyReferences(
  raw: string,
  id: string,
  data: MorphologyData,
) {
  const refs = new Set(
    data.spaces.flatMap((space) =>
      space.cells.map((cell) =>
        referenceKey({
          lexemeId: id,
          spaceId: space.id,
          coordinate: cell.coordinate,
        }),
      ),
    ),
  );
  const known = new Set(senses(raw).map((s) => s.id));
  const words = records(raw, "mousa:word"),
    origins = [...originRecords(raw)];
  if (
    words.length !== (raw.match(/^<!-- mousa:word\b/gm) ?? []).length ||
    origins.length !== (raw.match(/^<!-- mousa:first\b/gm) ?? []).length
  )
    throw Error("存在损坏的历史记录");
  for (const word of words)
    if (
      (word.label && !refs.has(word.label)) ||
      (word.sense && !known.has(word.sense))
    )
      throw Error("历史词次引用失效");
  for (const {
    origin: [kind, key],
  } of origins)
    if (!(kind === "form" ? refs : known).has(key))
      throw Error("首见记录引用失效");
}
