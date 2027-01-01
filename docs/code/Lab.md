# 08 · 从一次查询到自己的第一个命令

[上一章](Graph.md) · [API 索引](API.md) · [首页](../../README.md)

## 实验一：不启动 Obsidian，检查索引、声明和汇总

在仓库根目录、已经安装项目依赖的环境里，把下段保存为 UTF-8 的 `lab.cjs`，执行 `node lab.cjs`。这里不用 `require('./main.js')`，因为入口依赖宿主。我们让项目自己的 esbuild 只打包三个模块及其依赖，`write:false` 将结果留在内存中。`new Function` 只用于执行本地可信源码，不要把笔记内容当代码传进去。实验不读取知识库，也不会重建正式包。

```js
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
// 入口放在仓库根目录，从仓库根目录引用 src 内的实际实现。
const bundle = esbuild.buildSync({
  stdin: { contents: `export * from './src/adapters/markdown/reading-text'; export * from './src/application/lesson';
                     export * from './src/ui/reading/reading-renderer';`,
           resolveDir: process.cwd(), loader: 'ts' },
  loader: {'.yaml':'text','.md':'text'}, bundle: true, platform: 'node', format: 'cjs', write: false,
});
const mod = { exports: {} };
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require);
const { Relations, tokens, projection, sentences, page, lessonReadings, summarize } = mod.exports;
// 对照第二章：别名的屏幕位置与源文档位置不同。
const line = 'ὁ [[ἀγρός|ἀγρῷ]]';
console.log(tokens(line)[1], projection(line));
// 只造一个词条，没有人工消歧、例句或语法文档。
const db = new Relations([], [{
  name: 'εἰμί', meta: { 首见单元:'实验' },
  raw: ['---','tags: [动词]','---','# εἰμί','```mousa-morphology','schema: 1','spaces:',
        '  - id: pos:verb:finite-verb','    templateId: finite-verb','    templateVersion: "1"','    cells:',
        '      - coordinate: {tense: present, voice: active, mood: indicative, person: third, number: singular}',
        '        pattern: ἐστί(ν)*','```','<!-- mousa:id lab -->'].join('\n'),
}], []);
const raw = page('实验','ἐστιν ἐστι. ^lx-123','2026-12-31');
const row = sentences(raw)[0];
const words = tokens(row.line);
assert.equal(words.length, 2);
for (const word of words) {
  // 解析得到词条不等于人工指定了格位，所以不能用 label 判断命中。
  const hit = db.index.resolveWord(word, row.id);
  assert.equal(hit.entry.name, 'εἰμί');
  assert.equal(hit.label, '');
  const [decl] = lessonReadings(db.index, hit.entry, word, row.id, '实验', '01');
  assert.equal(decl.form, 'ἐστί(ν)*');
  console.log(word.form, hit.entry.name, decl);
}
// 既要真的写出了生词，也要保证重复生成不会累加。
const updated = summarize('实验', raw, db);
assert.ok(updated.includes('εἰμί'));
assert.equal(summarize('实验', updated, db), updated);
console.log(updated);
```

观察输出时依次比较 `word.form`、`hit.entry.name`、`decl.form` 和 `decl.labels`。第一列随原文变化，第二列是同一个词条，第三列保留输入语法，第四列来自坐标的显示译名。现在只把表格里的 `(ν)` 改成 `ν`，不要改课文，再运行。预期第二个词无法解析，访问 `hit.entry` 时失败。要定位是哪层丢失了它，在循环里打印 `db.index.get(word.form)`，再比较 `matches(word,row.id)`。这比在悬浮卡片里看空字段更早暴露问题。

## 实验二：加一个只报告当前句命中数的命令

这是练习补丁，**当前插件并未注册这个命令**。在 [main.ts](../../src/main.ts) 的 `onload()` 里找到局部函数 `const action = ...`，放在它定义结束以后、同一作用域内。`Notice` 和 `tokens` 已被入口使用。不要把它放进 `wordAt`，否则可能每打开一次词条框就注册一次命令。

```ts
action('inspect-sentence', '检查当前句的词条命中数', async (v) => {
  // 先取得光标所在块的快照。标题、笔记和汇总区不一定有句块。
  const { row } = this.context(v);
  if (!row) throw Error('请把光标放在带块编号的课文句子内');
  const index = await this.index();
  const words = tokens(row.line);
  // 按词次计数，保留后词上下文；不写入人工选择，也不指定义项。
  const count = words.filter(w => index.resolveWord(w, row.id)).length;
  new Notice(`索引可确定词条：${count} / ${words.length}`);
});
```

`action` 封装的是 `editorCallback`，所以在编辑视图验收。这个数字只反映索引解析，不承诺和旧双链、未消歧候选或本课生词数一致。先用同一个词重复两次，再加一个从未收录的词，分母应增加一而分子不变。随后把光标放到个人笔记，应收到提示而不产生写入。若要支持阅读视图，首先定义「当前句」从哪里来；没有编辑器光标时，应该从 `PickRange` 取得明确的操作目标，而非读取最后一次光标。

## 改完怎样验证

在仓库根目录用 `npm run typecheck` 做严格检查，或用 `npm test` 运行类型检查、单元测试和从当前源码隔离构建的集成测试。后者不覆盖仓库里的发布包，样式断言读取当前 `styles.css`。修改样式生成器后先执行 `npm run build`。`node test.cjs` 则只检验已有发布包。

读 [隔离构建入口](../../scripts/test.cjs) 和 [集成测试](../../tests/integration/plugin.cjs) 时先找 `esbuild`、`obsidian` 和 `jsdom`，确认哪些行为来自真实源码、哪些由测试替身提供。调试表单保存，至少设三个断点：打开时的 `wordAt`，用户确认的按钮回调，以及最终 `process` 的比较函数。用测试库在弹窗打开期间修改一次源文档，核对旧快照是否被拒绝。测试替身不能证明真实窗口的选择、输入法、浮层位置或主题样式正确；这些应在独立测试库里手动验证，并在前后比较 Markdown 差异。
