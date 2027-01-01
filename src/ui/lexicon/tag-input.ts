/** 标签控件不接触文件。输入法组词期间不处理回车，确认后焦点留在输入框内。
 * 实验草稿与 P5 只共用这个输入行为；样式、标签映射和保存逻辑由各自入口决定。 */
export function tagInput(
  tagBox: HTMLElement,
  initial: readonly string[],
  message: HTMLElement,
  changed: (tags: string[]) => void,
  legacy = false,
) {
  const chips = tagBox.createEl("span");
  chips.className = "mousa-tags";
  const input = chips.createEl("input", {
    type: "text",
    placeholder: "输入标签，按 Enter 确认",
  });
  input.setAttribute("aria-label", "标签");
  input.autocomplete = "off";
  // P5 的外层是 label。显式指定输入框，避免点击标签文字时浏览器激活第一个移除按钮。
  if (tagBox.tagName === "LABEL") {
    input.id = `mousa-tag-${crypto.randomUUID()}`;
    tagBox.setAttribute("for", input.id);
  }

  let tags = [...initial];
  const draw = () => {
    chips.replaceChildren();
    for (const tag of tags) {
      const chip = chips.createEl("button", {
        text: tag + (legacy ? "" : " ×"),
      });
      chip.type = "button";
      chip.disabled = !!legacy;
      chip.setAttribute("aria-label", `移除标签 ${tag}`);
      chip.onclick = () => change(tags.filter((t) => t !== tag));
    }
    if (!legacy) chips.append(input);
  };
  const change = (next: string[]) => {
    tags = next;
    draw();
    input.focus();
    changed(tags);
  };
  const commit = () => {
    const tag = input.value.trim().replace(/^#/, "").normalize("NFC");
    if (!input.value.trim()) return;
    if (
      !/^[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u.test(tag) ||
      /^\p{N}+$/u.test(tag)
    ) {
      input.focus();
      throw Error("每次输入一个标签，不使用空格或纯数字。");
    }
    if (
      !tags.some((t) => t.normalize("NFC").toLowerCase() === tag.toLowerCase())
    )
      change([...tags, tag]);
    input.value = "";
    message.textContent = "";
  };
  input.onkeydown = (e) => {
    // 中文输入法用回车确认候选时不能提前建标签，也不能把事件交给宿主关闭弹窗。
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      try {
        commit();
      } catch (error) {
        message.textContent = String(error);
      }
    } else if (e.key === "Backspace" && !input.value && tags.length) {
      e.preventDefault();
      if (!e.repeat) change(tags.slice(0, -1));
    }
  };
  chips.onclick = (e) => {
    if (e.target === chips) input.focus();
  };
  draw();
  return { commit, values: () => [...tags] };
}
