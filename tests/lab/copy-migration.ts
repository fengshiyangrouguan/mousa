import { parse, stringify } from "yaml";
import assert from "node:assert/strict";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import { workspaceSpace } from "../../src/application/workspace-morphology";
import { DocumentDraft } from "../../src/application/document-session";
import { workspaceBody } from "../../src/adapters/markdown/workspace-body";
import {
  legacyHeader,
  legacyTags,
} from "../../src/adapters/markdown/workspace-legacy";
import { editMorphology } from "../../src/adapters/markdown/morphology-block";
import { moveReferences } from "../../src/adapters/markdown/move-references";
import { referenceKey } from "../../src/domain/morphology/form-index";
import { featureLabel } from "../../src/presentation/localization";
import { workspaceFacts } from "../../src/adapters/markdown/workspace-reading";
import {
  loadWorkspaceNote,
  saveWorkspaceNote,
} from "../../src/adapters/markdown/workspace-save";
import { passage } from "./reading";
import { renderEntryTables } from "../../src/ui/morphology/entry-renderer";
import { greekEntryLayout } from "../../src/languages/ancient-greek/entry-layout";
import { workspaceOwner } from "../../src/application/workspace-morphology";
const rules = { ...greekContext(), spellings: greekSpellings };
const { registry, labels, name } = rules;
export { passage };
/** 只生成候选文本，调用者必须在新副本中发布。未知字段、注释或冲突一律中止。 */
export function migrate(raw: string, root: HTMLElement, basename: string) {
  const split = workspaceBody(raw, registry),
    old = legacyHeader(split.body, registry, split.morphology);
  if (!old || !split.morphology) throw Error("要求 P5 词条");
  const meta = parse(old.header.split(/\r?\n/).slice(1, -2).join("\n"));
  const keys = ["首见单元", "首见例句", "学习日期"];
  const allowed = new Set([
    ...keys,
    "tags",
    "lemma",
    "初见词形",
    "首见时间",
    "状态",
    "id",
    "languagePack",
    "partOfSpeech",
    "properties",
  ]);
  if (
    Object.keys(meta).some((k) => !allowed.has(k)) ||
    !old.title ||
    (old.title !== meta.lemma && old.title !== basename) ||
    !keys.every((k) => meta[k])
  )
    throw Error("属性或词头需要人工核对");
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  // 从源库新建副本时直接生成原生标签，不再往个人正文中插入分类行。
  const tags = legacyTags(old, name, labels);
  if (old.properties.declension)
    tags.push(
      featureLabel(labels, labels, "declension", old.properties.declension),
    );
  if (meta.tags !== undefined) {
    if (
      !Array.isArray(meta.tags) ||
      !meta.tags.every((t: unknown) => typeof t === "string")
    )
      throw Error("请先核对自定义标签");
    for (const t of meta.tags) if (!tags.includes(t)) tags.push(t);
  }
  const front = stringify(
    { ...Object.fromEntries(keys.map((k) => [k, meta[k]])), tags },
    { lineWidth: 0 },
  ).replace(/\n/g, nl);
  const body = `---${nl}${front}---${nl}${old.text}`;
  const before = workspaceFacts(raw, rules);
  const refs = new Map<string, string>();
  let result = split.join(body, raw);
  result = editMorphology(result, result, registry, (data) => {
    const ids = new Map<string, string>();
    data.spaces = data.spaces.map((space) => {
      const next = workspaceSpace(
        registry,
        old.owners.get(space.id)!,
        space.template.id,
      );
      ids.set(space.id, next.id);
      for (const [axis, values] of Object.entries(space.openValues))
        for (const value of values) next.addValue(axis, value);
      next.record(space.cells);
      for (const { coordinate } of space.cells) {
        const ref = (spaceId: string) =>
          referenceKey({ spaceId, coordinate, lexemeId: old.id });
        refs.set(ref(space.id), ref(next.id));
      }
      return next;
    });
    if (data.views)
      data.views = Object.fromEntries(
        Object.entries(data.views).map(([key, rows]) => [
          key,
          rows.map((row) => ({ ...row, spaceId: ids.get(row.spaceId)! })),
        ]),
      );
    const used = Object.values(data.views ?? {}).flat();
    const kept = data.spaces.filter(
      (s) => s.cells.length || used.some((r) => r.spaceId === s.id),
    );
    if (kept.length) data.spaces = kept;
  });
  for (const [ref, next] of refs) result = moveReferences(result, ref, next);
  result = result.trimEnd() + nl + `<!-- mousa:id ${old.id} -->` + nl;
  const after = workspaceFacts(result, rules);
  const note = loadWorkspaceNote(result, registry, rules);
  assert.equal(note.text, body.replace(/\r\n/g, "\n"));
  assert.equal(before.id, after.id);
  assert.deepEqual(
    after.meanings.map((s) => [s.id, s.zh, s.en]),
    before.meanings.map((s) => [s.id, s.zh, s.en]),
  );
  assert.deepEqual(
    after.words.map((w) => [w.id, w.ordinal, w.form, w.sense, w.label]),
    before.words.map((w) => [
      w.id,
      w.ordinal,
      w.form,
      w.sense,
      refs.get(w.label) ?? w.label,
    ]),
  );
  assert.deepEqual(
    after.origins,
    before.origins.map(([k, v, ...more]) => [
      k,
      k === "form" ? refs.get(v) : v,
      ...more,
    ]),
  );
  assert.equal(after.forms.size, before.forms.size);
  for (const [key, items] of before.forms)
    assert.deepEqual(
      after.forms.get(key)?.map((a) => [a.label, a.ref]),
      items.map((a) => [a.label, refs.get(a.ref)]),
    );
  assert.equal(
    saveWorkspaceNote(
      result,
      result,
      new DocumentDraft({ ...note, id: old.id }),
      rules,
    ),
    result,
  );
  const data = note.morphology!;
  renderEntryTables(root, data, rules, greekEntryLayout, true, (id) =>
    workspaceOwner(
      registry,
      data.spaces.find((s) => s.id === id)!,
    ),
  );
  for (const space of data.spaces)
    for (const cell of space.cells)
      assert(root.textContent?.includes(cell.pattern));
  return {
    result,
    after,
    cells: refs.size,
    titleDiff: meta.lemma !== old.title,
  };
}
