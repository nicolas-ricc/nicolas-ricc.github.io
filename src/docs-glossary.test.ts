import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel: string): string => (existsSync(`${ROOT}${rel}`) ? readFileSync(`${ROOT}${rel}`, "utf8") : "");

const KIT_TERMS = ["Lot", "Piece", "Recipe", "Landmark recipe", "Style", "Wall", "Window", "Slot"];
const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The entry `### <title>` (exact heading line) up to the next `### ` heading or the end of the file. */
function section(text: string, title: string): string {
  const m = new RegExp(`^### ${escape(title)}$`, "m").exec(text);
  if (!m) return "";
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^### /m);
  return next < 0 ? rest : rest.slice(0, next);
}
/** Each backticked `src/` or `scripts/` path of the entry's `Code:` line, with the backticked identifiers in the parenthesis right after it. */
function codeRefs(sec: string): { file: string; idents: string[] }[] {
  const line = sec.split("\n").find((l) => l.startsWith("Code:")) ?? "";
  return [...line.matchAll(/`((?:src|scripts)\/[^`]+)`(?:\s*\(([^)]*)\))?/g)].map((m) => ({
    file: m[1]!,
    idents: [...(m[2] ?? "").matchAll(/`([^`]+)`/g)].map((i) => i[1]!),
  }));
}
/** Every dot-separated segment of `ident` occurs in `text` as a whole word. */
const hasIdent = (text: string, ident: string): boolean => ident.split(".").every((seg) => new RegExp(`\\b${escape(seg)}\\b`).test(text));
/** The zone glossaries of #504, by file name; an absent file reads as "". */
const ZONE_FILES = { portfolio: "docs/context/portfolio.md", resume: "docs/context/resume.md", blog: "docs/context/blog.md" } as const;
const zoneDoc = (zone: keyof typeof ZONE_FILES): string => read(ZONE_FILES[zone]);
/** The entries the old Sign was split into (#504), each read from the file it lives in. */
const signEntries = () => ({
  sign: section(read("CONTEXT.md"), "Sign"),
  hotel: section(zoneDoc("resume"), "Hotel sign"),
  tinker: section(zoneDoc("portfolio"), "Tinker sign"),
  platform: section(zoneDoc("blog"), "Writing platform"),
  site: section(zoneDoc("blog"), "Writing site"),
});
/** Every `Code:` file of the entry exists and holds the identifiers listed for it. */
function refsHoldIn(sec: string): void {
  const refs = codeRefs(sec);
  expect(refs.length).toBeGreaterThan(0);
  for (const { file, idents } of refs) {
    expect(existsSync(`${ROOT}${file}`), file).toBe(true);
    const text = read(file);
    for (const id of idents) expect(hasIdent(text, id), `${id} in ${file}`).toBe(true);
  }
}

