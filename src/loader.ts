/** Fade duration of #cargando; keep in sync with the `transition` in the CSS (#554). */
export const LOADER_FADE_MS = 400;
/** Fallback removal timer: the transition only starts once the first-render task ends, so it leaves room. */
export const LOADER_FADE_MS_FALLBACK = 1000;

/** The slice of HTMLElement that dismissLoader uses (keeps the test DOM-free). */
export interface LoaderElement {
  classList: { add(c: string): void };
  addEventListener(type: "transitionend", fn: (e: { target: unknown }) => void): void;
  remove(): void;
}

/** Fades out #cargando (class `fuera`) and removes it on its own transitionend, or by timer if that never fires. `null` is a no-op. */
export function dismissLoader(el: LoaderElement | null, later: (fn: () => void, ms: number) => unknown = setTimeout): void {
  if (!el) return;
  let removed = false;
  const remove = () => { if (!removed) { removed = true; el.remove(); } };
  el.addEventListener("transitionend", (e) => { if (e.target === el) remove(); });
  later(remove, LOADER_FADE_MS_FALLBACK);
  el.classList.add("fuera");
}
