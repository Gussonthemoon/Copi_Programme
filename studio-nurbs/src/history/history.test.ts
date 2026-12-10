import { describe, expect, it } from "vitest";
import type { CommandRecord } from "../commands/command";
import { History, type Step } from "./history";

const cmd = (id: string): CommandRecord => ({ name: "delete_entity", params: { target: id }, outputIds: [] });
const step = (n: number, at = `2026-12-10T1${n}:00:00Z`, commands = [cmd(`x${n}`)]): Step => ({
  id: `e${n}`,
  at,
  words: `demande ${n}`,
  summary: `fait ${n}`,
  commands,
  costEur: 0.01,
});

describe("historique", () => {
  it("« annule » retire toute la dernière intervention, même à plusieurs opérations", () => {
    const h = new History();
    h.addStep(step(1));
    h.addStep(step(2, undefined, [cmd("a"), cmd("b"), cmd("c")]));
    expect(h.activeRecipe()).toHaveLength(4);
    expect(h.undo()?.id).toBe("e2");
    expect(h.activeRecipe()).toEqual([cmd("x1")]);
  });

  it("« reviens 2 étapes » puis rétablir", () => {
    const h = new History();
    [1, 2, 3].forEach((n) => h.addStep(step(n)));
    expect(h.back(2)).toBe(2);
    expect(h.activeSteps().map((s) => s.id)).toEqual(["e1"]);
    expect(h.redo()?.id).toBe("e2");
    expect(h.back(10)).toBe(2);
    expect(h.cursor).toBe(0);
    expect(h.undo()).toBeUndefined();
  });

  it("une nouvelle demande après un retour conserve les étapes écartées", () => {
    const h = new History();
    [1, 2, 3].forEach((n) => h.addStep(step(n)));
    h.back(2);
    h.addStep(step(4));
    expect(h.activeSteps().map((s) => s.id)).toEqual(["e1", "e4"]);
    expect(h.toJSON().abandoned.map((b) => b.map((s) => s.id))).toEqual([["e2", "e3"]]);
  });

  it("« reviens à 15 h » : position à un instant donné", () => {
    const h = new History();
    [1, 2, 3].forEach((n) => h.addStep(step(n)));
    expect(h.cursorAtTime(new Date("2026-12-10T12:30:00Z"))).toBe(2);
    expect(h.cursorAtTime(new Date("2026-12-10T09:00:00Z"))).toBe(0);
  });

  it("versions nommées : retrouvées sans accents ni casse, invalides si l'étape est écartée", () => {
    const h = new History();
    [1, 2].forEach((n) => h.addStep(step(n)));
    h.addVersion(h.versionHere("Revue client", new Date()));
    const v = h.findVersion("revue CLIENT")!;
    expect(h.cursorOfVersion(v)).toBe(2);
    h.back(1);
    expect(h.cursorOfVersion(v)).toBe(2);
    h.addStep(step(3));
    expect(h.cursorOfVersion(v)).toBeUndefined();
  });
});
