import type { Coordinate, MorphologySpace } from "./space";

/** 视图只知道去哪里找一个格位。即使目标未学习，也不能借视图生成一条事实。 */
export interface CellReference {
  readonly spaceId: string;
  readonly coordinate: Coordinate;
}
export interface MorphologyData {
  readonly spaces: readonly MorphologySpace[];
  readonly views?: Readonly<Record<string, readonly CellReference[]>>;
}
