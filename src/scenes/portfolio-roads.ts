import type { Vec2 } from "../iso/geometry";
import type { Solid } from "../iso/solids";

export const PORTFOLIO_ROADS: readonly { name: string; w: number; pts: readonly [Vec2, Vec2] }[] = [];

export function portfolioRoads(_out: Solid[]): void {}
