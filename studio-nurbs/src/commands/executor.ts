import type { Kernel, CommandOutcome } from "../kernel/types";
import type { Command, CommandRecord } from "./command";

export interface ReplayReport {
  executed: number;
  /** Commandes de la recette qui ont échoué au rejeu (index et raison). */
  failures: { index: number; name: string; error: string }[];
}

/**
 * Applique les commandes au noyau et produit les enregistrements de recette.
 * La recette (historique) reste la référence : le noyau est reconstruit à partir
 * d'elle après tout retour en arrière.
 */
export class RecipeExecutor {
  constructor(private readonly kernel: Kernel) {}

  async run(command: Command): Promise<{ outcome: CommandOutcome; record?: CommandRecord }> {
    const outcome = await this.kernel.execute(command);
    if (!outcome.ok) return { outcome };
    return { outcome, record: { ...command, outputIds: outcome.created.map((c) => c.id) } as CommandRecord };
  }

  async rebuild(recipe: readonly CommandRecord[]): Promise<ReplayReport> {
    await this.kernel.reset();
    const report: ReplayReport = { executed: 0, failures: [] };
    for (const [index, record] of recipe.entries()) {
      const { outputIds, ...command } = record;
      const outcome = await this.kernel.execute(command as Command, outputIds);
      report.executed += 1;
      if (!outcome.ok) report.failures.push({ index, name: record.name, error: outcome.error });
    }
    return report;
  }
}
