import { describe, expect, it } from "vitest";
import { hullsOverlap, isBehind, overlaps, screenBounds, sortByDepth } from "../iso/depth";
import { convexHull } from "../iso/geometry";
import { project } from "../iso/project";
import { bounds, isFlat, tessellateAll, type Bounds, type Solid } from "../iso/solids";
import { worldZoneAt } from "../map/geo";
import { createRng, SEED } from "../map/seed";
import type { Accent } from "../iso/accent";
import { BOOTH_ROW, BOOTH_TYPES, CHUTE, DROP, FAIR_MATS, FLUME, FLUME_DROP_X0, FLUME_PATH, FLUME_X1, FOOD_COURT, GHOST, LIFT_SEGMENTS, MIRRORS, PIER, SLIDE, WHEEL, boothRow, boothSlots, boothTypes, coasterPath, dropSolids, fair, flume, foodCourt, ghostTrain, logSolids, mirrorHouse, slide, wheelSolid } from "./fair";
import { WHEEL_FRONT } from "./fair-kit";
import { BUMPER_TRACK } from "./fair-bumper";
import { slender } from "./fair-fixtures";
import { FAIR, bayWater, fairAt, fairShoreX } from "./sprawl-grid";
import { bleedTerrainAt } from "./terrain";
import { zoneRng } from "./world";

const scene = () => fair(createRng(7));

