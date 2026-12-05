import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Closing checks of the height-rings story (#507, closed by #541): budget, captures, glossary, ADR, README and spec.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel: string): string => (existsSync(`${ROOT}${rel}`) ? readFileSync(`${ROOT}${rel}`, "utf8") : "");
const SPEC = "docs/superpowers/specs/2026-12-03-resume-anillos-design.md";
const BEFORE_DIR = "docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes";
const AFTER_DIR = "docs/superpowers/specs/assets/2026-12-03-resume-anillos/despues";
/** The four captures and their PNG size (viewport × 2). */
const CAPTURES = {
  "inicio-1920x1080.png": [3840, 2160],
  "inicio-390x750.png": [780, 1500],
  "zona-resume-1920x1080.png": [3840, 2160],
  "portada.png": [3200, 1800],
} as const;
const sha = (rel: string): string => createHash("sha256").update(readFileSync(`${ROOT}${rel}`)).digest("hex");

describe("rings story closing (#541)", () => {
  it("GROWTH_507 is defined and both #427 subtractions use it; GROWTH_540 is gone", () => {
    const src = read("src/scenes/city-budget.test.ts");
    expect(src).toContain("const GROWTH_507 = {");
    expect(src.match(/GROWTH_507\.polygons/g)?.length).toBe(1);
    expect(src.match(/GROWTH_507\.accents/g)?.length).toBe(1);
    expect(src).not.toContain("GROWTH_540");
  });

  it("the four after captures exist with the before names, at viewport × 2, and differ from the before ones", () => {
    for (const [name, [w, h]] of Object.entries(CAPTURES)) {
      const rel = `${AFTER_DIR}/${name}`;
      expect(existsSync(`${ROOT}${rel}`), rel).toBe(true);
      const buf = readFileSync(`${ROOT}${rel}`);
      expect(buf.subarray(0, 8).toString("hex"), rel).toBe("89504e470d0a1a0a");
      expect([buf.readUInt32BE(16), buf.readUInt32BE(20)], rel).toEqual([w, h]);
      expect(statSync(`${ROOT}${rel}`).size, rel).toBeGreaterThanOrEqual(50_000);
      expect(sha(rel), rel).not.toBe(sha(`${BEFORE_DIR}/${name}`));
    }
  });

  it("CONTEXT.md names none of the deleted zoning identifiers", () => {
    const ctx = read("CONTEXT.md");
    for (const id of ["barrioAt", "towerZone", "BARRIO_STEP", "strip-mix", "stripNeighborhoods", "stripZoning", "stripRecipe", "stripBlock", "zoneKinds", "Tech builds those south"]) expect(ctx, id).not.toContain(id);
  });

  it("ADR 0006 has Status, Context, Decision and Consequences in order, then Sources", () => {
    const files = readdirSync(`${ROOT}docs/adr`).filter((f) => f.startsWith("0006-"));
    expect(files).toHaveLength(1);
    const adr = read(`docs/adr/${files[0]}`);
    const at = ["## Status", "## Context", "## Decision", "## Consequences"].map((h) => adr.search(new RegExp(`^${h}$`, "m")));
    for (const i of at) expect(i).toBeGreaterThanOrEqual(0);
    for (let k = 1; k < at.length; k++) expect(at[k]!).toBeGreaterThan(at[k - 1]!);
    expect(adr).toMatch(/^Sources: /m);
    const status = adr.slice(at[0]!, at[1]!);
    for (const s of ["Accepted", "2026-12-03", "#507"]) expect(status, s).toContain(s);
  });

  it("README describes the plan's height rings and lists the rings spec", () => {
    const readme = read("README.md");
    expect(readme).not.toContain("parcels and barrios");
    expect(readme).toContain("height rings");
    expect(readme).toContain("2026-12-03-resume-anillos-design.md");
  });

  it("the spec is implemented, §7 is complete and links both sets of captures", () => {
    const spec = read(SPEC);
    expect(spec).toContain("**Estado:** implementada (#507)");
    const from = spec.search(/^## 7\. /m), to = spec.search(/^## 8\. /m);
    expect(from).toBeGreaterThanOrEqual(0);
    expect(to).toBeGreaterThan(from);
    const s7 = spec.slice(from, to);
    const rows = s7.split("\n").filter((l) => l.startsWith("|") && !/^\|\s*-/.test(l));
    expect(rows.length).toBeGreaterThan(8);
    for (const r of rows) expect(r, r).not.toMatch(/\|\s*—\s*\|/);
    const specDir = SPEC.slice(0, SPEC.lastIndexOf("/") + 1);
    for (const dir of [BEFORE_DIR, AFTER_DIR]) {
      const rel = dir.slice(specDir.length);
      for (const name of Object.keys(CAPTURES)) {
        expect(s7, `${rel}/${name}`).toContain(`(${rel}/${name})`);
        expect(existsSync(`${ROOT}${dir}/${name}`), `${dir}/${name}`).toBe(true);
      }
    }
    const measured = `${AFTER_DIR.slice(specDir.length)}/mediciones.md`;
    expect(s7).toContain(measured);
    expect(existsSync(`${ROOT}${AFTER_DIR}/mediciones.md`)).toBe(true);
  });
});
