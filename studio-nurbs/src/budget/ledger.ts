import type { ModelId } from "../config/pricing";
import { costUsd, type TokenUsage } from "./cost";

/** Une ligne du journal des dépenses : un appel API. */
export interface SpendEntry {
  /** Horodatage ISO 8601. */
  at: string;
  /** Jour local AAAA-MM-JJ (clé de cumul journalier). */
  day: string;
  /** Mois local AAAA-MM (clé de cumul mensuel). */
  month: string;
  model: ModelId;
  usage: TokenUsage;
  costUsd: number;
  /** Coût converti au taux en vigueur au moment de l'appel. */
  costEur: number;
  usdToEur: number;
  /** Étape d'historique à laquelle l'appel appartient. */
  stepId?: string;
}

export function localDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function localMonth(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export interface SpendInput {
  model: ModelId;
  usage: TokenUsage;
  usdToEur: number;
  at: Date;
  stepId?: string;
}

/** Calcule l'entrée de journal d'un appel (coût figé au taux du moment). */
export function makeSpendEntry(input: SpendInput): SpendEntry {
  const usd = costUsd(input.usage, input.model);
  return {
    at: input.at.toISOString(),
    day: localDay(input.at),
    month: localMonth(input.at),
    model: input.model,
    usage: { ...input.usage },
    costUsd: usd,
    costEur: usd * input.usdToEur,
    usdToEur: input.usdToEur,
    ...(input.stepId === undefined ? {} : { stepId: input.stepId }),
  };
}

/** Journal append-only des dépenses API. */
export class SpendLedger {
  private readonly entries: SpendEntry[];

  constructor(entries: readonly SpendEntry[] = []) {
    this.entries = [...entries];
  }

  /** Crée et ajoute une entrée (raccourci de `add(makeSpendEntry(...))`). */
  record(input: SpendInput): SpendEntry {
    const entry = makeSpendEntry(input);
    this.add(entry);
    return entry;
  }

  add(entry: SpendEntry): void {
    this.entries.push(structuredClone(entry));
  }

  all(): readonly SpendEntry[] {
    return this.entries;
  }

  spentOnDay(day: string): number {
    return sum(this.entries.filter((e) => e.day === day));
  }

  spentInMonth(month: string): number {
    return sum(this.entries.filter((e) => e.month === month));
  }

  spentOnStep(stepId: string): number {
    return sum(this.entries.filter((e) => e.stepId === stepId));
  }

  /** Export CSV du mois (séparateur « ; » et virgule décimale, pour Excel FR). */
  monthCsv(month: string): string {
    const header = [
      "date",
      "modele",
      "tokens_entree",
      "tokens_sortie",
      "tokens_cache_ecriture",
      "tokens_cache_lecture",
      "cout_usd",
      "taux_usd_eur",
      "cout_eur",
      "etape",
    ].join(";");
    const rows = this.entries
      .filter((e) => e.month === month)
      .map((e) =>
        [
          e.at,
          e.model,
          e.usage.input_tokens,
          e.usage.output_tokens,
          e.usage.cache_creation_input_tokens ?? 0,
          e.usage.cache_read_input_tokens ?? 0,
          decimal(e.costUsd),
          decimal(e.usdToEur),
          decimal(e.costEur),
          e.stepId ?? "",
        ].join(";"),
      );
    const total = `TOTAL;;;;;;;;${decimal(this.spentInMonth(month))};`;
    return [header, ...rows, total].join("\r\n") + "\r\n";
  }
}

function sum(entries: readonly SpendEntry[]): number {
  return entries.reduce((acc, e) => acc + e.costEur, 0);
}

function decimal(n: number): string {
  return n.toFixed(6).replace(".", ",");
}