describe("fair", () => {
  it("is deterministic, lands in Portfolio on the fair strip with its materials and within budget", () => {
    expect(JSON.stringify(scene())).toBe(JSON.stringify(scene()));
    const s = scene();
    const raised = s.solids.filter((x) => !isFlat(x));
    expect(raised.length).toBeGreaterThan(250); expect(raised.length).toBeLessThanOrEqual(1500); // measured #518: 1122 raised (seed 7; the bumper module adds 68, the old floor had 17); #517: 1071 raised (seed 7; +20 from the drop tower, now 22 static raised, 2 before), 1051 after the carousel (+37, now 52 raised); #516: 1014 raised (seed 7; the wheel module adds 24, the old support had 5); #515: 995 raised (seed 7; the coaster adds 382); #514: 738 raised (seed 7); #513: 525 raised (seed 7), 535 in world(SEED); the cap is #509's provisional 1500
    expect(s.accents.length).toBeLessThanOrEqual(400); // measured #518: +2 (the bumper floodlight spots); #514: 140 (seed 7); #513: 123 (seed 7), 122 in world(SEED)
    for (const x of s.solids) {
      const b = bounds(x);
      expect(FAIR_MATS).toContain(x.mat);
      expect(worldZoneAt(b.min.x, b.min.y)).toBe("portfolio");
      expect(b.min.x).toBeGreaterThanOrEqual(FAIR.x0 - 0.5); expect(b.min.y).toBeGreaterThanOrEqual(FAIR.y0);
      const plaza = b.min.x >= 104 && b.max.x <= 198 && b.min.y >= -42 && b.max.y <= -2; // the entrance's paving over the shipyard slab (#513)
      if (!plaza) expect(b.max.y).toBeLessThanOrEqual(FAIR.y1 + 0.5);
    }
    // the arcade signs are drawn only by the animated layer (Task 18): they must not slip into the static accents.
    expect(s.accents).not.toContain(s.arcadeSigns[0]);
    expect(s.accents).not.toContain(s.arcadeSigns[1]);
  });

  it("nothing rests on water except the pier, its piles and the pavilion; nothing non-slender exceeds 18", () => {
    for (const x of scene().solids) {
      const b = bounds(x), cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2;
      const pier = x.kind === "prism" && x.mat === "deck" && x.at.z === -1;
      const onPier = b.min.y >= PIER.y - 0.5 && b.max.y <= PIER.y + PIER.d + 1 && b.min.x >= PIER.x0 - 0.5; // piles (south side) and garland over the pier
      const pavilionCone = x.kind === "cone" && x.mat === "copper" && x.r === 5.6; // the pavilion roof, at the tip of the pier
      const flumeDrop = x.mat === "deck" && b.min.z <= 0.2 && b.min.x >= FLUME_DROP_X0 - 0.01 && b.min.y >= FLUME.y - 2 && b.max.y <= FLUME.y + FLUME.w + 1; // #327: the log flume drop, over the shore
      if (!pier && !onPier && !pavilionCone && !flumeDrop) expect(bayWater(cx, cy)).toBe(false);
      if (!slender(x)) expect(b.max.z).toBeLessThanOrEqual(18.5);
    }
  });

  it("boardwalk with street lamps, pier with pavilion and garland, carousel, arcades with facade, bumper cars, umbrellas, gate", () => {
    const s = scene();
    expect(s.solids.filter((x) => x.kind === "prism" && x.mat === "deck" && x.d === 18 && x.h === 0.6)).toHaveLength(4); // measured #513: 4 stretches (y −174..−120); the ones at −102, −84 touch WHEEL_FRONT and −66 would stand in front of the wheel (A1)
    expect(s.solids.some((x) => x.kind === "prism" && x.mat === "deck" && x.at.z === -1 && x.w === 46)).toBe(true);
    expect(s.solids.some((x) => x.kind === "cylinder" && x.mat === "whitewash" && x.r === 5 && x.sides === 8)).toBe(true);
    expect(s.solids.some((x) => x.kind === "cone" && x.mat === "signal" && x.alt === "whitewash" && x.r === 7)).toBe(true); // carousel, striped roof (#517)
    expect(s.solids.some((x) => x.kind === "prism" && x.mat === "whitewash" && x.w === 24 && x.facade)).toBe(true); // arcade
    expect(s.solids.filter((x) => x.kind === "prism" && x.mat === "asphalt" && x.w === 20 && x.d === 14)).toHaveLength(1); // bumper track (#518)
    expect(s.solids.filter((x) => x.kind === "cylinder" && x.mat === "steel" && x.r === 0.1 && x.at.y >= BUMPER_TRACK.y0 && x.at.y <= BUMPER_TRACK.y1)).toHaveLength(8); // bumper car poles (#518)
    expect(s.solids.filter((x) => x.kind === "cone" && x.r === 1.6).length).toBeGreaterThanOrEqual(10); // umbrellas
    expect(s.solids.filter((x) => x.kind === "prism" && x.mat === "stone" && x.h === 6 && x.w === 1.5)).toHaveLength(2); // gate
    expect(s.solids.filter((x) => x.kind === "hull").length).toBeGreaterThanOrEqual(2); // stranded boats; measured #514: 2 for seed 7 (#513: 3)
    expect(s.accents.filter((a) => a.kind === "dot")).toHaveLength(139); // measured #519: 139 (one booth fewer, 8 slots); #517: 140 (the drop tower's cyan top dot went, its red light is a spot poly; the carousel's 12 amber lights became 24 skirt bulbs); #516: 129 (the hub dot went); #515: 130 for seed 7 (123 of #514 + 7 amber tower lights; #514: 104 from #513, +6 waterfront lamps, +1 from the booth row, +12 walk lamps)
    expect(new Set(s.accents.map((a) => a.color)).size).toBeGreaterThanOrEqual(3); // amber, cyan and magenta
  });

  it("Ferris wheel: on the beach, axis at 23, r 20, 12 gondolas; nothing static ends up in front of it on screen", () => {
    const s = scene();
    const w = wheelSolid(0);
    expect(w).toMatchObject({ kind: "wheel", r: WHEEL.r, sides: WHEEL.sides, at: { x: WHEEL.x, y: WHEEL.y, z: WHEEL.hub } });
    expect(bounds(w).max.z).toBeCloseTo(WHEEL.hub + WHEEL.r, 6);
    expect(WHEEL.x + WHEEL.r * Math.SQRT1_2 + 6).toBeLessThan(fairShoreX(WHEEL.y) - 16); // on the sand, west of the boardwalk
    expect(WHEEL.y).toBeGreaterThan(PIER.y + PIER.d); // on the beach south of the pier
    const wb = bounds(w);
    for (const x of s.solids) { if (isFlat(x)) continue; const sb = bounds(x); if (overlaps(screenBounds(wb), screenBounds(sb))) expect(isBehind(wb, sb), `${x.kind}/${x.mat} at (${sb.min.x.toFixed(1)}, ${sb.min.y.toFixed(1)})`).toBe(false); }
  });

  it("drop tower: the gondola can be built at any height", () => {
    expect(dropSolids(1)).toHaveLength(17); // #517: ring, 8 seats, 8 backrests
    expect(bounds(dropSolids(DROP.h - 3)[0]!).max.z).toBeLessThanOrEqual(DROP.h + 1);
  });

  it("all the fair's ground is sand", () => {
    for (const [x, y] of [[116, -168], [166, -88], [216, -138], [136, -120]] as const) expect(bleedTerrainAt(x, y)).toBe("fair");
  });
  it("neon: marquee of 8 above the gate sign, climb of LIFT_SEGMENTS + 1, column of 6 south of the tower", () => {
    const s = scene();
    expect(s.neon.marquee).toHaveLength(8);
    expect(s.neon.marquee.map((p) => p.x)).toEqual([147.5, 148.5, 149.5, 150.5, 151.5, 152.5, 153.5, 154.5]);
    for (const p of s.neon.marquee) { expect(p.y).toBeCloseTo(-41.96, 9); expect(p.z).toBe(7.6); }
    const path = coasterPath();
    expect(s.neon.lift).toHaveLength(LIFT_SEGMENTS + 1);
    s.neon.lift.forEach((p, k) => expect(p).toEqual({ x: path[k]!.x, y: path[k]!.y, z: path[k]!.z + 0.8 }));
    expect(s.neon.column).toHaveLength(6);
    expect(s.neon.column[0]!.z).toBeCloseTo(s.drop.at.z + 2, 9);
    expect(s.neon.column[5]!.z).toBeCloseTo(s.drop.h - 2, 9);
    const steps = s.neon.column.slice(1).map((p, k) => p.z - s.neon.column[k]!.z);
    for (const d of steps) expect(d).toBeCloseTo(steps[0]!, 9);
    for (const p of s.neon.column) { expect(p.x).toBe(DROP.x); expect(p.y).toBe(DROP.y + 1.25); } // #517: on the striped mast's south face
  });
});

