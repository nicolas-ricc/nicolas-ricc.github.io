import { describe, expect, it } from "vitest";
import { spotOf } from "../iso/spot-fixtures";
import type { Accent } from "../iso/accent";
import { isBehind } from "../iso/depth";
import { dot, v3, type Vec3 } from "../iso/geometry";
import { bounds, type Bounds, type Solid } from "../iso/solids";
import { backingMargin, checkSign, COVER_LAPTOP, COVER_PHONE, SIGN_FONT, type SignGlyph } from "../kit/legibility";
import { toWorld } from "../kit/lettering";
import { BUILDER_FACE, contourQuads } from "../kit/marquee";
import { neon } from "../kit/props";
import { unpairedLampParts } from "./lamp-fixtures";
import { EXHIBITS } from "../lab/exhibits";
import { assembleWorld } from "../world/assemble";
import {
  hallStandIn, PIECE_AT, roofUnder, roofZ, STAND_IN_HALL, TINKER_CAP, TINKER_LETTERS, TINKER_SCALE, TINKER_SIGN, TINKER_SITE, tinkerAnimator, tinkerLights, tinkerModules,
  tinkerSign, tinkerSpec, tinkerWordPlane, type Hall, FACTORY_KEEP_OUT, FACTORY_ROOFS, TINKER_STRETCH, TRANSFER_STREET,
} from "./sign-tinker";

const U = v3(1, 0, 0), N = v3(0, 1, 0);
const SCALES = [COVER_LAPTOP, COVER_PHONE];
/** #521: every length of the sign is its 9.2-cap value times TINKER_SCALE. */
const S = TINKER_SCALE;
const AT = [["site", TINKER_SITE], ["piece", PIECE_AT]] as const;
const deg = (r: number) => (r * 180) / Math.PI;
const sub = (a: Vec3, b: Vec3) => v3(a.x - b.x, a.y - b.y, a.z - b.z);
/** The neon tube of a glyph: 0.45·S-wide quads along its contours, in the world. */
const tubeQuads = (g: SignGlyph) => contourQuads(g.layout, 0.45 * S).map((q) => q.map((c) => toWorld(g.plane, c.x, c.y)));
const center = (g: SignGlyph, plane = g.plane) => { const b = g.layout.box; return toWorld(plane, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); };
const overlap = (A: Bounds, B: Bounds) => (["x", "y", "z"] as const).every((k) => Math.min(A.max[k], B.max[k]) - Math.max(A.min[k], B.min[k]) > 1e-6);
/** The polys that are not bulbs: fills and tubes. */
const polys = (a: Accent[]) => a.flatMap((x) => (x.kind === "poly" && spotOf(x) === null ? [x] : []));
const dots = (a: Accent[]) => a.flatMap((x) => (x.kind === "dot" ? [x] : []));
/** The marquee bulbs: haloless spots since #403. */
const bulbsOf = (a: Accent[]) => a.flatMap((x) => { const s = spotOf(x); return s ? [s] : []; });
const steelPosts = (out: Solid[]) => out.flatMap((s) => (s.kind === "prism" && s.mat === "steel" && Math.abs(s.w - 0.3 * S) < 1e-9 && Math.abs(s.d - 0.3 * S) < 1e-9 ? [s] : []));
const beams = (out: Solid[], w: number) => out.flatMap((s) => (s.kind === "beam" && s.mat === "steel" && Math.abs(s.w - w) < 1e-9 ? [s] : []));
const foot = (s: { at: Vec3; w: number; d: number }) => [v3(s.at.x, s.at.y, 0), v3(s.at.x + s.w, s.at.y, 0), v3(s.at.x + s.w, s.at.y + s.d, 0), v3(s.at.x, s.at.y + s.d, 0)];
/** Independent oracle: the highest roof under a square foot, sampled on an 11 × 11 grid plus each hall's ridge line (along x or y) clamped into the foot. */
const maxRoof = (x: number, y: number, w: number, halls: readonly Hall[]) => {
  const at = (k: number) => Array.from({ length: 11 }, (_, i) => k + (w * i) / 10);
  const xs = [...at(x), ...halls.filter((h) => h.ridge === "y").map((h) => Math.min(Math.max((h.x0 + h.x1) / 2, x), x + w))];
  const ys = [...at(y), ...halls.filter((h) => h.ridge !== "y").map((h) => Math.min(Math.max((h.y0 + h.y1) / 2, y), y + w))];
  return Math.max(...xs.flatMap((a) => ys.map((b) => roofZ(a, b, halls))));
};
const inHall = (p: { x: number; y: number }, h: Hall) => p.x >= h.x0 && p.x <= h.x1 && p.y >= h.y0 && p.y <= h.y1;

