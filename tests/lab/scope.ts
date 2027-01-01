/** 验收副本使用独立构建常量，普通 Lab 和测试始终只访问试读目录。
 * 副本插件额外检查宿主路径，避免误安装到正式库后获得写入口。 */
declare const MOUSA_COPY: string;
export const copyPath = typeof MOUSA_COPY === "string" ? MOUSA_COPY : "";
export function isLesson(path?: string): path is string {
  return copyPath
    ? !!path?.startsWith("01 Reading/") && path.endsWith(".md")
    : path === "试读.md";
}
