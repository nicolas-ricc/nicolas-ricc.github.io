import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { dismissLoader, LOADER_FADE_MS, LOADER_FADE_MS_FALLBACK, type LoaderElement } from "./loader";

/** A stand-in for #cargando that records what dismissLoader does to it. */
function fake() {
  const classes: string[] = [];
  let removed = 0;
  let onEnd: ((e: { target: unknown }) => void) | null = null;
  const el: LoaderElement = {
    classList: { add: (c: string) => { classes.push(c); } },
    addEventListener: (_type, fn) => { onEnd = fn; },
    remove: () => { removed++; },
  };
  return { el, classes, removed: () => removed, end: (target: unknown) => onEnd?.({ target }) };
}

describe("dismissLoader (#554)", () => {
  it("adds the fuera class and does not remove it yet", () => {
    const f = fake();
    dismissLoader(f.el, () => {});
    expect(f.classes).toEqual(["fuera"]);
    expect(f.removed()).toBe(0);
  });

  it("removes on its own transitionend", () => {
    const f = fake();
    dismissLoader(f.el, () => {});
    f.end(f.el);
    expect(f.removed()).toBe(1);
  });

  it("ignores a transitionend from a child", () => {
    const f = fake();
    dismissLoader(f.el, () => {});
    f.end({});
    expect(f.removed()).toBe(0);
  });

  it("falls back to a timer, and removes exactly once", () => {
    const f = fake();
    const timers: { fn: () => void; ms: number }[] = [];
    dismissLoader(f.el, (fn, ms) => { timers.push({ fn, ms }); });
    expect(timers.map((t) => t.ms)).toEqual([LOADER_FADE_MS_FALLBACK]);
    expect(LOADER_FADE_MS_FALLBACK).toBeGreaterThanOrEqual(2 * LOADER_FADE_MS);
    timers[0]!.fn();
    expect(f.removed()).toBe(1);
    f.end(f.el);
    expect(f.removed()).toBe(1);
  });

  it("null is a no-op", () => {
    expect(() => dismissLoader(null)).not.toThrow();
  });

  it("main.ts dismisses the loader from afterFirstRender, not at mapa-listo", () => {
    const main = readFileSync(fileURLToPath(new URL("./main.ts", import.meta.url)), "utf8");
    expect(main.match(/dismissLoader\(/g)).toHaveLength(1);
    const call = main.indexOf("afterFirstRender(app.renderer.runners.postrender,");
    const listo = main.indexOf('root.classList.add("mapa-listo")', call);
    const at = main.indexOf("dismissLoader(");
    expect(call).toBeGreaterThanOrEqual(0);
    expect(at).toBeGreaterThan(call);
    expect(at).toBeLessThan(listo);
  });
});