function sign(at: Vec3, halls: readonly Hall[] = FACTORY_ROOFS) { const out: Solid[] = [], accents: Accent[] = []; tinkerSign(out, accents, at, halls); return { out, accents }; }
function piece() { const out: Solid[] = [], accents: Accent[] = []; hallStandIn(out); tinkerSign(out, accents, PIECE_AT, [STAND_IN_HALL], []); return { out, accents }; }

/** Pairs of solids whose boxes interpenetrate, both-interlocked pairs and (solid, hall) pairs whose solid stands on the roof excused. */
function clashes(out: Solid[], halls: readonly { solid: Solid; hall: Hall }[] = []): string[] {
  const b = out.map(bounds), bad: string[] = [];
  const onRoof = (s: Solid, h: Hall) => s.kind === "prism" && foot(s).every((p) => inHall(p, h) && s.at.z >= maxRoof(s.at.x, s.at.y, s.w, [h]) - 1e-9);
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i]!, c = out[j]!;
    if (a.interlocks && c.interlocks) continue;
    const ha = halls.find((x) => x.solid === a), hc = halls.find((x) => x.solid === c);
    if ((ha && onRoof(c, ha.hall)) || (hc && onRoof(a, hc.hall))) continue;
    if (overlap(b[i]!, b[j]!)) bad.push(`${i} ${a.kind}/${a.mat} × ${j} ${c.kind}/${c.mat}`);
  }
  return bad;
}

