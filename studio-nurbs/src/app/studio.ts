import { BudgetGuard, type BudgetStatus } from "../budget/guard";
import { RecipeExecutor } from "../commands/executor";
import { parseLocalCommand, type LocalCommand } from "../input/localCommands";
import type { Kernel } from "../kernel/types";
import type { ProjectStore } from "../project/store";

/** Ce que l'interface doit afficher ; elle ne lit rien d'autre. */
export interface StudioView {
  showMessage(text: string): void;
  showBudget(status: BudgetStatus): void;
  showTimeline(steps: readonly { id: string; label: string; at: string }[], cursor: number): void;
  refreshGeometry(): Promise<void>;
  setView(view: Extract<LocalCommand, { kind: "vue" }>["view"]): void;
  setDisplay(mode: "reflets" | "zebra" | "peignes", on: boolean): void;
}

/**
 * Couche application : relie la ligne de texte / la voix, l'historique, le noyau
 * et la vue. Les demandes non locales iront à Claude (étape suivante).
 */
export class Studio {
  readonly guard: BudgetGuard;
  private readonly executor: RecipeExecutor;

  constructor(
    readonly store: ProjectStore,
    readonly kernel: Kernel,
    private readonly view: StudioView,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.executor = new RecipeExecutor(kernel);
    this.guard = new BudgetGuard(store.state.ledger, store.state.budget, now);
  }

  /** Reconstruit la géométrie depuis la recette active (ouverture, retour en arrière). */
  async rebuild(): Promise<void> {
    const report = await this.executor.rebuild(this.store.state.history.activeRecipe());
    await this.view.refreshGeometry();
    this.refreshPanels();
    if (report.failures.length > 0) {
      this.view.showMessage(
        `Attention : ${report.failures.length} opération(s) n'ont pas pu être rejouées (${report.failures[0]!.error}).`,
      );
    }
  }

  refreshPanels(): void {
    this.view.showBudget(this.guard.status());
    const h = this.store.state.history;
    this.view.showTimeline(
      h.allSteps().map((s) => ({ id: s.id, label: s.words, at: s.at })),
      h.cursor,
    );
  }

  /** Point d'entrée unique d'une demande (voix transcrite ou ligne clavier). */
  async handleRequest(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return;
    const local = parseLocalCommand(trimmed, this.now());
    if (local) {
      await this.runLocal(local);
      return;
    }
    this.view.showMessage("La liaison avec Claude arrive à la prochaine étape du prototype.");
  }

  async moveTo(cursor: number): Promise<void> {
    await this.store.commit({ type: "cursor_moved", cursor });
    await this.rebuild();
  }

  private async runLocal(cmd: LocalCommand): Promise<void> {
    const h = this.store.state.history;
    switch (cmd.kind) {
      case "annule": {
        const step = h.activeSteps().at(-1);
        if (!step) return this.view.showMessage("Rien à annuler.");
        await this.moveTo(h.cursor - 1);
        return this.view.showMessage(`Annulé : « ${step.words} ».`);
      }
      case "retablis":
        if (h.cursor >= h.length) return this.view.showMessage("Rien à rétablir.");
        await this.moveTo(h.cursor + 1);
        return this.view.showMessage("Rétabli.");
      case "reviens": {
        const target = Math.max(0, h.cursor - cmd.steps);
        const n = h.cursor - target;
        await this.moveTo(target);
        return this.view.showMessage(`Retour de ${n} étape${n > 1 ? "s" : ""}.`);
      }
      case "reviens_a": {
        await this.moveTo(h.cursorAtTime(cmd.when));
        return this.view.showMessage(`Retour à l'état du ${cmd.when.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}.`);
      }
      case "garde_version": {
        await this.store.commit({ type: "version_named", version: h.versionHere(cmd.name, this.now()) });
        return this.view.showMessage(`Version « ${cmd.name} » gardée.`);
      }
      case "reviens_version": {
        const v = h.findVersion(cmd.name);
        const cursor = v && h.cursorOfVersion(v);
        if (cursor === undefined) return this.view.showMessage(`Version « ${cmd.name} » introuvable.`);
        await this.moveTo(cursor);
        return this.view.showMessage(`Retour à la version « ${v!.name} ».`);
      }
      case "stop":
        return this.view.showMessage("Arrêté.");
      case "affichage":
        return this.view.setDisplay(cmd.mode, cmd.on);
      case "vue":
        return this.view.setView(cmd.view);
    }
  }
}
