import type Anthropic from "@anthropic-ai/sdk";
import { COMMANDS } from "../commands/catalog";
import { list, obj, str } from "../commands/schema";
import type { ViewName } from "../input/localCommands";

export const VIEW_NAMES: readonly ViewName[] = ["profil", "face", "dessus", "arriere", "trois-quarts avant", "trois-quarts arriere"];

/** Outils propres au dialogue (ne modifient pas la géométrie). */
export const SESSION_TOOLS = {
  capture_views: {
    description:
      "Demande des captures basse résolution de la maquette sous d'autres angles, pour vérifier ton travail (reflets, tension des lignes).",
    schema: obj({ views: list("Vues voulues", str("vue", VIEW_NAMES), 1, 3) }, ["views"]),
  },
  remember_term: {
    description: "Enregistre dans le glossaire personnel le mot de l'utilisateur et le terme technique correspondant.",
    schema: obj({ user_word: str("Mot ou expression de l'utilisateur"), term: str("Terme technique") }, ["user_word", "term"]),
  },
} as const;

export type SessionToolName = keyof typeof SESSION_TOOLS;

/**
 * Définitions d'outils envoyées à Claude. Ordre stable, et marqueur de cache sur
 * le dernier : outils + prompt système forment un préfixe mis en cache.
 */
export function toolDefinitions(): Anthropic.Beta.BetaTool[] {
  const tools: Anthropic.Beta.BetaTool[] = [
    ...COMMANDS.map((c) => ({ name: c.name, description: c.description, input_schema: c.schema as Anthropic.Beta.BetaTool.InputSchema })),
    ...Object.entries(SESSION_TOOLS).map(([name, t]) => ({
      name,
      description: t.description,
      input_schema: t.schema as Anthropic.Beta.BetaTool.InputSchema,
    })),
  ];
  tools[tools.length - 1] = { ...tools.at(-1)!, cache_control: { type: "ephemeral" } };
  return tools;
}
