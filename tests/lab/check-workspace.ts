import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { workspaceOwner } from "../../src/application/workspace-morphology";
import { DocumentDraft } from "../../src/application/document-session";
import {
  loadWorkspaceNote,
  saveWorkspaceNote,
} from "../../src/adapters/markdown/workspace-save";
import { greekContext } from "../../src/languages/ancient-greek/pack";
import { greekSpellings } from "../../src/languages/ancient-greek/input";
import { projectSpace } from "../../src/domain/morphology/projection";
import { isOpenList } from "../../src/domain/morphology/record-draft";
import { records } from "../../src/adapters/markdown/word-records";
import { tagFields } from "../../src/adapters/markdown/workspace-tags";
import { workspaceFacts } from "../../src/adapters/markdown/workspace-reading";
import { originRecords } from "../../src/adapters/markdown/origins";

/** 只在内存副本中逐格尝试移到同一切片的空位，验证引用，不推断任何实际的语言知识。 */
const root = process.argv[2];
const rules = { ...greekContext(), spellings: greekSpellings };
const load = (raw: string) => loadWorkspaceNote(raw, rules.registry, rules);
const stats = {
  files: 0,
  exact: 0,
  tagRoundTrips: 0,
  moves: 0,
  words: 0,
  origins: 0,
  skipped: 0,
  failed: 0,
};
for (const file of readdirSync(root).filter((f) => f.endsWith(".md"))) {
  stats.files++;
  try {
    const raw = readFileSync(join(root, file), "utf8");
    const doc = load(raw);
    assert.equal(
      saveWorkspaceNote(
        raw,
        raw,
        new DocumentDraft({ id: file, ...doc }),
        rules,
      ) === raw,
      true,
    );
    stats.exact++;
    // 在内存中模拟从旧分类行保存到原生属性，再重读整个词条。比较事实而非行号，
    // 因为插入属性会改变正文偏移，但绝不能改变义项、词次、形态引用或首见。
    if (!doc.inheritedTags) {
      const trial = new DocumentDraft({ id: file, ...doc });
      const fields = tagFields(trial.text);
      trial.text = fields.write(fields.tags);
      const saved = saveWorkspaceNote(raw, raw, trial, rules);
      const next = tagFields(load(saved).text);
      assert.deepEqual(next.tags, fields.tags);
      assert.equal(next.write(next.tags), trial.text);
      const facts = (text: string) => {
        const f = workspaceFacts(text, rules);
        return [
          f.id,
          f.forms,
          f.meanings.map(({ id, zh, en }) => [id, zh, en]),
          f.words.map(({ id, ordinal, form, sense, label }) => [
            id,
            ordinal,
            form,
            sense,
            label,
          ]),
          originRecords(text),
        ];
      };
      assert.deepEqual(facts(saved), facts(raw));
      stats.tagRoundTrips++;
    }
    for (const space of doc.morphology?.spaces ?? [])
      for (const cell of space.cells) {
        const { layout } = space.template;
        const owner =
          doc.owners?.get(space.id) ?? workspaceOwner(rules.registry, space);
        if (isOpenList(space) || !layout.columns || !owner) {
          stats.skipped++;
          continue;
        }
        const focus = Object.fromEntries(
          [...layout.slices, ...layout.sections].map((key) => [
            key,
            cell.coordinate[key],
          ]),
        );
        const [grid] = projectSpace(space, focus);
        const to = grid.rows
          .flatMap((row) =>
            grid.columns.map((col) => ({
              ...focus,
              [layout.rows]: row,
              [layout.columns!]: col,
            })),
          )
          .find((c) => !space.get(c));
        if (!to) {
          stats.skipped++;
          continue;
        }
        const draft = new DocumentDraft({ id: file, ...doc });
        draft.setForm(owner, {
          spaceId: space.id,
          pattern: cell.pattern,
          coordinates: [to],
          source: { at: cell.coordinate, move: true },
        });
        const output = saveWorkspaceNote(raw, raw, draft, rules);
        const restored = load(output).morphology!.spaces.find(
          (s) => s.id === space.id,
        )!;
        assert.equal(restored.get(cell.coordinate), undefined);
        assert.equal(restored.get(to)?.pattern, cell.pattern);
        const words = records(raw, "mousa:word"),
          after = records(output, "mousa:word");
        assert.equal(words.length, after.length);
        const origins = [...originRecords(raw)],
          next = [...originRecords(output)];
        assert.equal(origins.length, next.length);
        stats.words += words.filter(
          (w, i) => w.label !== after[i].label,
        ).length;
        stats.origins += origins.filter(
          (o, i) => o.origin[1] !== next[i].origin[1],
        ).length;
        stats.moves++;
      }
  } catch (error) {
    stats.failed++;
    console.error(file, String(error).slice(0, 100));
  }
}
console.log(stats);
if (!stats.files || stats.failed) process.exitCode = 1;
