import type { Command } from "../commands/command";

export type EntityKind = "courbe" | "surface" | "piece";

export interface EntityInfo {
  id: string;
  kind: EntityKind;
  name?: string;
  /** Degrés (U, et V pour une surface). */
  degree?: [number] | [number, number];
  /** Nombre de points de contrôle (U, et V pour une surface). */
  poles?: [number] | [number, number];
}

export type CommandOutcome =
  | { ok: true; created: EntityInfo[]; modified: string[]; removed: string[]; message: string }
  | { ok: false; error: string };

/** Maillage d'affichage d'une entité, tableaux transférables vers le thread UI. */
export interface EntityMesh {
  id: string;
  kind: EntityKind;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  /** Polylignes (courbes, arêtes) : suites de points xyz. */
  lines: Float32Array[];
}

/**
 * Le noyau géométrique tel que le voient les couches supérieures. Implémenté par
 * OCCT dans un Worker ; les tests peuvent l'utiliser directement sous Node.
 */
export interface Kernel {
  reset(): Promise<void>;
  /**
   * Exécute une commande. `ids` impose les identifiants des entités créées
   * (rejeu) ; sinon le noyau les attribue.
   */
  execute(command: Command, ids?: readonly string[]): Promise<CommandOutcome>;
  entities(): Promise<EntityInfo[]>;
  /** Maillage à la précision donnée (mm de flèche) pour l'affichage / niveau de détail. */
  tessellate(ids: readonly string[], deflectionMm: number): Promise<EntityMesh[]>;
  exportStep(ids?: readonly string[]): Promise<Uint8Array>;
  importStep(data: Uint8Array): Promise<EntityInfo[]>;
}
