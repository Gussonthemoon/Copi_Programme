import { describe, expect, it } from "vitest";
import { beautify, fitEllipse, type Point2 } from "./beautify";

/** Bruit déterministe (pseudo-aléatoire reproductible). */
function noise(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
}

/** Ellipse « patate » : axes 200 × 110, inclinée de 20°, bosses basse fréquence + tremblement. */
function potato(): Point2[] {
  const r = noise(7);
  const ang = (20 * Math.PI) / 180;
  const pts: Point2[] = [];
  for (let i = 0; i <= 140; i++) {
    const t = (i / 130) * 2 * Math.PI; // légèrement plus d'un tour, comme à la main
    const bump = 1 + 0.08 * Math.sin(3 * t + 0.4) + 0.04 * Math.cos(5 * t);
    const x = 200 * bump * Math.cos(t) + r() * 2;
    const y = 110 * bump * Math.sin(t) + r() * 2;
    pts.push({ x: 500 + x * Math.cos(ang) - y * Math.sin(ang), y: 400 + x * Math.sin(ang) + y * Math.cos(ang) });
  }
  return pts;
}

describe("nettoyage du trait", () => {
  it("une ellipse en forme de patate devient une ellipse propre, mêmes centre, axes et inclinaison", () => {
    const shape = beautify(potato(), "souple")!;
    expect(shape.kind).toBe("ellipse");
    expect(shape.closed).toBe(true);
    const fit = fitEllipse(shape.points)!;
    expect(fit.error).toBeLessThan(1e-6); // forme idéale
    expect(fit.cx).toBeCloseTo(500, -1);
    expect(fit.cy).toBeCloseTo(400, -1);
    expect(Math.max(fit.a, fit.b)).toBeGreaterThan(180);
    expect(Math.max(fit.a, fit.b)).toBeLessThan(225);
    expect(Math.min(fit.a, fit.b)).toBeGreaterThan(95);
    expect(Math.min(fit.a, fit.b)).toBeLessThan(125);
    expect(Math.abs(((fit.angle * 180) / Math.PI) % 180)).toBeCloseTo(20, -1);
  });

  it("appui ferme : la même patate n'est pas forcée en ellipse, elle est seulement lissée", () => {
    const shape = beautify(potato(), "precis")!;
    expect(shape.kind).toBe("libre");
    expect(shape.closed).toBe(true);
  });

  it("un rond presque circulaire devient un cercle", () => {
    const r = noise(3);
    const pts = Array.from({ length: 120 }, (_, i) => {
      const t = (i / 112) * 2 * Math.PI;
      return { x: 300 + 100 * Math.cos(t) * (1 + 0.04 * Math.sin(2 * t)) + r(), y: 300 + 96 * Math.sin(t) + r() };
    });
    expect(beautify(pts, "souple")!.kind).toBe("cercle");
  });

  it("un trait presque droit devient une droite entre ses extrémités", () => {
    const r = noise(11);
    const pts = Array.from({ length: 60 }, (_, i) => ({ x: 100 + i * 8, y: 200 + i * 2 + r() * 4 }));
    const shape = beautify(pts, "souple")!;
    expect(shape.kind).toBe("ligne");
    expect(shape.points).toHaveLength(2);
  });

  it("un arc tremblé devient un arc de cercle", () => {
    const r = noise(5);
    const pts = Array.from({ length: 80 }, (_, i) => {
      const t = Math.PI * 0.2 + (i / 79) * Math.PI * 0.6;
      return { x: 400 + 250 * Math.cos(t) + r() * 3, y: 500 - 250 * Math.sin(t) + r() * 3 };
    });
    expect(beautify(pts, "souple")!.kind).toBe("arc");
  });

  it("une courbe libre garde sa forme mais perd le tremblement", () => {
    const r = noise(9);
    const ideal = (x: number) => 300 + 80 * Math.sin((x - 100) / 120);
    const pts = Array.from({ length: 150 }, (_, i) => {
      const x = 100 + i * 4;
      return { x, y: ideal(x) + r() * 5 };
    });
    const shape = beautify(pts, "souple")!;
    expect(shape.kind).toBe("libre");
    // Le résultat reste proche de la courbe voulue, et plus proche que le trait tremblé.
    const dev = (q: Point2[]) => Math.max(...q.slice(2, -2).map((p) => Math.abs(p.y - ideal(p.x))));
    expect(dev(shape.points)).toBeLessThan(6);
    expect(dev(shape.points)).toBeLessThan(dev(pts));
  });

  it("un contour fermé quelconque (haricot) reste un contour libre lissé", () => {
    const pts = Array.from({ length: 140 }, (_, i) => {
      const t = (i / 132) * 2 * Math.PI;
      const d = Math.atan2(Math.sin(t - Math.PI / 2), Math.cos(t - Math.PI / 2));
      const rad = 140 * (1 - 0.45 * Math.exp(-(d * d) / 0.35)); // creux d'un côté
      return { x: 400 + rad * Math.cos(t), y: 300 + 0.7 * rad * Math.sin(t) };
    });
    const shape = beautify(pts, "souple")!;
    expect(shape.kind).toBe("libre");
    expect(shape.closed).toBe(true);
  });
});
