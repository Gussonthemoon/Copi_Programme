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
  // Modèles de repli : utilisés par l'API seulement si le modèle demandé refuse
  // une requête (filtres de sécurité). Facturés à leur propre tarif.
  "claude-sonnet-5": {
    label: "Sonnet 5 (repli)",
    inputPerMTok: 2,
    outputPerMTok: 10,
    cacheWritePerMTok: 2.5,
    cacheReadPerMTok: 0.2,
  },
  "claude-opus-4-8": {
    label: "Opus 4.8 (repli)",
    inputPerMTok: 5,
    outputPerMTok: 25,
    cacheWritePerMTok: 6.25,
    cacheReadPerMTok: 0.5,
  },
} as const satisfies Record<string, ModelPrice>;

export type ModelId = keyof typeof MODEL_PRICES;

/** Modèle par défaut partout. */
export const DEFAULT_MODEL: ModelId = "claude-sonnet-5-5";
/** Modèle premium : uniquement après accord explicite pour une requête donnée. */
export const PREMIUM_MODEL: ModelId = "claude-opus-5-5";

/** Modèle de repli côté serveur pour chaque modèle principal. */
export const FALLBACK_MODEL: Partial<Record<ModelId, ModelId>> = {
  "claude-sonnet-5-5": "claude-sonnet-5",
  "claude-opus-5-5": "claude-opus-4-8",
};

/** Modèle facturé le plus cher : sert à chiffrer prudemment un modèle inconnu de la table. */
export const MOST_EXPENSIVE_MODEL: ModelId = "claude-opus-4-8";

export function isModelId(value: string): value is ModelId {
  return Object.hasOwn(MODEL_PRICES, value);
}
