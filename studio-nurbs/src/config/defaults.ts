/** Réglages par défaut d'un projet. Tous modifiables par l'utilisateur. */

export interface BudgetSettings {
  /** Plafond journalier en euros. */
  dailyCapEur: number;
  /** Plafond mensuel en euros. */
  monthlyCapEur: number;
  /** Au-delà de ce coût estimé, une requête attend l'accord de l'utilisateur. */
  perRequestApprovalEur: number;
  /** Seuil d'alerte (fraction du plafond). */
  alertRatio: number;
  /** Taux de conversion USD → EUR. */
  usdToEur: number;
}

/** Jours travaillés par mois (5 j/semaine × ~4,3 semaines). */
export const WORKING_DAYS_PER_MONTH = 22;
const DEFAULT_DAILY_CAP_EUR = 5;

export const DEFAULT_BUDGET: BudgetSettings = {
  dailyCapEur: DEFAULT_DAILY_CAP_EUR,
  // Cohérent avec le plafond journalier : 5 € × 22 j = 110 €.
  monthlyCapEur: DEFAULT_DAILY_CAP_EUR * WORKING_DAYS_PER_MONTH,
  perRequestApprovalEur: 0.5,
  alertRatio: 0.8,
  usdToEur: 0.92,
};

export interface Tolerances {
  /** Écart de position G0 (mm). */
  g0Mm: number;
  /** Écart angulaire G1 (degrés). */
  g1Deg: number;
  /** Écart relatif de courbure G2 (fraction). */
  g2Ratio: number;
  /** Écart relatif de variation de courbure G3 (fraction). */
  g3Ratio: number;
  /** Tolérance sur le jeu (± mm). */
  gapMm: number;
  /** Tolérance sur l'affleurement (± mm). */
  flushMm: number;
  /** Fraction de la tolérance au-delà de laquelle on passe en orange. */
  borderlineRatio: number;
}

export const DEFAULT_TOLERANCES: Tolerances = {
  g0Mm: 0.01,
  g1Deg: 0.1,
  g2Ratio: 0.05,
  g3Ratio: 0.1,
  gapMm: 0.5,
  flushMm: 0.5,
  borderlineRatio: 0.8,
};

/** Nombre d'étapes entre deux instantanés complets. */
export const SNAPSHOT_EVERY_STEPS = 20;

/**
 * Modèle de reconnaissance vocale (Whisper multilingue, exécuté dans le navigateur
 * sur WebGPU). Les poids sont téléchargés une fois puis mis en cache par le
 * navigateur ; l'audio ne quitte jamais l'ordinateur.
 */
export const SPEECH_MODEL = "onnx-community/whisper-small";
/** Délai pendant lequel « annule » prononcé juste après une demande l'empêche de partir (ms). */
export const VOICE_CANCEL_WINDOW_MS = 1500;
