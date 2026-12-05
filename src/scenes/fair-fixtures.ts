/** Test fixtures shared by the fair's tests. */
import type { Solid } from "../iso/solids";

/** Solids exempt from the fair's 18.5 height rule: thin cylinders, prisms and beams, and low slabs or polys. */
export const slender = (s: Solid): boolean => (s.kind === "cylinder" && s.r <= 3) || (s.kind === "prism" && ((s.w <= 3 && s.d <= 3) || s.h <= 1)) || (s.kind === "poly" && s.h <= 1) || (s.kind === "beam" && s.w <= 1 && s.h <= 1);
