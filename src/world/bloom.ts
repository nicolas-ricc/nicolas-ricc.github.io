/** Bloom budget: average of tick + render per frame, measured with the bloom on (#18). */
export const BLOOM_BUDGET_MS = 15, BLOOM_SAMPLE_FRAMES = 60;

export interface BloomSample { tickMs: number; renderMs: number }
export interface BloomVerdict { frames: number; avgMs: number; avgTickMs: number; avgRenderMs: number; mode: "on" | "fallback" }

/** Accumulates samples; returns the verdict on completing `frames`, `null` before. After that, always `null`: one decision per load. */
export function createBloomBudget(opts: { frames?: number; budgetMs?: number } = {}): { sample(s: BloomSample): BloomVerdict | null } {
  const frames = opts.frames ?? BLOOM_SAMPLE_FRAMES, budgetMs = opts.budgetMs ?? BLOOM_BUDGET_MS;
  let n = 0, tick = 0, render = 0;
  return {
    sample(s) {
      if (n >= frames) return null;
      n++; tick += s.tickMs; render += s.renderMs;
      if (n < frames) return null;
      const avgTickMs = tick / n, avgRenderMs = render / n, avgMs = avgTickMs + avgRenderMs;
      return { frames: n, avgMs, avgTickMs, avgRenderMs, mode: avgMs > budgetMs ? "fallback" : "on" };
    },
  };
}

/** The log text after "bloom: ". */
export function formatBloomVerdict(v: BloomVerdict, budgetMs: number): string {
  return `average ${v.avgMs.toFixed(1)} ms over ${v.frames} frames (tick ${v.avgTickMs.toFixed(1)} + render ${v.avgRenderMs.toFixed(1)}), budget ${budgetMs} ms → ${v.mode === "on" ? "on" : "fallback"}`;
}

/** Structural slice of Pixi's `SystemRunner`, so this module stays Pixi-free. */
export interface RenderRunner {
  add(listener: { postrender(): void }): unknown;
  remove(listener: { postrender(): void }): unknown;
}

/** Runs `fn` synchronously inside Pixi's first real render (a one-shot `postrender` listener), so a DOM change it makes lands in the frame that shows it. */
export function onFirstRender(postrender: RenderRunner, fn: () => void): void {
  let done = false;
  const once = {
    postrender() {
      if (done) return;
      done = true;
      // removing inside `emit` skips the next listener and breaks the runner's loop: defer it
      queueMicrotask(() => postrender.remove(once));
      fn();
    },
  };
  postrender.add(once);
}

/** Runs `fn` in the task after Pixi's first real render: `onFirstRender`, then `setTimeout(fn, 0)`. */
export function afterFirstRender(postrender: RenderRunner, fn: () => void): void {
  // the just-rendered frame is presented without the effect; `fn` runs in the next task
  onFirstRender(postrender, () => { setTimeout(fn, 0); });
}
