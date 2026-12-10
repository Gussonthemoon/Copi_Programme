import { describe, expect, it } from "vitest";
import { COMMANDS } from "./catalog";
import { parseCommand } from "./command";

describe("parseCommand", () => {
  it("accepte une commande valide et conserve ses paramètres", () => {
    const r = parseCommand("loft", { sections: ["courbe-1", "courbe-2"], name: "capot" });
    expect(r).toEqual({ ok: true, value: { name: "loft", params: { sections: ["courbe-1", "courbe-2"], name: "capot" } } });
  });

  it("refuse une commande inconnue", () => {
    expect(parseCommand("explose", {})).toEqual({ ok: false, errors: ["Commande inconnue : explose"] });
  });

  it("signale chaque paramètre fautif en français", () => {
    const r = parseCommand("create_curve_from_points", { points: [[0, 0], [1, 2, "3"]], degree: 2.5, couleur: "rouge" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toEqual(
      expect.arrayContaining([
        "$.points[0] : au moins 3 éléments",
        "$.points[1][2] : nombre attendu",
        "$.degree : entier attendu",
        "$.couleur : paramètre inconnu",
      ]),
    );
  });

  it("refuse les valeurs non finies et les énumérations hors liste", () => {
    const r = parseCommand("match_continuity", { target: "s1", reference: "s2", level: "G4" });
    expect(r.ok).toBe(false);
    const n = parseCommand("offset", { target: "s1", distance_mm: Number.NaN });
    expect(n.ok).toBe(false);
  });

  it("exige les paramètres obligatoires", () => {
    const r = parseCommand("create_split_gap", { part_a: "a", part_b: "b", split_curve: "c", gap_mm: 4 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toContain("$.flush_mm : obligatoire");
  });
});

describe("catalogue", () => {
  it("chaque commande a un schéma objet strict, utilisable comme outil Claude", () => {
    for (const c of COMMANDS) {
      expect(c.name).toMatch(/^[a-z_]{1,64}$/);
      expect(c.schema.type).toBe("object");
      expect(c.schema.additionalProperties).toBe(false);
      for (const key of c.schema.required) expect(c.schema.properties).toHaveProperty(key);
      expect(c.description.length).toBeGreaterThan(10);
    }
  });

  it("couvre les opérations demandées pour la V0", () => {
    const names = COMMANDS.map((c) => c.name);
    for (const n of [
      "create_curve_from_points",
      "fit_curve_to_stroke",
      "loft",
      "sweep",
      "network_surface",
      "fillet",
      "trim",
      "split_surface_along_curve",
      "offset",
      "match_continuity",
      "move_control_points",
    ]) {
      expect(names).toContain(n);
    }
  });
});
