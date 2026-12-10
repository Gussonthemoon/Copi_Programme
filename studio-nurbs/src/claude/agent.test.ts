import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import type { BilledUsage } from "../budget/cost";
import { BudgetGuard } from "../budget/guard";
import { SpendLedger } from "../budget/ledger";
import { DEFAULT_BUDGET } from "../config/defaults";
import { ClaudeAgent, type AgentHost, type AgentTransport, type ToolRun } from "./agent";

type Reply = Partial<Anthropic.Beta.BetaMessage> & Pick<Anthropic.Beta.BetaMessage, "content" | "stop_reason">;

const usage = (input: number, output: number) => ({ input_tokens: input, output_tokens: output }) as Anthropic.Beta.BetaUsage;
const toolUse = (id: string, name: string, input: unknown): Anthropic.Beta.BetaContentBlock =>
  ({ type: "tool_use", id, name, input }) as Anthropic.Beta.BetaContentBlock;
const text = (t: string): Anthropic.Beta.BetaContentBlock => ({ type: "text", text: t, citations: null }) as Anthropic.Beta.BetaContentBlock;

function setup(replies: Reply[], opts: { countTokens?: number; approve?: boolean; ledger?: SpendLedger; caps?: Partial<typeof DEFAULT_BUDGET> } = {}) {
  const ledger = opts.ledger ?? new SpendLedger();
  const guard = new BudgetGuard(ledger, { ...DEFAULT_BUDGET, usdToEur: 1, ...opts.caps }, () => new Date("2026-12-10T12:00:00"));
  const sent: Anthropic.Beta.MessageCreateParamsNonStreaming[] = [];
  const spends: BilledUsage[][] = [];
  const tools: { name: string; input: unknown }[] = [];
  const questions: string[] = [];
  let clock = 0;
  const transport: AgentTransport = {
    countTokens: async () => opts.countTokens ?? 3_000,
    create: async (params) => {
      sent.push(structuredClone(params));
      const r = replies.shift();
      if (!r) throw new Error("plus de réponse prévue");
      return { model: "claude-sonnet-5-5", usage: usage(2_000, 300), ...r } as Anthropic.Beta.BetaMessage;
    },
  };
  const host: AgentHost = {
    guard,
    recordSpend: async (parts) => {
      spends.push(parts);
      for (const p of parts) ledger.record({ model: p.model, usage: p.usage, usdToEur: 1, at: new Date("2026-12-10T12:00:00") });
    },
    runTool: async (name, input): Promise<ToolRun> => {
      tools.push({ name, input });
      return name === "loft" ? { content: "Surface surface-1 construite.", isError: false, modifiedGeometry: true } : { content: "ok", isError: false, modifiedGeometry: false };
    },
    captureCurrent: async () => ({ label: "trois-quarts avant", base64: "AAAA" }),
    askApproval: async (q) => {
      questions.push(q);
      return opts.approve ?? false;
    },
  };
  const agent = new ClaudeAgent(transport, host, () => clock);
  return { agent, sent, spends, tools, questions, ledger, advance: (ms: number) => (clock += ms) };
}

const ask = (agent: ClaudeAgent, t = "fais le capot") => agent.request({ context: "[Contexte]", text: t, signal: new AbortController().signal });

