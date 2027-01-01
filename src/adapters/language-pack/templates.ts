import { object, list } from "../yaml-fields";
import { parse } from "yaml";
import {
  checkId,
  type DimensionDefinition,
  type PropertyDefinition,
} from "../../domain/schema/feature";
import {
  TemplateRegistry,
  type MorphologyTemplate,
} from "../../domain/schema/templates";
import { loadFeatures } from "./features";

// 先检查 YAML 容器，再检查跨文件引用。位置包含源文件与下标，拼错字段不能被当成默认值。
function id(value: unknown, path: string): string {
  checkId(value, path);
  return value;
}
function ids(value: unknown, path: string) {
  return list(value, path).map((v) => id(v, path));
}
function axis(input: unknown, path: string): DimensionDefinition {
  if (typeof input === "string") return { feature: id(input, path) };
  const row = object(input, path, ["feature", "allowedValues"]);
  return {
    feature: id(row.feature, path),
    allowedValues:
      row.allowedValues === undefined
        ? undefined
        : ids(row.allowedValues, path),
  };
}
function property(input: unknown, path: string): PropertyDefinition {
  if (typeof input === "string") return { feature: id(input, path) };
  const row = object(input, path, ["feature", "required", "options"]);
  if (row.required !== undefined && typeof row.required !== "boolean")
    throw new Error(`${path}.required：需要布尔值`);
  const options =
    row.options === undefined
      ? undefined
      : list(row.options, path).map((v) =>
          Array.isArray(v) ? ids(v, path) : id(v, path),
        );
  return { feature: id(row.feature, path), required: row.required, options };
}
function morphology(input: unknown, index: number): MorphologyTemplate {
  const path = `morphology.yaml[${index}]`;
  const row = object(input, path, [
    "id",
    "dimensions",
    "layout",
    "initialization",
    "analysisOrder",
    "exclude",
  ]);
  const layout = object(row.layout, `${path}.layout`, [
    "rows",
    "columns",
    "slices",
    "formAxis",
    "sections",
  ]);
  let initialization: MorphologyTemplate["initialization"];
  if (row.initialization !== undefined) {
    const init = object(row.initialization, `${path}.initialization`, [
      "axis",
      "value",
      "source",
    ]);
    if (init.source !== "lemma") throw new Error(`${path}：未知的初始化来源`);
    initialization = {
      axis: id(init.axis, path),
      value: id(init.value, path),
      source: init.source,
    };
  }
  return {
    id: id(row.id, path),
    initialization,
    exclude:
      row.exclude === undefined
        ? []
        : list(row.exclude, `${path}.exclude`).map((item, i) => {
            const at = `${path}.exclude[${i}]`;
            const fields = object(item, at, Object.keys(item ?? {}));
            return Object.fromEntries(
              Object.entries(fields).map(([key, value]) => [
                id(key, at),
                ids(value, `${at}.${key}`),
              ]),
            );
          }),
    dimensions: list(row.dimensions, path).map((v) =>
      axis(v, `${path}.dimensions`),
    ),
    analysisOrder: ids(row.analysisOrder, `${path}.analysisOrder`),
    layout: {
      formAxis:
        layout.formAxis === undefined ? undefined : id(layout.formAxis, path),
      rows: id(layout.rows, path),
      columns:
        layout.columns === undefined ? undefined : id(layout.columns, path),
      slices: layout.slices === undefined ? [] : ids(layout.slices, path),
      sections: layout.sections === undefined ? [] : ids(layout.sections, path),
    },
  };
}

/** 入口接收文本而非文件路径。旧荧光笔的 marker 映射停留在适配层，不参与形态身份。 */
export function loadTemplates(source: {
  manifest: string;
  features: string;
  morphology: string;
  pos: string;
}) {
  const manifest = object(parse(source.manifest), "manifest.yaml", [
    "id",
    "version",
  ]);
  if (typeof manifest.version !== "string")
    throw new Error("manifest.yaml：兼容版本须为字符串");
  const features = loadFeatures(
    id(manifest.id, "manifest.yaml"),
    source.features,
  );
  const templates = list(parse(source.morphology), "morphology.yaml").map(
    morphology,
  );
  const markers = new Map<string, string>();
  const parts = list(parse(source.pos), "pos.yaml").map((input, index) => {
    const path = `pos.yaml[${index}]`;
    const row = object(input, path, [
      "id",
      "marker",
      "properties",
      "morphology",
    ]);
    const name = id(row.id, path);
    const marker = row.marker === undefined ? name : id(row.marker, path);
    if (markers.has(marker)) throw new Error(`${path}：重复样式标识 ${marker}`);
    markers.set(marker, name);
    return {
      id: name,
      morphology: ids(row.morphology, path),
      properties:
        row.properties === undefined
          ? []
          : list(row.properties, path).map((v) =>
              property(v, `${path}.properties`),
            ),
    };
  });
  return {
    registry: new TemplateRegistry(
      features,
      manifest.version,
      templates,
      parts,
    ),
    markers,
  };
}
