// 词性、默认色和预览词来自同一张表。只重建标记以后的发布区，保留手写的布局和纹理。
const fs = require("node:fs");
const YAML = require("yaml");
const markers = require("./markers.json");
const boundary =
  "/* 以下由 build-styles.cjs 自动生成，请修改 markers.json 或生成脚本。 */";
const base = fs.readFileSync("styles.css", "utf8").split(boundary)[0].trimEnd();
const patterns = Object.entries({
  slash: "右斜线",
  back: "左斜线",
  dots: "点阵",
  cross: "交叉网格",
  horizontal: "横纹",
  vertical: "竖纹",
  edge: "左侧短条",
  frame: "细框",
});
const settings = [
  {
    id: "mousa-show-dual",
    type: "class-toggle",
    title: "显示双数",
    description:
      "控制词条表格与新词形录入菜单。隐藏不删除已填词形，也不影响识别和消歧。",
    default: true,
  },
  {
    id: "mousa-guide",
    type: "info-text",
    title: "本课生词常亮，旧词悬停时显示",
    description:
      "辅助纹理默认关闭，关闭不会清除已选颜色或纹理。可在命令面板运行「Moûsa: 预览词性荧光笔」。",
  },
];
const rules = [];
Object.entries(markers).forEach(([title, { id, color }], i) => {
  const options = patterns.map(([key, label]) => ({
    label,
    value: `mousa-${id}-${key}`,
  }));
  const initial = i % patterns.length;
  settings.push(
    {
      id: `mousa-pos-${id}`,
      title,
      type: "heading",
      level: 2,
      collapsed: true,
    },
    {
      id: `mousa-ink-${id}`,
      title: "荧光笔颜色",
      type: "variable-color",
      format: "rgb-values",
      default: color,
    },
    {
      id: `mousa-aid-${id}`,
      title: "启用辅助纹理",
      type: "class-toggle",
      default: false,
    },
    {
      id: `mousa-texture-${id}`,
      title: "纹理样式",
      type: "class-select",
      allowEmpty: false,
      default: options[initial].value,
      options,
    },
  );
  // 颜色和纹理分离。未安装 Style Settings 时回退原配色；未保存选择时仍可启用默认纹理。
  const mark = `.mousa-form-highlight[data-mousa-pos="${id}"]`;
  const rgb = color
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16))
    .join(", ");
  rules.push(`${mark} { --ink: var(--mousa-ink-${id}, ${rgb}); }`);
  const gate = `body.mousa-aid-${id}`;
  rules.push(
    `${gate} ${mark} { --mousa-pattern: var(--mousa-${patterns[initial][0]}); }`,
  );
  patterns.forEach(([key], n) =>
    rules.push(
      `${gate}.${options[n].value} ${mark} { --mousa-pattern: var(--mousa-${key}); }`,
    ),
  );
});
const block = YAML.stringify(
  { name: "Moûsa · 词性荧光笔", id: "mousa-markers", settings },
  { lineWidth: 0 },
);
fs.writeFileSync(
  "styles.css",
  `${base}\n\n${boundary}\n/* @settings\n${block}*/\n${rules.join("\n")}\n`,
  "utf8",
);
