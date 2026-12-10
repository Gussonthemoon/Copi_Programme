import Anthropic from "@anthropic-ai/sdk";
import { billedUsages, estimateUsd, formatEur, type BilledUsage } from "../budget/cost";
import type { BudgetGuard } from "../budget/guard";
import { DEFAULT_MODEL, FALLBACK_MODEL, type ModelId } from "../config/pricing";
import { SYSTEM_PROMPT } from "./systemPrompt";
import { toolDefinitions } from "./tools";

type Msg = Anthropic.Beta.BetaMessageParam;
type Params = Anthropic.Beta.MessageCreateParamsNonStreaming;
type CountParams = Anthropic.Beta.MessageCountTokensParams;
type Block = Anthropic.Beta.BetaContentBlockParam;
type ToolResultContent = Exclude<Anthropic.Beta.BetaToolResultBlockParam["content"], string | undefined>;

/** Accès réseau à l'API (remplacé par un faux dans les tests). */
export interface AgentTransport {
  create(params: Params, signal: AbortSignal): Promise<Anthropic.Beta.BetaMessage>;
  countTokens(params: CountParams): Promise<number>;
}

export interface Capture {
  label: string;
  /** JPEG encodé en base64. */
  base64: string;
}

export interface ToolRun {
  content: string;
  isError: boolean;
  /** La géométrie a changé : une capture sera jointe pour que Claude vérifie. */
  modifiedGeometry: boolean;
  images?: Capture[];
}

/** Ce que l'application fournit à l'agent. */
export interface AgentHost {
  guard: BudgetGuard;
  recordSpend(parts: BilledUsage[]): Promise<void>;
  runTool(name: string, input: unknown): Promise<ToolRun>;
  captureCurrent(): Promise<Capture>;
  askApproval(question: string): Promise<boolean>;
}

export type AgentOutcome =
  | { kind: "fin"; text: string }
  | { kind: "bloque" | "refus" | "annule" | "limite" | "erreur"; text: string };

/** Hypothèses de l'estimation avant envoi. */
const EXPECTED_ITERATIONS = 4;
const EXPECTED_OUTPUT_TOKENS = 1500;
const EXPECTED_TOOL_RESULT_TOKENS = 1200;
const MAX_ITERATIONS = 12;
/** Au-delà, la conversation repart de zéro (le contexte du projet est renvoyé à chaque demande). */
const CONVERSATION_IDLE_MS = 10 * 60_000;
const CONVERSATION_MAX_TURNS = 4;

const SYSTEM: Anthropic.Beta.BetaTextBlockParam[] = [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }];

/**
 * Boucle d'outils : envoie la demande, exécute les outils demandés par Claude,
 * renvoie les résultats (avec une capture après chaque modification) jusqu'à
 * la réponse finale. Chaque appel est compté et soumis aux plafonds.
 */
export class ClaudeAgent {
  private conversation: Msg[] = [];
  private conversationModel: ModelId | undefined;
  private lastAt = 0;
  private turns = 0;
  private readonly tools = toolDefinitions();

  constructor(
    private readonly transport: AgentTransport,
    private readonly host: AgentHost,
    private readonly now: () => number = () => Date.now(),
  ) {}

  /** Oublie l'échange en cours (après une annulation locale, un retour en arrière…). */
  resetConversation(): void {
    this.conversation = [];
    this.turns = 0;
  }

  async request(input: { context: string; text: string; model?: ModelId; signal: AbortSignal }): Promise<AgentOutcome> {
    const model = input.model ?? DEFAULT_MODEL;
    const stale = this.now() - this.lastAt > CONVERSATION_IDLE_MS || this.turns >= CONVERSATION_MAX_TURNS || this.conversationModel !== model;
    if (stale) this.resetConversation();

    const opening = await this.host.captureCurrent();
    const messages: Msg[] = [
      ...this.conversation,
      {
        role: "user",
        content: [
          { type: "text", text: input.context },
          { type: "text", text: `Vue actuelle (${opening.label}) :` },
          image(opening),
          { type: "text", text: `Demande : « ${input.text} »` },
        ],
      },
    ];

    try {
      const decision = await this.authorize(model, messages);
      if (decision) return decision;

      for (let i = 0; i < MAX_ITERATIONS; i++) {
        if (input.signal.aborted) return this.abandon({ kind: "annule", text: "Arrêté. Ce qui a déjà été fait est conservé." });
        if (i > 0 && this.host.guard.status().level === "bloque") {
          return this.abandon({ kind: "bloque", text: "Plafond atteint pendant l'intervention : Claude s'arrête, ce qui a été fait est conservé." });
        }
        const response = await this.transport.create(this.params(model, messages), input.signal);
        await this.host.recordSpend(billedUsages(response));
        messages.push({ role: "assistant", content: response.content as Block[] });

        switch (response.stop_reason) {
          case "tool_use":
            messages.push({ role: "user", content: await this.runTools(response.content, input.signal) });
            continue;
          case "pause_turn":
            continue;
          case "refusal":
            return this.abandon({ kind: "refus", text: "Claude a décliné cette demande (filtre de sécurité). Reformulez-la autrement." });
          case "max_tokens":
            return this.abandon({ kind: "limite", text: "Réponse trop longue, interrompue. Découpez la demande." });
          default: {
            const text = response.content
              .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
              .map((b) => b.text)
              .join("\n")
              .trim();
            this.conversation = messages;
            this.conversationModel = model;
            this.lastAt = this.now();
            this.turns += 1;
            return { kind: "fin", text: text || "C'est fait." };
          }
        }
      }
      return this.abandon({ kind: "limite", text: "Trop d'étapes pour une seule demande : je m'arrête ici, ce qui est fait est conservé." });
    } catch (e) {
      if (input.signal.aborted) return this.abandon({ kind: "annule", text: "Arrêté. Ce qui a déjà été fait est conservé." });
      return this.abandon({ kind: "erreur", text: describeApiError(e) });
    }
  }

