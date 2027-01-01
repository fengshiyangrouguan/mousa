import { formKey } from "../../languages/ancient-greek/normalization";

// 使用原始 UTF-16 区间做局部删除，不重新序列化其余记录，也不改变原文换行符。
export function records(raw: string) {
  const pattern = /^<!-- mousa:word (.+) -->(?:\r?\n|$)/gm;
  return [...raw.matchAll(pattern)].flatMap((m) => {
    try {
      const values = JSON.parse(m[1]);
      if (
        !Array.isArray(values) ||
        (values.length !== 4 &&
          !(values.length === 5 && /^\d+$/.test(values[4])))
      )
        return [];
      const [id, ordinal, form, label] = values as [
        string,
        number,
        string,
        string,
      ];
      if (
        typeof id === "string" &&
        Number.isInteger(ordinal) &&
        ordinal > 0 &&
        typeof form === "string" &&
        typeof label === "string"
      )
        return [
          {
            id,
            ordinal,
            form,
            label,
            sense: String(values[4] || ""),
            from: m.index!,
            to: m.index! + m[0].length,
          },
        ];
    } catch {
      /* 非法注释不参与索引，也不会成为删除目标。 */
    }
    return [];
  });
}
export type WordRecord = ReturnType<typeof records>[number];
export function sameOccurrence(
  id: string,
  word: { ordinal: number; form: string },
) {
  return (r: Pick<WordRecord, "id" | "ordinal" | "form">) =>
    r.id === id &&
    r.ordinal === word.ordinal &&
    formKey(r.form) === formKey(word.form);
}
