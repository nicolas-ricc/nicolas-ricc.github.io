import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Closing checks of the visible-avenues story (#551, closed by #558): captures, measurements, glossary, ADR, README and spec.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel: string): string => (existsSync(`${ROOT}${rel}`) ? readFileSync(`${ROOT}${rel}`, "utf8") : "");
const SPEC = "docs/superpowers/specs/2026-12-08-resume-avenidas-visibles-design.md";
const ASSETS = "docs/superpowers/specs/assets/2026-12-08-resume-avenidas";
const BEFORE_DIR = `${ASSETS}/antes`;
const AFTER_DIR = `${ASSETS}/despues`;
const MEASURED = `${AFTER_DIR}/mediciones.md`;
/** The four captures of each side and their PNG size (viewport × 2). */
const CAPTURES = {
  "inicio-1920x1080.png": [3840, 2160],
  "resume-1920x1080.png": [3840, 2160],
  "zona-resume-1920x1080.png": [3840, 2160],
  "portada.png": [3200, 1800],
} as const;
const sha = (rel: string): string => createHash("sha256").update(readFileSync(`${ROOT}${rel}`)).digest("hex");
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The entry `### <title>` up to the next `### ` heading or the end of the file. */
function section(text: string, title: string): string {
  const m = new RegExp(`^### ${escapeRe(title)}$`, "m").exec(text);
  if (!m) return "";
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^### /m);
  return next < 0 ? rest : rest.slice(0, next);
}
/** From the `## ` heading that starts with `prefix` to the next `## ` heading or the end. */
function chapter(text: string, prefix: string): string {
  const m = new RegExp(`^## ${escapeRe(prefix)}.*$`, "m").exec(text);
  if (!m) return "";
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
}
/** Each backticked `src/` path of the entry's `Code:` line, with the backticked identifiers in the parenthesis right after it. */
function codeRefs(sec: string): Record<string, string[]> {
  const line = sec.split("\n").find((l) => l.startsWith("Code:")) ?? "";
  return Object.fromEntries([...line.matchAll(/`(src\/[^`]+)`(?:\s*\(([^)]*)\))?/g)].map((m) => [m[1]!, [...(m[2] ?? "").matchAll(/`([^`]+)`/g)].map((i) => i[1]!)]));
}
const tableRows = (text: string): string[] => text.split("\n").filter((l) => l.startsWith("|") && !/^\|\s*-/.test(l));

describe("visible avenues story closing (#551)", () => {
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

  it("mediciones.md records six FPS readings against main, the delta and uptime", () => {
    const doc = read(MEASURED);
    expect(doc).not.toBe("");
    const fps = chapter(doc, "FPS contra `main`");
    expect(fps).not.toBe("");
    const sides = tableRows(fps).map((r) => r.split("|")[2]?.trim()).filter((c) => c === "main" || c === "rama");
    expect(sides.filter((s) => s === "main")).toHaveLength(3);
    expect(sides.filter((s) => s === "rama")).toHaveLength(3);
    expect(fps).toContain("Delta (rama − main)");
    expect(doc).toContain("uptime");
    for (const r of tableRows(doc)) expect(r, r).not.toMatch(/\|\s*—?\s*\|/);
  });

  it("docs/context/resume.md defines Avenue cap after Ring, and its Code: files hold the identifiers", () => {
    const doc = read("docs/context/resume.md");
    const sec = section(doc, "Avenue cap");
    expect(sec.trimStart().startsWith("(Plano de cámara.)")).toBe(true);
    expect(doc.search(/^### Avenue cap$/m)).toBeGreaterThan(doc.search(/^### Ring$/m));
    for (const s of ["cap(D) = (W·(1 − v) + D) / (1.4·(nₓ + n_y))", "10.3", "14.9", "7.9", "FIXED_PARCELS", "PLAZA_FRONTS"]) expect(sec, s).toContain(s);
    const refs = codeRefs(sec);
    expect(refs["src/city/avenue-cap.ts"]).toEqual(expect.arrayContaining(["AVENUE_CAP", "cameraFrame", "avenueCap"]));
    expect(refs["src/city/zoning.ts"]).toEqual(expect.arrayContaining(["maxHFor", "assign"]));
    for (const [file, ids] of Object.entries(refs)) {
      expect(existsSync(`${ROOT}${file}`), file).toBe(true);
      const text = read(file);
      for (const id of ids) expect(new RegExp(`\\b${escapeRe(id)}\\b`).test(text), `${id} in ${file}`).toBe(true);
    }
  });

  it("CONTEXT.md Axis says the trio is 18 u wide since #551 and takes the Avenue cap", () => {
    const axis = section(read("CONTEXT.md"), "Axis");
    for (const s of ["18 u", "#551", "Avenue cap"]) expect(axis, s).toContain(s);
  });

  it("ADR 0007 has Status, Context, Decision and Consequences in order, then Sources", () => {
    const files = readdirSync(`${ROOT}docs/adr`).filter((f) => f.startsWith("0007-"));
    expect(files).toEqual(["0007-camera-plane-over-the-plaza-mayor-trio.md"]);
    const adr = read(`docs/adr/${files[0]}`);
    const at = ["## Status", "## Context", "## Decision", "## Consequences"].map((h) => adr.search(new RegExp(`^${h}$`, "m")));
    for (const i of at) expect(i).toBeGreaterThanOrEqual(0);
    for (let k = 1; k < at.length; k++) expect(at[k]!).toBeGreaterThan(at[k - 1]!);
    expect(adr).toMatch(/^Sources: /m);
    const status = adr.slice(at[0]!, at[1]!);
    for (const s of ["Accepted", "2026-12-08", "#551", "2026-12-08-resume-avenidas-visibles-design.md"]) expect(status, s).toContain(s);
  });

  it("README lists the spec after the rings one and names the avenue cap", () => {
    const readme = read("README.md");
    const rings = readme.indexOf("2026-12-03-resume-anillos-design.md");
    expect(rings).toBeGreaterThanOrEqual(0);
    expect(readme.indexOf("2026-12-08-resume-avenidas-visibles-design.md")).toBeGreaterThan(rings);
    expect(readme).toContain("avenue cap");
    expect(readme).toContain("18 u");
  });

  it("the spec is implemented and §9 links both sets of captures and the measurements", () => {
    const spec = read(SPEC);
    expect(spec).toContain("**Estado:** implementada (#551)");
    expect(spec).not.toContain("**Estado:** propuesta");
    const headings = [...spec.matchAll(/^## .*$/gm)].map((m) => m[0]);
    expect(headings.at(-1)).toBe("## 9. Resultados");
    const s9 = chapter(spec, "9. Resultados");
    for (const r of tableRows(s9)) expect(r, r).not.toMatch(/\|\s*—?\s*\|/);
    const specDir = SPEC.slice(0, SPEC.lastIndexOf("/") + 1);
    for (const dir of [BEFORE_DIR, AFTER_DIR]) {
      const rel = dir.slice(specDir.length);
      for (const name of Object.keys(CAPTURES)) {
        expect(s9, `${rel}/${name}`).toContain(`(${rel}/${name})`);
        expect(existsSync(`${ROOT}${dir}/${name}`), `${dir}/${name}`).toBe(true);
      }
    }
    expect(s9).toContain(`(${MEASURED.slice(specDir.length)})`);
    expect(existsSync(`${ROOT}${MEASURED}`)).toBe(true);
    for (let n = 1; n <= 6; n++) expect(s9, `criterion ${n}`).toMatch(new RegExp(`^- \\*\\*Criterio ${n}\\*\\*`, "m"));
  });
});
