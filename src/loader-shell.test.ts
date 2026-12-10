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

describe("loader shell: the sliding blocks while the world is built (#554)", () => {
  it('index.html has #cargando with role="status" inside #canvas-host, before #hud', () => {
    const at = HTML.indexOf('<div id="cargando" role="status"');
    expect(at).toBeGreaterThan(HTML.indexOf('<div id="canvas-host"'));
    expect(at).toBeLessThan(HTML.indexOf('<div id="hud"'));
  });

  it("#cargando carries the screen-reader text and hides its drawing", () => {
    const el = loaderMarkup(HTML);
    expect(el).toContain("Cargando el mapa…");
    expect(el).toMatch(/<div class="bloques" aria-hidden="true"><\/div>/);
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
    expect(frames.length).toBeGreaterThanOrEqual(2);
    for (const { name, body } of frames) {
      const props = [...body.matchAll(/([\w-]+)\s*:/g)].map((m) => m[1]);
      expect(props.length, name).toBeGreaterThan(0);
      for (const p of props) expect(["transform", "opacity"], `${name}: ${p}`).toContain(p);
    }
  });

  it("the blocks slide one whitewash+rust pair per second, linearly, and stop with reduced motion", () => {
    const b = block(CSS, "#cargando .bloques::before, #cargando .bloques::after");
    const anim = b.match(/animation:([^;]*)/)![1]!;
    expect(anim).toMatch(/\blinear\b/);
    expect(anim).toMatch(/\binfinite\b/);
    const frames = atBlocks(CSS, /@keyframes\s+([\w-]+)/);
    const slide = frames.find((f) => new RegExp(`\\b${f.name}\\b`).test(anim));
    expect(slide, "keyframes of the blocks").toBeDefined();
    // the strip is 6 blocks wide (200% of the box) and a pair is 1/3 of it: translating 1/3 loops seamlessly
    expect(slide!.body).toContain("translateX(calc(100% / 3))");
    expect(b).toContain("width: 200%");
    const reduced = atBlocks(CSS, /@media\s*\(prefers-reduced-motion:\s*reduce\)()/).map((m) => m.body).join("\n");
    expect(reduced).toMatch(/#cargando \.bloques::before, #cargando \.bloques::after\s*\{[^}]*animation: none/);
  });

  it("the two block colours are the lighthouse drums: whitewash and rust", () => {
    expect(block(CSS, "#cargando .bloques::before")).toMatch(/#84421b.*#3d1f14.*#62341b/); // rust glow / dim / top
    expect(block(CSS, "#cargando .bloques::after")).toMatch(/#b3b08b.*#5c5452.*#969186/); // whitewash glow / dim / top
  });

  it("prerendered zone pages carry the loader over the map, not the content", () => {
    const out = injectZone(HTML, "cv", "Resume", "<h1>R</h1>");
    expect(out.match(/id="cargando"/g)).toHaveLength(1);
    const at = out.indexOf('id="cargando"');
    expect(at).toBeGreaterThan(out.indexOf('<div id="canvas-host"'));
    expect(at).toBeLessThan(out.indexOf('<main id="content">'));
  });
});