describe("domain glossary (#194, #196, #126)", () => {
  const glossary = read("CONTEXT.md");
  it("CONTEXT.md exists at the repo root", () => {
    expect(existsSync(`${ROOT}CONTEXT.md`)).toBe(true);
  });
  for (const term of ["Veil", "Zone", "Accent", "Animator", "Deck piece", "Side piece", "Hull rule", "Frame", "Exhibit", "Plinth", "Pan", ...KIT_TERMS]) {
    it(`defines ${term}`, () => {
      expect(glossary).toMatch(new RegExp(`^### ${escape(term)}\\b`, "m"));
    });
  }
  it("docs/context/blog.md defines Lanes (#504)", () => {
    expect(zoneDoc("blog")).toMatch(/^### Lanes\b/m);
  });
});

describe("kit vocabulary (#126)", () => {
  const glossary = read("CONTEXT.md");
  it("appends the kit entries after Plinth, in order", () => {
    const at = ["Plinth", ...KIT_TERMS].map((t) => glossary.search(new RegExp(`^### ${escape(t)}$`, "m")));
    for (const i of at) expect(i).toBeGreaterThanOrEqual(0);
    for (let k = 1; k < at.length; k++) expect(at[k]!).toBeGreaterThan(at[k - 1]!);
  });
  it("disambiguates the zone landmark from the landmark recipe", () => {
    const recipe = section(glossary, "Landmark recipe"), zone = section(glossary, "Landmark");
    for (const s of ["LANDMARK_MAX_H", "fitToCap", "landmarkTop", "Landmark of a zone"]) expect(recipe).toContain(s);
    expect(zone).toContain("Landmark recipe");
    expect(zone).toContain("LANDMARKS");
    expect(zone).not.toContain("LANDMARK_MAX_H");
  });
  for (const term of KIT_TERMS) {
    it(`${term}: every Code: file exists and names identifiers it holds`, () => {
      const refs = codeRefs(section(glossary, term));
      expect(refs.length).toBeGreaterThan(0);
      for (const { file, idents } of refs) {
        expect(existsSync(`${ROOT}${file}`), file).toBe(true);
        const text = read(file);
        for (const id of idents) expect(hasIdent(text, id), `${id} in ${file}`).toBe(true);
      }
    });
  }
  it("hasIdent matches whole words only", () => {
    expect(hasIdent("const KIT_LOT = 1", "Lot")).toBe(false);
    expect(hasIdent("interface Lot {", "Lot")).toBe(true);
    expect(hasIdent("interface RecipeDef { landmark?: boolean }", "RecipeDef.landmark")).toBe(true);
  });
  it("codeRefs reads files and their parenthesised identifiers", () => {
    expect(codeRefs("x\nCode: `src/a.ts` (`A`, `B.c`), `src/b.ts`.\n")).toEqual([
      { file: "src/a.ts", idents: ["A", "B.c"] },
      { file: "src/b.ts", idents: [] },
    ]);
    expect(codeRefs("Code: `scripts/a.ts` (`X`).")).toEqual([{ file: "scripts/a.ts", idents: ["X"] }]);
  });
});

const SIGN_TERMS = ["Sign", "Lettering", "Legibility"];

describe("sign vocabulary (#360)", () => {
  const glossary = read("CONTEXT.md");
  for (const term of SIGN_TERMS) {
    it(`defines ${term}, and every Code: file exists and names identifiers it holds`, () => {
      expect(glossary).toMatch(new RegExp(`^### ${escape(term)}$`, "m"));
      const refs = codeRefs(section(glossary, term));
      expect(refs.length).toBeGreaterThan(0);
      for (const { file, idents } of refs) {
        expect(existsSync(`${ROOT}${file}`), file).toBe(true);
        const text = read(file);
        for (const id of idents) expect(hasIdent(text, id), `${id} in ${file}`).toBe(true);
      }
    });
  }
  it("Lettering names the lettering API and Sign the exhibits", () => {
    const lettering = section(glossary, "Lettering");
    // #504: the old Sign is split into Sign (common), Hotel sign, Tinker sign, Writing platform and Writing site
    const { sign, hotel, tinker, platform, site } = signEntries(), all = [sign, hotel, tinker, platform, site].join("\n");
    for (const id of ["TextPlane", "diagonalWall", "roofDiagonal", "facade", "strokeText", "fillText", "measureText", "GLYPHS"]) expect(lettering).toContain(id);
    for (const id of ["gap 2", "KERN", "layoutText", "letterGaps", "rhythm", "counterClearance", "probe"]) expect(lettering, id).toContain(id);
    for (const id of ["cartel-torre", "cartel-torre-escena", "cartel-taller", "cartel-taller-escena", "plataforma", "plataforma-escena", "src/scenes/sign-"]) expect(sign, id).toContain(id);
    for (const id of ["src/scenes/sign-hotel.ts", "hotel", "hotelStandIn", "RESUME_SIGN", "SIGN_SITE", "HOTEL_BLOCK", "SIGN_BACKING", "HOTEL_CAP", "city()"]) expect(hotel, id).toContain(id);
    expect(all).not.toContain("HOTEL_SLAB"); // #494: the slab is the block
    // #474: the tower and its crown are gone
    expect(all).not.toContain("towerCrown");
    expect(all).not.toMatch(/\bCROWN_SITE\b/);
    expect(all).not.toContain("sign-crown");
    expect(tinker).toContain("TINKER_SITE");
    for (const id of ["PLATFORM_SITES", "BLOG_SIGNS", "plataforma-escena-angosta"]) expect(platform, id).toContain(id);
    for (const id of ["src/lab/signs.test.ts", "npm run legibility"]) expect(sign, id).toContain(id);
    // #427: one site became two
    expect(all).not.toMatch(/\bPLATFORM_SITE\b/);
    expect(all).not.toMatch(/\bBLOG_SIGN\b/);
    expect(all).not.toContain("cartel-helipuerto");
    expect(all).not.toContain("grafiti");
  });
  it("Legibility names the three levels, the oracle API and the level-3 script", () => {
    const legibility = section(glossary, "Legibility");
    for (const s of ["level 1", "level 2", "level 3", "SIGN_FONT", "checkFont", "SignSpec", "checkSign", "SIGN_RULES", "npm run legibility"]) expect(legibility, s).toContain(s);
    const files = codeRefs(legibility).map((r) => r.file);
    for (const f of ["src/kit/legibility.ts", "scripts/legibility.ts"]) expect(files, f).toContain(f);
  });
  it("the kit's README paragraph names src/kit/lettering.ts", () => {
    expect(read("README.md")).toContain("src/kit/lettering.ts");
  });
});

describe("veil ADR (#194, #26)", () => {
  const dir = `${ROOT}docs/adr/`;
  const name = existsSync(dir) ? readdirSync(dir).find((f) => /^0001-.*\.md$/.test(f)) : undefined;
  const adr = name ? read(`docs/adr/${name}`) : "";
  it("docs/adr/0001-*.md exists", () => {
    expect(name).toBeDefined();
  });
  it("points at the code that applies the rule", () => {
    expect(adr).toContain("src/world/veil.ts");
    expect(adr).toContain("accentsByZone");
  });
  it("states the position rule and the ship exception", () => {
    expect(adr).toMatch(/zone (where|in which) (it|the light) stands/i);
    expect(adr).toMatch(/static or animated/i);
    expect(adr).toMatch(/ship/i);
  });
});

describe("README points at the glossary and the ADRs (#194)", () => {
  const readme = read("README.md");
  it("links CONTEXT.md and docs/adr/", () => {
    expect(readme).toContain("CONTEXT.md");
    expect(readme).toContain("docs/adr/");
  });
  it("names the kit vocabulary next to CONTEXT.md", () => {
    const line = readme.split("\n").find((l) => l.includes("is defined in `CONTEXT.md`")) ?? "";
    for (const t of ["lot", "piece", "recipe", "style", "wall", "window", "slot", "plinth"]) expect(line).toMatch(new RegExp(`\\b${t}\\b`));
  });
});

describe("storybook vocabulary (#405)", () => {
  const glossary = read("CONTEXT.md");
  const refsHold = (term: string): void => {
    for (const { file, idents } of codeRefs(section(glossary, term))) {
      expect(existsSync(`${ROOT}${file}`), file).toBe(true);
      const text = read(file);
      for (const id of idents) expect(hasIdent(text, id), `${id} in ${file}`).toBe(true);
    }
  };
  it("Accent names spot() and its Code: line points at it", () => {
    const accent = section(glossary, "Accent");
    expect(accent).toContain("spot()");
    expect(codeRefs(accent)).toContainEqual(expect.objectContaining({ file: "src/iso/accent.ts", idents: expect.arrayContaining(["spot"]) }));
    refsHold("Accent");
  });
  it("Exhibit names contentFrame and the clip of the regions, and its Code: line points at src/lab/frame.ts", () => {
    const exhibit = section(glossary, "Exhibit");
    expect(exhibit).toContain("contentFrame");
    expect(exhibit).toContain("clip");
    expect(codeRefs(exhibit)).toContainEqual({ file: "src/lab/frame.ts", idents: ["contentFrame"] });
    refsHold("Exhibit");
  });
  it("Frame names contentFrame", () => {
    expect(section(glossary, "Frame")).toContain("contentFrame");
    refsHold("Frame");
  });
});

describe("signs as the navigation (#394)", () => {
  const glossary = read("CONTEXT.md");
  const dir = `${ROOT}docs/adr/`;
  const adr = read("docs/adr/0003-signs-are-the-navigation.md");
  it("docs/adr/0003-signs-are-the-navigation.md has Status, Context, Decision and Consequences, in order", () => {
    expect(existsSync(`${dir}0003-signs-are-the-navigation.md`)).toBe(true);
    const at = ["Status", "Context", "Decision", "Consequences"].map((h) => adr.search(new RegExp(`^## ${h}$`, "m")));
    for (const i of at) expect(i).toBeGreaterThanOrEqual(0);
    for (let k = 1; k < at.length; k++) expect(at[k]!).toBeGreaterThan(at[k - 1]!);
  });
  it("the ADR names the hit test, the labels and the camera, and every src/ path it cites exists", () => {
    for (const s of ["zoneAtScreen", "worldZoneAt", "src/world/signs.ts", "labelLayout", "coverView", "edge", "phone"]) expect(adr, s).toContain(s);
    const paths = [...adr.matchAll(/`(src\/[^`\s]+\.ts)`/g)].map((m) => m[1]!);
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) expect(existsSync(`${ROOT}${p}`), p).toBe(true);
  });
  it("Sign tells where each scene builds its sign and how the site navigates by them", () => {
    const { sign, hotel, tinker, platform, site } = signEntries(), all = [sign, hotel, tinker, platform, site].join("\n");
    for (const s of ["assembleWorld", "tinkerAnimator", "src/world/signs.ts", "zoneSigns", "zoneAtScreen", "labelLayout"]) expect(sign, s).toContain(s);
    expect(all).not.toContain("None is in the world yet");
    expect(all).not.toMatch(/\bSIGNS\b/);
    expect(codeRefs(sign).find((r) => r.file === "src/world/signs.ts")?.idents).toEqual(expect.arrayContaining(["zoneSigns", "zoneAtScreen", "labelLayout"]));
  });
  it("Writing platform and Animator tell the relocatable Writing platform (#427)", () => {
    const sign = signEntries().platform, animator = section(glossary, "Animator");
    for (const s of ["platformAnimator", "platform.solid", "setSite", "sea()"]) expect(sign, s).toContain(s);
    expect(codeRefs(sign).find((r) => r.file === "src/scenes/platform-animator.ts")?.idents).toEqual(expect.arrayContaining(["platformAnimator"]));
    for (const s of ["platform", "PlatformAnimator"]) expect(animator, s).toContain(s);
  });
  it("Zone and Landmark follow the moved headland (#426): Blog, no longer capping the shipyard, lighthouse at (410, 290)", () => {
    const zone = section(glossary, "Zone");
    expect(zone).toContain("Blog for the headland");
    expect(zone).not.toContain("caps the shipyard");
    expect(codeRefs(zone).find((r) => r.file === "src/map/geo.ts")?.idents).toEqual(expect.arrayContaining(["HEADLAND", "HEADLAND_SHIFT"]));
    expect(section(glossary, "Landmark")).toContain("(410, 290)");
  });
  it("Zone, Landmark and Veil follow the headland moved south in #550: lighthouse at (410, 347), seawall to SEAWALL_END_Y", () => {
    const zone = section(glossary, "Zone"), landmark = section(glossary, "Landmark");
    expect(landmark).toContain("(410, 347)");
    expect(landmark).toContain("#550");
    expect(zone).toContain("y 326..363");
    expect(zone).toContain("SEAWALL_END_Y");
    expect(section(glossary, "Veil")).toContain("y 318..326"); // the seam cell still takes the parapet's last 8 u
  });
  it("Zone says the site's hit test tries the signs first", () => {
    const zone = section(glossary, "Zone");
    expect(zone).toContain("zoneAtScreen");
    expect(codeRefs(zone).find((r) => r.file === "src/world/signs.ts")?.idents).toContain("zoneAtScreen");
  });
  it("Exhibit says a context carries the sign the lab audits, cropped from the world", () => {
    const exhibit = section(glossary, "Exhibit");
    for (const s of ["`sign`", "cropScene", "contextScene", "contextAnimators"]) expect(exhibit, s).toContain(s);
  });
  for (const term of ["Zone", "Exhibit"]) {
    it(`${term}: every Code: file exists and names identifiers it holds`, () => {
      const refs = codeRefs(section(glossary, term));
      expect(refs.length).toBeGreaterThan(0);
      for (const { file, idents } of refs) {
        expect(existsSync(`${ROOT}${file}`), file).toBe(true);
        const text = read(file);
        for (const id of idents) expect(hasIdent(text, id), `${id} in ${file}`).toBe(true);
      }
    });
  }
});

describe("glossary: barrio styles and parcel lots (#477)", () => {
  const glossary = read("CONTEXT.md");
  it("Style names the four barrio styles", () => {
    const sec = section(glossary, "Style");
    for (const id of ["clasico", "transicion", "moderno", "bajo"]) expect(sec, id).toContain(`\`${id}\``);
  });
  it("Lot says a parcel's lot carries its polygon (inset by the sidewalk) and the ochava", () => {
    const sec = section(glossary, "Lot");
    expect(sec).toMatch(/inset/);
    expect(sec).toMatch(/ochava/);
    expect(sec).toContain("`parcelLot`");
  });
});

