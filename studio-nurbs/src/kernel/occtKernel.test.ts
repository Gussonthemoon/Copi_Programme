import init from "replicad-opencascadejs";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Vec3 } from "../commands/catalog";
import { parseCommand, type Command, type CommandRecord } from "../commands/command";
import { RecipeExecutor } from "../commands/executor";
import { OcctKernel } from "./occtKernel";

let kernel: OcctKernel;
let executor: RecipeExecutor;

beforeAll(async () => {
  kernel = new OcctKernel(await init({ print: () => {}, printErr: () => {} }));
  executor = new RecipeExecutor(kernel);
});
beforeEach(() => kernel.reset());

function cmd(name: string, params: unknown): Command {
  const r = parseCommand(name, params);
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.value;
}

/** Section transversale d'un capot à l'abscisse x (mm). */
const section = (x: number, crown: number): Vec3[] =>
  [-600, -300, 0, 300, 600].map((y) => [x, y, crown * (1 - (y / 600) ** 2)] as Vec3);

async function run(name: string, params: unknown): Promise<CommandRecord> {
  const { outcome, record } = await executor.run(cmd(name, params));
  if (!outcome.ok) throw new Error(outcome.error);
  return record!;
}

describe("noyau OCCT", () => {
  it("crée une courbe NURBS de degré bas à partir de points", async () => {
    const r = await run("create_curve_from_points", { points: section(0, 40), name: "section avant" });
    expect(r.outputIds).toEqual(["courbe-1"]);
    const [info] = await kernel.entities();
    expect(info).toMatchObject({ id: "courbe-1", kind: "courbe", name: "section avant", degree: [3] });
  });

  it("lisse un trait de stylet bruité en peu de points de contrôle", async () => {
    const samples = Array.from({ length: 200 }, (_, i) => {
      const x = i * 5;
      const noise = Math.sin(i * 7.3) * 0.6; // tremblement de la main ±0,6 mm
      return { p: [x, 0, 50 * Math.sin(x / 400) + noise] as Vec3, pressure: 0.3, t: i * 8 };
    });
    await run("fit_curve_to_stroke", { samples, intent: "souple" });
    const [info] = await kernel.entities();
    expect(info!.degree![0]).toBeLessThanOrEqual(5);
    expect(info!.poles![0]).toBeLessThan(20);
  });

  it("construit une surface par sections et l'exporte en STEP NURBS", async () => {
    await run("create_curve_from_points", { points: section(0, 40) });
    await run("create_curve_from_points", { points: section(500, 60) });
    await run("create_curve_from_points", { points: section(1000, 30) });
    const loft = await run("loft", { sections: ["courbe-1", "courbe-2", "courbe-3"], name: "capot" });
    expect(loft.outputIds).toEqual(["surface-1"]);

    const step = new TextDecoder().decode(await kernel.exportStep());
    expect(step).toMatch(/^ISO-10303-21;/);
    expect(step).toContain("B_SPLINE_SURFACE");

    const [mesh] = await kernel.tessellate(["surface-1"], 0.5);
    expect(mesh!.indices.length).toBeGreaterThan(300);
    expect(mesh!.normals.length).toBe(mesh!.positions.length);
  });

  it("réimporte son propre export STEP", async () => {
    await run("create_curve_from_points", { points: section(0, 40) });
    await run("create_curve_from_points", { points: section(800, 50) });
    await run("loft", { sections: ["courbe-1", "courbe-2"] });
    const data = await kernel.exportStep(["surface-1"]);
    await kernel.reset();
    const imported = await kernel.importStep(data);
    expect(imported).toHaveLength(1);
    expect((await kernel.tessellate([imported[0]!.id], 1))[0]!.indices.length).toBeGreaterThan(0);
  });

  it("le rejeu de la recette reproduit les mêmes identifiants et la même géométrie", async () => {
    const recipe = [
      await run("create_curve_from_points", { points: section(0, 40) }),
      await run("create_curve_from_points", { points: section(500, 60) }),
      await run("move_control_points", { target: "courbe-2", moves: [{ index_u: 2, delta: [0, 0, 15] }] }),
      await run("loft", { sections: ["courbe-1", "courbe-2"] }),
    ];
    const before = (await kernel.tessellate(["surface-1"], 0.5))[0]!;
    const report = await executor.rebuild(recipe);
    expect(report.failures).toEqual([]);
    const after = (await kernel.tessellate(["surface-1"], 0.5))[0]!;
    expect(after.positions).toEqual(before.positions);
  });

  it("un rejeu sans une étape annulée reconstruit l'état antérieur", async () => {
    const r1 = await run("create_curve_from_points", { points: section(0, 40) });
    const r2 = await run("create_curve_from_points", { points: section(500, 60) });
    await run("loft", { sections: ["courbe-1", "courbe-2"] });
    await executor.rebuild([r1, r2]);
    expect((await kernel.entities()).map((e) => e.id)).toEqual(["courbe-1", "courbe-2"]);
  });

  it("décale une surface balayée à distance constante", async () => {
    await run("create_curve_from_points", { points: [[0, 0, 0], [0, 100, 0], [0, 200, 0]], degree: 1 });
    await run("create_curve_from_points", { points: [[0, 0, 0], [0, 0, 50], [0, 0, 100]], degree: 1 });
    await run("sweep", { profile: "courbe-2", path: "courbe-1" });
    const shifted = await run("offset", { target: "surface-1", distance_mm: 20 });
    expect(shifted.outputIds).toEqual(["surface-2"]);
  });

  it("renvoie une erreur lisible sans laisser d'entité partielle", async () => {
    const res = await executor.run(cmd("loft", { sections: ["courbe-9", "courbe-10"] }));
    expect(res.outcome).toEqual({ ok: false, error: "Entité inconnue : courbe-9." });
    const todo = await executor.run(cmd("trim", { surface: "s", cutter: "c", keep_point: [0, 0, 0] }));
    expect(todo.outcome.ok).toBe(false);
    expect(await kernel.entities()).toEqual([]);
  });
});
