import {
  parseDocument,
  stringify,
  visit,
  isAlias,
  isPair,
  isScalar,
} from "yaml";
import type { TemplateRegistry } from "../../domain/schema/templates";
import {
  MorphologySpace,
  type Coordinate,
  type MorphologyCell,
} from "../../domain/morphology/space";
import { object, list } from "../yaml-fields";

import type { MorphologyData } from "../../domain/morphology/data";

function text(value: unknown, at: string): string {
  if (typeof value !== "string" || !value.trim())
    throw Error(`${at}：需要非空字符串`);
  return value;
}
function mapping(value: unknown, at: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error(`${at}：需要映射`);
  return value as Record<string, unknown>;
}
function coordinate(value: unknown, at: string): Coordinate {
  return Object.fromEntries(
    Object.entries(mapping(value, at)).map(([axis, item]) => [
      axis,
      text(item, `${at}.${axis}`),
    ]),
  );
}
function cell(input: unknown, at: string): MorphologyCell {
  const row = object(input, at, ["coordinate", "pattern", "note"]);
  if (row.note !== undefined && typeof row.note !== "string")
    throw Error(`${at}.note：需要文本`);
  if (row.pattern === "—") throw Error(`${at}：暂不支持不适用标记`);
  return {
    coordinate: coordinate(row.coordinate, `${at}.coordinate`),
    pattern: text(row.pattern, `${at}.pattern`),
    note: row.note,
  };
}

/** 读取代码块内部的 YAML，不要求宿主提供路径。拒绝隐式类型、未知标签及别名展开。 */
export function decodeMorphology(
  source: string,
  registry: TemplateRegistry,
): MorphologyData {
  const doc = parseDocument(source, { strict: true, uniqueKeys: true });
  const issue = doc.errors[0] ?? doc.warnings[0];
  if (issue) throw Error(`形态 YAML：${issue.message}`);
  visit(doc, (_, node) => {
    if (
      isPair(node) &&
      (!isScalar(node.key) || typeof node.key.value !== "string")
    )
      throw Error("形态数据字段名必须为文本");
    if (isAlias(node)) throw Error("形态数据不允许 YAML 别名");
  });
  const root = object(doc.toJS({ maxAliasCount: 0 }), "形态块", [
    "schema",
    "spaces",
    "views",
  ]);
  if (root.schema !== 1) throw Error("不支持的形态数据版本，请保留原文");
  const byId = new Map<string, MorphologySpace>();
  for (const [index, input] of list(root.spaces, "spaces").entries()) {
    const at = `spaces[${index}]`;
    const row = object(input, at, [
      "id",
      "templateId",
      "templateVersion",
      "openValues",
      "cells",
    ]);
    const id = text(row.id, `${at}.id`);
    if (byId.has(id)) throw Error(`${at}：重复空间 ${id}`);
    const template = registry.resolveSaved(
      registry.features.languageId,
      text(row.templateId, `${at}.templateId`),
      text(row.templateVersion, `${at}.templateVersion`),
    );
    // 不经过 createLexeme：恢复时不能按当前默认模板补格位，也不能把原型再写一遍。
    const space = new MorphologySpace(id, template);
    if (row.openValues !== undefined) {
      for (const [axis, values] of Object.entries(
        mapping(row.openValues, `${at}.openValues`),
      )) {
        const ids = list(values, `${at}.openValues.${axis}`);
        if (!ids.length)
          throw Error(`${at}.openValues.${axis}：局部值列表为空`);
        for (const value of ids) space.addValue(axis, text(value, axis));
      }
    }
    space.record(
      list(row.cells, `${at}.cells`).map((c, i) =>
        cell(c, `${at}.cells[${i}]`),
      ),
    );
    byId.set(id, space);
  }
  if (!byId.size) throw Error("形态块至少需要一个空间");
  const spaces = [...byId.values()];
  if (root.views === undefined) return { spaces };
  const views = Object.fromEntries(
    Object.entries(mapping(root.views, "views")).map(([name, refs]) => {
      text(name, "视图名");
      return [
        name,
        list(refs, `views.${name}`).map((ref, i) => {
          const at = `views.${name}[${i}]`;
          const row = object(ref, at, ["spaceId", "coordinate"]);
          const spaceId = text(row.spaceId, at);
          const space = byId.get(spaceId);
          if (!space) throw Error(`${at}：引用了不存在的空间 ${spaceId}`);
          const position = coordinate(row.coordinate, at);
          space.get(position); // 检查坐标是否合法，而不是检查目标是否已有答案。
          return { spaceId, coordinate: position };
        }),
      ];
    }),
  );
  return { spaces, views };
}

/** 只输出版本、引用、局部取值与已录 cells。库中不保存渲染顺序或从词形推断的拼写。 */
export function encodeMorphology(
  data: MorphologyData,
  registry: TemplateRegistry,
): string {
  const spaces = data.spaces.map((space) => {
    const {
      id: templateId,
      languageId,
      version: templateVersion,
    } = space.template;
    registry.resolveSaved(languageId, templateId, templateVersion);
    const openValues = space.openValues;
    return {
      id: space.id,
      templateId,
      templateVersion,
      ...(Object.keys(openValues).length ? { openValues } : {}),
      cells: space.cells,
    };
  });
  const result = stringify(
    { schema: 1, spaces, views: data.views },
    { aliasDuplicateObjects: false, lineWidth: 0, blockQuote: false },
  );
  // 临时对象可能来自多个来源。以目标注册表复读，拒绝失效的视图、版本或重名空间。
  decodeMorphology(result, registry);
  return result;
}
