import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Closing checks of the Portfolio asphalt story (#569, closed by #572): captures, first-draw measurements, glossary.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel: string): string => (existsSync(`${ROOT}${rel}`) ? readFileSync(`${ROOT}${rel}`, "utf8") : "");
const ASSETS = "docs/superpowers/specs/assets/2026-12-29-portfolio-asfalto";
const BEFORE_DIR = `${ASSETS}/antes`;
const AFTER_DIR = `${ASSETS}/despues`;
/** The side cell of the captures table and the prefix of each reading line: the folder names. */
const [BEFORE, AFTER] = [BEFORE_DIR, AFTER_DIR].map((d) => d.slice(ASSETS.length + 1)) as [string, string];
const MEASURED = `${AFTER_DIR}/mediciones.md`;
/** The four captures of each side and their PNG size (viewport × 2). */
const CAPTURES = {
  "inicio-1920x1080.png": [3840, 2160],
  "portfolio-1920x1080.png": [3840, 2160],
  "zona-portfolio-1920x1080.png": [3840, 2160],
  "portada.png": [3200, 1800],
} as const;
const STREETS = [
  "Avenida de la Feria",
  "Calle de las Vías",
  "Calle de los Silos",
  "Calle del Ferrocarril",
  "Calle de la Feria Norte",
  "Avenida del Puerto Norte",
  "Calle Norte",
  "Calle del Playón",
];
const sha = (rel: string): string => createHash("sha256").update(readFileSync(`${ROOT}${rel}`)).digest("hex");
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The text from the heading `<level> <prefix>…` to the next heading of the same or a higher level, or the end. */
function block(text: string, level: "##" | "###", prefix: string): string {
  const m = new RegExp(`^${level} ${escapeRe(prefix)}.*$`, "m").exec(text);
  if (!m) return "";
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(level === "##" ? /^## /m : /^#{2,3} /m);
  return next < 0 ? rest : rest.slice(0, next);
}
/** The entry `### <title>` (exact heading) up to the next `### ` heading or the end of the file. */
function entry(text: string, title: string): string {
  const m = new RegExp(`^### ${escapeRe(title)}$`, "m").exec(text);
  if (!m) return "";
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^### /m);
  return next < 0 ? rest : rest.slice(0, next);
}
function codeRefs(sec: string): Record<string, string[]> {
  const line = sec.split("\n").find((l) => l.startsWith("Code:")) ?? "";
  return Object.fromEntries([...line.matchAll(/`(src\/[^`]+)`(?:\s*\(([^)]*)\))?/g)].map((m) => [m[1]!, [...(m[2] ?? "").matchAll(/`([^`]+)`/g)].map((i) => i[1]!)]));
}
const tableRows = (text: string): string[] => text.split("\n").filter((l) => l.startsWith("|") && !/^\|\s*-/.test(l));
/** The side cell (second column) of each reading row: `main` or `rama`. */
const sides = (text: string): string[] => tableRows(text).map((r) => r.split("|")[2]?.trim() ?? "").filter((c) => c === "main" || c === "rama");

describe("Portfolio asphalt story closing (#569)", () => {
  it("the eight captures exist at viewport × 2, ≥ 50 KB, and each after differs from its before", () => {
    for (const [name, [w, h]] of Object.entries(CAPTURES)) {
      for (const dir of [BEFORE_DIR, AFTER_DIR]) {
        const rel = `${dir}/${name}`;
        expect(existsSync(`${ROOT}${rel}`), rel).toBe(true);
        const buf = readFileSync(`${ROOT}${rel}`);
        expect(buf.subarray(0, 8).toString("hex"), rel).toBe("89504e470d0a1a0a");
        expect([buf.readUInt32BE(16), buf.readUInt32BE(20)], rel).toEqual([w, h]);
        expect(statSync(`${ROOT}${rel}`).size, rel).toBeGreaterThanOrEqual(50_000);
      }
      expect(sha(`${AFTER_DIR}/${name}`), name).not.toBe(sha(`${BEFORE_DIR}/${name}`));
    }
    for (const dir of [BEFORE_DIR, AFTER_DIR]) {
      const hashes = Object.keys(CAPTURES).map((name) => sha(`${dir}/${name}`));
      expect(new Set(hashes).size, `${dir}: four distinct captures`).toBe(hashes.length);
    }
  });

  it("mediciones.md records three main and three rama first-draw readings for the site and for the lab, medians and delta", () => {
    const doc = read(MEASURED);
    expect(doc).not.toBe("");
    const first = block(doc, "##", "Primer dibujo");
    expect(first).not.toBe("");
    for (const sub of ["Sitio", "Laboratorio"]) {
      const sec = block(first, "###", sub);
      expect(sec, sub).not.toBe("");
      const s = sides(sec);
      expect(s.filter((x) => x === "main"), sub).toHaveLength(3);
      expect(s.filter((x) => x === "rama"), sub).toHaveLength(3);
      expect(sec, sub).toContain("Mediana");
      expect(sec, sub).toContain("Delta (rama − main)");
    }
    expect(doc).toContain("0ec967bcb1f7303aaf78fae11a01d10f8d5a0b5e");
    const shots = block(doc, "##", "Capturas");
    const shotSides = tableRows(shots).map((r) => r.split("|")[2]?.trim()).filter((c) => c === BEFORE || c === AFTER);
    expect(shotSides.filter((x) => x === BEFORE)).toHaveLength(4);
    expect(shotSides.filter((x) => x === AFTER)).toHaveLength(4);
    for (const name of Object.keys(CAPTURES)) {
      expect(shots, name).toContain(`\`${name}\``);
      for (const side of [BEFORE, AFTER]) expect(shots, `reading line of ${side}/${name}`).toMatch(new RegExp(`^- \`${side}/${escapeRe(name)}\`: \\S`, "m"));
    }
    expect(doc).toContain("uptime");
    expect(block(doc, "##", "Carga").match(/load average/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    for (const r of tableRows(doc)) expect(r, r).not.toMatch(/\|\s*—?\s*\|/);
  });

  it("docs/context/portfolio.md: the Fair is plaza, and Portfolio streets follows Booths with the eight names and live Code: refs", () => {
    const doc = read("docs/context/portfolio.md");
    const fairEntry = entry(doc, "Fair");
    expect(fairEntry).toContain("plaza");
    expect(fairEntry).not.toContain("strip of sand");
    const streetsAt = doc.search(/^### Portfolio streets$/m);
    expect(streetsAt).toBeGreaterThan(doc.search(/^### Booths$/m));
    const streets = entry(doc, "Portfolio streets");
    for (const s of STREETS) expect(streets, s).toContain(s);
    const refs = codeRefs(streets);
    expect(refs["src/scenes/portfolio-roads.ts"]).toEqual(expect.arrayContaining(["PORTFOLIO_ROADS", "portfolioRoads"]));
    for (const [file, ids] of Object.entries(refs)) {
      expect(existsSync(`${ROOT}${file}`), file).toBe(true);
      const text = read(file);
      for (const id of ids) expect(new RegExp(`\\b${escapeRe(id)}\\b`).test(text), `${id} in ${file}`).toBe(true);
    }
  });
});
