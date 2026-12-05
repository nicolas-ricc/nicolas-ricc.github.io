import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { bounds, isFlat, type Bounds, type Solid } from "../iso/solids";
import { createRng, SEED } from "../map/seed";
import { BOOTH_TONES, BOOTH_TYPES, BOOTH_WEIGHTS, FOOD_COURT, MUST_HAVE, TRUCK_TONES, boothRow, boothTypes, foodCourt, type BoothType } from "./fair-booths";
import { boothSlots, fair } from "./fair";
import { FAIR_MATS, LOTS, WHEEL_FRONT } from "./fair-kit";
import { fairShoreX } from "./sprawl-grid";
import { zoneRng } from "./world";

const EPS = 1e-6;
const realRng = () => zoneRng(SEED, "portfolio", 3);
const seeds = () => [createRng(7), realRng(), createRng(8)];
const touch = (a: Bounds, b: Bounds) => a.min.x < b.max.x && b.min.x < a.max.x && a.min.y < b.max.y && b.min.y < a.max.y;
const box = (x0: number, y0: number, x1: number, y1: number): Bounds => ({ min: { x: x0, y: y0, z: 0 }, max: { x: x1, y: y1, z: 0 } });
/** A slot's booth box: `x..x+4, y..y+5`. */
const slotBox = (p: { x: number; y: number }): Bounds => box(p.x, p.y, p.x + 4, p.y + 5);
const within = (b: Bounds, o: Bounds) => b.min.x >= o.min.x - EPS && b.max.x <= o.max.x + EPS && b.min.y >= o.min.y - EPS && b.max.y <= o.max.y + EPS;
const row = (rng = createRng(7), types?: BoothType[]) => { const solids: Solid[] = [], accents: Accent[] = []; boothRow(solids, accents, rng, boothSlots(), types); return { solids, accents }; };
const cycled = (): BoothType[] => boothSlots().map((_, k) => BOOTH_TYPES[k % BOOTH_TYPES.length]!);
const inSlot = (solids: Solid[], p: { x: number; y: number }) => solids.filter((s) => within(bounds(s), slotBox(p)));
const dotsIn = (accents: Accent[], p: { x: number; y: number }) => accents.filter((a) => a.kind === "dot" && a.at.x >= p.x && a.at.x <= p.x + 4 && a.at.y >= p.y && a.at.y <= p.y + 5);
const planks = (solids: Solid[]) => solids.filter((x) => x.kind === "prism" && x.mat === "deck" && x.d === 18 && x.h === 0.6).map(bounds);

describe("fair booths (#519): catalog, draw and slots", () => {
  it("BOOTH_TYPES contains popcorn with weight 10", () => {
    expect(BOOTH_TYPES).toEqual(["food", "foodTruck", "shooting", "cottonCandy", "fortune", "tickets", "rings", "popcorn"]);
    expect(BOOTH_WEIGHTS.popcorn).toBe(10);
    expect(MUST_HAVE).toEqual(["shooting", "popcorn"]);
  });
  it("every slot's box lies in the band fairShoreX − 22 .. − 18 and off WHEEL_FRONT", () => {
    const slots = boothSlots();
    expect(slots).toHaveLength(8); // measured #519: y −162..−120 (−168 under the flume, −114 under a plank stretch, −108..−84 in the wheel's front)
    const front = box(WHEEL_FRONT.x0, WHEEL_FRONT.y0, WHEEL_FRONT.x1, WHEEL_FRONT.y1);
    for (const p of slots) {
      let lo = Infinity, hi = -Infinity;
      for (let t = p.y; t <= p.y + 5 + EPS; t += 0.5) { lo = Math.min(lo, fairShoreX(t) - 22); hi = Math.max(hi, fairShoreX(t) - 18); }
      expect(p.x, `slot (${p.x}, ${p.y})`).toBeGreaterThanOrEqual(lo - EPS);
      expect(p.x + 4, `slot (${p.x}, ${p.y})`).toBeLessThanOrEqual(hi + EPS);
      expect(touch(slotBox(p), front)).toBe(false);
    }
  });
  it("boothTypes always holds shooting and popcorn, no neighbours repeat (seeds 0..49)", () => {
    const n = boothSlots().length;
    for (let i = 0; i < 50; i++) {
      const t = boothTypes(createRng(i), n);
      expect(t).toHaveLength(n);
      expect(t).toContain("shooting"); expect(t).toContain("popcorn");
      t.forEach((x, k) => { expect(BOOTH_TYPES).toContain(x); if (k > 0) expect(x).not.toBe(t[k - 1]); });
    }
  });
  it("boothTypes handles short rows (seed 7 draws no popcorn first, so the one slot becomes shooting)", () => {
    expect(boothTypes(createRng(7), 0)).toEqual([]);
    expect(boothTypes(createRng(7), 1)).toEqual(["shooting"]);
  });
});

