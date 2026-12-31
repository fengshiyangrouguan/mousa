import { readFileSync } from "node:fs";
// 使用真实语言包：若模板、译名、旧样式标识漂移，测试应在发布前发现。
export const readGreek = (path: string) =>
  readFileSync(`language-packs/grc/${path}.yaml`, "utf8");
export const greekSource = {
  manifest: readGreek("manifest"),
  features: readGreek("features"),
  morphology: readGreek("morphology"),
  pos: readGreek("pos"),
};