describe("tinker sign letters (#379)", () => {
  it("#521: TINKER_CAP is 13.8, 1.5 times the 9.2 cap, and TINKER_SCALE is 1.5", () => {
    expect(TINKER_CAP).toBe(13.8);
    expect(TINKER_SCALE).toBe(1.5);
    expect(TINKER_CAP).toBeCloseTo(9.2 * TINKER_SCALE, 12);
  });

  it.each(AT)("#521: the two marquee O keep their 9.2-cap bulb counts, 42 each, the animated one included (%s)", (_n, at) => {
    const mods = tinkerModules(at);
    expect(bulbsOf(mods[1]!.accents)).toHaveLength(42);
    expect(bulbsOf(mods[8]!.accents).length + bulbsOf(tinkerLights(at)).length).toBe(42);
  });

  it("TINKER_SIGN: PORTFOLIO in CNRGN Builder, amber, capitals (x-height = cap) and the face as stroke, built by tinkerSpec at TINKER_SITE", () => {
    expect(TINKER_SIGN).toMatchObject({ id: "cartel-taller", text: "PORTFOLIO", size: TINKER_CAP, width: SIGN_FONT.width, color: "amber", xHeight: TINKER_CAP, stroke: BUILDER_FACE * TINKER_CAP });
    expect(TINKER_SIGN.glyphs.map((g) => g.char)).toEqual([..."PORTFOLIO"]);
    expect(tinkerSpec(TINKER_SITE)).toEqual(TINKER_SIGN);
  });

  it.each(AT)("nine modules at the %s, each with its own panel in its letter's material, no two neighbours alike", (_n, at) => {
    const spec = tinkerSpec(at), mods = tinkerModules(at);
    expect(mods.map((m) => m.char)).toEqual([..."PORTFOLIO"]);
    expect(spec.backing).toHaveLength(9);
    mods.forEach((m, i) => {
      expect(m.panel.kind).toBe("poly");
      expect(m.panel.mat).toBe(TINKER_LETTERS[i]!.panel);
      expect(spec.backing[i]).toEqual(m.panel);
      if (i > 0) expect(m.panel.mat, `${i}`).not.toBe(mods[i - 1]!.panel.mat);
    });
  });

  it.each(AT)("each panel alone backs its glyph with ≥ 1 w all round (%s)", (_n, at) => {
    const spec = tinkerSpec(at);
    spec.glyphs.forEach((g, i) => expect(backingMargin({ ...spec, glyphs: [g], backing: [spec.backing[i]!] }, []), `${i} ${g.char}`).toBe(1));
  });

  it("five techniques, the issue's default map, no two neighbours alike", () => {
    const t = TINKER_LETTERS.map((l) => l.technique);
    expect(t).toEqual(["cutout", "marquee", "neon", "painted", "welded", "cutout", "neon", "painted", "marquee"]);
    expect(new Set(t).size).toBe(5);
    for (let i = 1; i < t.length; i++) expect(t[i]).not.toBe(t[i - 1]);
    expect(TINKER_LETTERS.filter((l) => l.hung).map((l) => l.char)).toEqual(["L"]);
  });

  it.each(AT)("each module draws its technique from the spec's glyph (%s)", (_n, at) => {
    const spec = tinkerSpec(at), mods = tinkerModules(at), lights = tinkerLights(at);
    mods.forEach((m, i) => {
      const g = spec.glyphs[i]!, fill = (alpha: number) => g.quads.map((q) => ({ kind: "poly", pts: q, color: "amber", alpha }));
      const tube = tubeQuads(g).flatMap((q) => neon(q, "amber", 0.9));
      const own = [...m.accents, ...(m.char === "L" ? polys(lights) : [])];
      switch (TINKER_LETTERS[i]!.technique) {
        case "cutout": expect(own).toEqual(fill(0.9)); break;
        case "neon": expect(own).toEqual(tube); break;
        case "marquee": {
          expect(polys(own)).toEqual(fill(0.7));
          expect(dots(own)).toEqual([]);
          const bulbs = [...bulbsOf(own), ...(i === 8 ? bulbsOf(lights) : [])];
          expect(bulbs.length).toBeGreaterThanOrEqual(4);
          expect(new Set(bulbs.map((d) => JSON.stringify(d.at))).size, "no two bulbs on one spot").toBe(bulbs.length);
          for (const d of bulbs) {
            expect(d.color).toBe("amberMid");
            expect(d.r).toBeCloseTo(0.3 * S, 9);
            expect(Math.abs(dot(sub(d.at, g.plane.origin), N))).toBeLessThan(0.01);
          }
          break;
        }
        case "painted": {
          expect(own).toEqual(fill(0.6));
          expect((m.panel.plates ?? []).filter((p) => p.shape === "poly" && p.mat === "safety" && p.wall === 0)).toHaveLength(g.quads.length);
          break;
        }
        case "welded": {
          expect(own).toEqual(tube);
          const bars = beams(m.solids, 0.25 * S);
          expect(bars).toHaveLength(g.layout.strokes.reduce((n, c) => n + c.length - 1, 0)); // one bar per contour segment
          for (const b of bars) {
            expect(b.h).toBeCloseTo(0.25 * S, 9);
            for (const p of [b.from, b.to]) expect(dot(sub(p, g.plane.origin), N)).toBeLessThan(-0.125 * S + 1e-9);
          }
          break;
        }
      }
    });
  });

  it("the moving lights: the whole L tube, then one marquee bulb of the last O", () => {
    const g = TINKER_SIGN.glyphs[6]!, lights = tinkerLights(TINKER_SITE);
    expect(polys(lights)).toEqual(tubeQuads(g).flatMap((q) => neon(q, "amber", 0.9)));
    expect(dots(lights)).toEqual([]);
    expect(bulbsOf(lights)).toHaveLength(1);
    const bulb = spotOf(lights.at(-1)!)!;
    expect(bulb.color).toBe("amberMid");
    expect(bulb.r).toBeCloseTo(0.3 * S, 9);
  });

  it.each(AT)("glyph planes: turned ≤ 3° within the word plane, moved ≤ 0.5 in z and ≤ 0.4 along n (%s)", (_n, at) => {
    const spec = tinkerSpec(at), word = tinkerWordPlane(at);
    spec.glyphs.forEach((g, i) => {
      const L = TINKER_LETTERS[i]!;
      expect(Math.abs(L.turnDeg), g.char).toBeLessThanOrEqual(3);
      expect(Math.abs(L.dz), g.char).toBeLessThanOrEqual(0.5);
      expect(Math.abs(L.dn), g.char).toBeLessThanOrEqual(0.4);
      expect(Math.abs(dot(g.plane.u, N))).toBeLessThan(1e-12);
      expect(Math.abs(dot(g.plane.v, N))).toBeLessThan(1e-12);
      expect(deg(Math.abs(Math.atan2(g.plane.u.z, g.plane.u.x / TINKER_STRETCH)))).toBeCloseTo(Math.abs(L.turnDeg), 9); // the turn is measured in the x–z plane, the stretch undone
      const d = sub(center(g), center(g, word));
      expect(d.z).toBeCloseTo(L.dz, 9);
      expect(dot(d, N)).toBeCloseTo(L.dn, 9);
      expect(dot(d, U)).toBeCloseTo(0, 9);
    });
  });

  it.each(AT)("levels 1–2 on the sign alone at 1.17 and 0.83 (%s)", (_n, at) => {
    for (const s of SCALES) expect(checkSign(tinkerSpec(at), s, [])).toEqual([]);
  });

  it.each(AT)("panel boxes never interpenetrate; each near panel is in front of its far neighbours (%s)", (_n, at) => {
    const P = tinkerSpec(at).backing.map(bounds);
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) expect(overlap(P[i]!, P[j]!), `${i} × ${j}`).toBe(false);
    for (let i = 0; i + 1 < P.length; i++) {
      const [far, near] = i % 2 === 0 ? [P[i]!, P[i + 1]!] : [P[i + 1]!, P[i]!];
      expect(isBehind(far, near), `${i}`).toBe(true);
    }
  });

  it("deterministic", () => {
    expect(tinkerModules(TINKER_SITE)).toEqual(tinkerModules(TINKER_SITE));
    expect(sign(TINKER_SITE)).toEqual(sign(TINKER_SITE));
  });
});