describe("stranded beach boats (#98)", () => {
  // The tests' scene, the site's and 40 more seeds (8..47, not repeating 7): each boat's heading comes from the rng and changes its footprint.
  const scenes = [fair(createRng(7)), fair(zoneRng(SEED, "portfolio", 3)), ...Array.from({ length: 40 }, (_, i) => fair(createRng(i + 8)))];
  const hulls = (s: ReturnType<typeof fair>) => s.solids.filter((x): x is Solid & { kind: "hull" } => x.kind === "hull");
  /** Footprints (boxes in x and y) touch if they overlap with a non-empty interior. */
  const touch = (a: Bounds, b: Bounds) => a.min.x < b.max.x && b.min.x < a.max.x && a.min.y < b.max.y && b.min.y < a.max.y;

  it("no hull overlaps a deck-material prism in footprint", () => {
    scenes.forEach((s, k) => {
      for (const h of hulls(s)) for (const d of s.solids) if (d.kind === "prism" && d.mat === "deck") expect(touch(bounds(h), bounds(d)), `scene ${k}, hull at (${h.at.x}, ${h.at.y})`).toBe(false);
    });
  });

  it("at most four (those touching WHEEL_FRONT are not emitted, A3), entirely on the fair's sand, clear of every other solid and of WHEEL_FRONT", () => {
    const front: Bounds = { min: { x: WHEEL_FRONT.x0, y: WHEEL_FRONT.y0, z: 0 }, max: { x: WHEEL_FRONT.x1, y: WHEEL_FRONT.y1, z: 0 } };
    scenes.forEach((s, k) => {
      expect(hulls(s).length, `scene ${k}`).toBeGreaterThanOrEqual(2); // measured #513 and re-measured #514: minimum 2 over the 42 seeds (seed 7: 2, the site's: 2)
      expect(hulls(s).length, `scene ${k}`).toBeLessThanOrEqual(4);
      for (const h of hulls(s)) expect(touch(bounds(h), front), `scene ${k}, hull at (${h.at.x}, ${h.at.y})`).toBe(false);
      const all = s.solids.map((o) => [o, bounds(o)] as const);
      for (const h of hulls(s)) {
        const b = bounds(h);
        for (let y = b.min.y; y < b.max.y + 0.5; y += 0.5) for (const x of [b.min.x, b.max.x]) { const py = Math.min(y, b.max.y); expect(fairAt(x, py)).toBe(true); expect(bayWater(x, py)).toBe(false); }
        for (const [o, ob] of all) if (o !== h) expect(touch(b, ob), `scene ${k}, hull at (${h.at.x}, ${h.at.y})`).toBe(false);
      }
    });
  });

  it("in the site's scene no boat ends up in front of the Ferris wheel on screen", () => {
    const wb = bounds(wheelSolid(0));
    for (const h of hulls(scenes[1]!)) { const hb = bounds(h); if (overlaps(screenBounds(wb), screenBounds(hb))) expect(isBehind(wb, hb)).toBe(false); }
  });

  it("each boat stays near one of the spots −158 + 28k, in order; seed 7's boats are pinned", () => {
    for (const s of scenes) {
      let last = -Infinity;
      for (const h of hulls(s)) {
        expect([0, 1, 2, 3].some((k) => Math.abs(h.at.y - (-158 + 28 * k)) <= 14)).toBe(true);
        expect(h.at.y).toBeGreaterThan(last); last = h.at.y;
      }
    }
    // measured #514: seed 7 has two boats, at the spots 0 and 1 (#513: three, at 0, 1 and 3; the rejected umbrella spots shift the rng, and the wall takes the third spot's ground)
    expect(hulls(scenes[0]!).map((h) => [h.at.x, h.at.y, h.at.z])).toEqual([[245, -160, 0], [243, -130, 0]]);
  });
});

// ---------------------------------------------------------------- #327: attractions, booth row, food court

const A = () => fair(createRng(7));
const seeds = () => [createRng(7), zoneRng(SEED, "portfolio", 3), createRng(8)];
const build = (f: (out: Solid[], accents: Accent[]) => void): { solids: Solid[]; accents: Accent[] } => { const solids: Solid[] = [], accents: Accent[] = []; f(solids, accents); return { solids, accents }; };
const touch2 = (a: Bounds, b: Bounds) => a.min.x < b.max.x && b.min.x < a.max.x && a.min.y < b.max.y && b.min.y < a.max.y;
const isUmbrella = (x: Solid) => (x.kind === "cone" && x.r === 1.6) || (x.kind === "prism" && x.w === 0.25 && x.d === 0.25 && x.h === 2);
/** The boardwalk planks, railings, lamps and benches: everything `boardwalk()` emits, recognized by the plank stretches' boxes. */
const boardwalkOf = (solids: Solid[]) => {
  const planks = solids.filter((x) => x.kind === "prism" && x.mat === "deck" && x.d === 18 && x.h === 0.6).map(bounds);
  return solids.filter((x) => { const b = bounds(x); return planks.some((p) => b.min.x >= p.min.x - 0.01 && b.max.x <= p.max.x + 0.01 && b.min.y >= p.min.y - 0.01 && b.max.y <= p.max.y + 0.01); });
};

describe("ghost train (#327)", () => {
  it("stone 20×12 facade with portico, a 4-sided cone tower, copper marquee, doors and track", () => {
    const s = A();
    expect(GHOST).toEqual({ x: 114, y: -132, w: 20, d: 12 });
    expect(s.solids.some((x) => x.kind === "prism" && x.mat === "stone" && x.at.x === GHOST.x && x.at.y === GHOST.y && x.w === 20 && x.d === 12 && x.h === 6 && x.facade?.base === "portico")).toBe(true);
    expect(s.solids.some((x) => x.kind === "cone" && x.mat === "stone" && x.sides === 4 && x.r === 3)).toBe(true);
    expect(s.solids.some((x) => x.kind === "prism" && x.mat === "copper" && x.w === 20 && x.d === 1.5 && x.h === 0.4)).toBe(true);
    const g = build(ghostTrain);
    expect(g.solids.filter((x) => x.kind === "poly" && x.mat === "rust").length).toBeGreaterThanOrEqual(4);
    expect(g.solids.filter((x) => x.kind === "strip" && x.mat === "rail").length).toBeGreaterThanOrEqual(2);
    const skull = s.accents.find((a) => a.kind === "poly" && a.color === "windowCool" && a.pts.length === 8 && a.pts.every((p) => p.y === -120.02));
    expect(skull).toBeDefined();
    expect(skull!.kind === "poly" && skull!.alpha).toBe(0.9);
  });
  it("neon.ghost: 8 points along the marquee at z 6.6", () => {
    const s = A();
    expect(s.neon.ghost).toHaveLength(8);
    for (const p of s.neon.ghost) { expect(p.z).toBe(6.6); expect(p.x).toBeGreaterThanOrEqual(GHOST.x); expect(p.x).toBeLessThanOrEqual(GHOST.x + GHOST.w); }
  });
});

