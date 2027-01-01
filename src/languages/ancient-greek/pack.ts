import agreement from "../../../language-packs/grc/agreement.yaml";
import { loadAgreements } from "../../adapters/language-pack/agreement";
import { parse } from "yaml";
import editor from "../../../language-packs/grc/locales/editor.zh-CN.yaml";
import manifest from "../../../language-packs/grc/manifest.yaml";
import features from "../../../language-packs/grc/features.yaml";
import morphology from "../../../language-packs/grc/morphology.yaml";
import pos from "../../../language-packs/grc/pos.yaml";
import chinese from "../../../language-packs/grc/locales/zh-CN.yaml";
import { loadTemplates } from "../../adapters/language-pack/templates";
import { loadLabels } from "../../adapters/language-pack/labels";

// 首次渲染才解析语言包，不让单个包的定义错误影响插件其他功能的启动。
function load() {
  const { registry } = loadTemplates({ manifest, features, morphology, pos });
  const names = new Map(Object.entries<string>(parse(editor)));
  return {
    registry,
    agreements: loadAgreements(registry, agreement),
    name: (id: string) => names.get(id) ?? id,
    labels: loadLabels(registry.features, chinese),
  };
}
let context: ReturnType<typeof load> | undefined;
export function greekContext() {
  return (context ??= load());
}
