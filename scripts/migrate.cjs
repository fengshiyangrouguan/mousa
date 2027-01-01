// 只对备份清单中已存在的课文和词条做同目录原子替换。恢复时也要核对当前内容，不能覆盖用户后续修改。
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { createHash, randomUUID } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const hash = (b) => createHash("sha256").update(b).digest("hex");
const read = (f) => fs.readFileSync(f);
const [mode, base, destination] = process.argv.slice(2);
assert(
  ["stage", "apply", "rollback", "rehearse"].includes(mode) &&
    base &&
    destination,
  "需要操作、备份目录和目标库",
);
const original = fs.realpathSync(path.join(base, "Original")),
  root = fs.realpathSync(destination);
assert.notEqual(original.toLowerCase(), root.toLowerCase());
const planFile = path.join(base, "plan.json");
function plan(folder) {
  return JSON.parse(
    execFileSync(process.execPath, [path.join(__dirname, "plan.cjs"), folder], {
      maxBuffer: 64 * 1024 * 1024,
      encoding: "utf8",
    }),
  );
}
const hashes = new Map(
  read(path.join(base, "SHA256.txt"))
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => [
      line.slice(66).replaceAll("\\", "/"),
      line.slice(0, 64).toLowerCase(),
    ]),
);
for (const [file, h] of hashes)
  assert.equal(hash(read(path.join(original, file))), h, file);
if (mode === "stage") {
  const data = plan(original);
  assert(data.files.length);
  fs.writeFileSync(planFile, JSON.stringify(data), { flag: "wx" });
  fs.writeFileSync(planFile + ".sha256", hash(read(planFile)), { flag: "wx" });
}
assert.equal(hash(read(planFile)), read(planFile + ".sha256").toString());
const data = JSON.parse(read(planFile));
const changes = data.files.map(({ path: file, raw }) => {
  assert(
    hashes.has(file) &&
      /^(01 Reading|02 Lexicon)\/.+\.md$/.test(file) &&
      !file.split("/").includes(".."),
  );
  const target = path.join(root, file);
  assert.equal(fs.realpathSync(target), target);
  const old = read(path.join(original, file));
  assert.equal(
    old.toString("utf8"),
    new TextDecoder("utf8", { fatal: true }).decode(old),
    "不自动移除 BOM",
  );
  return { target, old, next: Buffer.from(raw, "utf8") };
});
const rollback = mode === "rollback";
// 所有待写路径先检查一遍，单文件替换前再检查一次。若中途断电，重新运行 rollback 可恢复混合状态。
const pending = changes.filter(({ target, old, next }) => {
  const now = read(target);
  assert(now.equals(old) || now.equals(next), `发现并发修改：${target}`);
  return !now.equals(rollback ? old : next);
});
function replace(target, before, after) {
  const tmp = target + "." + randomUUID() + ".tmp";
  try {
    fs.writeFileSync(tmp, after, { flag: "wx", flush: true });
    assert(read(tmp).equals(after));
    assert(read(target).equals(before), target);
    fs.renameSync(tmp, target);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
const done = [];
const simulated = new Error("模拟中断");
if (mode === "rehearse")
  assert(pending.length === changes.length && path.basename(root) === "Trial");
try {
  for (const change of pending) {
    const { target, old, next } = change;
    replace(target, rollback ? next : old, rollback ? old : next);
    done.push(change);
    if (mode === "rehearse" && done.length === Math.ceil(pending.length / 2))
      throw simulated;
  }
  for (const { target, old, next } of changes)
    assert(read(target).equals(rollback ? old : next), target);
  if (!rollback) {
    const again = plan(root);
    assert.deepEqual(again.files, []);
    assert.deepEqual(again.counts, data.counts);
  }
  console.log(
    mode,
    pending.length,
    "files",
    rollback ? "restored" : data.counts,
  );
} catch (err) {
  const conflicts = [];
  for (const { target, old, next } of done.reverse()) {
    try {
      replace(target, rollback ? old : next, rollback ? next : old);
    } catch {
      conflicts.push(target);
    }
  }
  if (conflicts.length)
    throw new AggregateError(
      [err],
      `恢复冲突，需人工核实：${conflicts.join(", ")}`,
    );
  if (err !== simulated) throw err;
  for (const { target, old } of changes) assert(read(target).equals(old));
  console.log("模拟中断后字节级恢复成功", done.length);
}