describe("tinker sign scaffold (#379)", () => {
  it("roofZ: ridge 13.5, eave 10, halfway 11.75, 0 off every hall", () => {
    const h = [STAND_IN_HALL];
    expect(roofZ(0, 0, h)).toBeCloseTo(13.5, 12);
    expect(roofZ(5, 8, h)).toBeCloseTo(10, 12);
    expect(roofZ(-5, -4, h)).toBeCloseTo(11.75, 12);
    expect(roofZ(0, 9, h)).toBe(0);
    expect(roofUnder(-0.15, -0.15, 0.3, h)).toBeCloseTo(13.5, 12);
  });

  it("hallStandIn: one concrete gable prism 40 × 16 × 10 centred at the origin", () => {
    const out: Solid[] = [];
    hallStandIn(out);
    expect(out).toEqual([{ kind: "prism", at: v3(-20, -8, 0), w: 40, d: 16, h: 10, mat: "concrete", roof: "gable" }]);
    expect(STAND_IN_HALL).toEqual({ x0: -20, y0: -8, x1: 20, y1: 8 });
  });

  it.each([["site", TINKER_SITE, FACTORY_ROOFS], ["piece", PIECE_AT, [STAND_IN_HALL]]] as const)("posts: interlocked steel (0.3·S)², based on the roof or the ground, none across a hall edge (%s)", (_n, at, halls) => {
    const posts = steelPosts(sign(at, halls).out);
    expect(posts.length).toBeGreaterThanOrEqual(8);
    const where = new Set<string>();
    for (const s of posts) {
      expect(s.interlocks).toBe(true);
      expect([s.at.x, s.at.y, s.at.z].every(Number.isFinite), `post at ${s.at.x}, ${s.at.y}`).toBe(true);
      const f = foot(s), hall = halls.find((h) => f.every((p) => inHall(p, h)));
      expect(hall !== undefined || f.every((p) => halls.every((h) => !inHall(p, h))), `post at ${s.at.x}, ${s.at.y}`).toBe(true);
      expect(Math.abs(s.at.z - maxRoof(s.at.x, s.at.y, s.w, halls))).toBeLessThan(1e-9);
      where.add(hall ? `${hall.y0}-${hall.x0}` : "ground");
    }
    if (at === PIECE_AT) expect([...where].sort()).toEqual([`${STAND_IN_HALL.y0}-${STAND_IN_HALL.x0}`, "ground"].sort());
  });

  it("#548: the site's posts stand on a maltings hall, on the boiler hall and on the ground, none in the factory keep-outs", () => {
    const posts = steelPosts(sign(TINKER_SITE).out), [maltA, maltB, boiler] = FACTORY_ROOFS;
    const on = (h: Hall) => posts.some((s) => foot(s).every((p) => inHall(p, h)));
    expect(on(maltA!) || on(maltB!)).toBe(true);
    expect(on(boiler!)).toBe(true);
    expect(posts.some((s) => foot(s).every((p) => FACTORY_ROOFS.every((h) => !inHall(p, h))))).toBe(true);
    expect(FACTORY_KEEP_OUT.length).toBeGreaterThan(0);
    for (const s of posts) for (const k of FACTORY_KEEP_OUT) expect(s.at.x < k.x1 && s.at.x + s.w > k.x0 && s.at.y < k.y1 && s.at.y + s.d > k.y0, `post at ${s.at.x}, ${s.at.y} in keep-out ${k.x0}..${k.x1} × ${k.y0}..${k.y1}`).toBe(false);
  });

  it("ladder at the P end, two sagging cables, two chains from the top beam to the l panel", () => {
    const { out } = sign(TINKER_SITE), spec = TINKER_SIGN, s0 = (p: Vec3) => dot(sub(p, TINKER_SITE), U);
    const rails = beams(out, 0.12 * S).filter((b) => Math.abs(b.from.z - b.to.z) > 1);
    expect(rails).toHaveLength(2);
    const p0 = spec.backing[0]!;
    if (p0.kind !== "poly") throw new Error("panel");
    const firstPanel = Math.min(...p0.footprint.map((q) => s0(v3(q.x, q.y, TINKER_SITE.z))));
    for (const r of rails) expect(Math.max(s0(r.from), s0(r.to))).toBeLessThan(firstPanel);
    expect(beams(out, 0.1 * S).filter((b) => Math.abs(b.from.z - b.to.z) < 1e-9).length).toBeGreaterThanOrEqual(3);
    const thin = beams(out, 0.08 * S), chains = thin.filter((b) => b.from.x === b.to.x && b.from.y === b.to.y), cables = thin.filter((b) => !chains.includes(b));
    expect(chains).toHaveLength(2);
    const l = bounds(spec.backing[6]!);
    for (const c of chains) expect(Math.min(c.from.z, c.to.z)).toBeCloseTo(l.max.z, 9);
    expect(cables).toHaveLength(4);
    for (const c of cables) for (const p of [c.from, c.to]) expect(p.x, "#548: no cable span over the maltings").toBeGreaterThan(29 + 6 * S);
    for (let k = 0; k < 4; k += 2) {
      const [a, b] = [cables[k]!, cables[k + 1]!], mid = a.to;
      expect(b.from).toEqual(mid);
      expect(mid.z).toBeLessThan(Math.min(a.from.z, b.to.z));
    }
    expect(out.filter((x) => x.interlocks).every((x) => x.mat === "steel")).toBe(true);
  });

  it.each(AT)("#521: the top beam is split per span: collinear, chained end to end, none longer in plan than 1.5 POST_STEP (%s)", (_n, at) => {
    const top = beams(sign(at, at === PIECE_AT ? [STAND_IN_HALL] : FACTORY_ROOFS).out, 0.25 * S).filter((b) => b.from.z === b.to.z && b.from.z > Math.max(...tinkerSpec(at).backing.map((p) => bounds(p).max.z)));
    expect(top.length).toBeGreaterThanOrEqual(3);
    const s0 = (p: Vec3) => dot(sub(p, at), U), n0 = (p: Vec3) => dot(sub(p, at), N);
    for (let k = 0; k < top.length; k++) {
      const b = top[k]!;
      expect(b.from.z).toBeCloseTo(top[0]!.from.z, 9);
      expect(n0(b.from)).toBeCloseTo(n0(top[0]!.from), 9);
      expect(n0(b.to)).toBeCloseTo(n0(top[0]!.from), 9);
      expect(Math.hypot(b.to.x - b.from.x, b.to.y - b.from.y)).toBeLessThanOrEqual(1.5 * 6 * S);
      if (k > 0) expect(b.from).toEqual(top[k - 1]!.to);
    }
    const panels = tinkerSpec(at).backing.flatMap((p) => (p.kind === "poly" ? p.footprint.map((q) => s0(v3(q.x, q.y, 0))) : []));
    expect(s0(top[0]!.from)).toBeLessThan(Math.min(...panels));
    expect(s0(top.at(-1)!.to)).toBeGreaterThan(Math.max(...panels));
  });

  it.each([["site", TINKER_SITE, FACTORY_ROOFS, undefined], ["piece", PIECE_AT, [STAND_IN_HALL], []]] as const)("#521: every post meets a row beam in plan: its centre within (POST + FRAME_W)/2 of the rear or front row line (%s)", (_n, at, halls, keepOut) => {
    const out: Solid[] = [];
    tinkerSign(out, [], at, halls, keepOut);
    const n0 = (x: number, y: number) => dot(v3(x - at.x, y - at.y, 0), N), rows = [-3.45 * S, 0], reach = (0.3 * S + 0.25 * S) / 2;
    for (const p of steelPosts(out)) {
      const n = n0(p.at.x + p.w / 2, p.at.y + p.d / 2);
      expect(Math.min(...rows.map((b) => Math.abs(n - b))), `post at ${p.at.x}, ${p.at.y}`).toBeLessThanOrEqual(reach + 1e-9);
    }
  });

  it("#521: the piece exhibit builds the sign with no keep-out (the siding is world geography)", () => {
    const e = EXHIBITS.find((x) => x.id === "cartel-taller");
    if (e?.kind !== "piece") throw new Error("cartel-taller is a piece");
    const got: Solid[] = [];
    e.build(got, []);
    expect(got).toEqual(piece().out);
  });

  it.each(AT)("every rust plank rests on a steel beam under it (%s)", (_n, at) => {
    const { out } = sign(at), steel = out.filter((s) => s.kind === "beam" && s.mat === "steel").map(bounds);
    for (const p of out.filter((s) => s.kind === "beam" && s.mat === "rust").map(bounds)) {
      expect(steel.some((b) => Math.abs(b.max.z - p.min.z) < 1e-9 && b.min.x < p.max.x && p.min.x < b.max.x && b.min.y < p.max.y && p.min.y < b.max.y)).toBe(true);
    }
  });

  it.each(AT)("no floodlight (#401): no steel 0.6 × 0.6 prism and no amber r 1.2 dot, no cyan accent (%s)", (_n, at) => {
    const halls = at === PIECE_AT ? [STAND_IN_HALL] : FACTORY_ROOFS, { out, accents } = sign(at, halls);
    expect(accents.some((a) => a.color === "cyan")).toBe(false);
    expect(out.filter((x) => x.kind === "prism" && x.mat === "steel" && x.w === 0.6 && x.d === 0.6)).toEqual([]);
    expect(dots(accents).filter((d) => d.color === "amber" && d.r === 1.2)).toEqual([]);
    expect(unpairedLampParts(out, accents)).toEqual([]);
  });

  it("the scaffold stays under the deck: above the lowest panel bottom only panels, steel beams (chains, top beam, welded bars) and 0.3² posts", () => {
    const { out } = sign(TINKER_SITE), lo = Math.min(...TINKER_SIGN.backing.map((p) => bounds(p).min.z));
    const above = out.filter((s) => bounds(s).max.z > lo + 1e-9);
    for (const s of above) {
      const ok = TINKER_SIGN.backing.some((p) => JSON.stringify({ ...p, plates: undefined }) === JSON.stringify({ ...s, plates: undefined })) || (s.kind === "beam" && s.mat === "steel") || (s.kind === "prism" && s.mat === "steel" && Math.abs(s.w - 0.3 * S) < 1e-9);
      expect(ok, `${s.kind}/${s.mat}`).toBe(true);
    }
  });

  it("the piece's own solids neither hide nor unback the word (levels 1–2 with the scaffold and the stand-in hall)", () => {
    const { out } = piece();
    for (const s of SCALES) expect(checkSign(tinkerSpec(PIECE_AT), s, out)).toEqual([]);
  });

  it("no interpenetration: the sign alone, and the sign on the stand-in hall; interlock only on steel", () => {
    expect(clashes(sign(TINKER_SITE).out)).toEqual([]);
    const { out } = piece();
    expect(clashes(out, [{ solid: out[0]!, hall: STAND_IN_HALL }])).toEqual([]);
    expect(out.filter((s) => s.interlocks).every((s) => s.mat === "steel")).toBe(true);
  });

  it.each([["piece", () => piece().out], ["site", () => sign(TINKER_SITE).out]] as const)("every number of every solid is finite (%s)", (_n, build) => {
    const bad: string[] = [];
    build().forEach((s, i) => JSON.stringify(s, (k, v) => { if (typeof v === "number" && !Number.isFinite(v)) bad.push(`${i} ${s.kind}.${k}`); return v; }));
    // JSON turns NaN into null: walk the values too
    const walk = (v: unknown, path: string): void => { if (typeof v === "number") { if (!Number.isFinite(v)) bad.push(path); } else if (v && typeof v === "object") for (const [k, c] of Object.entries(v)) walk(c, `${path}.${k}`); };
    build().forEach((s, i) => walk(s, `${i} ${s.kind}`));
    expect(bad).toEqual([]);
  });

  it("deterministic", () => {
    expect(piece()).toEqual(piece());
  });
});

