import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import blog from "../../content/blog.json";
import cv from "../../content/cv.json";
import portfolio from "../../content/portfolio.json";
import { validateContent } from "./validate";

const ok = {
  id: "portfolio",
  titulo: "Portfolio",
  secciones: [{ subtitulo: "Juegos", items: [{ titulo: "X", descripcion: "d", links: [{ label: "Repo", url: "https://x" }] }] }],
};

describe("validateContent", () => {
  it("accepts valid content", () => {
    expect(validateContent(ok)).toEqual([]);
  });
  it("rejects an unknown id and missing fields", () => {
    const errs = validateContent({ id: "nada", secciones: [] });
    expect(errs.some((e) => e.startsWith("id"))).toBe(true);
    expect(errs.some((e) => e.startsWith("titulo"))).toBe(true);
  });
  it("points at the path of the nested error", () => {
    const bad = structuredClone(ok) as { secciones: { items: { links: { url?: string }[] }[] }[] };
    delete bad.secciones[0]!.items[0]!.links[0]!.url;
    expect(validateContent(bad)).toEqual(["secciones[0].items[0].links[0].url: missing or not a string"]);
  });
  it("validates projects", () => {
    expect(validateContent({ ...ok, proyectos: [{ nombre: "A", url: "https://a" }, { nombre: "B", repo: "https://b" }] })).toEqual([]);
    expect(validateContent({ ...ok, proyectos: [{ url: "https://a" }, { nombre: "B", repo: 3 }] })).toEqual([
      "proyectos[0].nombre: missing or not a string",
      "proyectos[1].repo: not a string",
    ]);
    expect(validateContent({ ...ok, proyectos: [{ nombre: "A", descripcion: "d", stack: ["Go"] }] })).toEqual([]);
    expect(validateContent({ ...ok, proyectos: [{ nombre: "A", descripcion: 1, stack: "Go" }, { nombre: "B", stack: ["Go", ""] }] })).toEqual([
      "proyectos[0].descripcion: not a string",
      "proyectos[0].stack: not an array of strings",
      "proyectos[1].stack: not an array of strings",
    ]);
  });
  it("validates articles", () => {
    expect(validateContent({ ...ok, articulos: [{ titulo: "A", url: "https://a" }, { titulo: "B", url: "https://b", descripcion: "d" }] })).toEqual([]);
    expect(validateContent({ ...ok, articulos: [{ titulo: "A", url: "https://a", descripcion: 1 }] })).toEqual(["articulos[0].descripcion: not a string"]);
    expect(validateContent({ ...ok, articulos: [{ url: "https://a" }, { titulo: "B" }] })).toEqual([
      "articulos[0].titulo: missing or not a string",
      "articulos[1].url: missing or not a string",
    ]);
  });
  it("rejects what is not an object", () => {
    expect(validateContent(null)).toEqual(["root: not an object"]);
  });
  it("the repo's JSON files are valid", () => {
    for (const c of [portfolio, cv, blog]) expect(validateContent(c)).toEqual([]);
  });
});

describe("validateContent: pdf", () => {
  const cvZone = { id: "cv", titulo: "CV", secciones: [] };
  it("accepts a pdf on the cv zone, and a cv zone without one", () => {
    expect(validateContent({ ...cvZone, pdf: "/cv.pdf" })).toEqual([]);
    expect(validateContent(cvZone)).toEqual([]);
  });
  it("rejects a pdf on any other zone", () => {
    for (const id of ["portfolio", "blog"]) {
      expect(validateContent({ ...ok, id, pdf: "/x.pdf" })).toEqual(["pdf: only the cv zone may declare one"]);
    }
  });
  it("reports both the type and the zone of a bad pdf outside cv", () => {
    for (const pdf of ["", 3]) {
      expect(validateContent({ ...ok, pdf })).toEqual(["pdf: not a string", "pdf: only the cv zone may declare one"]);
    }
  });
  it("rejects a pdf whose zone id is unknown or missing", () => {
    expect(validateContent({ ...ok, id: "nada", pdf: "/x.pdf" })).toContain("pdf: only the cv zone may declare one");
    const { id: _, ...noId } = ok;
    expect(validateContent({ ...noId, pdf: "/x.pdf" })).toContain("pdf: only the cv zone may declare one");
  });
});

describe("cv.json", () => {
  it("points at /cv.pdf and public/cv.pdf is a PDF", () => {
    expect(cv.pdf).toBe("/cv.pdf");
    const bytes = readFileSync(new URL("../../public/cv.pdf", import.meta.url));
    expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  });
  it("has no text outside the PDF", () => {
    expect(cv).not.toHaveProperty("descripcion");
    expect(cv.secciones).toEqual([]);
    expect(JSON.stringify(cv)).not.toMatch(/pendiente/i);
  });
});

describe("portfolio.json", () => {
  it("every project has a description and a stack", () => {
    for (const p of portfolio.proyectos) {
      expect(p.descripcion).toBeTruthy();
      expect(p.stack?.length).toBeGreaterThan(0);
    }
  });
  it("is a project list without categories", () => {
    expect(portfolio.secciones).toEqual([]);
    expect(portfolio).not.toHaveProperty("descripcion");
    expect(portfolio.proyectos.map((p) => p.nombre)).toEqual(["Damodaran", "Hammurabi", "Ballotage", "Map"]);
  });
});

describe("blog.json", () => {
  it("has no visible title, standfirst or sections", () => {
    expect(blog).not.toHaveProperty("descripcion");
    expect(blog.secciones).toEqual([]);
  });
});
