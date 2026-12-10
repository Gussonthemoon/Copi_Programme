import { describe, expect, it } from "vitest";
import { makeSpendEntry } from "../budget/ledger";
import { SNAPSHOT_EVERY_STEPS } from "../config/defaults";
import type { Step } from "../history/history";
import { MemoryFileStore, readText, writeText } from "../storage/fileStore";
import { ProjectStore } from "./store";

const step = (n: number): Step => ({
  id: `e${n}`,
  at: new Date(2026, 11, 10, 9, n).toISOString(),
  words: `demande ${n}`,
  summary: `fait ${n}`,
  commands: [{ name: "create_curve_from_points", params: { points: [[0, 0, 0], [n, 0, 0]] }, outputIds: [`courbe-${n}`] }],
  costEur: 0.02,
});

async function fill(store: ProjectStore, steps: number) {
  for (let n = 1; n <= steps; n++) {
    await store.commit({ type: "step_added", step: step(n) });
    await store.commit({
      type: "spend_recorded",
      entry: makeSpendEntry({
        model: "claude-sonnet-5-5",
        usage: { input_tokens: 1000 * n, output_tokens: 100 },
        usdToEur: 0.92,
        at: new Date(2026, 11, 10, 9, n),
        stepId: `e${n}`,
      }),
    });
  }
}

describe("sauvegarde du projet", () => {
  it("rouvre le projet à l'identique (historique, curseur, versions, dépenses, glossaire)", async () => {
    const files = new MemoryFileStore();
    const { store } = await ProjectStore.open(files);
    await fill(store, 5);
    await store.commit({ type: "cursor_moved", cursor: 3 });
    await store.commit({ type: "version_named", version: store.state.history.versionHere("revue client", new Date()) });
    await store.commit({ type: "glossary_set", userWord: "Claquer", term: "ligne de caractère plus vive" });
    await store.commit({ type: "settings_changed", budget: { dailyCapEur: 8 } });

    const { store: reopened, report } = await ProjectStore.open(files);
    expect(reopened.state.snapshot()).toEqual(store.state.snapshot());
    expect(report.replayedEvents).toBe(14);
  });

  it("n'écrit que les différences, avec un instantané périodique", async () => {
    const files = new MemoryFileStore();
    const { store } = await ProjectStore.open(files);
    await fill(store, SNAPSHOT_EVERY_STEPS + 2);
    await store.flush();
    expect(await files.list("instantanes")).toHaveLength(1);
    expect((await files.list("journal")).length).toBe(2);

    const { store: reopened, report } = await ProjectStore.open(files);
    expect(report.fromSnapshot).toBeGreaterThan(0);
    // Instantané pris au 20e step_added : restent dépense 20, puis étape+dépense 21 et 22.
    expect(report.replayedEvents).toBe(5);
    expect(reopened.state.snapshot()).toEqual(store.state.snapshot());
  });

  it("survit à une ligne de journal tronquée par un plantage", async () => {
    const files = new MemoryFileStore();
    const { store } = await ProjectStore.open(files);
    await fill(store, 2);
    const [seg] = await files.list("journal");
    const path = `journal/${seg}`;
    await writeText(files, path, (await readText(files, path))! + '{"seq":5,"at":"2026-');
    const { store: reopened, report } = await ProjectStore.open(files);
    expect(report.skippedLines).toBe(1);
    expect(reopened.state.snapshot()).toEqual(store.state.snapshot());
  });

  it("ignore un instantané corrompu et repart du précédent", async () => {
    const files = new MemoryFileStore();
    const { store } = await ProjectStore.open(files);
    await fill(store, 3);
    await store.snapshotNow();
    await fill(store, 0);
    await store.commit({ type: "cursor_moved", cursor: 1 });
    await store.snapshotNow();
    const snaps = (await files.list("instantanes")).sort();
    await writeText(files, `instantanes/${snaps.at(-1)}`, "{corrompu");
    const { store: reopened, report } = await ProjectStore.open(files);
    expect(report.skippedSnapshots).toEqual([snaps.at(-1)]);
    expect(reopened.state.snapshot()).toEqual(store.state.snapshot());
  });
});
