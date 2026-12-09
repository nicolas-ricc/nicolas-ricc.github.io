import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { injectZone } from "../scripts/inject";
import { LOADER_FADE_MS } from "./loader";

const read = (rel: string): string => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const HTML = read("../index.html");
const CSS = read("./style.css");

/** The declarations of the first rule, at the start of a line, whose selector list is exactly `selector` (copy of site-shell.test.ts's helper). */
function block(css: string, selector: string): string {
  const at = css.indexOf(`\n${selector} {`);
  expect(at, `missing rule ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(at + selector.length + 3, css.indexOf("}", at));
}

/** The body of every `<head> {` block with balanced braces, e.g. `@keyframes x` or `@media (...)`. */
function atBlocks(css: string, head: RegExp): { name: string; body: string }[] {
  const out: { name: string; body: string }[] = [];
  for (const m of css.matchAll(new RegExp(head.source + "\\s*\\{", "g"))) {
    let depth = 1, i = m.index! + m[0].length;
    const start = i;
    while (depth > 0 && i < css.length) { if (css[i] === "{") depth++; else if (css[i] === "}") depth--; i++; }
    out.push({ name: m[1] ?? "", body: css.slice(start, i - 1) });
  }
  return out;
}

/** The markup of #cargando, from its opening tag to its matching </div>. */
function loaderMarkup(html: string): string {
  const at = html.indexOf('<div id="cargando"');
  expect(at, "missing #cargando").toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (const m of html.slice(at).matchAll(/<(\/?)div\b[^>]*>/g)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(at, at + m.index! + m[0].length);
  }
  throw new Error("unclosed #cargando");
}

describe("loader shell: the lighthouse while the world is built (#554)", () => {
  it('index.html has #cargando with role="status" inside #canvas-host, before #hud', () => {
    const at = HTML.indexOf('<div id="cargando" role="status"');
    expect(at).toBeGreaterThan(HTML.indexOf('<div id="canvas-host"'));
    expect(at).toBeLessThan(HTML.indexOf('<div id="hud"'));
  });

  it("#cargando carries the screen-reader text and hides its drawing", () => {
    const el = loaderMarkup(HTML);
    expect(el).toContain("Cargando el mapa…");
    const svgs = [...el.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);
    expect(svgs.length).toBeGreaterThan(0);
    for (const s of svgs) expect(s).toContain('aria-hidden="true"');
  });

  it("#cargando covers the host under the controls", () => {
    const b = block(CSS, "#cargando");
    for (const d of ["position: absolute", "inset: 0", "z-index: 0", "background: var(--bg)", "pointer-events: none"]) expect(b).toContain(d);
    const anim = b.match(/animation:([^;]*)/);
    expect(anim, "#cargando fades in").not.toBeNull();
    expect(anim![1]).not.toMatch(/\b(both|forwards)\b/);
  });

  it(".no-canvas and no-JS hide the loader", () => {
    expect(block(CSS, ".no-canvas #cargando")).toContain("display: none");
    expect(block(CSS, "html:not(.js) #cargando")).toContain("display: none");
  });

  it("the loader fades out on opacity in LOADER_FADE_MS", () => {
    const b = block(CSS, "#cargando.fuera");
    expect(b).toContain("opacity: 0");
    expect(b).toContain(`transition: opacity ${LOADER_FADE_MS}ms`);
  });

  it("every @keyframes animates only transform and/or opacity", () => {
    const frames = atBlocks(CSS, /@keyframes\s+([\w-]+)/);
    expect(frames.length).toBeGreaterThanOrEqual(3);
    for (const { name, body } of frames) {
      const props = [...body.matchAll(/([\w-]+)\s*:/g)].map((m) => m[1]);
      expect(props.length, name).toBeGreaterThan(0);
      for (const p of props) expect(["transform", "opacity"], `${name}: ${p}`).toContain(p);
    }
  });

  it("the beam turns with rotate in ~3 s and stops with reduced motion; the halo keeps breathing", () => {
    const b = block(CSS, "#cargando .haz");
    const anim = b.match(/animation:([^;]*)/)![1]!;
    expect(anim).toMatch(/\blinear\b/);
    expect(anim).toMatch(/\binfinite\b/);
    const secs = [...anim.matchAll(/(\d*\.?\d+)(m?s)\b/g)].map((m) => Number(m[1]) / (m[2] === "ms" ? 1000 : 1));
    expect(secs.some((s) => s >= 2.5 && s <= 3.5)).toBe(true);
    const frames = atBlocks(CSS, /@keyframes\s+([\w-]+)/);
    const turn = frames.find((f) => new RegExp(`\\b${f.name}\\b`).test(anim));
    expect(turn, "keyframes of .haz").toBeDefined();
    expect(turn!.body).toContain("rotate(");
    const breath = block(CSS, "#cargando .halo").match(/animation:([^;]*)/);
    expect(breath, ".halo breathes").not.toBeNull();
    const reduced = atBlocks(CSS, /@media\s*\(prefers-reduced-motion:\s*reduce\)()/).map((m) => m.body).join("\n");
    expect(reduced).toMatch(/#cargando \.haz\s*\{[^}]*animation: none/);
    expect(reduced).not.toContain(".halo");
  });

  it("prerendered zone pages carry the loader over the map, not the content", () => {
    const out = injectZone(HTML, "cv", "Resume", "<h1>R</h1>");
    expect(out.match(/id="cargando"/g)).toHaveLength(1);
    const at = out.indexOf('id="cargando"');
    expect(at).toBeGreaterThan(out.indexOf('<div id="canvas-host"'));
    expect(at).toBeLessThan(out.indexOf('<main id="content">'));
  });
});
