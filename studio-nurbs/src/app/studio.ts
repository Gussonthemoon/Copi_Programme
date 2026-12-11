import { formatEur } from "../budget/cost";
import { BudgetGuard, type BudgetStatus } from "../budget/guard";
import { localMonth, makeSpendEntry } from "../budget/ledger";
import { ClaudeAgent, type AgentHost, type AgentTransport, type Capture, type ToolRun } from "../claude/agent";
import { buildContext } from "../claude/context";
import { SESSION_TOOLS, type SessionToolName } from "../claude/tools";
import { parseCommand, type CommandRecord } from "../commands/command";
import { RecipeExecutor } from "../commands/executor";
import { validate } from "../commands/schema";
import { PREMIUM_MODEL, type ModelId } from "../config/pricing";
import { annotate, resolveDeixis, type StrokeRecord, type TimedWord } from "../input/bundle";
import { normalizeSpeech, parseLocalCommand, type LocalCommand, type ViewName } from "../input/localCommands";
import type { Kernel } from "../kernel/types";
import type { ProjectStore } from "../project/store";
import { writeText } from "../storage/fileStore";

/** Ce que l'interface doit afficher ou fournir ; le studio ne touche pas au DOM. */
export interface StudioView {
  showMessage(text: string): void;
  showBudget(status: BudgetStatus): void;
  showTimeline(steps: readonly { id: string; label: string; at: string }[], cursor: number): void;
  refreshGeometry(): Promise<void>;
  setView(view: ViewName): void;
  setDisplay(mode: "reflets" | "zebra" | "peignes", on: boolean): void;
  /** Capture JPEG basse résolution ; `view` absente = vue courante. */
  capture(width: number, view?: ViewName): Promise<Capture>;
  clearInk(): void;
  removeLastInk(): void;
  /** Réaffiche le dernier trait effacé. */
  restoreLastInk(): void;
  /** Bascule le plein écran. */
  toggleFullscreen(): void;
  /** Réaffiche le trait d'origine à la place de la forme nettoyée. */
  showRawInk(strokeId: string): void;
  speak(text: string): void;
}

export interface StudioOptions {
  store: ProjectStore;
  kernel: Kernel;
  view: StudioView;
  /** Crée l'accès à l'API pour une clé donnée. */
  transportFor?: (apiKey: string) => AgentTransport;
  apiKey?: { get(): string | undefined; set(key: string): void };
  now?: () => Date;
}

const YES = new Set(["vas y", "oui", "ok", "d accord", "go", "valide", "on y va", "allez", "c est bon"]);
const NO = new Set(["non", "laisse tomber", "abandonne", "pas maintenant"]);
const CAPTURE_WIDTH = 512;
const THUMBNAIL_WIDTH = 160;

/**
 * Couche application : relie stylet, voix, ligne de texte, historique, noyau,
 * vue et Claude. Seul propriétaire de l'étape en cours.
 */
export class Studio {
  readonly guard: BudgetGuard;
  private readonly executor: RecipeExecutor;
  readonly store: ProjectStore;
  readonly kernel: Kernel;
  private readonly view: StudioView;
  private readonly now: () => Date;
  private agent: ClaudeAgent | undefined;
  private strokes: StrokeRecord[] = [];
  /** Traits effacés (Ctrl+Z, gomme), rétablissables (Ctrl+Alt+Z) tant qu'aucun nouveau trait n'est tracé. */
  private erased: StrokeRecord[] = [];
  /** Gestes de la demande en cours (pour résoudre fit_curve_to_stroke). */
  private currentStrokes: StrokeRecord[] = [];
  private approval: ((ok: boolean) => void) | undefined;
  private running: AbortController | undefined;
  private step: { id: string; words: string; records: CommandRecord[]; committed: boolean } | undefined;
  private speaking = false;

  constructor(private readonly opts: StudioOptions) {
    this.store = opts.store;
    this.kernel = opts.kernel;
    this.view = opts.view;
    this.now = opts.now ?? (() => new Date());
    this.executor = new RecipeExecutor(this.kernel);
    this.guard = new BudgetGuard(this.store.state.ledger, this.store.state.budget, this.now);
  }

  get busy(): boolean {
    return this.running !== undefined;
  }

  // ------------------------------------------------------------------ entrées

  addStroke(stroke: StrokeRecord): void {
    this.strokes.push(stroke);
    this.erased = [];
  }

