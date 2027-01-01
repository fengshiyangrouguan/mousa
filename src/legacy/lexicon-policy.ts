// 仅收录是一种完整的学习结果，不代表等待分析。
export const collectOnly = "仅收录";

// 录入表单与悬浮卡共用同一个判断。代词与形容词、冠词一样，性只属于具体格位，
// 不给整个词条指定单一的性或变格法；此处不改变变格表和范式关联。
export const hasNominalFields = (kind: string) =>
  ["名词", "数词"].includes(kind);
