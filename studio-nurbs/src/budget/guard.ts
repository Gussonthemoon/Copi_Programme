import type { BudgetSettings } from "../config/defaults";
import { formatEur } from "./cost";
import { localDay, localMonth, type SpendLedger } from "./ledger";

export type CapLevel = "ok" | "alerte" | "bloque";

export interface ScopeStatus {
  spentEur: number;
  capEur: number;
  ratio: number;
  level: CapLevel;
}

export interface BudgetStatus {
  day: ScopeStatus;
  month: ScopeStatus;
  /** Niveau le plus sévère des deux. */
  level: CapLevel;
}

export type Authorization =
  | { kind: "autorise" }
  | { kind: "accord_requis"; estimateEur: number; raison: string }
  | { kind: "bloque"; raison: string };

/**
 * Contrôle budgétaire. Les appels à Claude sont bloqués à 100 % d'un plafond
 * jusqu'à ce que l'utilisateur relève lui-même ce plafond ; le modèle 3D reste
 * utilisable et enregistrable.
 */
export class BudgetGuard {
  constructor(
    private readonly ledger: SpendLedger,
    private settings: BudgetSettings,
    private readonly now: () => Date = () => new Date(),
  ) {}

  getSettings(): Readonly<BudgetSettings> {
    return this.settings;
  }

  status(): BudgetStatus {
    const d = this.now();
    const day = this.scope(this.ledger.spentOnDay(localDay(d)), this.settings.dailyCapEur);
    const month = this.scope(this.ledger.spentInMonth(localMonth(d)), this.settings.monthlyCapEur);
    return { day, month, level: worst(day.level, month.level) };
  }

  /** Décide si une requête d'un coût estimé donné peut partir. */
  authorize(estimateEur: number): Authorization {
    const s = this.status();
    if (s.day.level === "bloque") {
      return { kind: "bloque", raison: `Plafond journalier atteint (${formatEur(s.day.capEur)}).` };
    }
    if (s.month.level === "bloque") {
      return { kind: "bloque", raison: `Plafond mensuel atteint (${formatEur(s.month.capEur)}).` };
    }
    if (estimateEur > this.settings.perRequestApprovalEur) {
      return {
        kind: "accord_requis",
        estimateEur,
        raison: `Coût estimé ${formatEur(estimateEur)}, au-dessus du seuil par requête (${formatEur(this.settings.perRequestApprovalEur)}).`,
      };
    }
    if (s.day.spentEur + estimateEur > s.day.capEur || s.month.spentEur + estimateEur > s.month.capEur) {
      return {
        kind: "accord_requis",
        estimateEur,
        raison: `Cette requête (${formatEur(estimateEur)}) ferait dépasser un plafond.`,
      };
    }
    return { kind: "autorise" };
  }

  /** Relèvement explicite d'un plafond par l'utilisateur. Seul moyen de débloquer. */
  raiseCap(scope: "jour" | "mois", newCapEur: number): void {
    if (!Number.isFinite(newCapEur) || newCapEur <= 0) {
      throw new RangeError("Le plafond doit être un montant positif.");
    }
    this.settings =
      scope === "jour"
        ? { ...this.settings, dailyCapEur: newCapEur }
        : { ...this.settings, monthlyCapEur: newCapEur };
  }

  updateSettings(patch: Partial<BudgetSettings>): void {
    this.settings = { ...this.settings, ...patch };
  }

  private scope(spentEur: number, capEur: number): ScopeStatus {
    const ratio = capEur > 0 ? spentEur / capEur : Infinity;
    const level: CapLevel = ratio >= 1 ? "bloque" : ratio >= this.settings.alertRatio ? "alerte" : "ok";
    return { spentEur, capEur, ratio, level };
  }
}

function worst(a: CapLevel, b: CapLevel): CapLevel {
  const order: CapLevel[] = ["ok", "alerte", "bloque"];
  return order[Math.max(order.indexOf(a), order.indexOf(b))] ?? "bloque";
}
