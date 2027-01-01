import { EditorView } from "@codemirror/view";
import {
  editorInfoField,
  Menu,
  TFile,
  TFolder,
  type Editor,
  type MenuItem,
  type Plugin,
} from "obsidian";
import defaults from "../../../note-targets.yaml";
import { Box, problem } from "../../ui/components/box";
import {
  linkedContent,
  linkedPath,
  linkRange,
  parseTargets,
  type NoteTarget,
} from "../markdown/linked-note";

/** 本地注册表优先；只安装 main.js 的用户也能直接用内置的默认菜单。 */
export async function registerLinkedNotes(plugin: Plugin) {
  const { app } = plugin,
    { vault } = app;
  const config = `${plugin.manifest?.dir}/note-targets.yaml`;
  let targets: NoteTarget[];
  try {
    const custom = plugin.manifest?.dir && (await vault.adapter.exists(config));
    targets = parseTargets(
      custom ? await vault.adapter.read(config) : defaults,
    );
  } catch (e) {
    problem(`note-targets.yaml 读取失败，已停用新建并链接菜单：${e}`);
    return;
  }

  // editor-menu 不提供鼠标坐标。捕获阶段先向当前 CodeMirror 查询位置，
  // 再交给同一次右键事件。键盘菜单不能沿用上一次鼠标点击的位置。
  const hits = new WeakMap<Editor, number>();
  plugin.registerEvent(
    app.workspace.on("editor-menu", (menu, editor, info) => {
      const source = info?.file;
      if (!source) return;
      const path = source.path,
        raw = editor.getValue();
      const range = linkRange(
        raw,
        editor.posToOffset(editor.getCursor("from")),
        editor.posToOffset(editor.getCursor("to")),
        hits.get(editor),
      );
      const unchanged = () =>
        info.file === source &&
        source.path === path &&
        vault.getAbstractFileByPath(path) === source &&
        (!info.editor || info.editor === editor) &&
        editor.getValue() === raw;

      function open(target: NoteTarget) {
        const box = new Box(app, `新建并链接 · ${target.label}`);
        const input = box.input("笔记名", range.name);
        box.note(
          `目录：${target.folder}　标签：${target.tags.map((t) => "#" + t).join(" ")}`,
        );
        const save = box.button("新建并链接", async () => {
          const dest = linkedPath(target, input.value);
          if (!unchanged()) throw Error("原笔记已改变，请重新右键选择位置");
          let file = vault.getAbstractFileByPath(dest);
          if (file === source) throw Error("请选择其他笔记名");
          if (!file) {
            const folder = vault.getAbstractFileByPath(target.folder);
            if (!folder) await vault.createFolder(target.folder);
            else if (!(folder instanceof TFolder))
              throw Error("目标目录被同名文件占用");
            if (!unchanged()) throw Error("原笔记已改变，请重新右键选择位置");
            file = await vault.create(dest, linkedContent(target));
          }
          if (!(file instanceof TFile)) throw Error("目标不是笔记");
          // 建文件是异步的，不能把迟到的链接插到刚切换的另一篇笔记中。
          if (!unchanged())
            throw Error(`原笔记已改变，未插入链接。目标笔记已保留：${dest}`);
          // 新建后缓存可能尚未刷新。若短名仍指向别处，显式使用库内完整路径。
          const short = app.metadataCache.fileToLinktext(file, path, true);
          const resolved = app.metadataCache.getFirstLinkpathDest(short, path);
          const text = resolved && resolved !== file ? file.path.slice(0, -3) : short;
          const alias = range.name || file.basename;
          const link = text === alias ? `[[${text}]]` : `[[${text}|${alias}]]`;
          editor.replaceRange(
            link,
            editor.offsetToPos(range.start),
            editor.offsetToPos(range.end),
          );
          editor.setCursor(editor.offsetToPos(range.start + link.length));
          editor.focus();
        });
        const refresh = () => {
          let exists = false;
          try {
            exists =
              vault.getAbstractFileByPath(
                linkedPath(target, input.value),
              ) instanceof TFile;
          } catch {
            /* 输入尚未完成，提交时再提示具体原因。 */
          }
          save.textContent = exists ? "链接已有笔记" : "新建并链接";
        };
        refresh();
        input.oninput = refresh;
        input.onkeydown = (e) => {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            save.click();
          }
        };
        box.open();
        input.focus();
        input.select();
      }
      const fill = (sub: Menu) => {
        for (const target of targets)
          sub.addItem((i) =>
            i.setTitle(target.label).onClick(() => open(target)),
          );
      };
      menu.addItem((item) => {
        item.setTitle("新建并链接笔记").setIcon("file-plus");
        // 部分宿主没有暴露级联子菜单；此时点击父项再显示同一组选项。
        const sub = (
          item as MenuItem & { setSubmenu?: () => Menu }
        ).setSubmenu?.();
        if (sub) fill(sub);
        else
          item.onClick((e) => {
            const popup = new Menu();
            fill(popup);
            if ("clientX" in e) popup.showAtMouseEvent(e);
            else
              popup.showAtPosition({
                x: window.innerWidth / 2,
                y: window.innerHeight / 2,
              });
          });
      });
    }),
  );
  return (event: MouseEvent) => {
    if ((!event.clientX && !event.clientY) || !event.target) return;
    const view = EditorView.findFromDOM?.(event.target as HTMLElement);
    const editor = view?.state.field(editorInfoField, false)?.editor;
    if (!view || !editor) return;
    const hit = view.posAtCoords({ x: event.clientX, y: event.clientY });
    if (hit == null) return;
    hits.set(editor, hit);
    setTimeout(() => hits.delete(editor), 0);
  };
}