describe("mirror house (#327)", () => {
  it("whitewash 16×12 with arcade facade, pediment with three glass mirrors and a garland", () => {
    const s = A();
    expect(MIRRORS).toEqual({ x: 140, y: -132, w: 16, d: 12 });
    expect(s.solids.some((x) => x.kind === "prism" && x.mat === "whitewash" && x.at.x === MIRRORS.x && x.at.y === MIRRORS.y && x.w === 16 && x.d === 12 && x.facade?.base === "arcade")).toBe(true);
    const ped = s.solids.find((x) => x.kind === "prism" && x.mat === "whitewash" && x.w === 16 && x.d === 1 && x.h === 1.5);
    expect(ped).toBeDefined();
    expect(ped!.kind === "prism" && ped!.plates?.filter((p) => p.mat === "glass").length).toBe(3);
    const m = build(mirrorHouse);
    expect(m.accents.filter((a) => a.kind === "dot" && a.color === "amber" && a.at.y === -119.9).length).toBeGreaterThanOrEqual(8);
  });
  it("neon.mirror: 6 points over the pediment at z 7.8", () => {
    const s = A();
    expect(s.neon.mirror).toHaveLength(6);
    for (const p of s.neon.mirror) { expect(p.z).toBe(7.8); expect(p.x).toBeGreaterThanOrEqual(MIRRORS.x); expect(p.x).toBeLessThanOrEqual(MIRRORS.x + MIRRORS.w); }
  });
});

