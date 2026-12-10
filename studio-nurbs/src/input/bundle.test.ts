import { describe, expect, it } from "vitest";
import { annotate, decimate, describeStroke, resolveDeixis, type StrokeRecord, type TimedWord } from "./bundle";

const stroke = (id: string, t0: number, t1: number): StrokeRecord => ({
  id,
  gesture: { kind: "trait_court", lengthPx: 40, meanPressure: 0.7, intent: "precis" },
  t0,
  t1,
  samples: [
    { p: [0, 0, 0], pressure: 0.7, t: 0 },
    { p: [3, 4, 0], pressure: 0.7, t: 100 },
  ],
  picked: ["piece-2"],
  onSurface: true,
});

const words = (spec: [string, number][]): TimedWord[] => spec.map(([text, start]) => ({ text, start, end: start + 250 }));

describe("mots désignant un geste", () => {
  it("« ici » et « ça » sont reliés au trait le plus proche dans le temps", () => {
    const w = words([["mets", 0], ["un", 300], ["congé", 600], ["ici", 1_000], ["et", 3_000], ["arrondis", 3_300], ["ça", 3_700]]);
    const strokes = [stroke("geste-1", 900, 1_200), stroke("geste-2", 4_200, 4_600)];
    const links = resolveDeixis(w, strokes);
    expect(links).toEqual([
      { wordIndex: 3, strokeId: "geste-1" },
      { wordIndex: 6, strokeId: "geste-2" },
    ]);
    expect(annotate(w, links)).toBe("mets un congé ici⟨geste-1⟩ et arrondis ça⟨geste-2⟩");
  });

  it("un mot trop éloigné de tout geste reste sans renvoi", () => {
    expect(resolveDeixis(words([["ici", 10_000]]), [stroke("geste-1", 0, 500)])).toEqual([]);
  });

  it("décrit un geste en une ligne lisible", () => {
    const d = describeStroke(stroke("geste-1", 0, 100));
    expect(d).toContain("geste-1 : trait court");
    expect(d).toContain("appui ferme");
    expect(d).toContain("sur piece-2");
    expect(d).toContain("longueur 5 mm");
  });

  it("décime en gardant les extrémités", () => {
    const d = decimate([...Array(101).keys()], 5);
    expect(d).toEqual([0, 25, 50, 75, 100]);
  });
});
