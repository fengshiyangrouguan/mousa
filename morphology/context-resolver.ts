import { formKey } from "./normalization";
// 只回退末音节上额外的锐音。原来的重音必须仍在，且恢复结果必须精确命中已学表。
// 调用方另行检查右邻是否为已确定的后附形式；不跨标点、不递归推导连续后附词。
export function hostForm(form: string) {
  const nfd = form.normalize("NFD");
  if (nfd.match(/[\u0300\u0301\u0342]/g)?.length !== 2) return;
  const pos = nfd.lastIndexOf("\u0301");
  if (pos < 0 || /[αεηιουω]/iu.test(nfd.slice(pos + 1))) return;
  const head = nfd.slice(0, pos);
  if (!/[αεηιουω]\p{M}*$/iu.test(head) || !/[\u0301\u0342]/.test(head)) return;
  return formKey(head + nfd.slice(pos + 1));
}
