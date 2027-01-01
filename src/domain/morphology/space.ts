import type { ResolvedTemplate } from "../schema/templates";
import { checkId } from "../schema/feature";

/** 一条坐标的每个轴只能取一个 ID。通性等属性组合不能作为坐标值传入。 */
export type Coordinate = Readonly<Record<string, string>>;
export interface MorphologyCell {
  readonly coordinate: Coordinate;
  readonly pattern: string;
  readonly note?: string;
}

/** 仅在当前空间内使用。跨词条引用还需带词条 ID 与空间 ID。 */
export function coordinateKey(at: Coordinate): string {
  return JSON.stringify(
    Object.keys(at)
      .sort()
      .map((axis) => [axis, at[axis]]),
  );
}

/** 空间只保存录入的事实，构造时不会枚举笛卡尔积，也不会按词性猜测词典形的格位。 */
export class MorphologySpace {
  private readonly facts = new Map<string, MorphologyCell>();
  private readonly local = new Map<string, Set<string>>();

  constructor(
    readonly id: string,
    readonly template: ResolvedTemplate,
  ) {
    if (!id.trim()) throw new Error("空间 ID 不能为空");
  }

  get cells(): readonly MorphologyCell[] {
    return [...this.facts.values()];
  }

  /** 新的开放值只属于本词条的这个空间，不能修改公共定义或给其他词增加一行。 */
  addValue(axisId: string, value: string) {
    const axis = this.template.axes.find((a) => a.id === axisId);
    if (!axis || axis.mode !== "open") throw new Error(`${axisId}：不是开放轴`);
    checkId(value, axisId);
    const ids = this.local.get(axisId) ?? new Set<string>();
    if (axis.values.some((v) => v.id === value) || ids.has(value))
      throw new Error(`${axisId}.${value}：重复取值`);
    ids.add(value);
    this.local.set(axisId, ids);
  }

  get openValues(): Readonly<Record<string, readonly string[]>> {
    return Object.fromEntries(
      [...this.local].map(([axis, ids]) => [axis, [...ids]]),
    );
  }

  private validate(at: Coordinate) {
    if (Object.keys(at).length !== this.template.axes.length)
      throw new Error(`${this.id}：坐标轴数量不符`);
    for (const axis of this.template.axes) {
      const value = at[axis.id];
      if (
        !Object.hasOwn(at, axis.id) ||
        typeof value !== "string" ||
        !(
          axis.values.some((v) => v.id === value) ||
          this.local.get(axis.id)?.has(value)
        )
      )
        throw new Error(`${this.id}.${axis.id}：非法坐标值`);
    }
    if (!this.template.allows(at))
      throw Error(`${this.id}：模板不允许该组合 ${coordinateKey(at)}`);
  }

  get(at: Coordinate): MorphologyCell | undefined {
    this.validate(at);
    return this.facts.get(coordinateKey(at));
  }

  /** 仅在事务草稿中校正已有事实。目标被占用时拒绝合并，未修改的拼写及说明随格位移动。 */
  correct(from: Coordinate, to: Coordinate, note?: string, pattern?: string) {
    const old = this.get(from);
    if (!old) throw Error("原格位不存在");
    if (this.get(to) && coordinateKey(from) !== coordinateKey(to))
      throw Error("目标格位已有词形，不能覆盖");
    const next = note === undefined ? old.note : note.trim() || undefined;
    const spelling = pattern ?? old.pattern;
    if (!spelling.trim()) throw Error("词形表达式不能为空");
    this.facts.delete(coordinateKey(from));
    this.record([{ coordinate: to, pattern: spelling, note: next }]);
  }

  /** 只供事务副本使用；跨笔记引用由调用方核对。局部异形的行号不重排，
   * 以免删除中间一行后其他异形的持久引用发生漂移。 */
  remove(at: Coordinate) {
    if (!this.get(at)) throw Error("要清除的格位已不存在");
    const init = this.template.initialization;
    if (init && at[init.axis] === init.value && this.facts.size > 1)
      throw Error("仍有异形，不能单独删除原型");
    this.facts.delete(coordinateKey(at));
    for (const [axis, values] of this.local) {
      if (!this.cells.some((c) => c.coordinate[axis] === at[axis]))
        values.delete(at[axis]);
      if (!values.size) this.local.delete(axis);
    }
  }

  /** 批量选择同形格位时先校验全部输入，最后统一提交，后半段失败不能残留前半段。 */
  record(cells: readonly MorphologyCell[]) {
    const pending = new Map<string, MorphologyCell>();
    for (const { coordinate, pattern, note } of cells) {
      this.validate(coordinate);
      if (typeof pattern !== "string" || !pattern.trim())
        throw new Error("词形表达式不能为空");
      const address = coordinateKey(coordinate);
      if (pending.has(address) || this.facts.has(address))
        throw new Error(`${this.id}：坐标已填写，拒绝覆盖`);
      // 原样保存括号、星号和斜杠，不让索引展开结果取代手写形式。
      pending.set(
        address,
        Object.freeze({
          coordinate: Object.freeze({ ...coordinate }),
          pattern,
          ...(note === undefined ? {} : { note }),
        }),
      );
    }
    for (const [address, cell] of pending) this.facts.set(address, cell);
  }
}
