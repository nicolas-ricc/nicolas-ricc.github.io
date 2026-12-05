import { COASTAL_CUT_Y } from "./city-plan";
import type { Accent } from "../iso/accent";
import { v3, type Vec3 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import { WORLD, type WorldZone } from "../map/geo";
import { createRng, type Rng } from "../map/seed";
import { city, type CityScene } from "./city";
import { factory, type FactoryScene } from "./factory";
import { fair, type FairScene } from "./fair";
import { hinterland, type HinterlandScene } from "./hinterland";
import { LIGHTHOUSE, sea, type SeaScene } from "./sea";
import { shipyard, type Scene } from "./shipyard";
import { tech, type TechScene } from "./tech";
import { buildTerrain, type TerrainMesh } from "./terrain";

/**
 * The whole world: shared terrain plus one scene per zone. Each scene
 * gets its own Rng derived from the seed, so tweaking one does not reorder the others.
 */
export interface WorldScene {
  terrain: TerrainMesh;
  ground: Solid[];
  solids: Solid[];
  accents: Accent[];
  landmarks: Record<WorldZone, Vec3>;
  shipyard: Scene | null;
  city: CityScene | null;
  factory: FactoryScene | null;
  sea: SeaScene | null;
  /** The built margins live on the bleed: they only exist with the whole world (no zone filter). */
  hinterland: HinterlandScene | null;
  tech: TechScene | null;
  fair: FairScene | null;
}

const ALL_ZONES: readonly WorldZone[] = ["portfolio", "cv", "blog"];
const ZONE_INDEX: Record<WorldZone, number> = { portfolio: 1, cv: 2, blog: 3 };

/** Gantry crane, hotel, lighthouse. World coordinates; the reintegration projects with project(). */
export const LANDMARKS: Record<WorldZone, Vec3> = {
  portfolio: v3(150, 50, 0),
  cv: v3(100, 259.5, 0),
  blog: v3(LIGHTHOUSE.x, LIGHTHOUSE.y, 0),
};

/** Rng per zone and part (0 = main scene, 1 = secondary scene: factory, district; 2 = margin: hinterland, tech district; 3 = city lights). Tweaking one does not reorder the others. */
export function zoneRng(seed: number, zone: WorldZone, part = 0): Rng {
  return createRng(seed * 31 + ZONE_INDEX[zone] + 16 * part);
}

export function world(seed: number, opts: { zones?: readonly WorldZone[] } = {}): WorldScene {
  const zones = opts.zones ?? ALL_ZONES;
  // without an explicit zone filter, buildTerrain receives `undefined`: only then does it build the bleed.
  const terrain = buildTerrain(createRng(seed), opts.zones);
  const ground: Solid[] = [], solids: Solid[] = [], accents: Accent[] = [];
  let sy: Scene | null = null, ct: CityScene | null = null, fa: FactoryScene | null = null;
  if (zones.includes("portfolio")) {
    fa = factory(zoneRng(seed, "portfolio", 1));
    sy = shipyard(zoneRng(seed, "portfolio"), fa.solids, { margins: !opts.zones });
    for (const sc of [sy, fa]) { ground.push(...sc.ground); solids.push(...sc.solids); accents.push(...sc.accents); }
  }
  if (zones.includes("cv")) {
    ct = city(zoneRng(seed, "cv"), zoneRng(seed, "cv", 1), zoneRng(seed, "cv", 3), opts.zones ? { west: WORLD.x0, south: COASTAL_CUT_Y } : { west: -Infinity }); // #540: the zoned world has no bleed, so no south of the cut
    ground.push(...ct.ground); solids.push(...ct.solids); accents.push(...ct.accents);
  }
  let se: SeaScene | null = null;
  if (zones.includes("blog")) {
    se = sea(zoneRng(seed, "blog"));
    ground.push(...se.ground); solids.push(...se.solids); accents.push(...se.accents);
  }
  let hi: HinterlandScene | null = null, su: TechScene | null = null, fa2: FairScene | null = null;
  if (!opts.zones) {
    hi = hinterland(zoneRng(seed, "portfolio", 2));
    su = tech(zoneRng(seed, "cv", 2));
    fa2 = fair(zoneRng(seed, "portfolio", 3));
    for (const sc of [hi, su, fa2]) { ground.push(...sc.ground); solids.push(...sc.solids); accents.push(...sc.accents); }
  }
  return { terrain, ground, solids, accents, landmarks: LANDMARKS, shipyard: sy, city: ct, factory: fa, sea: se, hinterland: hi, tech: su, fair: fa2 };
}