describe("tinker animator (#379)", () => {
  const layer = (a: ReturnType<typeof tinkerAnimator>) => { const l = a.layer("tinker.lights"); if (l.kind !== "accent") throw new Error("accent layer"); return l.accents; };
  const run = (a: ReturnType<typeof tinkerAnimator>, ms: number, f: (t: number) => void) => { for (let t = 20; t <= ms; t += 20) { a.tick(20); f(t); } };

  it.each(AT)("one accent layer tinker.lights, all lights on at t = 0 (%s)", (_n, at) => {
    const a = tinkerAnimator({ reducedMotion: false, at });
    expect(a.ids).toEqual(["tinker.lights"]);
    expect(layer(a)).toEqual(tinkerLights(at));
  });

  it("the default position is TINKER_SITE; an unknown layer throws", () => {
    const a = tinkerAnimator({ reducedMotion: false });
    expect(layer(a)).toEqual(tinkerLights(TINKER_SITE));
    expect(() => a.layer("nope")).toThrow(/tinkerAnimator/);
  });

  it("tick(0) (?speed=0) changes nothing", () => {
    const a = tinkerAnimator({ reducedMotion: false });
    for (let k = 0; k < 50; k++) expect(a.tick(0).size).toBe(0);
    expect(layer(a)).toEqual(tinkerLights(TINKER_SITE));
  });

  it("reduced motion: 5 s of ticks never redraw and the layer stays at t = 0", () => {
    const a = tinkerAnimator({ reducedMotion: true });
    run(a, 5000, () => undefined);
    for (let k = 0; k < 10; k++) expect(a.tick(20).size).toBe(0);
    expect(layer(a)).toEqual(tinkerLights(TINKER_SITE));
  });

  it("within 5 s the bulb goes dark and the l dims to 0.3; over 20 s never both at once", () => {
    const a = tinkerAnimator({ reducedMotion: false }), n = polys(tinkerLights(TINKER_SITE)).length;
    let bulbOff = false, lLow = false, both = false;
    run(a, 20_000, (t) => {
      const acc = layer(a), dark = bulbsOf(acc).length === 0, tube = polys(acc).slice(0, n).find((p) => p.color === "amber");
      const low = tube !== undefined && Math.abs((tube.alpha ?? 1) - 0.3) < 1e-9;
      if (t <= 5000) { bulbOff ||= dark; lLow ||= low; }
      both ||= dark && low;
    });
    expect(bulbOff).toBe(true);
    expect(lLow).toBe(true);
    expect(both).toBe(false);
  });

  it("tick returns tinker.lights exactly when the layer changes, and it changes within 5 s", () => {
    const b = tinkerAnimator({ reducedMotion: false });
    let prev = JSON.stringify(layer(b)), redraws = 0;
    for (let t = 20; t <= 5000; t += 20) {
      const ids = b.tick(20), now = JSON.stringify(layer(b));
      expect([...ids], `t ${t}`).toEqual(now === prev ? [] : ["tinker.lights"]);
      if (ids.size) redraws++;
      prev = now;
    }
    expect(redraws).toBeGreaterThan(0);
  });

  it("deterministic: two animators fed the same ticks agree", () => {
    const a = tinkerAnimator({ reducedMotion: false }), b = tinkerAnimator({ reducedMotion: false });
    for (let k = 0; k < 400; k++) { expect(a.tick(17)).toEqual(b.tick(17)); }
    expect(layer(a)).toEqual(layer(b));
  });
});

