import { formKey } from "./normalization";

// 检索可以宽松匹配：忽略附标，允许输入拉丁转写。这个键绝不用于自动识别或写入。
const latin: Record<string, string> = {
  α: "a",
  β: "b",
  γ: "g",
  δ: "d",
  ε: "e",
  ζ: "z",
  η: "e",
  θ: "th",
  ι: "i",
  κ: "k",
  λ: "l",
  μ: "m",
  ν: "n",
  ξ: "x",
  ο: "o",
  π: "p",
  ρ: "r",
  σ: "s",
  τ: "t",
  υ: "u",
  φ: "ph",
  χ: "kh",
  ψ: "ps",
  ω: "o",
};
export function searchKey(value: string) {
  return formKey(value)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[α-ω]/g, (c) => latin[c] || c);
}
