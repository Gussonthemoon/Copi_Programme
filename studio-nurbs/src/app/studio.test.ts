import type Anthropic from "@anthropic-ai/sdk";
import init, { type OpenCascadeInstance } from "replicad-opencascadejs";
import { beforeAll, describe, expect, it } from "vitest";
import type { AgentTransport } from "../claude/agent";
import type { Command } from "../commands/command";
import { RecipeExecutor } from "../commands/executor";
import type { StrokeRecord } from "../input/bundle";
import { OcctKernel } from "../kernel/occtKernel";
import { ProjectStore } from "../project/store";
import { MemoryFileStore } from "../storage/fileStore";
import { Studio, type StudioView } from "./studio";

let oc: OpenCascadeInstance;
beforeAll(async () => {
  oc = await init({ print: () => {}, printErr: () => {} });
});

function fakeView() {
  const messages: string[] = [];
  const view: StudioView = {
    showMessage: (t) => void messages.push(t),
    showBudget: () => {},
    showTimeline: () => {},
    refreshGeometry: async () => {},
    setView: () => {},
    setDisplay: () => {},
    capture: async (_w, v) => ({ label: v ?? "vue courante", base64: btoa("jpeg") }),
    clearInk: () => {},
    removeLastInk: () => {},
    showRawInk: () => {},
    restoreLastInk: () => {},
    toggleFullscreen: () => {},
    speak: () => {},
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
    const studio = new Studio({ store, kernel, view });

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

    const { store: reopened } = await ProjectStore.open(files);
    const kernel2 = new OcctKernel(oc);
    const studio2 = new Studio({ store: reopened, kernel: kernel2, view: fakeView().view });
    await studio2.rebuild();
    expect(reopened.state.snapshot()).toEqual(store.state.snapshot());
    expect(await kernel2.entities()).toEqual(await kernel.entities());
    expect(reopened.state.history.findVersion("Esquisse")).toBeDefined();
  });
});

// ---------------------------------------------------------------- avec Claude (faux transport)

type Reply = Pick<Anthropic.Beta.BetaMessage, "content" | "stop_reason">;

function scripted(replies: Reply[]) {
  const sent: Anthropic.Beta.MessageCreateParamsNonStreaming[] = [];
  const transport: AgentTransport = {
    countTokens: async () => 3_000,
    create: async (params) => {
      sent.push(structuredClone(params));
      const r = replies.shift()!;
      return { model: params.model, usage: { input_tokens: 4_000, output_tokens: 500 }, ...r } as Anthropic.Beta.BetaMessage;
    },
  };
  return { transport, sent };
}

const stroke: StrokeRecord = {
  id: "geste-1",
  gesture: { kind: "trait", lengthPx: 400, meanPressure: 0.8, intent: "precis" },
  t0: 1_000,
  t1: 2_000,
  samples: Array.from({ length: 50 }, (_, i) => ({ p: [i * 20, 0, 30 * Math.sin(i / 10)] as [number, number, number], pressure: 0.8, t: i * 20 })),
  picked: [],
  onSurface: false,
};

async function studioWithClaude(replies: Reply[]) {
  const files = new MemoryFileStore();
  const { store } = await ProjectStore.open(files);
  const kernel = new OcctKernel(oc);
  const { view, messages } = fakeView();
  const { transport, sent } = scripted(replies);
  let key: string | undefined;
  const studio = new Studio({
    store,
    kernel,
    view,
    transportFor: () => transport,
    apiKey: { get: () => key, set: (k) => (key = k) },
    now: () => new Date(2026, 11, 10, 15, 0),
  });
  return { studio, store, files, kernel, messages, sent };
}

