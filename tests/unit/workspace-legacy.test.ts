import assert from "node:assert/strict";
import { legacySample } from "../lab/legacy-sample";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import { DocumentDraft } from "../../src/application/document-session";
import {
  loadWorkspaceNote,
  saveWorkspaceNote,
} from "../../src/adapters/markdown/workspace-save";
import {
  originRecords,
  encodeOrigin,
} from "../../src/adapters/markdown/origins";
import { records } from "../../src/adapters/markdown/word-records";
import { referenceKey } from "../../src/domain/morphology/form-index";

const rules = { ...greekContext(), spellings: greekSpellings };
const load = (raw: string) => loadWorkspaceNote(raw, rules.registry, rules);
const to = { case: "dative", number: "singular" };
const ref = referenceKey({
  spaceId: "nominal",
  lexemeId: "lab-logos",
  coordinate: to,
});
for (const nl of ["\n", "\r\n"]) {
  const raw = legacySample.replace(/\n/g, nl);
  const draft = new DocumentDraft({ id: "sample", ...load(raw) });
  assert.deepEqual(draft.original.inheritedTags, ["名词", "阳性"]);
  assert.equal(draft.original.owners?.get("nominal"), "noun");
  assert(
    !draft.text.includes("languagePack") && !draft.text.includes("mousa:"),
  );
  assert.equal(saveWorkspaceNote(raw, raw, draft, rules), raw);
  draft.text += "\n[[第二变格法]]\n";
  draft.setForm("noun", {
    spaceId: "nominal",
    coordinates: [to],
    source: { at: { case: "genitive", number: "singular" }, move: true },
    pattern: "λόγῳ",
  });
  const changed = saveWorkspaceNote(raw, raw, draft, rules);
  const restored = load(changed);
  assert.equal(restored.morphology!.spaces.length, 1);
  assert.equal(restored.morphology!.spaces[0].get(to)?.pattern, "λόγῳ");
  assert.equal(records(changed, "mousa:word")[0].label, ref);
  assert.deepEqual(
    [...originRecords(changed)].map((o) => o.origin),
    [
      ["form", ref, "试读", "lab-1", 1],
      ["sense", "01", "试读", "lab-1", 1],
    ],
  );
  assert.equal(changed.split("# λόγος")[0], raw.split("# λόγος")[0]);
  assert.equal(restored.text, draft.text);
  draft.setForm("noun", {
    spaceId: "nominal",
    coordinates: [],
    source: { at: { case: "genitive", number: "singular" }, move: false },
    pattern: "λόγος",
  });
  assert.throws(() => saveWorkspaceNote(raw, raw, draft, rules), /已绑定/);
  const bad = raw + encodeOrigin(["form", ref, "试读", "lab-1", 1]);
  assert.throws(() => load(bad), /失效/);
  assert.throws(() => load(raw.split("```")[0]), /缺少形态块/);
  assert.throws(() => load(raw + "<!-- mousa:word ??? -->"), /连续尾部|损坏/);
}
assert.deepEqual(
  load(
    legacySample.replace("gender: masculine", "gender: [masculine, feminine]"),
  ).inheritedTags,
  ["名词", "通性"],
);
console.log(
  "PASS: P5 属性映射、原 ID 往返、移格同步词次和词形首见、不改变义项首见",
);
