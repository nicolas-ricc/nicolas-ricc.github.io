// PROTOTYPE #548 — throwaway, do not merge. Lives on branch prototype/548-giro-portfolio.
// Question: does turning the Portfolio sign into depth (mirror of the RESUME facade) read well
// and let the three zone signs fit a phone at once?
// Switch with ?tinker=a|b|c (reloads: the sign is built at module load). ?focus=<u> overrides COVER_FOCUS_U.
import { v3, type Vec3 } from "../iso/geometry";

interface Variant { label: string; U: Vec3; N: Vec3; k: number; focus: number; siteX?: number; site?: Vec3; hall?: { x0: number; y0: number; x1: number; y1: number }; tall?: Vec3 }

export const TINKER_VARIANTS: Record<string, Variant> = {
  a: { label: "A · actual", U: v3(Math.SQRT1_2, -Math.SQRT1_2, 0), N: v3(Math.SQRT1_2, Math.SQRT1_2, 0), k: 1, focus: 0.3925 },
  b: { label: "B · girado ×1.17", U: v3(1, 0, 0), N: v3(0, 1, 0), k: 1.17, focus: 0.3634 },
  c: { label: "C · girado", U: v3(1, 0, 0), N: v3(0, 1, 0), k: 1, focus: 0.3602 },
  e: { label: "E · B en el galpón de ladrillo", U: v3(1, 0, 0), N: v3(0, 1, 0), k: 1.17, focus: 0.3354, site: v3(60.5, 59, 14), hall: { x0: 29, y0: 44, x1: 92, y1: 74 }, tall: v3(424, 416, 0) },
  d: { label: "D · girado + oeste", U: v3(1, 0, 0), N: v3(0, 1, 0), k: 1, focus: 0.3463, siteX: 30 },
};

const params = new URLSearchParams((globalThis.location?.search ?? "") + "&" + (globalThis.location?.hash ?? "").replace(/^#/, "")); // hash too: the artifact embeds the build with #tinker=…
const key = params.get("tinker") ?? "a";
export const TINKER_VARIANT: Variant = TINKER_VARIANTS[key] ?? TINKER_VARIANTS.a!;
const focusParam = params.get("focus");
export const PROTO_FOCUS_U: number = focusParam !== null ? Number(focusParam) : TINKER_VARIANT.focus;

/** Floating bottom bar to flip variants (keeps the other query params). */
function mountBar(): void {
  const bar = document.createElement("div");
  bar.style.cssText = "position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9999;display:flex;gap:4px;padding:4px 6px;background:rgba(10,12,20,.85);border:1px solid #f5b94a;border-radius:8px;font:11px system-ui;color:#eee;max-width:calc(100vw - 24px);flex-wrap:wrap;justify-content:center";
  const tag = document.createElement("span");
  tag.textContent = "#548";
  tag.style.cssText = "color:#f5b94a;font-weight:700;align-self:center";
  bar.append(tag);
  for (const [k, v] of Object.entries(TINKER_VARIANTS)) {
    const a = document.createElement("a");
    const p = new URLSearchParams(location.search); p.set("tinker", k); p.delete("focus");
    a.href = `?${p}`; a.textContent = v.label; a.title = v.label;
    a.style.cssText = `color:${k === key ? "#111" : "#eee"};background:${k === key ? "#f5b94a" : "transparent"};padding:3px 6px;border-radius:5px;text-decoration:none`;
    bar.append(a);
  }
  document.body.append(bar);
}
if (typeof document !== "undefined" && !params.has("nobar")) {
  if (document.body) mountBar(); else addEventListener("DOMContentLoaded", mountBar);
}
