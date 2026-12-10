import { commandSpec, isCommandName, type CommandName, type CommandParams } from "./catalog";
import { validate, type Result } from "./schema";

/** Une commande prête à exécuter : nom et paramètres validés. */
export type Command = { [N in CommandName]: { name: N; params: CommandParams[N] } }[CommandName];

/**
 * Une commande telle qu'elle a été exécutée et enregistrée dans la recette.
 * `outputIds` fige les identifiants créés pour que le rejeu les reproduise.
 */
export type CommandRecord = Command & { outputIds: string[] };

/** Seul point d'entrée pour transformer une entrée inconnue en commande. */
export function parseCommand(name: string, params: unknown): Result<Command> {
  if (!isCommandName(name)) return { ok: false, errors: [`Commande inconnue : ${name}`] };
  const checked = validate<CommandParams[typeof name]>(commandSpec(name).schema, params);
  if (!checked.ok) return checked;
  return { ok: true, value: { name, params: checked.value } as Command };
}
