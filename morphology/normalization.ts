// 纯文本层：所有偏移均按原始 UTF-16 计数，与编辑器一致。只在比较键上归一化，绝不重写希腊语原文。
export const norm = (s: string) => s.trim().normalize("NFC");
// 只给词形索引使用，不能拿它改写 lemma、文件名或用户选中的原文。
// 先拆开多调字符，把重音符 U+0300 统一为锐音符 U+0301；保留位置、气符、
// 扬抑符、分音符及下标 iota。大小写转换后再统一词尾 sigma，避免全大写漏查。
export const formKey = (s: string) =>
  s
    .trim()
    .normalize("NFD")
    .toLowerCase()
    .replace(/ς/g, "σ")
    .replace(/\u0300/g, "\u0301")
    .normalize("NFC");
