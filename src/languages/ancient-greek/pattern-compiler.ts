import { expandSegments } from "../../domain/morphology/expand";
import { patterns } from "./pattern-parser";

// 变体来自哪条声明、哪一步推导，保留在内存中；不把展开结果写回笔记。
export type Variant = {
  pattern: string;
  surface: string;
  enclitic: boolean;
  steps: string[];
};
export function* compile(cell: string): Generator<Variant> {
  for (const p of patterns(cell)) {
    for (const { surface, steps } of expandSegments(p.segments)) {
      if (!/^(?:\p{Script=Greek}\p{M}*)+['’ʼ᾽᾿]?$/u.test(surface)) continue;
      const base = { pattern: p.source, surface, enclitic: p.enclitic, steps };
      yield base;
      if (!p.enclitic) continue;
      // 只允许星号分支失去一个词重音。禁用全局去附标，气符、长短音、下标 iota 都要保留。
      const nfd = surface.normalize("NFD");
      if (nfd.match(/[\u0300\u0301\u0342]/g)?.length === 1)
        yield {
          ...base,
          surface: nfd.replace(/[\u0300\u0301\u0342]/, "").normalize("NFC"),
          steps: [...steps, "后附失重音"],
        };
    }
  }
}
