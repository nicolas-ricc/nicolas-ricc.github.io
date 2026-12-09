import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { fingerprint } from "../iso/fingerprint";
import type { Solid } from "../iso/solids";
import { EXHIBITS } from "../lab/exhibits";

// Render baseline for #194 (English codebase): the guard on the world, zone and lab-scene hashes has done
// its job; #56 moves the seam and changes all geometry on purpose. Only the pieces stay: they must not move.
// On a mismatch, find what changed; re-record only a deliberate change, saying why here.
// #152 (re-recorded once): the interlocks mark enters the JSON; campus drops the trees that stood on its tables, grua-muelle only gains marks.
const hash = (v: unknown): string => fingerprint(v as Solid[]);

// keyed by exhibit id (kept in Spanish: it is the storybook URL hash); value is solids/accents
const PIECES: Record<string, string> = {
  "tanque-agua": "d0fbfe32/741638a5", "grua-torre": "1b24d1ba/b6ded264", farol: "af0034c3/b3c5d09b", tren: "acc6e446/741638a5",
  // #477: manzana-distrito becomes a piece (glassTower, moderno, on the lot of plan parcel (−77, 201)); new, so no earlier hash moved
  "manzana-distrito": "6e7d0baa/741638a5",
  campus: "b68f62d8/dcd2e4b1", selva: "97e30e40/741638a5", viga: "9f08a4fc/741638a5", carguero: "2eeb07a8/89ab3362",
  remolcador: "98fd0f53/687d5415", convoy: "63361eab/35f8cf27", lancha: "8a99e66f/f2a9b6e3",
  // #402: STS boom (3 behind to 8 ahead, rising 1.7), taller mast, two stays, no light housing; the piece passes light: false, so its accents are empty
  "grua-muelle": "2d079796/741638a5",
  // #360: the four sign placeholders are new pieces; the earlier twelve did not move
  // #362: grafiti replaces its placeholder; the other pieces did not move
  // #375: gap 2 and KERN respace the words of the four signs (and the platform posts move in)
  // #378: cartel-torre (tower crown with helipad) replaces the two cartel-helipuerto placeholders (#474: now the hotel stand-in and its sign)
  // RESUME in Neon Light: greenMid marquee faces and warm bulbs on a glass panel replace the stroke-font "Resume" (panel and frame follow the new cap height)
  "cartel-torre": "0605c153/e59cc443", // #494: block to z 60, sign on the roof; #506: three floors off, sign down Δ
  // #379: the tinker sign (cartel-taller, on its hall stand-in) replaces grafiti; re-recorded after the ladder fix and the closed-bowl bulbs (stage 6)
  // PORTFOLIO in CNRGN Builder: filled block letters (marquee bulbs, neon tube and welded frame follow the contours)
  // #401: floodlight removed
  // #548: the word turned along +x and stretched 1.22 (the sign moves to the factory); only this entry changes, the other pieces did not move (before: 53cebeba/999bb0ef)
  "cartel-taller": "eb6814a0/23fea7ca", // #521: cap 13.8, every piece ×1.5, top beam per span (before: 731f8dfa/1b320f27, #403: marquee bulbs as spots)
  // #363: plataforma replaces its placeholder (platform, railing, ladder, hut, beacon, Blog sign)
  // #376: the Blog sign uses SIGN_FONT, gains a backing panel and a raised frame, and is built at its site and then translated
  // Writing replaces Blog: a deck strip along the sign, posts every ≤ 16, filled cyan letters
  // #437: WRITING on the frame, no panel (platform only): END 4, cap 9.4, shorter deck, posts behind the letters, 74 solids
  // #441: WRITING in Chainsaw Carnage painted flat on a floating board
  // #445: WRITING_CAP 11.5 (the phone OCR), the board grows with the word
  // #445: the paint accents carry bloom: false (out of the bloom in the exhibits too, not only in the world)
  // #451: plank raft, WRITING as a navy decal
  // #451: water contact and grain
  // #460: cap 17.25, BOARD_PAD 1.7
  // 2026-11-20: no foam or contact-shadow ring, the raft sits straight on the water
  plataforma: "ce5ee7cd/741638a5",
};

describe("render baseline (#194)", () => {
  it("every piece exhibit builds the same solids and accents", () => {
    const got: Record<string, string> = {};
    for (const e of EXHIBITS) {
      if (e.kind !== "piece") continue;
      const solids: Solid[] = [], accents: Accent[] = [];
      e.build(solids, accents);
      got[e.id] = `${hash(solids)}/${hash(accents)}`;
    }
    expect(got).toEqual(PIECES);
  });
});