describe("storybook index: barrio exhibits (#477)", () => {
  it("the Resume: ciudad row names manzana-casco and manzana-transicion", () => {
    const story = read("docs/superpowers/specs/2026-10-17-storybook-estructuras-design.md");
    const row = story.split("\n").find((l) => l.startsWith("| Resume: ciudad |")) ?? "";
    for (const id of ["manzana-casco", "manzana-transicion"]) expect(row, id).toContain(`\`${id}\``);
  });
});

describe("city plan vocabulary (#480)", () => {
  const glossary = read("CONTEXT.md");
  it("defines Parcel and Axis", () => {
    for (const t of ["Parcel", "Axis"]) expect(glossary).toMatch(new RegExp(`^### ${t}$`, "m"));
  });
  for (const term of ["Parcel", "Axis"]) {
    it(`${term}: every Code: file exists and names identifiers it holds`, () => {
      const refs = codeRefs(section(glossary, term));
      expect(refs.length).toBeGreaterThan(0);
      for (const { file, idents } of refs) {
        expect(existsSync(`${ROOT}${file}`), file).toBe(true);
        for (const id of idents) expect(hasIdent(read(file), id), `${id} in ${file}`).toBe(true);
      }
    });
  }
  it("Parcel names city-plan.ts, parcels, plazaDistance, inscribedRect and Lot.poly; Axis names AXES, AxisKind and crossingPlazas", () => {
    const parcel = section(glossary, "Parcel"), axis = section(glossary, "Axis");
    for (const s of ["src/scenes/city-plan.ts", "parcels", "plazaDistance", "inscribedRect", "Lot.poly"]) expect(parcel, s).toContain(s);
    for (const s of ["src/scenes/city-plan.ts", "AXES", "AxisKind", "crossingPlazas"]) expect(axis, s).toContain(s);
  });
});

