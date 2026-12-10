import init from "replicad-opencascadejs";
import { beforeAll, describe, expect, it } from "vitest";
import type { Command } from "../commands/command";
import { RecipeExecutor } from "../commands/executor";
import { OcctKernel } from "../kernel/occtKernel";
import { ProjectStore } from "../project/store";
import { MemoryFileStore } from "../storage/fileStore";
import { Studio, type StudioView } from "./studio";
import type { OpenCascadeInstance } from "replicad-opencascadejs";

let oc: OpenCascadeInstance;
beforeAll(async () => {
  oc = await init({ print: () => {}, printErr: () => {} });
});

function fakeView() {
  const messages: string[] = [];
  const view: StudioView = {
    showMessage: (t) => messages.push(t),
    showBudget: () => {},
    showTimeline: () => {},
    refreshGeometry: async () => {},
    setView: () => {},
    setDisplay: () => {},
  };
  return { view, messages };
}

async function addStep(studio: Studio, n: number, commands: Command[]) {
  const exec = new RecipeExecutor(studio.kernel);
  const records = [];
  for (const c of commands) {
    const r = await exec.run(c);
    if (!r.record) throw new Error(r.outcome.ok ? "?" : r.outcome.error);
    records.push(r.record);
  }
  await studio.store.commit({
    type: "step_added",
    step: { id: `e${n}`, at: new Date(2026, 11, 10, 10, n).toISOString(), words: `demande ${n}`, summary: "", commands: records, costEur: 0 },
  });
}

const curve = (x: number): Command => ({
  name: "create_curve_from_points",
  params: { points: [[x, -500, 0], [x, 0, 40], [x, 500, 0]] },
});

describe("studio : annulation, retour et réouverture", () => {
  it("« annule » et « reviens 2 étapes » reconstruisent la géométrie ; le projet rouvre à l'identique", async () => {
    const files = new MemoryFileStore();
    const { store } = await ProjectStore.open(files);
    const kernel = new OcctKernel(oc);
    const { view, messages } = fakeView();
    const studio = new Studio(store, kernel, view);

    await addStep(studio, 1, [curve(0)]);
    await addStep(studio, 2, [curve(500), curve(1000)]); // une intervention, deux opérations
    await addStep(studio, 3, [{ name: "loft", params: { sections: ["courbe-1", "courbe-2", "courbe-3"] } }]);
    expect((await kernel.entities()).map((e) => e.id)).toContain("surface-1");

    await studio.handleRequest("annule");
    expect((await kernel.entities()).map((e) => e.id)).toEqual(["courbe-1", "courbe-2", "courbe-3"]);

    await studio.handleRequest("rétablis");
    await studio.handleRequest("reviens 2 étapes");
    expect((await kernel.entities()).map((e) => e.id)).toEqual(["courbe-1"]);
    expect(messages).toContain("Retour de 2 étapes.");

    await studio.handleRequest("garde cette version : esquisse");
    await store.flush();

    // Fermeture du navigateur puis réouverture du dossier.
    const { store: reopened } = await ProjectStore.open(files);
    const kernel2 = new OcctKernel(oc);
    const studio2 = new Studio(reopened, kernel2, fakeView().view);
    await studio2.rebuild();
    expect(reopened.state.snapshot()).toEqual(store.state.snapshot());
    expect(await kernel2.entities()).toEqual(await kernel.entities());
    expect(reopened.state.history.findVersion("Esquisse")).toBeDefined();
  });
});
