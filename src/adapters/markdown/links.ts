// 旧关系表使用文件名和双链目标作为查询键，去掉显示别名和锚点后再比较。
// 这里不解析文件路径歧义，也不把名称当作新模型的稳定 ID。
export function key(path: string) {
  return path.trim().split("/").pop()!.replace(/\.md$/, "").normalize("NFC");
}
export function target(s: any) {
  return key(
    String(s || "")
      .replace(/^\[\[/, "")
      .split(/[\]#|]/)[0],
  );
}
