import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { v3 } from "../iso/geometry";
import { bounds, type Solid } from "../iso/solids";
import { excavatorBox } from "./excavator";
import { STACKS } from "./factory";
import { shipyardAnimator } from "./shipyard-animator";
import { TINKER_SITE, tinkerSign } from "./sign-tinker";
import { STATION } from "./station";
import { world } from "./world";

const STATIC_COLORS = new Set(["cyan", "cyanMid", "cyanBleed", "windowCool", "amber", "amberMid", "amberBleed", "magenta"]);
const WARM = new Set(["amber", "amberMid", "amberBleed", "magenta"]);
const STACK_MOUTH_Z = 20;

/** Plan box (x/y, every z) of the tinker sign at TINKER_SITE, its solids and its own accents: its amber is Portfolio's dominant color by design (spec 2026-11-15 §3.2, #392). The glyphs stand ahead of their panels along the view ray (#548: up to 5 world units in x), so the accents widen the box. */
const TINKER_BOX = (() => {
  const out: Solid[] = [], accents: Accent[] = [];
  tinkerSign(out, accents, TINKER_SITE);
  const pts = [...out.flatMap((s) => { const b = bounds(s); return [b.min, b.max]; }), ...accents.map((a) => (a.kind === "dot" ? a.at : a.pts[0]!))];
  return { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) };
})();

/** Point of an accent: a dot's position or a polygon's first vertex (as `accentZone` does). */
const where = (a: Accent) => (a.kind === "dot" ? a.at : a.pts[0]!);

/** Rule 1: Portfolio's static palette, and the warm colors only at the station, the chimney mouths, on the excavator or in the tinker sign's plan box. */
function ruleViolations(accents: Accent[]): string[] {
  const ex = excavatorBox();
  return accents.flatMap((a) => {
    const p = where(a), at = `${a.color} at ${p.x},${p.y},${p.z}`;
    if (!STATIC_COLORS.has(a.color)) return [`color ${at}`];
    if (!WARM.has(a.color)) return [];
    const station = p.x >= STATION.x0 && p.x <= STATION.x1 && p.y >= STATION.y0 && p.y <= STATION.y1;
    const excavator = p.x >= ex.x0 && p.x <= ex.x1 && p.y >= ex.y0 && p.y <= ex.y1;
    const stackMouth = p.z >= STACK_MOUTH_Z && STACKS.some((k) => Math.hypot(p.x - k.x, p.y - k.y) <= k.r + 1);
    const tinker = p.x >= TINKER_BOX.x0 && p.x <= TINKER_BOX.x1 && p.y >= TINKER_BOX.y0 && p.y <= TINKER_BOX.y1;
    return station || stackMouth || excavator || tinker ? [] : [`place ${at}`];
  });
}

/** Portfolio accents by rules, not counts (#324). The fair is left out on purpose (it is the exception with neons). */
describe("Portfolio accents", () => {
  const w = world(7);
  const portfolio = [...w.shipyard!.accents, ...w.factory!.accents, ...w.hinterland!.accents];

  it("rule 1: static colors of shipyard, factory and hinterland", () => expect(ruleViolations(portfolio)).toEqual([]));

  it("rule 1 catches intruders", () => {
    const intruders: Accent[] = [{ kind: "dot", at: v3(150, -50, 1), r: 1, color: "amber" }, { kind: "dot", at: v3(150, 50, 5), r: 1, color: "spark" }, { kind: "dot", at: v3(151, 50, 26), r: 1, color: "magenta" },
      { kind: "dot", at: v3(TINKER_BOX.x1 + 1, 56, 20), r: 1, color: "amber" }]; // just east of the tinker sign's box (#392)
    expect(ruleViolations(intruders)).toHaveLength(4); // the third one is high, but on the gantry beam, not at a chimney mouth
    expect(ruleViolations([{ kind: "dot", at: v3(60.5, 56, 32), r: 1, color: "amberMid" }])).toEqual([]); // inside the sign's box
  });

  // measured #513: 27 = 29 − 3 hinterland lamps now on the fair ((130, −66), (100, −150), (190, −104)) − the truck lamp (60, −92) + 2 of the bulk pier back at (247, −224) (crane light and lamp)
  it("rule 2: 27 cyan dots across the three scenes (#401, #402: no quay crane tips; #513: the fair moves)", () => expect(portfolio.filter((a) => a.kind === "dot" && a.color === "cyan").length).toBe(27));

  // #321: spark was only for the animated welding layer (gone in #403), never a static light
  it("rule 3: no static accent of the world is spark", () => expect(w.accents.filter((a) => a.color === "spark")).toEqual([]));

  it("rule 4: windowCool only as poly, at least 6 in the shipyard", () => {
    const cool = portfolio.filter((a) => a.color === "windowCool");
    expect(cool.every((a) => a.kind === "poly")).toBe(true);
    expect(w.shipyard!.accents.filter((a) => a.color === "windowCool").length).toBeGreaterThanOrEqual(6);
  });

  it("rule 5: the shipyard animator has no accent layer (#403: no trolley lamp, no sparks)", () => {
    const anim = shipyardAnimator(world(7).shipyard!, { reducedMotion: false });
    for (let t = 0; t < 20000; t += 100) {
      anim.tick(100);
      for (const id of anim.ids) expect(anim.layer(id).kind, id).not.toBe("accent");
    }
  });
});
