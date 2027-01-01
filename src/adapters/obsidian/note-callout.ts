import type { Editor, Plugin } from "obsidian";

/** 编辑器提供 LF 换行。只补齐缺少的段落边界，选区内的空行也必须留在引用中。 */
export function noteEdit(raw: string, start: number, end: number) {
  const before = raw.slice(0, start),
    after = raw.slice(end);
  const left =
    !before || before.endsWith("\n\n")
      ? ""
      : before.endsWith("\n")
        ? "\n"
        : "\n\n";
  const right =
    !after || after.startsWith("\n\n")
      ? ""
      : after.startsWith("\n")
        ? "\n"
        : "\n\n";
  const content = raw
    .slice(start, end)
    .split("\n")
    .map((line) => "> " + line)
    .join("\n");
  const block = left + "> [!note]\n" + content;
  return { text: block + right, cursor: start + block.length };
}

function insertNote(editor: Editor) {
  const from = editor.getCursor("from"),
    to = editor.getCursor("to");
  const { text, cursor } = noteEdit(
    editor.getValue(),
    editor.posToOffset(from),
    editor.posToOffset(to),
  );
  // 仅一次文档变更；目标偏移在变更后再解析，避免跨行或行尾插入时被截短。
  editor.replaceRange(text, from, to);
  editor.setCursor(editor.offsetToPos(cursor));
  editor.focus();
}
export function registerNoteMenu(plugin: Plugin) {
  plugin.registerEvent(
    plugin.app.workspace.on("editor-menu", (menu, editor) => {
      menu.addItem((item) =>
        item
          .setTitle("插入一条注释")
          .setIcon("sticky-note")
          .onClick(() => insertNote(editor)),
      );
    }),
  );
}
