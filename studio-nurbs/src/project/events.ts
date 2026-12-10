import type { BudgetSettings, Tolerances } from "../config/defaults";
import type { SpendEntry } from "../budget/ledger";
import type { NamedVersion, Step } from "../history/history";

/** Toute modification de l'état du projet passe par un de ces événements. */
export type ProjectEvent =
  | { type: "step_added"; step: Step }
  | { type: "step_patched"; id: string; patch: Partial<Pick<Step, "summary" | "thumbnail" | "costEur">> }
  | { type: "cursor_moved"; cursor: number }
  | { type: "version_named"; version: NamedVersion }
  | { type: "spend_recorded"; entry: SpendEntry }
  | { type: "settings_changed"; budget?: Partial<BudgetSettings>; tolerances?: Partial<Tolerances> }
  | { type: "glossary_set"; userWord: string; term: string };

/** Événement tel qu'écrit dans le journal. */
export interface JournalLine {
  seq: number;
  at: string;
  event: ProjectEvent;
}
