import { MODEL_PRICES, type ModelId } from "../config/pricing";

/** Consommation de tokens d'un appel, telle que renvoyée par l'API (champ `usage`). */
export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
}

const PER_TOKEN = 1 / 1_000_000;

/** Coût d'un appel en USD, d'après la table de prix unique. */
export function costUsd(usage: TokenUsage, model: ModelId): number {
  const p = MODEL_PRICES[model];
  return (
    usage.input_tokens * p.inputPerMTok * PER_TOKEN +
    usage.output_tokens * p.outputPerMTok * PER_TOKEN +
    (usage.cache_creation_input_tokens ?? 0) * p.cacheWritePerMTok * PER_TOKEN +
    (usage.cache_read_input_tokens ?? 0) * p.cacheReadPerMTok * PER_TOKEN
  );
}

/**
 * Estimation avant envoi : les tokens d'entrée comptés (count_tokens), dont une part
 * supposée servie par le cache, et une hypothèse de tokens de sortie.
 */
export function estimateUsd(
  model: ModelId,
  inputTokens: number,
  expectedOutputTokens: number,
  cachedInputTokens = 0,
): number {
  const cached = Math.min(cachedInputTokens, inputTokens);
  return costUsd(
    {
      input_tokens: inputTokens - cached,
      output_tokens: expectedOutputTokens,
      cache_read_input_tokens: cached,
    },
    model,
  );
}

export function formatEur(eur: number): string {
  const digits = eur < 1 ? 3 : 2;
  return `${eur.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })} €`;
}