describe("studio : demandes à Claude", () => {
  it("sans clé API, explique comment la donner ; la clé collée est gardée localement", async () => {
    const s = await studioWithClaude([]);
    await s.studio.handleRequest("trace la ligne de caisse");
    expect(s.messages.at(-1)).toMatch(/collez votre clé API/);
    await s.studio.handleRequest("sk-ant-api03-abcdefghijklmnopqrstuvwxyz");
    expect(s.messages.at(-1)).toMatch(/Clé API enregistrée/);
  });

  it("geste + demande → courbe construite, étape enregistrée avec son coût et sa vignette", async () => {
    const s = await studioWithClaude([
      { content: [{ type: "tool_use", id: "t1", name: "fit_curve_to_stroke", input: { stroke: "geste-1", intent: "precis", name: "ligne de caisse" } } as Anthropic.Beta.BetaContentBlock], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "Ta ligne → ligne de caractère, degré 3 tendue.", citations: null } as Anthropic.Beta.BetaContentBlock], stop_reason: "end_turn" },
    ]);
    await s.studio.handleRequest("sk-ant-api03-abcdefghijklmnopqrstuvwxyz");
    s.studio.addStroke(stroke);
    await s.studio.handleRequest("trace cette ligne");

    expect(s.messages.at(-1)).toBe("Ta ligne → ligne de caractère, degré 3 tendue.");
    const [step] = s.store.state.history.activeSteps();
    expect(step).toMatchObject({ words: "trace cette ligne", summary: "Ta ligne → ligne de caractère, degré 3 tendue." });
    // La recette garde les points du trait, pas l'identifiant du geste : elle se rejoue seule.
    const cmd = step!.commands[0]!;
    expect(cmd.name).toBe("fit_curve_to_stroke");
    expect(cmd.params).not.toHaveProperty("stroke");
    expect((cmd.params as { samples: unknown[] }).samples).toHaveLength(50);
    // Deux appels de 4000 + 500 tokens Sonnet = 2 × 0,013 $ × 0,92.
    expect(step!.costEur).toBeCloseTo(2 * 0.013 * 0.92, 6);
    expect(s.store.state.ledger.all().every((e) => e.stepId === step!.id)).toBe(true);
    expect(step!.thumbnail).toBe(`vignettes/${step!.id}.jpg`);
    expect(await s.files.read(step!.thumbnail!)).toBeDefined();

    // Le contexte envoyé décrit le geste.
    const first = s.sent[0]!.messages[0]!.content as Anthropic.Beta.BetaTextBlockParam[];
    expect(first[0]!.text).toContain("geste-1 : trait");
    expect(first[0]!.text).toContain("appui ferme");

    await s.studio.handleRequest("annule");
    expect(await s.kernel.entities()).toEqual([]);
  });

  it("forme fermée nettoyée → courbe fermée ; « garde mon trait » rend le trait d'origine", async () => {
    const ellipse = Array.from({ length: 96 }, (_, i) => {
      const t = (2 * Math.PI * i) / 96;
      return { p: [250 * Math.cos(t), 100 * Math.sin(t), 40] as [number, number, number], pressure: 0.4, t: i * 10 };
    });
    const contour: StrokeRecord = {
      ...stroke,
      id: "geste-2",
      gesture: { kind: "contour", lengthPx: 900, meanPressure: 0.4, intent: "souple" },
      samples: ellipse,
      raw: stroke.samples,
      shape: { kind: "ellipse", closed: true },
    };
    const s = await studioWithClaude([
      { content: [{ type: "tool_use", id: "t1", name: "fit_curve_to_stroke", input: { stroke: "geste-2", intent: "souple" } } as Anthropic.Beta.BetaContentBlock], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "Ellipse fermée créée.", citations: null } as Anthropic.Beta.BetaContentBlock], stop_reason: "end_turn" },
    ]);
    await s.studio.handleRequest("sk-ant-api03-abcdefghijklmnopqrstuvwxyz");

    // « Garde mon trait » : localement, sans appel à Claude.
    s.studio.addStroke({ ...contour, samples: [...ellipse], raw: [...stroke.samples] });
    await s.studio.handleRequest("garde mon trait");
    expect(s.messages.at(-1)).toBe("Trait d'origine conservé.");
    expect(s.sent).toHaveLength(0);
    s.studio.eraseLastStroke();

    s.studio.addStroke(contour);
    await s.studio.handleRequest("fais une prise d'air ici");
    const first = s.sent[0]!.messages[0]!.content as Anthropic.Beta.BetaTextBlockParam[];
    expect(first[0]!.text).toContain("nettoyé en ellipse fermé(e)");
    const [step] = s.store.state.history.activeSteps();
    const params = step!.commands[0]!.params as { samples: unknown[]; closed?: boolean };
    expect(params.closed).toBe(true);
    expect(params.samples).toHaveLength(96);
    expect(await s.kernel.entities()).toHaveLength(1);
  });

  it("Ctrl+Z efface les derniers traits, Ctrl+Alt+Z les rétablit tant qu'aucun nouveau trait n'est tracé", async () => {
    const s = await studioWithClaude([{ content: [{ type: "text", text: "ok", citations: null } as Anthropic.Beta.BetaContentBlock], stop_reason: "end_turn" }]);
    await s.studio.handleRequest("sk-ant-api03-abcdefghijklmnopqrstuvwxyz");
    s.studio.addStroke(stroke);
    s.studio.addStroke({ ...stroke, id: "geste-2" });
    s.studio.eraseLastStroke();
    s.studio.restoreStroke();
    expect(s.messages.at(-1)).toBe("Trait rétabli.");
    s.studio.eraseLastStroke();
    s.studio.eraseLastStroke();
    s.studio.eraseLastStroke();
    expect(s.messages.at(-1)).toBe("Aucun trait à effacer.");
    s.studio.restoreStroke(); // geste-1 revient (le plus récemment effacé)
    s.studio.addStroke({ ...stroke, id: "geste-3" }); // un nouveau trait ferme le rétablissement
    s.studio.restoreStroke();
    expect(s.messages.at(-1)).toBe("Aucun trait à rétablir.");
    await s.studio.handleRequest("relie ces deux traits");
    const text = (s.sent[0]!.messages[0]!.content as Anthropic.Beta.BetaTextBlockParam[])[0]!.text;
    expect(text).toContain("geste-1 :");
    expect(text).toContain("geste-3 :");
    expect(text).not.toContain("geste-2 :");
  });

  it("Opus seulement après accord explicite", async () => {
    const s = await studioWithClaude([{ content: [{ type: "text", text: "ok", citations: null } as Anthropic.Beta.BetaContentBlock], stop_reason: "end_turn" }]);
    await s.studio.handleRequest("sk-ant-api03-abcdefghijklmnopqrstuvwxyz");
    const pending = s.studio.handleRequest("refais le capot avec opus");
    await new Promise((r) => setTimeout(r, 0));
    expect(s.messages.at(-1)).toMatch(/Opus coûte deux fois plus cher/);
    await s.studio.handleRequest("vas-y");
    await pending;
    expect(s.sent[0]!.model).toBe("claude-opus-5-5");
  });

  it("refus de l'accord Opus : rien n'est envoyé", async () => {
    const s = await studioWithClaude([]);
    await s.studio.handleRequest("sk-ant-api03-abcdefghijklmnopqrstuvwxyz");
    const pending = s.studio.handleRequest("avec opus s'il te plaît");
    await new Promise((r) => setTimeout(r, 0));
    await s.studio.handleRequest("non");
    await pending;
    expect(s.sent).toHaveLength(0);
  });

  it("plafond relevé par la voix et dépenses exportées en CSV dans le dossier", async () => {
    const s = await studioWithClaude([]);
    await s.studio.handleRequest("monte le plafond journalier à 12 €");
    expect(s.store.state.budget.dailyCapEur).toBe(12);
    expect(s.studio.guard.getSettings().dailyCapEur).toBe(12);
    await s.studio.handleRequest("exporte les dépenses");
    expect(await s.files.read("depenses/depenses-2026-12.csv")).toBeDefined();
  });

  it("export STEP écrit dans le dossier du projet", async () => {
    const s = await studioWithClaude([]);
    await addStep(s.studio, 1, [curve(0), curve(600), { name: "loft", params: { sections: ["courbe-1", "courbe-2"] } }]);
    await s.studio.handleRequest("exporte en STEP");
    const step = new TextDecoder().decode(await s.files.read("exports/maquette-20261210-1500.step"));
    expect(step).toContain("B_SPLINE_SURFACE");
  });
});
