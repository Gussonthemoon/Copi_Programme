import Anthropic from "@anthropic-ai/sdk";
import type { AgentTransport } from "./agent";

const KEY = "studio-nurbs.cle-api";

/** Clé API conservée uniquement dans ce navigateur, sur cet ordinateur (jamais dans le dossier projet). */
export function storedApiKey(): string | undefined {
  return localStorage.getItem(KEY) ?? undefined;
}

export function storeApiKey(key: string): void {
  localStorage.setItem(KEY, key.trim());
}

export function looksLikeApiKey(text: string): boolean {
  return /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(text.trim());
}

/** Appels directs du navigateur vers l'API Anthropic (en-tête d'accès navigateur ajouté par le SDK). */
export function createTransport(apiKey: string): AgentTransport {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  return {
    create: (params, signal) => client.beta.messages.create(params, { signal }),
    countTokens: async (params) => (await client.beta.messages.countTokens(params)).input_tokens,
  };
}