  /** Ctrl+Alt+Z : rétablit le dernier trait effacé. */
  restoreStroke(): void {
    const s = this.erased.pop();
    if (!s) return this.view.showMessage("Aucun trait à rétablir.");
    this.strokes.push(s);
    this.view.restoreLastInk();
    this.view.showMessage("Trait rétabli.");
  }

  /**
   * « Garde mon trait » : rend au dernier trait nettoyé (pas encore envoyé)
   * sa forme d'origine. Faux s'il n'y a rien à rendre.
   */
  keepRawStroke(): boolean {
    const s = [...this.strokes].reverse().find((k) => k.raw);
    if (!s?.raw) return false;
    s.samples = s.raw;
    delete s.raw;
    delete s.shape;
    this.view.showRawInk(s.id);
    this.view.showMessage("Trait d'origine conservé.");
    return true;
  }

  /** Gomme : efface le dernier trait pas encore envoyé. */
  eraseLastStroke(): void {
    const s = this.strokes.pop();
    if (!s) return this.view.showMessage("Aucun trait à effacer.");
    this.erased.push(s);
    this.view.removeLastInk();
    this.view.showMessage("Dernier trait effacé.");
  }

  /** Point d'entrée unique d'une demande : voix transcrite (avec mots horodatés) ou ligne clavier. */
  async handleRequest(text: string, words?: readonly TimedWord[]): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return;
    const norm = normalizeSpeech(trimmed);

    if (this.approval) {
      const answer = this.approval;
      this.approval = undefined;
      if (YES.has(norm)) return answer(true);
      answer(false);
      if (NO.has(norm)) return;
    }

    if (this.opts.apiKey && /^sk-ant-/.test(trimmed)) {
      this.opts.apiKey.set(trimmed);
      this.agent = undefined;
      return this.view.showMessage("Clé API enregistrée dans ce navigateur, sur cet ordinateur uniquement.");
    }

    const local = parseLocalCommand(trimmed, this.now());
    if (local) return this.runLocal(local);