describe("boucle d'outils de Claude", () => {
  it("exécute les outils, joint une capture après modification et rend la réponse finale", async () => {
    const s = setup([
      { content: [text("Je construis le capot."), toolUse("t1", "loft", { sections: ["courbe-1", "courbe-2"] })], stop_reason: "tool_use" },
      { content: [text("Tu voulais le capot → surface par sections, continuité G2 à vérifier.")], stop_reason: "end_turn" },
    ]);
    const out = await ask(s.agent);
    expect(out).toEqual({ kind: "fin", text: "Tu voulais le capot → surface par sections, continuité G2 à vérifier." });
    expect(s.tools).toEqual([{ name: "loft", input: { sections: ["courbe-1", "courbe-2"] } }]);
    expect(s.spends).toHaveLength(2);

    const second = s.sent[1]!;
    const results = second.messages.at(-1)!.content as Anthropic.Beta.BetaToolResultBlockParam[];
    expect(results[0]).toMatchObject({ type: "tool_result", tool_use_id: "t1" });
    const parts = results[0]!.content as { type: string }[];
    expect(parts.map((p) => p.type)).toEqual(["text", "text", "image"]);
  });

  it("modèle Sonnet par défaut, cache sur le prompt et les outils, repli serveur, effort moyen", async () => {
    const s = setup([{ content: [text("ok")], stop_reason: "end_turn" }]);
    await ask(s.agent);
    const p = s.sent[0]!;
    expect(p.model).toBe("claude-sonnet-5-5");
    expect((p.system as Anthropic.Beta.BetaTextBlockParam[])[0]!.cache_control).toEqual({ type: "ephemeral" });
    expect((p.tools!.at(-1) as Anthropic.Beta.BetaTool).cache_control).toEqual({ type: "ephemeral" });
    expect(p.tools!.slice(0, -1).every((t) => !(t as Anthropic.Beta.BetaTool).cache_control)).toBe(true);
    expect(p.fallbacks).toEqual([{ model: "claude-sonnet-5" }]);
    expect(p.output_config).toEqual({ effort: "medium" });
  });

  it("demande un accord au-delà du seuil et n'envoie rien en cas de refus", async () => {
    const s = setup([], { countTokens: 400_000, approve: false });
    const out = await ask(s.agent);
    expect(out.kind).toBe("annule");
    expect(s.questions[0]).toMatch(/seuil par requête/);
    expect(s.sent).toHaveLength(0);
  });

  it("part après accord explicite", async () => {
    const s = setup([{ content: [text("fait")], stop_reason: "end_turn" }], { countTokens: 400_000, approve: true });
    expect((await ask(s.agent)).kind).toBe("fin");
  });

  it("plafond atteint : aucun appel", async () => {
    const ledger = new SpendLedger();
    ledger.record({ model: "claude-sonnet-5-5", usage: { input_tokens: 3_000_000, output_tokens: 0 }, usdToEur: 1, at: new Date("2026-12-10T09:00:00") });
    const s = setup([], { ledger, caps: { dailyCapEur: 5 } });
    const out = await ask(s.agent);
    expect(out.kind).toBe("bloque");
    expect(s.sent).toHaveLength(0);
  });

  it("plafond franchi pendant l'intervention : arrêt avant l'appel suivant", async () => {
    // Chaque appel coûte 2000×2 + 300×10 = 0,007 € ; plafond à 0,01 €.
    const s = setup(
      [
        { content: [toolUse("t1", "loft", { sections: ["a", "b"] })], stop_reason: "tool_use" },
        { content: [toolUse("t2", "loft", { sections: ["a", "b"] })], stop_reason: "tool_use" },
        { content: [text("fin")], stop_reason: "end_turn" },
      ],
      { caps: { dailyCapEur: 0.01, perRequestApprovalEur: 1 }, countTokens: 100, approve: true },
    );
    s.advance(0);
    const out = await ask(s.agent);
    expect(out.kind).toBe("bloque");
    expect(s.sent).toHaveLength(2);
  });

  it("un refus de sécurité est signalé et la conversation repart de zéro", async () => {
    const s = setup([
      { content: [], stop_reason: "refusal" },
      { content: [text("ok")], stop_reason: "end_turn" },
    ]);
    expect((await ask(s.agent)).kind).toBe("refus");
    await ask(s.agent, "autre chose");
    expect(s.sent[1]!.messages).toHaveLength(1);
  });

  it("garde l'échange pour « vas-y », puis repart de zéro après une pause", async () => {
    const s = setup([
      { content: [text("Je vais refaire toute la face avant. Je lance ?")], stop_reason: "end_turn" },
      { content: [text("fait")], stop_reason: "end_turn" },
      { content: [text("fait")], stop_reason: "end_turn" },
    ]);
    await ask(s.agent, "refais la face avant");
    await ask(s.agent, "vas-y");
    expect(s.sent[1]!.messages).toHaveLength(3);
    s.advance(11 * 60_000);
    await ask(s.agent, "autre");
    expect(s.sent[2]!.messages).toHaveLength(1);
  });

  it("une erreur réseau est expliquée sans planter", async () => {
    const s = setup([]);
    const out = await ask(s.agent);
    expect(out).toEqual({ kind: "erreur", text: "Erreur : plus de réponse prévue" });
  });

  it("« stop » interrompt avant l'appel suivant", async () => {
    const s = setup([{ content: [toolUse("t1", "loft", { sections: ["a", "b"] })], stop_reason: "tool_use" }]);
    const ctrl = new AbortController();
    const origin = s.agent;
    const p = origin.request({ context: "", text: "x", signal: ctrl.signal });
    ctrl.abort();
    expect((await p).kind).toBe("annule");
  });
});
