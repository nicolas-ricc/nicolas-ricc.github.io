import { describe, expect, it } from "vitest";
import { RINGS, RING_BLEND, RING_KINDS, RING_SALT, plazaDistance, ringIndex, ringKind, ringWeights, type RingKind } from "./rings";

const table = (i: number): Record<RingKind, number> => ({ ...RINGS[i]!.w });
const mix = (a: Record<RingKind, number>, b: Record<RingKind, number>, t: number): Record<RingKind, number> =>
  Object.fromEntries(RING_KINDS.map((k) => [k, (1 - t) * a[k] + t * b[k]])) as Record<RingKind, number>;
const close = (got: Record<RingKind, number>, want: Record<RingKind, number>, tag: string): void => {
  for (const k of RING_KINDS) expect(got[k], `${tag} ${k}`).toBeCloseTo(want[k], 9);
};

describe("plazaDistance (#539)", () => {
  it("is 0 inside the Plaza Mayor and on its edge", () => {
    for (const c of [{ x: 159, y: 263 }, { x: 132, y: 206 }, { x: 186, y: 320 }, { x: 150, y: 206 }]) expect(plazaDistance(c)).toBe(0);
  });
  it("is the perpendicular distance in front of each side", () => {
    expect(plazaDistance({ x: 122, y: 263 })).toBeCloseTo(10, 9); // west
    expect(plazaDistance({ x: 196, y: 263 })).toBeCloseTo(10, 9); // east
    expect(plazaDistance({ x: 159, y: 196 })).toBeCloseTo(10, 9); // north
    expect(plazaDistance({ x: 159, y: 330 })).toBeCloseTo(10, 9); // south
  });
  it("is the diagonal distance in front of a corner", () => {
    expect(plazaDistance({ x: 129, y: 202 })).toBeCloseTo(5, 9);
    expect(plazaDistance({ x: 189, y: 324 })).toBeCloseTo(5, 9);
  });
});

describe("the ring table (#539)", () => {
  it("is the spec's table, in order", () => {
    expect(RINGS.map((r) => r.to)).toEqual([80, 200, 300, 350, Infinity]);
    expect(RINGS.map((r) => RING_KINDS.map((k) => r.w[k]))).toEqual([[0, 20, 80, 0], [70, 25, 5, 0], [5, 50, 45, 0], [0, 0, 20, 80], [0, 0, 15, 85]]);
    expect(RING_KINDS).toEqual(["moderno", "transicion", "clasico", "bajo"]);
    expect(RING_BLEND).toBe(18);
    expect(RING_SALT).toBe(8);
  });
  it("ringIndex: a distance equal to a border falls in the outer ring", () => {
    expect([0, 79.9, 80, 199.9, 200, 299.9, 300, 349.9, 350, 1e6].map(ringIndex)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe("ringWeights (#539)", () => {
  it("is the exact table at the ring centres", () => {
    [40, 140, 250, 325, 500].forEach((e, i) => expect(ringWeights(e), `${e}`).toEqual(table(i)));
  });
  it("is the exact table at 18 u or more from every border", () => {
    for (const [e, i] of [[62, 0], [98, 1], [182, 1], [218, 2], [282, 2], [368, 4], [0, 0], [2000, 4]] as const) expect(ringWeights(e), `${e}`).toEqual(table(i));
  });
  it("is the mean of both tables on each border", () => {
    [80, 200, 300, 350].forEach((b, i) => close(ringWeights(b), mix(table(i), table(i + 1), 0.5), `${b}`));
  });
  it("is 75/25 at 9 u from a border", () => {
    [80, 200, 300, 350].forEach((b, i) => {
      close(ringWeights(b + 9), mix(table(i + 1), table(i), 0.25), `${b + 9}`);
      close(ringWeights(b - 9), mix(table(i), table(i + 1), 0.25), `${b - 9}`);
    });
  });
  it("never hands out the table itself", () => {
    const w = ringWeights(40);
    w.clasico = -1;
    expect(RINGS[0]!.w.clasico).toBe(80);
  });
});

describe("ringKind (#539)", () => {
  it("10 000 evenly spaced u reproduce each weight of the table within ±1 point at the ring centres", () => {
    [40, 140, 250, 325, 500].forEach((e, i) => {
      const n: Record<RingKind, number> = { moderno: 0, transicion: 0, clasico: 0, bajo: 0 };
      for (let k = 0; k < 10000; k++) n[ringKind(e, (k + 0.5) / 10000)]++;
      const total = RING_KINDS.reduce((s, k) => s + RINGS[i]!.w[k], 0);
      for (const k of RING_KINDS) expect(Math.abs(n[k] / 100 - (100 * RINGS[i]!.w[k]) / total), `${e} ${k}`).toBeLessThanOrEqual(1);
    });
  });
  it("u = 0 gives the first kind with weight", () => {
    expect(ringKind(40, 0)).toBe("transicion");
    expect(ringKind(140, 0)).toBe("moderno");
    expect(ringKind(250, 0)).toBe("moderno");
    expect(ringKind(325, 0)).toBe("clasico");
    expect(ringKind(500, 0)).toBe("clasico");
  });
  it("u just below 1 gives the last kind with weight", () => {
    expect(ringKind(40, 0.999999)).toBe("clasico");
    expect(ringKind(140, 0.999999)).toBe("clasico");
    expect(ringKind(500, 0.999999)).toBe("bajo");
  });
});