  /** Estimation du coût et contrôle budgétaire avant le premier envoi. */
  private async authorize(model: ModelId, messages: Msg[]): Promise<AgentOutcome | undefined> {
    const inputTokens = await this.transport.countTokens({ model, system: SYSTEM, tools: this.tools, messages });
    const rate = this.host.guard.getSettings().usdToEur;
    const first = estimateUsd(model, inputTokens, EXPECTED_OUTPUT_TOKENS);
    const later = estimateUsd(model, inputTokens + EXPECTED_OUTPUT_TOKENS + EXPECTED_TOOL_RESULT_TOKENS, EXPECTED_OUTPUT_TOKENS, inputTokens);
    const estimateEur = (first + (EXPECTED_ITERATIONS - 1) * later) * rate;
    const auth = this.host.guard.authorize(estimateEur);
    if (auth.kind === "bloque") return { kind: "bloque", text: `${auth.raison} Le modèle reste utilisable et enregistré ; relevez le plafond pour rappeler Claude.` };
    if (auth.kind === "accord_requis") {
      const ok = await this.host.askApproval(`${auth.raison} (estimation ${formatEur(estimateEur)}). On y va ? Dites « vas-y » ou « non ».`);
      if (!ok) return { kind: "annule", text: "Demande abandonnée, rien n'a été dépensé." };
    }
    return undefined;
  }

  private params(model: ModelId, messages: Msg[]): Params {
    const fallback = FALLBACK_MODEL[model];
    return {
      model,
      max_tokens: 16_000,
      system: SYSTEM,
      tools: this.tools,
      messages,
      // Met en cache la conversation au fil de la boucle (en plus du prompt système et des outils).
      cache_control: { type: "ephemeral" },
      output_config: { effort: "medium" },
      ...(fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: [{ model: fallback }] } : {}),
    };
  }

  private async runTools(content: Anthropic.Beta.BetaContentBlock[], signal: AbortSignal): Promise<Block[]> {
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    let modified = false;
    // Exécution dans l'ordre : les opérations géométriques dépendent les unes des autres.
    for (const block of content) {
      if (block.type !== "tool_use") continue;
      if (signal.aborted) {
        results.push({ type: "tool_result", tool_use_id: block.id, content: "Interrompu par l'utilisateur.", is_error: true });
        continue;
      }
      let run: ToolRun;
      try {
        run = await this.host.runTool(block.name, block.input);
      } catch (e) {
        run = { content: `Erreur : ${e instanceof Error ? e.message : String(e)}`, isError: true, modifiedGeometry: false };
      }
      modified ||= run.modifiedGeometry;
      const parts: ToolResultContent = [{ type: "text", text: run.content }];
      for (const img of run.images ?? []) parts.push({ type: "text", text: img.label }, image(img));
      results.push({ type: "tool_result", tool_use_id: block.id, content: parts, ...(run.isError ? { is_error: true } : {}) });
    }
    if (modified && results.length > 0) {
      const shot = await this.host.captureCurrent();
      const last = results.at(-1)!;
      (last.content as ToolResultContent).push({ type: "text", text: `Capture après modification (${shot.label}) :` }, image(shot));
    }
    return results;
  }

  /** Une intervention inachevée ne peut pas être poursuivie : on repart de zéro. */
  private abandon(outcome: AgentOutcome): AgentOutcome {
    this.resetConversation();
    return outcome;
  }
}

function image(c: Capture): Anthropic.Beta.BetaImageBlockParam {
  return { type: "image", source: { type: "base64", media_type: "image/jpeg", data: c.base64 } };
}

export function describeApiError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return "Clé API refusée. Collez une clé valide dans la ligne de texte.";
  if (e instanceof Anthropic.PermissionDeniedError) return "Cette clé API n'a pas accès à ce modèle.";
  if (e instanceof Anthropic.RateLimitError) return "Trop de demandes en peu de temps. Réessayez dans un instant.";
  if (e instanceof Anthropic.APIConnectionError) return "Pas de connexion à Claude. La maquette reste utilisable et enregistrée.";
  if (e instanceof Anthropic.APIError) return `Erreur de l'API Claude (${e.status ?? "?"}) : ${e.message}`;
  return `Erreur : ${e instanceof Error ? e.message : String(e)}`;
}