    if (this.busy) return this.view.showMessage("Claude travaille encore. Dites « stop » pour l'interrompre.");
    await this.askClaude(trimmed, words);
  }

  /** Bouton latéral 2 du stylet : annuler la dernière intervention de Claude. */
  undoLast(): Promise<void> {
    return this.runLocal({ kind: "annule" });
  }

  // ------------------------------------------------------------------ historique

  async rebuild(): Promise<void> {
    const report = await this.executor.rebuild(this.store.state.history.activeRecipe());
    await this.view.refreshGeometry();
    this.refreshPanels();
    if (report.failures.length > 0) {
      this.view.showMessage(`Attention : ${report.failures.length} opération(s) n'ont pas pu être rejouées (${report.failures[0]!.error}).`);
    }
  }

  refreshPanels(): void {
    this.view.showBudget(this.guard.status());
    const h = this.store.state.history;
    this.view.showTimeline(h.allSteps().map((s) => ({ id: s.id, label: s.words, at: s.at })), h.cursor);
  }

  async moveTo(cursor: number): Promise<void> {
    await this.store.commit({ type: "cursor_moved", cursor });
    this.agent?.resetConversation();
    await this.rebuild();
  }

  // ------------------------------------------------------------------ Claude

  private async askClaude(text: string, words?: readonly TimedWord[]): Promise<void> {
    const agent = this.ensureAgent();
    if (!agent) return this.view.showMessage("Pour parler à Claude, collez votre clé API Anthropic dans la ligne de texte (elle reste sur cet ordinateur).");

    let model: ModelId | undefined;
    if (/\bopus\b/i.test(text)) {
      const ok = await this.ask("Opus coûte deux fois plus cher que Sonnet. Utiliser Opus pour cette demande ? (« vas-y » / « non »)");
      if (!ok) return this.view.showMessage("Demande abandonnée.");
      model = PREMIUM_MODEL;
    }

    const strokes = this.strokes;
    this.strokes = [];
    this.erased = [];
    const request = words && words.length > 0 ? annotate(words, resolveDeixis(words, strokes)) : text;
    const h = this.store.state.history;
    const context = buildContext({
      entities: await this.kernel.entities(),
      recentSteps: h.activeSteps().slice(-5),
      tolerances: this.store.state.tolerances,
      glossary: this.store.state.glossary,
      strokes,
    });

    this.currentStrokes = strokes;
    this.step = { id: `e${this.now().getTime().toString(36)}`, words: text, records: [], committed: false };
    this.running = new AbortController();
    this.view.showMessage("Claude réfléchit…");
    try {
      const outcome = await agent.request({ context, text: request, signal: this.running.signal, ...(model ? { model } : {}) });
      await this.finishStep(outcome.text);
      this.view.clearInk();
      this.view.showMessage(outcome.text);
      if (this.speaking) this.view.speak(outcome.text);
    } finally {
      this.running = undefined;
      this.step = undefined;
      this.currentStrokes = [];
      this.refreshPanels();
    }
  }

  private ensureAgent(): ClaudeAgent | undefined {
    if (this.agent) return this.agent;
    const key = this.opts.apiKey?.get();
    if (!key || !this.opts.transportFor) return undefined;
    this.agent = new ClaudeAgent(this.opts.transportFor(key), this.host(), () => this.now().getTime());
    return this.agent;
  }

  private host(): AgentHost {
    return {
      guard: this.guard,
      recordSpend: async (parts) => {
        for (const p of parts) {
          const entry = makeSpendEntry({ ...p, usdToEur: this.guard.getSettings().usdToEur, at: this.now(), ...(this.step ? { stepId: this.step.id } : {}) });
          await this.store.commit({ type: "spend_recorded", entry });
          if (p.unknownModel) this.view.showMessage(`Modèle « ${p.unknownModel} » absent de la table de prix : coût compté au tarif le plus élevé.`);
        }
        this.view.showBudget(this.guard.status());
      },
      runTool: (name, input) => this.runTool(name, input),
      captureCurrent: () => this.view.capture(CAPTURE_WIDTH),
      askApproval: (q) => this.ask(q),
    };
  }

  private ask(question: string): Promise<boolean> {
    this.approval?.(false);
    this.view.showMessage(question);
    if (this.speaking) this.view.speak(question);
    return new Promise((resolve) => (this.approval = resolve));
  }

  private async runTool(name: string, input: unknown): Promise<ToolRun> {
    if (name in SESSION_TOOLS) return this.runSessionTool(name as SessionToolName, input);
    const resolved = this.resolveStroke(name, input);
    const parsed = parseCommand(name, resolved);
    if (!parsed.ok) return { content: `Paramètres invalides : ${parsed.errors.join(" ; ")}`, isError: true, modifiedGeometry: false };
    const { outcome, record } = await this.executor.run(parsed.value);
    if (!outcome.ok) return { content: outcome.error, isError: true, modifiedGeometry: false };
    await this.recordCommand(record!);
    await this.view.refreshGeometry();
    const created = outcome.created.map((e) => `${e.id}${e.degree ? ` (degré ${e.degree.join("×")}, ${e.poles?.join("×")} pts)` : ""}`);
    return {
      content: [outcome.message, created.length ? `Créé : ${created.join(", ")}.` : ""].filter(Boolean).join(" "),
      isError: false,
      modifiedGeometry: true,
    };
  }

  /** `fit_curve_to_stroke` reçoit un identifiant de geste ; la recette garde les échantillons. */
  private resolveStroke(name: string, input: unknown): unknown {
    if (name !== "fit_curve_to_stroke" || typeof input !== "object" || input === null) return input;
    const { stroke, ...rest } = input as { stroke?: unknown };
    if (typeof stroke !== "string") return input;
    const found = this.currentStrokes.find((s) => s.id === stroke);
    return found ? { ...rest, samples: found.samples, ...(found.shape?.closed ? { closed: true } : {}) } : input;
  }

  private async runSessionTool(name: SessionToolName, input: unknown): Promise<ToolRun> {
    const checked = validate<Record<string, unknown>>(SESSION_TOOLS[name].schema, input);
    if (!checked.ok) return { content: `Paramètres invalides : ${checked.errors.join(" ; ")}`, isError: true, modifiedGeometry: false };
    if (name === "remember_term") {
      const { user_word, term } = checked.value as { user_word: string; term: string };
      await this.store.commit({ type: "glossary_set", userWord: user_word, term });
      return { content: `Noté : « ${user_word} » → ${term}.`, isError: false, modifiedGeometry: false };
    }
    const views = (checked.value as { views: ViewName[] }).views;
    const images: Capture[] = [];
    for (const v of views) images.push(await this.view.capture(CAPTURE_WIDTH, v));
    return { content: `${images.length} capture(s).`, isError: false, modifiedGeometry: false, images };
  }

  /** Enregistre chaque opération dès qu'elle réussit : un plantage ne perd rien. */
  private async recordCommand(record: CommandRecord): Promise<void> {
    const step = this.step;
    if (!step) return;
    step.records.push(record);
    if (!step.committed) {
      step.committed = true;
      await this.store.commit({
        type: "step_added",
        step: { id: step.id, at: this.now().toISOString(), words: step.words, summary: "(en cours)", commands: [record], costEur: 0 },
      });
    } else {
      await this.store.commit({ type: "step_patched", id: step.id, patch: { commands: step.records } });
    }
    this.refreshPanels();
  }

  private async finishStep(summary: string): Promise<void> {
    const step = this.step;
    if (!step?.committed) return;
    const costEur = this.store.state.ledger.spentOnStep(step.id);
    let thumbnail: string | undefined;
    try {
      const shot = await this.view.capture(THUMBNAIL_WIDTH);
      thumbnail = `vignettes/${step.id}.jpg`;
      await this.store.fileStore.write(thumbnail, Uint8Array.from(atob(shot.base64), (c) => c.charCodeAt(0)));
    } catch {
      thumbnail = undefined;
    }
    await this.store.commit({ type: "step_patched", id: step.id, patch: { summary, costEur, ...(thumbnail ? { thumbnail } : {}) } });
  }

  // ------------------------------------------------------------------ commandes locales

  private async runLocal(cmd: LocalCommand): Promise<void> {
    const h = this.store.state.history;
    switch (cmd.kind) {
      case "stop":
        if (this.running) this.running.abort();
        this.approval?.(false);
        this.approval = undefined;
        return this.view.showMessage("Arrêté.");
      case "annule": {
        if (this.running) this.running.abort();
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
      case "reviens_a":
        await this.moveTo(h.cursorAtTime(cmd.when));
        return this.view.showMessage(`Retour à l'état du ${cmd.when.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}.`);
      case "garde_version":
        await this.store.commit({ type: "version_named", version: h.versionHere(cmd.name, this.now()) });
        return this.view.showMessage(`Version « ${cmd.name} » gardée.`);
      case "reviens_version": {
        const v = h.findVersion(cmd.name);
        const cursor = v && h.cursorOfVersion(v);
        if (cursor === undefined) return this.view.showMessage(`Version « ${cmd.name} » introuvable.`);
        await this.moveTo(cursor);
        return this.view.showMessage(`Retour à la version « ${v!.name} ».`);
      }
      case "affichage":
        return this.view.setDisplay(cmd.mode, cmd.on);
      case "vue":
        return this.view.setView(cmd.view);
      case "plafond": {
        this.guard.raiseCap(cmd.scope, cmd.eur);
        await this.store.commit({ type: "settings_changed", budget: cmd.scope === "jour" ? { dailyCapEur: cmd.eur } : { monthlyCapEur: cmd.eur } });
        this.refreshPanels();
        return this.view.showMessage(`Plafond ${cmd.scope === "jour" ? "journalier" : "mensuel"} fixé à ${formatEur(cmd.eur)}.`);
      }
      case "export_step": {
        const data = await this.kernel.exportStep();
        const path = `exports/maquette-${stamp(this.now())}.step`;
        await this.store.fileStore.write(path, data);
        return this.view.showMessage(`Export STEP écrit dans le dossier du projet : ${path}.`);
      }
      case "export_depenses": {
        const month = localMonth(this.now());
        const path = `depenses/depenses-${month}.csv`;
        await writeText(this.store.fileStore, path, this.store.state.ledger.monthCsv(month));
        return this.view.showMessage(`Dépenses du mois exportées : ${path}.`);
      }
      case "voix_parlee":
        this.speaking = cmd.on;
        return this.view.showMessage(cmd.on ? "Je répondrai aussi à voix haute." : "Réponses parlées coupées.");
      case "plein_ecran":
        return this.view.toggleFullscreen();
      case "garde_trait":
        if (!this.keepRawStroke()) this.view.showMessage("Aucun trait nettoyé en attente.");
        return;
    }
  }
}

function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
