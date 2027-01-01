import type { EntryLayout } from "../../presentation/entry-tables";

/** 教材列序属于语言的展示约定，不重排语言包枚举，也不改动已有词形的引用。 */
export const greekEntryLayout: EntryLayout = {
  groups: {
    mood: ["indicative", "imperative", "subjunctive", "optative"],
    gender: ["masculine", "feminine", "neuter"],
  },
  optional: { axis: "number", value: "dual" },
  titles: new Set(["participle", "infinitive"]),
};
