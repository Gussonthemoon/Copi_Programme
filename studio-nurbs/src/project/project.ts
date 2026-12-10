import { DEFAULT_BUDGET, DEFAULT_TOLERANCES, type BudgetSettings, type Tolerances } from "../config/defaults";
import { SpendLedger, type SpendEntry } from "../budget/ledger";
import { History, type HistoryData } from "../history/history";
import type { ProjectEvent } from "./events";

export const PROJECT_FORMAT = 1;

export interface ProjectSnapshot {
  format: typeof PROJECT_FORMAT;
  /** Numéro du dernier événement inclus. */
  seq: number;
  history: HistoryData;
  spend: SpendEntry[];
  budget: BudgetSettings;
  tolerances: Tolerances;
  /** Glossaire personnel : mot de l'utilisateur → terme technique. */
  glossary: Record<string, string>;
}

/** État complet d'un projet, propriétaire unique de l'application des événements. */
export class ProjectState {
  readonly history: History;
  readonly ledger: SpendLedger;
  budget: BudgetSettings;
  tolerances: Tolerances;
  glossary: Record<string, string>;
  seq: number;

  constructor(snapshot?: ProjectSnapshot) {
    this.history = new History(snapshot?.history);
    this.ledger = new SpendLedger(snapshot?.spend ?? []);
    this.budget = { ...DEFAULT_BUDGET, ...snapshot?.budget };
    this.tolerances = { ...DEFAULT_TOLERANCES, ...snapshot?.tolerances };
    this.glossary = { ...snapshot?.glossary };
    this.seq = snapshot?.seq ?? 0;
  }

  apply(event: ProjectEvent): void {
    switch (event.type) {
      case "step_added":
        this.history.addStep(event.step);
        break;
      case "step_patched":
        this.history.patchStep(event.id, event.patch);
        break;
      case "cursor_moved":
        this.history.moveTo(event.cursor);
        break;
      case "version_named":
        this.history.addVersion(event.version);
        break;
      case "spend_recorded":
        this.ledger.add(event.entry);
        break;
      case "settings_changed":
        this.budget = { ...this.budget, ...event.budget };
        this.tolerances = { ...this.tolerances, ...event.tolerances };
        break;
      case "glossary_set":
        this.glossary[event.userWord.toLowerCase()] = event.term;
        break;
    }
  }

  snapshot(): ProjectSnapshot {
    return {
      format: PROJECT_FORMAT,
      seq: this.seq,
      history: this.history.toJSON(),
      spend: [...this.ledger.all()],
      budget: { ...this.budget },
      tolerances: { ...this.tolerances },
      glossary: { ...this.glossary },
    };
  }
}