describe("fair booths (#519): the builder", () => {
  it("every booth has a deck counter 0.8 × 4 × 1 on its east front, 4 awning stripes, a safety sign and 3 bulbs", () => {
    for (const types of [cycled(), undefined]) {
      const { solids, accents } = row(createRng(7), types);
      const t = types ?? boothTypes(createRng(7), boothSlots().length);
      boothSlots().forEach((p, k) => {
        const s = inSlot(solids, p);
        const counter = s.filter((x) => x.kind === "prism" && x.mat === "deck");
        expect(counter, `${t[k]} counter`).toHaveLength(1);
        const c = counter[0]!;
        expect(c.kind === "prism" && [c.w, c.d, c.h]).toEqual([0.8, 4, 1]);
        expect(c.kind === "prism" && c.at.x).toBeCloseTo(p.x + 3, 6);
        const stripes = s.filter((x) => x.kind === "ramp" && x.dir === "e" && x.d === 1);
        expect(stripes, `${t[k]} stripes`).toHaveLength(4);
        const colour = stripes[0]!.mat;
        expect(["signal", "livery"]).toContain(colour);
        stripes.forEach((x, j) => { expect(x.mat).toBe(j % 2 === 0 ? colour : "whitewash"); expect(bounds(x).max.z).toBeCloseTo(2.6, 6); });
        expect(s.filter((x) => x.kind === "prism" && x.mat === "safety" && x.w <= 0.1 + EPS), `${t[k]} sign`).toHaveLength(1);
        const dots = dotsIn(accents, p);
        expect(dots, `${t[k]} bulbs`).toHaveLength(3);
        if (t[k] !== "foodTruck" && t[k] !== "popcorn") expect(s.some((x) => x.kind === "prism" && BOOTH_TONES.includes(x.mat) && x.w === 3 && x.d === 4 && x.h === 2.6), `${t[k]} body`).toBe(true);
      });
      expect(accents).toHaveLength(3 * boothSlots().length); // ≤ 3 accents per booth
      expect(accents.every((a) => a.kind === "dot")).toBe(true);
    }
  });
  it("each type has its accessories", () => {
    const { solids, accents } = row(createRng(7), cycled());
    const of = (type: BoothType) => inSlot(solids, boothSlots()[cycled().indexOf(type)]!);
    const food = of("food");
    expect(food.filter((x) => x.kind === "prism" && x.mat === "steel")).toHaveLength(2); // griddle and hood
    const shooting = of("shooting");
    const rings = shooting.filter((x) => x.kind === "cylinder" && x.h <= 0.05 + EPS);
    expect(rings.map((x) => x.kind === "cylinder" && x.r).sort()).toEqual([0.4, 0.8, 1.2]);
    expect(new Set(rings.map((x) => x.mat)).size).toBe(2);
    expect(new Set(rings.map((x) => x.kind === "cylinder" && `${x.at.x},${x.at.y}`)).size).toBe(1);
    const prizes = shooting.filter((x) => x.kind === "prism" && x.w === 0.4 && x.d === 0.4 && x.h === 0.4);
    expect(prizes).toHaveLength(4);
    for (const x of prizes) expect(bounds(x).max.z).toBeLessThanOrEqual(2.2 + EPS);
    expect(of("rings").filter((x) => x.kind === "cylinder" && x.mat === "glass" && x.r === 0.15)).toHaveLength(6);
    const fortune = of("fortune");
    expect(fortune.some((x) => x.kind === "cone" && x.mat === "copper")).toBe(true);
    expect(fortune.some((x) => x.kind === "dome" && x.mat === "glass")).toBe(true);
    const candy = of("cottonCandy");
    expect(candy.some((x) => x.kind === "cone" && x.mat === "signal")).toBe(true);
    expect(candy.some((x) => x.kind === "cylinder" && x.mat === "steel")).toBe(true);
    const tickets = of("tickets");
    expect(tickets.filter((x) => x.kind === "prism" && x.mat === "glass")).toHaveLength(1);
    expect(tickets.filter((x) => x.kind === "prism" && x.mat === "steel" && x.w === 0.08 && x.d === 0.08)).toHaveLength(4);
    const truck = of("foodTruck");
    expect(truck.some((x) => x.kind === "prism" && TRUCK_TONES.includes(x.mat) && x.w === 2.2 && x.d === 3.8 && x.h === 2.6)).toBe(true);
    expect(truck.some((x) => x.mat === "awning")).toBe(false);
    expect(accents.some((a) => a.kind === "poly")).toBe(false);
    const pop = of("popcorn");
    const glassBox = pop.find((x) => x.kind === "prism" && x.mat === "glass" && x.w === 1 && x.d === 1 && x.h === 1.2);
    expect(glassBox).toBeDefined();
    const cart = pop.find((x) => x.kind === "prism" && x.mat === "signal");
    expect(cart).toBeDefined();
    expect(bounds(glassBox!).min.z).toBeCloseTo(bounds(cart!).max.z, 6); // the box sits on the cart
    expect(pop.filter((x) => x.kind === "cylinder" && x.mat === "steel")).toHaveLength(4); // wheels
    expect(pop.filter((x) => x.kind === "ramp" && x.at.z === 2)).toHaveLength(4); // its own striped awning
  });
  it("no booth solid touches another booth, a boardwalk stretch or WHEEL_FRONT; all in FAIR_MATS (seeds 7, 8, real)", () => {
    const front = box(WHEEL_FRONT.x0, WHEEL_FRONT.y0, WHEEL_FRONT.x1, WHEEL_FRONT.y1);
    const walk = planks(fair(createRng(7)).solids);
    for (const r of seeds()) {
      const { solids } = row(r);
      for (const s of solids) {
        const b = bounds(s);
        expect(FAIR_MATS).toContain(s.mat);
        expect(touch(b, front)).toBe(false);
        for (const w of walk) expect(touch(b, w)).toBe(false);
        expect(boothSlots().filter((p) => touch(b, slotBox(p)))).toHaveLength(1);
        expect(boothSlots().some((p) => within(b, slotBox(p)))).toBe(true);
      }
    }
  });
  it("the real seed's row shows popcorn and shooting", () => {
    const s = fair(realRng()).solids.filter((x) => boothSlots().some((p) => within(bounds(x), slotBox(p))));
    expect(s.some((x) => x.kind === "prism" && x.mat === "glass" && x.w === 1 && x.d === 1 && x.h === 1.2)).toBe(true);
    expect(s.some((x) => x.kind === "cylinder" && x.mat === "signal" && x.r === 1.2)).toBe(true);
  });
  it("throws when types and slots differ", () => {
    expect(() => boothRow([], [], createRng(7), boothSlots(), cycled().slice(1))).toThrow();
  });
});

