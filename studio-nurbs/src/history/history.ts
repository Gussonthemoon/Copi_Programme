import type { CommandRecord } from "../commands/command";

/** Une étape = une demande de l'utilisateur et toute l'intervention de Claude. */
export interface Step {
  id: string;
  /** Horodatage ISO. */
  at: string;
  /** Les mots de l'utilisateur (voix ou clavier). */
  words: string;
  /** Ce que Claude a fait, en une phrase. */
  summary: string;
  commands: CommandRecord[];
  /** Nom du fichier de vignette dans le dossier projet. */
  thumbnail?: string;
  costEur: number;
}

/** Champs modifiables d'une étape après sa création (intervention en cours, vignette, coût). */
export type StepPatch = Partial<Pick<Step, "summary" | "thumbnail" | "costEur" | "commands">>;

export interface NamedVersion {
  name: string;
  /** Dernière étape active au moment du marquage (null = projet vide). */
  stepId: string | null;
  at: string;
}

export interface HistoryData {
  steps: Step[];
  cursor: number;
  versions: NamedVersion[];
  /** Étapes écartées après un retour en arrière suivi d'une nouvelle demande. Jamais effacées. */
  abandoned: Step[][];
}

/**
 * Historique navigable. Les étapes [0, cursor) sont actives ; celles au-delà
 * peuvent être rétablies tant qu'aucune nouvelle étape n'est ajoutée.
 */
export class History {
  private data: HistoryData;

  constructor(data?: HistoryData) {
    this.data = data ? structuredClone(data) : { steps: [], cursor: 0, versions: [], abandoned: [] };
  }

  get cursor(): number {
    return this.data.cursor;
  }

  get length(): number {
    return this.data.steps.length;
  }

  activeSteps(): readonly Step[] {
    return this.data.steps.slice(0, this.data.cursor);
  }

  allSteps(): readonly Step[] {
    return this.data.steps;
  }

  versions(): readonly NamedVersion[] {
    return this.data.versions;
  }

  /** La recette paramétrique active : toutes les commandes des étapes actives, dans l'ordre. */
  activeRecipe(): CommandRecord[] {
    return this.activeSteps().flatMap((s) => s.commands);
  }

  addStep(step: Step): void {
    const { steps, cursor } = this.data;
    if (cursor < steps.length) this.data.abandoned.push(steps.splice(cursor));
    steps.push(structuredClone(step));
    this.data.cursor = steps.length;
  }

  /** Met à jour une étape existante (vignette, résumé, coût). */
  patchStep(id: string, patch: StepPatch): void {
    const step = this.data.steps.find((s) => s.id === id);
    if (!step) throw new Error(`Étape inconnue : ${id}`);
    Object.assign(step, structuredClone(patch));
  }

  /** « annule » : retire toute la dernière intervention. Renvoie l'étape annulée. */
  undo(): Step | undefined {
    if (this.data.cursor === 0) return undefined;
    this.data.cursor -= 1;
    return this.data.steps[this.data.cursor];
  }

  redo(): Step | undefined {
    if (this.data.cursor >= this.data.steps.length) return undefined;
    this.data.cursor += 1;
    return this.data.steps[this.data.cursor - 1];
  }

  /** « reviens N étapes ». Renvoie le nombre d'étapes réellement reculées. */
  back(n: number): number {
    const k = Math.max(0, Math.min(Math.floor(n), this.data.cursor));
    this.data.cursor -= k;
    return k;
  }

  /** Place le curseur à une position absolue (0 = projet vide). */
  moveTo(cursor: number): void {
    if (!Number.isInteger(cursor) || cursor < 0 || cursor > this.data.steps.length) {
      throw new RangeError(`Position d'historique invalide : ${cursor}`);
    }
    this.data.cursor = cursor;
  }

  /** « reviens à hier 15 h » : état après la dernière étape antérieure ou égale à l'instant. */
  cursorAtTime(when: Date): number {
    const t = when.getTime();
    let c = 0;
    this.data.steps.forEach((s, i) => {
      if (Date.parse(s.at) <= t) c = i + 1;
    });
    return c;
  }

  /** Décrit une version nommée à la position courante (sans l'enregistrer). */
  versionHere(name: string, at: Date): NamedVersion {
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Nom de version vide.");
    const last = this.data.steps[this.data.cursor - 1];
    return { name: trimmed, stepId: last ? last.id : null, at: at.toISOString() };
  }

  /** Enregistre une version ; une version de même nom est remplacée. */
  addVersion(version: NamedVersion): void {
    this.data.versions = this.data.versions.filter((v) => v.name !== version.name);
    this.data.versions.push({ ...version });
  }

  findVersion(name: string): NamedVersion | undefined {
    const wanted = normalize(name);
    return this.data.versions.find((v) => normalize(v.name) === wanted);
  }

  /**
   * Position du curseur correspondant à une version. Indéfinie si l'étape de la
   * version a été écartée (elle reste dans `abandoned`, rien n'est perdu).
   */
  cursorOfVersion(version: NamedVersion): number | undefined {
    if (version.stepId === null) return 0;
    const i = this.data.steps.findIndex((s) => s.id === version.stepId);
    return i < 0 ? undefined : i + 1;
  }

  toJSON(): HistoryData {
    return structuredClone(this.data);
  }
}

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}