describe("glossary split by zone (#504)", () => {
  const common = read("CONTEXT.md");
  const headings = (text: string): string[] => [...text.matchAll(/^### (.+)$/gm)].map((m) => m[1]!);
  const ZONES = [
    { zone: "portfolio", name: "Portfolio", file: ZONE_FILES.portfolio, terms: ["Tinker sign", "Fair", "Waterfront", "Fair entrance", "Launch", "Booths", "Portfolio streets"], names: ["ZONE_SPLIT_X", "ZONE_SPLIT_Y", "STATION_LAND"] },
    { zone: "resume", name: "Resume", file: ZONE_FILES.resume, terms: ["Rail lands", "Hotel sign", "Ring", "Avenue cap"], names: ["ZONE_SPLIT_X", "ZONE_SPLIT_Y", "STATION_LAND"] },
    { zone: "blog", name: "Blog", file: ZONE_FILES.blog, terms: ["Boom", "Stay", "Lanes", "Raft", "Decal", "Writing platform", "Writing site"], names: ["ZONE_SPLIT_X"] },
  ] as const;
  const COMMON = ["Veil", "Zone", "Accent", "Animator", "Hull", "Deck piece", "Side piece", "Hull rule", "Frame", "Exhibit", "Landmark", "Bleed", "Cover frame", "Pan",
    "Parcel", "Strip", "Axis", "Plinth", "Lot", "Piece", "Recipe", "Interlock", "Landmark recipe", "Style", "Wall", "Window", "Slot", "Lettering", "Sign", "Legibility"];

  for (const { name, file, terms, names } of ZONES) {
    it(`${file} opens with its heading and an intro that sends to CONTEXT.md and says what the zone covers`, () => {
      const text = read(file);
      expect(existsSync(`${ROOT}${file}`), file).toBe(true);
      expect(text.split("\n")[0]).toBe(`# mapa: ${name} glossary`);
      const intro = text.slice(0, Math.max(0, text.search(/^### /m)));
      for (const s of ["`CONTEXT.md`", "`worldZoneAt`", ...names.map((n) => `\`${n}\``)]) expect(intro, s).toContain(s);
    });
    it(`${file} holds exactly its entries, in order`, () => {
      expect(headings(read(file))).toEqual(terms);
    });
    it(`${file}: every entry has its Spanish name and a Code: line`, () => {
      const text = read(file);
      for (const t of terms) {
        const sec = section(text, t);
        expect(sec.split("\n")[1], t).toMatch(/^\([^)]+\.\) /);
        expect(sec, t).toMatch(/^Code: /m);
      }
    });
  }
  it("CONTEXT.md holds only the common entries, in order", () => {
    expect(headings(common)).toEqual(COMMON);
  });
  it("CONTEXT.md reads the zones table, the reading rule and the placement rule before the entries", () => {
    const at = common.search(/^## How to read this glossary$/m), first = common.search(/^### /m);
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(first);
    const how = common.slice(at, first);
    for (const [zone, id, file] of [["Portfolio", "portfolio", "portfolio.md"], ["Resume", "cv", "resume.md"], ["Blog", "blog", "blog.md"]] as const) {
      const row = how.split("\n").find((l) => l.startsWith("|") && l.includes(zone)) ?? "";
      for (const s of [`\`${id}\``, `\`docs/context/${file}\``]) expect(row, `${zone} ${s}`).toContain(s);
    }
    expect(how).toContain("Writing");
    expect(how).toMatch(/\bonly\b/);
    expect(how).toMatch(/cross/);
    expect(how).toMatch(/more than one zone/);
  });
  it("the common Sign keeps the general definition, the exhibits, the gate and the navigation, and points at each zone file", () => {
    const { sign } = signEntries();
    for (const s of ["src/scenes/sign-", "cartel-torre", "cartel-torre-escena", "cartel-taller", "cartel-taller-escena", "plataforma", "plataforma-escena", "plataforma-escena-angosta",
      "src/lab/signs.test.ts", "npm run legibility", "ADR 0003", "zoneSigns", "zoneAtScreen", "labelLayout", "signBox", "Hotel sign", "Tinker sign", "Writing platform", "Writing site",
      ...Object.values(ZONE_FILES)]) expect(sign, s).toContain(s);
    expect(codeRefs(sign).map((r) => r.file)).toEqual(["src/world/sign-box.ts", "src/world/signs.ts", "src/lab/exhibits.ts", "src/lab/signs.test.ts"]);
  });
  it("Hotel sign, Tinker sign, Writing platform and Writing site carry their sign", () => {
    const { hotel, tinker, platform, site } = signEntries();
    for (const s of ["`hotel`", "`hotelStandIn`", "`HOTEL_CAP`", "`SIGN_SITE`", "`RESUME_SIGN`", "`cartel-torre`", "`cartel-torre-escena`", "src/scenes/hotel-plan.ts"]) expect(hotel, s).toContain(s);
    expect(codeRefs(hotel).map((r) => r.file)).toEqual(["src/scenes/sign-hotel.ts"]);
    for (const s of ["`TINKER_SITE`", "`TINKER_SIGN`", "`tinkerAnimator`", "`tinker.lights`", "`cartel-taller`", "`cartel-taller-escena`"]) expect(tinker, s).toContain(s);
    expect(codeRefs(tinker).map((r) => r.file)).toEqual(["src/scenes/sign-tinker.ts"]);
    for (const s of ["`wide`", "`tall`", "`seaPlatformAt`", "`poseAt`", "`CYCLE_POSES`", "`POSE_CYCLE_MS`", "`signAt`", "`BLOG_SIGNS`", "`platform.solid`", "`setSite`",
      "`plataforma-escena`", "`plataforma-escena-angosta`", "`?tick=`"]) expect(platform, s).toContain(s);
    expect(codeRefs(platform).map((r) => r.file)).toEqual(expect.arrayContaining(["src/scenes/sign-platform.ts", "src/iso/rigid.ts", "src/scenes/raft.ts", "src/scenes/platform-animator.ts"]));
    for (const s of ["`writingSite`", "ADR 0004", "`WRITING_SITE_MARGIN`", "`main.ts`", "`#app`", "`zoneFrame`", "450", "`zoneView`", "#428"]) expect(site, s).toContain(s);
  });
  for (const key of ["sign", "hotel", "tinker", "platform", "site"] as const) {
    it(`${key}: every Code: file exists and names identifiers it holds`, () => {
      refsHoldIn(signEntries()[key]);
    });
  }
  it("CLAUDE.md gives the reading rule: CONTEXT.md plus only the zone file in docs/context/", () => {
    const claude = read("CLAUDE.md");
    const p = claude.split(/\n\s*\n/).find((x) => x.includes("docs/context/")) ?? "";
    for (const s of ["`CONTEXT.md`", "docs/context/", "only"]) expect(p, s).toContain(s);
    expect(claude).not.toMatch(/The domain vocabulary is in `CONTEXT\.md`/);
  });
  it("README's glossary line points at docs/context/<zone>.md and no longer lists lanes", () => {
    const line = read("README.md").split("\n").find((l) => l.includes("is defined in `CONTEXT.md`")) ?? "";
    expect(line).toContain("docs/context/<zone>.md");
    expect(line).not.toMatch(/\blanes\b/);
  });
});

describe("Portfolio glossary of the moved fair (#520)", () => {
  const NEEDLES: Record<string, string[]> = {
    Fair: ["FAIR", "x 100..296, y −186..−42", "(16, 126)", "#509"],
    Waterfront: ["FAIR_FILL", "(274, −84)", "fairShoreX"],
    "Fair entrance": ["GATE_SIGN", "x 104..198, y −42..−18"],
    Launch: ["FERRY_ROUTE", "(298, −100)", "(644.1, −35.2)", "FERRY_OFF_MS", "FADE_U"],
    Booths: ["BOOTH_ROW", "fairShoreX", "FOOD_COURT"],
  };
  for (const [term, needles] of Object.entries(NEEDLES)) {
    it(`portfolio.md defines ${term}, and every Code: file exists and names identifiers it holds`, () => {
      const sec = section(zoneDoc("portfolio"), term);
      expect(sec, term).not.toBe("");
      refsHoldIn(sec);
      for (const s of needles) expect(sec, s).toContain(s);
    });
  }
});

describe("height rings vocabulary (#541)", () => {
  it("docs/context/resume.md defines Ring with a Code: line naming the rings, the zoning and the cells tech keeps", () => {
    const ring = section(zoneDoc("resume"), "Ring");
    expect(ring.trimStart().startsWith("(Anillo.)")).toBe(true);
    const refs = Object.fromEntries(codeRefs(ring).map((r) => [r.file, r.idents]));
    expect(refs["src/city/rings.ts"]).toEqual(expect.arrayContaining(["plazaDistance", "RINGS", "RING_BLEND", "ringWeights", "ringKind", "RING_SALT"]));
    expect(refs["src/city/zoning.ts"]).toEqual(expect.arrayContaining(["neighborhoodOfParcel", "PLAZA_FRONTS", "builtParcels"]));
    expect(refs["src/scenes/tech-zoning.ts"]).toEqual(expect.arrayContaining(["ARENA", "AUDITORIUM", "PLAZAS"]));
    refsHoldIn(ring);
  });
  for (const term of ["Parcel", "Strip", "Axis"]) {
    it(`CONTEXT.md ${term}: every Code: file exists and names identifiers it holds`, () => {
      refsHoldIn(section(read("CONTEXT.md"), term));
    });
  }
});

describe("avenue cap vocabulary (#558)", () => {
  it("docs/context/resume.md defines Avenue cap with a Code: line naming the camera plane and the zoning that takes it", () => {
    const cap = section(zoneDoc("resume"), "Avenue cap");
    expect(cap.trimStart().startsWith("(Plano de cámara.)")).toBe(true);
    const refs = Object.fromEntries(codeRefs(cap).map((r) => [r.file, r.idents]));
    expect(refs["src/city/avenue-cap.ts"]).toEqual(expect.arrayContaining(["AVENUE_CAP", "cameraFrame", "avenueCap"]));
    expect(refs["src/city/zoning.ts"]).toEqual(expect.arrayContaining(["maxHFor", "assign"]));
    refsHoldIn(cap);
  });
});