describe("tinker sign in its scene (#379)", () => {
  const { scene } = assembleWorld(undefined, { reducedMotion: true });
  it("#548: TINKER_SITE stands over the boiler hall's ridge line, deck at 25 over the maltings ridges (z 24)", () => {
    expect(TINKER_SITE).toEqual({ x: 60.5, y: 59, z: 21.5 });
    expect(TINKER_STRETCH).toBe(1.22);
  });
  it("#548: the word plane is y const, the word along +x stretched by TINKER_STRETCH, a facade sign (mirror of RESUME)", () => {
    const p = tinkerWordPlane(TINKER_SITE);
    expect(p.u.x).toBeCloseTo(1.22, 12); expect(p.u.y).toBe(0); expect(p.u.z).toBe(0);
    expect(p.v).toEqual(v3(0, 0, 1));
    expect(TINKER_SIGN.facade).toBe(true);
    const b = TINKER_SIGN.backing.map(bounds);
    expect(Math.min(...b.map((x) => x.min.x))).toBeGreaterThanOrEqual(4.5);
    expect(Math.max(...b.map((x) => x.max.x))).toBeLessThanOrEqual(107);
    expect(Math.min(...b.map((x) => x.min.y))).toBeGreaterThanOrEqual(53);
    expect(Math.max(...b.map((x) => x.max.y))).toBeLessThanOrEqual(59.2);
    expect(Math.min(...b.map((x) => x.min.z))).toBeCloseTo(25, 9);
  });
  it("#548: FACTORY_ROOFS and FACTORY_KEEP_OUT are pinned to the built world", () => {
    const raised = scene.solids.filter((s) => s.kind !== "ground" && s.kind !== "strip");
    // every roof ramp of the maltings and the boiler hall (x 5..91.5, y 43.4..74.6, z ≥ 14) under the plan the sign stands on: its high edge is the modelled ridge, its low edge the eave
    const ramps = raised.flatMap((s) => (s.kind === "ramp" && s.mat === "steel" && s.at.z >= 14 && s.at.x >= 5 && s.at.x + s.w <= 91.5 + 1e-9 && s.at.y + s.d > 50 && s.at.y < 74.6 ? [s] : []));
    expect(ramps.length).toBeGreaterThanOrEqual(6);
    for (const r of ramps) {
      const cx = r.at.x + r.w / 2, cy = r.at.y + r.d / 2, hi = r.at.z + r.h, lo = r.at.z;
      const [px, py] = r.dir === "e" ? [r.at.x + 1e-6, cy] : r.dir === "w" ? [r.at.x + r.w - 1e-6, cy] : r.dir === "s" ? [cx, r.at.y + 1e-6] : [cx, r.at.y + r.d - 1e-6];
      const [qx, qy] = r.dir === "e" ? [r.at.x + r.w - 1e-6, cy] : r.dir === "w" ? [r.at.x + 1e-6, cy] : r.dir === "s" ? [cx, r.at.y + r.d - 1e-6] : [cx, r.at.y + 1e-6];
      if (py < 50 || qy < 50) continue; // north of the maltings' west pair: the kiln's corner, off the sign's rows
      expect(roofZ(px, py, FACTORY_ROOFS), `ramp ${r.at.x},${r.at.y} high edge`).toBeCloseTo(hi, 4);
      expect(roofZ(qx, qy, FACTORY_ROOFS), `ramp ${r.at.x},${r.at.y} low edge`).toBeCloseTo(lo, 4);
    }
    // the boiler hall's roof furniture (ridge caps, metal stacks and their guys, east gable steps, stair tower) lies inside FACTORY_KEEP_OUT in plan
    const inKeepOut = (b: Bounds) => FACTORY_KEEP_OUT.some((k) => b.min.x >= k.x0 - 1e-6 && b.max.x <= k.x1 + 1e-6 && b.min.y >= k.y0 - 1e-6 && b.max.y <= k.y1 + 1e-6);
    const furniture = raised.map(bounds).filter((b) => b.min.x >= 29 && b.max.x <= 98 && b.min.y >= 44 && b.max.y <= 74 && b.min.z >= 14 && b.max.z > 17 && !(b.min.x <= 29 && b.max.x >= 91));
    expect(furniture.length).toBeGreaterThanOrEqual(12); // 4 caps, 4 stacks and their 16 guys, the gable steps, the stair tower
    const own = new Set(sign(TINKER_SITE).out.map((s) => JSON.stringify(bounds(s))));
    const outside = furniture.filter((b) => !own.has(JSON.stringify(b)) && !inKeepOut(b));
    expect(outside, JSON.stringify(outside.slice(0, 3))).toEqual([]);
    // the transfer street's road strip is TRANSFER_STREET
    const road = scene.ground.find((s) => s.kind === "strip" && s.mat === "road" && s.width === 8 && s.path[0]!.x === 104);
    expect(road).toBeDefined();
    expect([104 - 4, 104 + 4]).toEqual([TRANSFER_STREET.x0, TRANSFER_STREET.x1]);
  });
  it("#548: roofZ over FACTORY_ROOFS follows the maltings' twin gable and the boiler hall's slate roof", () => {
    expect(roofZ(11, 60, FACTORY_ROOFS)).toBeCloseTo(24, 9);
    expect(roofZ(23, 60, FACTORY_ROOFS)).toBeCloseTo(24, 9);
    expect(roofZ(17, 60, FACTORY_ROOFS)).toBeCloseTo(18, 9);
    expect(roofZ(60, 59, FACTORY_ROOFS)).toBeCloseTo(17, 9);
    expect(roofZ(60, 43.4, FACTORY_ROOFS)).toBeCloseTo(14, 9);
  });
  it("levels 1–2 against the world beyond the exhibit's crop, the factory chimneys (y 26..32) included", () => {
    const near = scene.solids.filter((s) => { const b = bounds(s); return b.max.x >= -10 && b.min.x <= 130 && b.max.y >= 20 && b.min.y <= 100; });
    expect(near).toEqual(expect.arrayContaining(sign(TINKER_SITE).out)); // the world holds the sign since #392: no extra copy
    for (const s of SCALES) expect(checkSign(TINKER_SIGN, s, near)).toEqual([]);
  }, 20_000);
  it("#548: no sign solid overlaps a world solid; the factory roofs excuse a solid only if its underside stays on or above the roof", () => {
    const own = sign(TINKER_SITE).out, ownKeys = new Set(own.map((s) => JSON.stringify(s)));
    const raised = scene.solids.filter((s) => s.kind !== "ground" && s.kind !== "strip");
    expect(raised.filter((s) => ownKeys.has(JSON.stringify(s)))).toHaveLength(own.length); // the world's copy of the sign (#392), and nothing else
    const world = raised.filter((s) => !ownKeys.has(JSON.stringify(s)));
    // the roof ramps and the wall bodies of the three halls; stacks, guys, caps, gable steps and the kiln stay ordinary world solids
    const inPlan = (b: Bounds) => b.min.x >= 5 - 1e-6 && b.max.x <= 91.5 + 1e-6 && b.min.y >= 43.4 - 1e-6 && b.max.y <= 74.6 + 1e-6;
    const isRoof = (w: Solid) => (w.kind === "ramp" || (w.kind === "prism" && w.mat === "brick" && w.at.z <= 7)) && inPlan(bounds(w));
    /** The solid's underside on a 5 × 5 grid: a prism's base, a poly's footprint at z, a beam's axis at z − h/2. */
    const bottom = (s: Solid): Vec3[] => {
      const grid = (b: Bounds, z: number) => Array.from({ length: 25 }, (_, k) => v3(b.min.x + ((b.max.x - b.min.x) * (k % 5)) / 4, b.min.y + ((b.max.y - b.min.y) * Math.floor(k / 5)) / 4, z));
      if (s.kind === "prism") return grid(bounds(s), s.at.z);
      if (s.kind === "poly") { const xs = s.footprint.map((p) => p.x), ys = s.footprint.map((p) => p.y); return grid({ min: v3(Math.min(...xs), Math.min(...ys), 0), max: v3(Math.max(...xs), Math.max(...ys), 0) }, s.z); }
      if (s.kind === "beam") return Array.from({ length: 25 }, (_, k) => v3(s.from.x + ((s.to.x - s.from.x) * k) / 24, s.from.y + ((s.to.y - s.from.y) * k) / 24, s.from.z + ((s.to.z - s.from.z) * k) / 24 - s.h / 2));
      throw new Error(`sign solid ${s.kind}`);
    };
    const ownB = own.map(bounds), bad: string[] = [];
    for (const w of world) {
      const wb = bounds(w), roof = isRoof(w);
      own.forEach((s, i) => {
        if (!overlap(wb, ownB[i]!)) return;
        if (roof && bottom(s).every((p) => p.z >= roofZ(p.x, p.y, FACTORY_ROOFS) - 1e-6)) return;
        bad.push(`${s.kind}/${s.mat} × world ${w.kind}/${w.mat}`);
      });
    }
    expect(bad).toEqual([]);
  });
});