describe("giant slide: helter skelter (#398)", () => {
  const piece = () => build(slide);
  const angle = (p: { x: number; y: number }) => Math.atan2(p.y - SLIDE.y, p.x - SLIDE.x);
  const radius = (p: { x: number; y: number }) => Math.hypot(p.x - SLIDE.x, p.y - SLIDE.y);
  const beams = (solids: Solid[]) => solids.filter((x): x is Solid & { kind: "beam" } => x.kind === "beam");
  const chain = (mat: string, w: number) => beams(piece().solids).filter((x) => x.mat === mat && x.w === w);
  const bands = () => piece().solids.filter((x): x is Solid & { kind: "cylinder" } => x.kind === "cylinder" && x.mat === "whitewash" && x.sides === 16 && x.at.z < SLIDE.trunk).sort((a, b) => a.at.z - b.at.z);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const close = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => { expect(a.x).toBeCloseTo(b.x, 6); expect(a.y).toBeCloseTo(b.y, 6); expect(a.z).toBeCloseTo(b.z, 6); };

  it("SLIDE: base r 3.5, top r 2.1, trunk 12, roof tip 15.9, 2.5 turns", () => {
    expect(SLIDE).toEqual({ x: 134, y: -166, r: 3.5, rTop: 2.1, trunk: 12, h: 15.9, turns: 2.5 });
  });

  it("trunk: 16-sided whitewash bands whose radius shrinks with height, signal stripes on alternate walls", () => {
    const bs = bands();
    expect(bs.length).toBeGreaterThanOrEqual(3);
    expect(bs[0]!.at.z).toBe(0); expect(bs[0]!.r).toBe(SLIDE.r);
    expect(bs[bs.length - 1]!.at.z + bs[bs.length - 1]!.h).toBeCloseTo(SLIDE.trunk, 9);
    for (let k = 1; k < bs.length; k++) { expect(bs[k]!.r).toBeLessThan(bs[k - 1]!.r); expect(bs[k]!.at.z).toBeCloseTo(bs[k - 1]!.at.z + bs[k - 1]!.h, 9); }
    for (const b of bs) {
      expect(b.r).toBeGreaterThanOrEqual(SLIDE.rTop);
      const walls = new Set((b.plates ?? []).filter((p) => p.mat === "signal" && p.shape === "rect" && p.u0 === 0 && p.u1 === 1 && Math.abs(p.z0 - b.at.z) < 1e-9 && Math.abs(p.z1 - b.at.z - b.h) < 1e-9).map((p) => p.wall));
      expect([...walls].sort((x, y) => x - y)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
    }
  });

  it("lantern with 8 windows, gored roof at 15.9, flag ≤ 18.5", () => {
    const { solids } = piece();
    const lantern = solids.filter((x): x is Solid & { kind: "cylinder" } => x.kind === "cylinder" && x.mat === "whitewash" && x.at.z === SLIDE.trunk);
    expect(lantern).toHaveLength(1);
    expect(lantern[0]!.r).toBeLessThan(SLIDE.rTop);
    expect((lantern[0]!.plates ?? []).filter((p) => p.mat === "glass")).toHaveLength(8);
    const roof = solids.filter((x): x is Solid & { kind: "dome" } => x.kind === "dome" && x.alt !== undefined);
    expect(roof).toHaveLength(1);
    expect(roof[0]!.at.z + roof[0]!.h).toBeCloseTo(SLIDE.h, 9);
    expect(roof[0]!.r).toBeGreaterThan(lantern[0]!.r);
    const top = solids.reduce((a, x) => (bounds(x).max.z > bounds(a).max.z ? x : a));
    expect(bounds(top).max.z).toBeGreaterThan(SLIDE.h); expect(bounds(top).max.z).toBeLessThanOrEqual(18.5);
    expect(["beam", "poly"]).toContain(top.kind);
  });

  it("no dot accents", () => {
    expect(piece().accents.filter((a) => a.kind === "dot")).toHaveLength(0);
  });

  it("chute: three continuous chains of ≥ 2 turns, z strictly decreasing, radius growing as it descends", () => {
    for (const [mat, w] of [["signal", CHUTE.w], ["signal", 0.15], ["whitewash", 0.2]] as const) {
      const all = chain(mat, w), helix = all.slice(0, -1);
      expect(helix.length, `${mat} ${w}`).toBe(CHUTE.perTurn * SLIDE.turns);
      let turn = 0;
      helix.forEach((b, k) => {
        expect(b.to.z).toBeLessThan(b.from.z);
        expect(radius(b.to)).toBeGreaterThan(radius(b.from));
        turn += wrap(angle(b.to) - angle(b.from));
        if (k > 0) close(helix[k - 1]!.to, b.from);
      });
      expect(Math.abs(turn)).toBeGreaterThanOrEqual(2 * 2 * Math.PI);
      expect(Math.abs(turn)).toBeCloseTo(SLIDE.turns * 2 * Math.PI, 6);
    }
    const bed = chain("signal", CHUTE.w);
    expect(bed[0]!.from.z - 0.075).toBeCloseTo(CHUTE.z0, 9);
    expect(bed[bed.length - 2]!.to.z - 0.075).toBeCloseTo(CHUTE.z1, 9);
  });

  it("run-out: straight, tangent at the helix end, at z ≤ 0.6, over a low deck", () => {
    for (const [mat, w] of [["signal", CHUTE.w], ["signal", 0.15], ["whitewash", 0.2]] as const) {
      const all = chain(mat, w), out = all[all.length - 1]!, end = all[all.length - 2]!;
      close(end.to, out.from);
      expect(out.to.z).toBe(out.from.z);
      const dx = out.to.x - out.from.x, dy = out.to.y - out.from.y;
      expect(Math.hypot(dx, dy)).toBeCloseTo(CHUTE.exit, 9);
      expect(Math.abs(dx * (out.from.x - SLIDE.x) + dy * (out.from.y - SLIDE.y))).toBeLessThan(1e-6);
    }
    const bed = chain("signal", CHUTE.w), out = bed[bed.length - 1]!;
    expect(out.from.z - 0.075).toBeCloseTo(CHUTE.z1, 9); expect(out.from.z - 0.075).toBeLessThanOrEqual(0.6);
    const deck = piece().solids.find((x) => x.kind === "prism" && x.mat === "deck" && x.at.z === 0 && x.h === CHUTE.z1);
    expect(deck).toBeDefined();
    const db = bounds(deck!);
    for (const p of [out.from, out.to]) { expect(p.x).toBeGreaterThanOrEqual(db.min.x); expect(p.x).toBeLessThanOrEqual(db.max.x); expect(p.y).toBeGreaterThanOrEqual(db.min.y - 1e-9); expect(p.y).toBeLessThanOrEqual(db.max.y + 1e-9); }
  });

  it("steel brackets every ~45° from the trunk to the bed", () => {
    const br = beams(piece().solids).filter((x) => x.mat === "steel" && x.w === 0.15);
    expect(br.length).toBeGreaterThanOrEqual(15);
    for (const b of br) { expect(b.to.z).toBeGreaterThan(b.from.z); expect(radius(b.to)).toBeGreaterThan(radius(b.from)); }
    const steps = br.slice(1).map((b, k) => { const d = angle(b.to) - angle(br[k]!.to); return ((d % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); });
    const wide = steps.filter((d) => d > (50 * Math.PI) / 180);
    expect(wide.length).toBeLessThanOrEqual(1);
    for (const d of wide) expect(d).toBeCloseTo(Math.PI / 2, 6);
  });

  it("depth: chute and brackets facing the camera are drawn after the trunk, those facing away before (whole fair sort)", () => {
    const s = A();
    const inBox = (x: Solid) => { const b = bounds(x); return b.min.x >= 124 && b.max.x <= 144 && b.min.y >= -184 && b.max.y <= -146; };
    const mine = s.solids.filter(inBox);
    const tower = mine.filter((x) => x.kind === "cylinder" && x.mat === "whitewash" && x.sides === 16);
    const bs = beams(mine).filter((b) => !(b.from.x === b.to.x && b.from.y === b.to.y));
    const order = sortByDepth(s.solids), idx = new Map(order.map((x, i) => [x, i]));
    const sil = (x: Solid) => convexHull(tessellateAll(x).flatMap((f) => f.pts.map(project)));
    let checked = 0;
    for (const b of bs) {
      const bb = bounds(b), f = Math.cos(Math.atan2((bb.min.y + bb.max.y) / 2 - SLIDE.y, (bb.min.x + bb.max.x) / 2 - SLIDE.x) - Math.PI / 4);
      if (Math.abs(f) <= 0.02) continue;
      for (const c of tower) {
        const cb = bounds(c);
        if (!(bb.min.z < cb.max.z && cb.min.z < bb.max.z) || !hullsOverlap(sil(b), sil(c))) continue;
        checked++;
        if (f > 0) expect(idx.get(b)!, `beam at (${bb.min.x.toFixed(1)}, ${bb.min.y.toFixed(1)}, ${bb.min.z.toFixed(1)}) after band z ${cb.min.z}`).toBeGreaterThan(idx.get(c)!);
        else expect(idx.get(b)!, `beam at (${bb.min.x.toFixed(1)}, ${bb.min.y.toFixed(1)}, ${bb.min.z.toFixed(1)}) before band z ${cb.min.z}`).toBeLessThan(idx.get(c)!);
      }
    }
    expect(checked).toBeGreaterThan(50);
  });

  it("door with sign on the south wall, 8 steps with handrails, two mat piles", () => {
    const { solids } = piece();
    const b0 = bands()[0]!, plates = (b0.plates ?? []).filter((p) => p.wall === 3 && p.shape === "rect");
    const door = plates.find((p) => p.mat === "hull");
    expect(door).toBeDefined();
    const d = door as { z0: number; z1: number };
    expect(d.z0).toBeGreaterThanOrEqual(0.6); expect(d.z1).toBeLessThanOrEqual(2.4);
    const sign = plates.find((p) => p.mat === "safety") as { z0: number; z1: number } | undefined;
    expect(sign).toBeDefined(); expect(sign!.z0).toBeGreaterThan(d.z1); expect(sign!.z1).toBeLessThanOrEqual(3);
    const steps = solids.filter((x): x is Solid & { kind: "prism" } => x.kind === "prism" && x.mat === "deck" && x.d === 0.2);
    expect(steps).toHaveLength(8);
    expect(steps[0]!.at.y).toBeGreaterThanOrEqual(SLIDE.y + SLIDE.r * Math.cos(Math.PI / 16));
    for (let k = 1; k < 8; k++) { expect(steps[k]!.at.y).toBeGreaterThan(steps[k - 1]!.at.y); expect(steps[k]!.h).toBeLessThan(steps[k - 1]!.h); }
    const rails = beams(solids).filter((x) => x.mat === "steel" && x.w === 0.08 && Math.max(x.from.z, x.to.z) < 3);
    expect(rails).toHaveLength(2);
    for (const r of rails) { const [lo, hi] = r.from.z < r.to.z ? [r.from, r.to] : [r.to, r.from]; expect(hi.y).toBeLessThan(lo.y); }
    const mats = solids.filter((x): x is Solid & { kind: "prism" } => x.kind === "prism" && x.mat === "deck" && x.w === 1.4 && x.d === 0.8 && x.h === 0.15);
    expect(mats).toHaveLength(6);
    const piles: (typeof mats)[] = [];
    for (const m of mats) { const p = piles.find((g) => g.some((o) => touch2(bounds(o), bounds(m)))); if (p) p.push(m); else piles.push([m]); }
    expect(piles).toHaveLength(2);
    for (const p of piles) expect(p.map((m) => m.at.z).sort((x, y) => x - y)).toEqual([0, 0.15, 0.3]);
    const centre = (g: typeof mats) => ({ x: g[0]!.at.x + 0.7, y: g[0]!.at.y + 0.4 });
    const bed = chain("signal", CHUTE.w), end = bed[bed.length - 1]!.to, far = steps[7]!;
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    expect(piles.some((g) => dist(centre(g), end) <= 2)).toBe(true);
    expect(piles.some((g) => dist(centre(g), { x: far.at.x + far.w / 2, y: far.at.y }) <= 2)).toBe(true);
  });

  it("footprint: the whole piece inside x 124…144, y −184…−146", () => {
    for (const x of piece().solids) { const b = bounds(x); expect(b.min.x).toBeGreaterThanOrEqual(124); expect(b.max.x).toBeLessThanOrEqual(144); expect(b.min.y).toBeGreaterThanOrEqual(-184); expect(b.max.y).toBeLessThanOrEqual(-146); }
  });
});

describe("log flume (#327)", () => {
  it("raised deck channel with water, lift, drop to the bay and splash", () => {
    expect(FLUME).toEqual({ x0: 176, y: -170, w: 3 });
    expect(FAIR_MATS).toContain("shallow");
    expect(FLUME_DROP_X0).toBeCloseTo(FLUME_X1 - 6, 9);
    const { solids, accents } = build(flume);
    expect(solids.some((x) => x.kind === "prism" && x.mat === "shallow" && x.at.z >= 6 && x.d === 2)).toBe(true);
    expect(solids.some((x) => x.kind === "ramp" && x.mat === "deck" && x.at.x === 176 && x.at.z === 2.5 && x.h === 3.5)).toBe(true);
    const drop = solids.find((x) => x.kind === "ramp" && x.mat === "deck" && x.w === 6 && x.at.z === 0.2 && x.h === 5.8);
    expect(drop).toBeDefined();
    expect(drop!.kind === "ramp" && drop!.at.x + drop!.w).toBeCloseTo(FLUME_X1, 9);
    for (let y = FLUME.y; y <= FLUME.y + FLUME.w; y += 0.5) { expect(fairAt(FLUME_X1, y)).toBe(true); expect(bayWater(FLUME_X1, y)).toBe(false); }
    expect(bayWater(FLUME_X1 + 1, FLUME.y + FLUME.w)).toBe(true); // ends within 1 of the water where the shore comes closest (the band's south edge)
    const splash = accents.filter((a) => a.kind === "dot" && a.color === "windowCool");
    expect(splash).toHaveLength(6);
    for (const d of splash) if (d.kind === "dot") expect(bayWater(d.at.x, d.at.y)).toBe(true);
    expect(solids.filter((x) => x.kind === "prism" && x.mat === "steel" && x.w === 0.4 && x.d === 0.4).length).toBeGreaterThanOrEqual(5);
  });
  it("logSolids: two deck hulls 2.4 × 1 on the path", () => {
    const logs = logSolids(0);
    expect(logs).toHaveLength(2);
    for (const l of logs) expect(l).toMatchObject({ kind: "hull", len: 2.4, beam: 1, h: 0.6, mat: "deck" });
    expect(logs[0]!.kind === "hull" && logs[0]!.at).toEqual(FLUME_PATH[0]);
    for (const d of [-5, 0, 7.5, 33, 80, 1e4]) { const ls = logSolids(d); expect(ls).toHaveLength(2); for (const l of ls) { const b = bounds(l); expect(b.min.x).toBeGreaterThanOrEqual(FLUME.x0 - 2); expect(b.max.x).toBeLessThanOrEqual(FLUME_X1 + 2); } }
  });
  it("the channel crosses the boardwalk overhead", () => {
    const fl = build(flume).solids.map(bounds), bw = boardwalkOf(A().solids).map(bounds);
    let crossings = 0;
    for (const f of fl) for (const b of bw) if (touch2(f, b)) { crossings++; expect(f.min.z).toBeGreaterThanOrEqual(2.4); expect(f.min.z).toBeGreaterThanOrEqual(b.max.z); }
    expect(crossings).toBeGreaterThan(0);
  });
  it("no umbrella stands under the channel (seeds 7, 8 and the site's)", () => {
    const box = { min: { x: FLUME.x0, y: FLUME.y, z: 0 }, max: { x: FLUME_X1, y: FLUME.y + FLUME.w, z: 0 } };
    for (const r of seeds()) { const s = fair(r); expect(s.solids.filter((x) => x.kind === "cone" && x.r === 1.6).length).toBeGreaterThanOrEqual(10); for (const x of s.solids.filter(isUmbrella)) expect(touch2(bounds(x), box)).toBe(false); }
  });
});

describe("booth row (#327)", () => {
  it("8 slots on the sand, every 6 from y −168, none under the channel", () => {
    expect(BOOTH_ROW).toEqual({ y0: -168, y1: -84, step: 6 });
    const slots = boothSlots();
    // measured #519: 8 (9 before: y −114 goes: the west shift off the boardwalk leaves the band; 12..16 before #513)
    expect(slots).toHaveLength(8);
    for (const p of slots) { expect((p.y - BOOTH_ROW.y0) % 6).toBe(0); expect(p.y + 5 <= FLUME.y || p.y - 1 >= FLUME.y + FLUME.w).toBe(true); }
  });
  it("no booth slot box and no emitted booth solid touches WHEEL_FRONT", () => {
    const front: Bounds = { min: { x: WHEEL_FRONT.x0, y: WHEEL_FRONT.y0, z: 0 }, max: { x: WHEEL_FRONT.x1, y: WHEEL_FRONT.y1, z: 0 } };
    for (const p of boothSlots()) expect(touch2({ min: { x: p.x, y: p.y, z: 0 }, max: { x: p.x + 4, y: p.y + 5, z: 0 } }, front), `slot (${p.x}, ${p.y})`).toBe(false);
    for (const r of seeds()) { const solids: Solid[] = []; boothRow(solids, [], r, boothSlots()); for (const x of solids) expect(touch2(bounds(x), front)).toBe(false); }
  });
  it("boothTypes: only catalog types and no two neighbours repeat, for 50 seeds", () => {
    expect(BOOTH_TYPES).toEqual(["food", "foodTruck", "shooting", "cottonCandy", "fortune", "tickets", "rings", "popcorn"]);
    const seen = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const t = boothTypes(createRng(i), boothSlots().length);
      expect(t).toHaveLength(boothSlots().length);
      t.forEach((x, k) => { expect(BOOTH_TYPES).toContain(x); seen.add(x); if (k > 0) expect(x).not.toBe(t[k - 1]); });
    }
    expect(seen.size).toBe(8);
  });
  it("each booth type has its signature solid", () => {
    const types = boothSlots().map((_, k) => BOOTH_TYPES[k % BOOTH_TYPES.length]!);
    const solids: Solid[] = [], accents: Accent[] = [];
    boothRow(solids, accents, createRng(7), boothSlots(), types);
    const has = (p: (x: Solid) => boolean) => expect(solids.some(p)).toBe(true);
    has((x) => x.kind === "prism" && x.roof === "gable" && x.w === 4 && x.d === 3 && x.h === 2.8); // food
    expect(solids.filter((x) => x.kind === "ramp" && (x.mat === "signal" || x.mat === "whitewash")).length).toBeGreaterThanOrEqual(2); // food awning
    expect(accents.filter((a) => a.kind === "poly" && a.color === "amber" && a.alpha === 0.9).length).toBeGreaterThanOrEqual(1); // foodTruck hatch
    has((x) => x.kind === "prism" && x.mat === "rust" && x.w === 4 && x.d === 3 && x.at.z === 2.6); // shooting: roof over a stall open to the east
    expect(solids.some((x) => x.kind === "prism" && x.mat === "rust" && x.w === 4 && x.d === 3 && x.h === 2.6)).toBe(false); // not a closed box
    const prizes = solids.filter((x) => x.kind === "prism" && x.w === 0.4 && x.d === 0.4 && x.h === 0.4);
    expect(prizes.length).toBeGreaterThanOrEqual(4);
    for (const p of prizes) { expect(p.kind === "prism" && p.at.z).toBe(2.2); expect(["safety", "whitewash"]).toContain(p.mat); }
    has((x) => x.kind === "cylinder" && x.mat === "whitewash" && x.r === 1.5 && x.h === 2.5); // cottonCandy
    has((x) => x.kind === "cone" && x.mat === "signal" && x.r === 1.8 && x.h === 1);
    has((x) => x.kind === "cone" && x.mat === "copper" && x.r === 2 && x.h === 3.5 && x.at.z === 1.5); // fortune: tent on its drum
    has((x) => x.kind === "cylinder" && x.mat === "copper" && x.r === 2 && x.h === 1.5);
    expect(accents.some((a) => a.kind === "dot" && a.color === "magenta")).toBe(true);
    has((x) => x.kind === "prism" && x.roof === "gable" && x.w === 2 && x.d === 2 && x.h === 2.8); // tickets
    has((x) => x.kind === "prism" && x.mat === "deck" && x.w === 4 && x.d === 3 && x.h === 0.8); // rings
    expect(solids.filter((x) => x.kind === "cylinder" && x.mat === "steel" && x.r === 0.15 && x.h === 0.8).length).toBeGreaterThanOrEqual(6);
    expect(solids.filter((x) => x.kind === "cylinder" && x.mat === "rust" && x.r === 0.5 && x.h === 0.3).length).toBeGreaterThanOrEqual(3);
    expect(() => boothRow([], [], createRng(7), boothSlots(), types.slice(1))).toThrow();
  });
  it("every booth keeps an amber sign and a cyan or magenta dot; no booth touches another or the boardwalk", () => {
    for (const r of seeds()) {
      const solids: Solid[] = [], accents: Accent[] = [];
      boothRow(solids, accents, r, boothSlots());
      const n = boothSlots().length;
      expect(accents.filter((a) => a.kind === "poly" && a.color === "amber" && a.alpha === undefined)).toHaveLength(n);
      expect(accents.filter((a) => a.kind === "dot" && (a.color === "cyan" || a.color === "magenta")).length).toBeGreaterThanOrEqual(n);
      const bw = boardwalkOf(A().solids).map(bounds);
      for (const x of solids) { expect(FAIR_MATS).toContain(x.mat); for (const b of bw) expect(touch2(bounds(x), b)).toBe(false); }
    }
  });
});

describe("food court (#327)", () => {
  it("five trucks, 8 tables, 16 chairs and a garland, all inside FOOD_COURT", () => {
    expect(FOOD_COURT).toEqual({ x0: 116, x1: 176, y0: -50, y1: -44 });
    const { solids, accents } = build(foodCourt);
    const hatches = accents.filter((a) => a.kind === "poly" && a.color === "amber" && a.alpha === 0.9);
    expect(hatches).toHaveLength(5);
    for (const h of hatches) if (h.kind === "poly") for (const p of h.pts) { expect(p.y).toBeGreaterThanOrEqual(-50); expect(p.y).toBeLessThanOrEqual(-44); }
    expect(solids.filter((x) => x.kind === "prism" && x.mat === "paving" && x.w === 1 && x.d === 1 && x.h === 0.7)).toHaveLength(8);
    expect(solids.filter((x) => x.kind === "prism" && x.mat === "paving" && x.w === 0.5 && x.d === 0.5 && x.h === 0.5)).toHaveLength(16);
    expect(solids.filter((x) => x.kind === "prism" && x.mat === "steel" && x.w === 0.3 && x.d === 0.3 && x.h === 3)).toHaveLength(3);
    expect(accents.filter((a) => a.kind === "dot" && a.color === "amber").length).toBeGreaterThan(20);
    for (const x of solids) { const b = bounds(x); expect(b.min.x).toBeGreaterThanOrEqual(FOOD_COURT.x0 - 0.7); expect(b.max.x).toBeLessThanOrEqual(FOOD_COURT.x1 + 0.7); expect(b.min.y).toBeGreaterThanOrEqual(FOOD_COURT.y0 - 0.7); expect(b.max.y).toBeLessThanOrEqual(FOOD_COURT.y1 + 0.7); expect(FAIR_MATS).toContain(x.mat); }
  });
});

describe("footprints of the new pieces (#327)", () => {
  const pieces = (): [string, Solid[]][] => [
    ["ghost", build(ghostTrain).solids], ["mirrors", build(mirrorHouse).solids], ["slide", build(slide).solids],
    ["flume", build(flume).solids], ["booths", build((o, a) => boothRow(o, a, createRng(7), boothSlots())).solids], ["food", build(foodCourt).solids],
  ];
  it("legacyOnly builds the fair without the new pieces", () => {
    const old = fair(createRng(7), { legacyOnly: true });
    expect(old.solids.some((x) => x.kind === "cylinder" && x.mat === "whitewash" && x.sides === 16)).toBe(false);
    expect(old.solids.some((x) => x.kind === "dome" && x.alt !== undefined)).toBe(false);
    expect(old.solids.some((x) => x.mat === "shallow")).toBe(false);
    const inBumperTrack = (x: Solid) => { const b = bounds(x); return b.min.x >= BUMPER_TRACK.x0 && b.max.x <= BUMPER_TRACK.x1 && b.min.y >= BUMPER_TRACK.y0 && b.max.y <= BUMPER_TRACK.y1; };
    expect(old.solids.some((x) => x.kind === "prism" && x.mat === "copper" && x.w === 20 && !inBumperTrack(x))).toBe(false); // the bumper cars stay in the legacy fair (#518): their copper roof is 20 wide
  });
  it("no new footprint overlaps an old one (the channel crosses the boardwalk overhead), nor another new one", () => {
    const old = fair(createRng(7), { legacyOnly: true }).solids.filter((x) => !isUmbrella(x) && x.kind !== "hull");
    const bw = new Set(boardwalkOf(old));
    const ps = pieces();
    for (const [name, solids] of ps) for (const n of solids) {
      const nb = bounds(n);
      for (const o of old) {
        const ob = bounds(o);
        if (!touch2(nb, ob)) continue;
        if (name === "flume" && bw.has(o)) { expect(nb.min.z, `${name} over the boardwalk`).toBeGreaterThanOrEqual(Math.max(2.4, ob.max.z)); continue; }
        expect(true, `${name} ${n.kind} ${n.mat} at (${nb.min.x}, ${nb.min.y}) touches old ${o.kind} ${o.mat} at (${ob.min.x}, ${ob.min.y})`).toBe(false);
      }
    }
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) for (const a of ps[i]![1]) for (const b of ps[j]![1]) expect(touch2(bounds(a), bounds(b)), `${ps[i]![0]} vs ${ps[j]![0]}`).toBe(false);
  });
  it("budget with everything: raised > 250 and ≤ 1500, accents ≤ 400", () => {
    const s = A();
    const raised = s.solids.filter((x) => !isFlat(x)).length;
    expect(raised).toBeGreaterThan(250); expect(raised).toBeLessThanOrEqual(1500); // measured #513: 525 raised, 123 accents (seed 7); #509 provisional cap
    expect(s.accents.length).toBeLessThanOrEqual(400);
  });
});
