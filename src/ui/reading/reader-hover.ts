// 上游代码来源：Obsidian Lexis src/reader-hover.ts；MIT License，改名 DOM key 以适配 Moûsa。
// 本模块只管理悬浮卡片的进入/离开时序；词形识别和卡片内容由 Moûsa 自己提供。
import { overlayDocumentFor } from "./reader-frame-geometry";

type Clock = Pick<Window, "setTimeout" | "clearTimeout">;
type Pending = { clock: Clock; id: number };

interface HoverHost {
  readonly _popover: HTMLElement | null;
  showPopover(target: HTMLElement): Promise<void>;
  removePopover(): void;
}

// 悬浮卡片的延迟与关闭计时属于当前阅读会话，不与词形索引或页面渲染耦合。
export class ReaderHover {
  private showing: Pending | null = null;
  private hiding: Pending | null = null;
  private target: HTMLElement | null = null;
  private surfaceTarget: HTMLElement | null = null;

  constructor(
    private readonly host: HoverHost,
    private readonly clock: Clock = window,
  ) {}

  // 指针停留达到延迟后才显示；快速扫过词形时不弹卡片。
  enter(target: HTMLElement, delay: number): void {
    this.keepOpen();
    // 同形词的两次出现不是同一锚点，快速移过去也要重新定位卡片。
    if (this.target === target) return;
    if (this.host._popover) this.host.removePopover();
    this.cancelOpen();
    this.target = target;
    const open = () => {
      this.showing = null;
      if (this.target === target && target.isConnected)
        void this.host
          .showPopover(target)
          .catch((error) => console.error("Moûsa：悬浮卡片读取失败", error));
    };
    if (delay) {
      const clock = overlayDocumentFor(target).defaultView || this.clock;
      this.showing = { clock, id: clock.setTimeout(open, delay) };
    } else open();
  }

  // 鼠标离开目标后延迟关闭，给用户移动到卡片上的时间。
  leave(target: HTMLElement): void {
    if (this.target === target) {
      // 延迟结束后读词条也需要时间；离开期间作废未完成的读请求，防止旧卡片晚到。
      this.cancelOpen();
      if (!this.host._popover) this.host.removePopover();
    }
    if (this.host._popover?.dataset.mousaKey === target.dataset.mousaKey)
      this.scheduleHide();
  }

  // 更新卡片表面目标，避免同一目标重复触发进入/离开处理。
  move(target: HTMLElement | null, insidePopover: boolean): boolean {
    if (target === this.surfaceTarget) return false;
    if (this.surfaceTarget) {
      this.cancelOpen();
      if (!insidePopover) this.scheduleHide();
    }
    this.surfaceTarget = target;
    return true;
  }

  keepOpen(): void {
    if (this.hiding) this.hiding.clock.clearTimeout(this.hiding.id);
    this.hiding = null;
  }

  scheduleHide(): void {
    this.keepOpen();
    const clock = this.host._popover?.ownerDocument.defaultView || this.clock;
    this.hiding = {
      clock,
      id: clock.setTimeout(() => {
        this.hiding = null;
        const popover = this.host._popover;
        if (
          popover?.dataset.mousaResizing !== "1" &&
          popover?.dataset.mousaEditing !== "1"
        )
          this.host.removePopover();
      }, 220),
    };
  }

  cancelOpen(): void {
    if (this.showing) this.showing.clock.clearTimeout(this.showing.id);
    this.showing = null;
    this.target = null;
  }

  dispose(): void {
    this.cancelOpen();
    this.keepOpen();
    this.surfaceTarget = null;
  }
}
