// 构建时由 esbuild 内嵌语言包原文。插件运行时不读取项目目录或覆盖知识库文件。
declare module "*.md" {
  const source: string;
  export default source;
}
declare module "*.yaml" {
  const source: string;
  export default source;
}