describe("fair booths (#519): food court and budget", () => {
  const court = () => { const solids: Solid[] = [], accents: Accent[] = []; foodCourt(solids, accents); return { solids, accents }; };
  it("food court: 2 trucks at the ends, 4 tables with 4 chairs each, 2 patio trees, all inside the food lot", () => {
    expect(FOOD_COURT).toEqual({ x0: 116, x1: 176, y0: -50, y1: -44 });
    const { solids, accents } = court();
    const hatches = accents.filter((a) => a.kind === "poly" && a.color === "amber" && a.alpha === 0.9);
    expect(hatches).toHaveLength(2);
    const boxes = solids.filter((x) => x.kind === "prism" && TRUCK_TONES.includes(x.mat) && x.w === 3.8 && x.d === 2.2).map(bounds).sort((a, b) => a.min.x - b.min.x);
    expect(boxes.map((b) => b.min.x)).toEqual([117, 170]); // cargo boxes at the court's ends; cabs to x 122 and 175
    const tables = solids.filter((x) => x.kind === "prism" && x.mat === "paving" && x.w === 1 && x.d === 1 && x.h === 0.7);
    const chairs = solids.filter((x) => x.kind === "prism" && x.mat === "paving" && x.w === 0.5 && x.d === 0.5 && x.h === 0.5);
    expect(tables).toHaveLength(4); expect(chairs).toHaveLength(16);
    const centre = (s: Solid) => { const b = bounds(s); return { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2 }; };
    for (const t of tables) expect(chairs.filter((c) => Math.hypot(centre(c).x - centre(t).x, centre(c).y - centre(t).y) <= 1.3)).toHaveLength(4);
    expect(solids.filter((x) => x.kind === "cone" && x.mat === "leaf" && x.r === 1 && x.h === 2.5)).toHaveLength(2);
    expect(solids.filter((x) => x.kind === "prism" && x.mat === "steel" && x.w === 0.3 && x.d === 0.3 && x.h === 3)).toHaveLength(3);
    expect(accents.filter((a) => a.kind === "dot" && a.color === "amber").length).toBeGreaterThan(20);
    const lot = LOTS.find((l) => l.name === "food")!;
    for (const s of solids) { expect(within(bounds(s), box(lot.x0, lot.y0, lot.x1, lot.y1))).toBe(true); expect(FAIR_MATS).toContain(s.mat); }
    for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) expect(touch(bounds(solids[i]!), bounds(solids[j]!)), `${solids[i]!.kind} ${solids[i]!.mat} vs ${solids[j]!.kind} ${solids[j]!.mat}`).toBe(false);
  });
  it("the module stays within 180 raised solids (seeds 0..49)", () => {
    const { solids: food } = court();
    for (let i = 0; i < 50; i++) {
      const { solids } = row(createRng(i));
      expect([...solids, ...food].filter((x) => !isFlat(x)).length).toBeLessThanOrEqual(180);
    }
  });
});
