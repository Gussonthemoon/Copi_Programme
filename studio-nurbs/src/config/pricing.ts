/**
 * Table des prix des modèles — SEUL endroit où les prix sont définis.
 * Prix en USD par million de tokens (tarifs API Anthropic, relevés 2026-11).
 * cacheWrite = écriture cache 5 min (1,25 × entrée) ; cacheRead = lecture cache.
 */
export interface ModelPrice {
  readonly label: string;
  readonly inputPerMTok: number;
  readonly outputPerMTok: number;
  readonly cacheWritePerMTok: number;
  readonly cacheReadPerMTok: number;
}

export const MODEL_PRICES = {
  "claude-sonnet-5-5": {
    label: "Sonnet 5.5",
    inputPerMTok: 2,
    outputPerMTok: 10,
    cacheWritePerMTok: 2.5,
    cacheReadPerMTok: 0.1,
  },
  "claude-opus-5-5": {
    label: "Opus 5.5",
    inputPerMTok: 4,
    outputPerMTok: 20,
    cacheWritePerMTok: 5,
    cacheReadPerMTok: 0.2,
  },
} as const satisfies Record<string, ModelPrice>;

export type ModelId = keyof typeof MODEL_PRICES;

/** Modèle par défaut partout. */
export const DEFAULT_MODEL: ModelId = "claude-sonnet-5-5";
/** Modèle premium : uniquement après accord explicite pour une requête donnée. */
export const PREMIUM_MODEL: ModelId = "claude-opus-5-5";

export function isModelId(value: string): value is ModelId {
  return Object.hasOwn(MODEL_PRICES, value);
}
