import { describe, expect, it } from "vitest";
import { classifyStroke, type Sample2D } from "./gestures";

const at = (pts: [number, number][], pressure = 0.4): Sample2D[] =>
  pts.map(([x, y], i) => ({ x, y, t: 1_000 + i * 8, pressure }));

const line = (x0: number, y0: number, x1: number, y1: number, n = 40): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);

describe("gestes du stylet", () => {
  it("trait souple ou précis selon l'appui", () => {
    const curve: [number, number][] = Array.from({ length: 80 }, (_, i) => [i * 6, 40 * Math.sin(i / 20)]);
    expect(classifyStroke(at(curve, 0.25))).toMatchObject({ kind: "trait", intent: "souple" });
    expect(classifyStroke(at(curve, 0.8))).toMatchObject({ kind: "trait", intent: "precis" });
  });

  it("trait court (congé à travers une arête)", () => {
    expect(classifyStroke(at(line(0, 0, 30, 25))).kind).toBe("trait_court");
  });

  it("cercle (sélection), même un peu irrégulier et mal refermé", () => {
    const pts: [number, number][] = Array.from({ length: 70 }, (_, i) => {
      const a = (i / 64) * 2 * Math.PI;
      const r = 100 + 8 * Math.sin(5 * a);
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    expect(classifyStroke(at(pts)).kind).toBe("cercle");
  });

  it("flèche : direction de la queue vers la pointe", () => {
    const shaft = line(0, 0, 300, 0);
    const head: [number, number][] = [...line(300, 0, 260, -30, 8), ...line(260, -30, 300, 0, 8), ...line(300, 0, 260, 30, 8)];
    const g = classifyStroke(at([...shaft, ...head]));
    expect(g.kind).toBe("fleche");
    expect(g.direction![0]).toBeCloseTo(1, 2);
    expect(g.direction![1]).toBeCloseTo(0, 2);
  });

  it("hachures (zone à retravailler)", () => {
    const pts: [number, number][] = [];
    for (let k = 0; k < 6; k++) pts.push(...line(k * 15, 0, k * 15 + 60, 120, 12), ...line(k * 15 + 60, 120, (k + 1) * 15, 0, 12));
    expect(classifyStroke(at(pts)).kind).toBe("hachures");
  });
});
