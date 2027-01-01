import { compile } from "./pattern-compiler";
import { formKey } from "./normalization";

/** 索引允许从旧表中跳过无效分支，而交互写入必须逐项校验，避免只保存一半可识别的表达式。 */
export function greekSpellings(pattern: string) {
  const keys = new Set<string>();
  for (const part of pattern.split(/[,，、/／]/)) {
    const forms = [...compile(part)];
    if (!forms.length) throw Error(`无效的希腊语词形：${part || "空分支"}`);
    for (const { surface } of forms) keys.add(formKey(surface));
  }
  return keys;
}
