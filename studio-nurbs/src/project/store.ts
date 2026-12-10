import { SNAPSHOT_EVERY_STEPS } from "../config/defaults";
import { appendText, readText, writeText, type FileStore } from "../storage/fileStore";
import type { JournalLine, ProjectEvent } from "./events";
import { PROJECT_FORMAT, ProjectState, type ProjectSnapshot } from "./project";

const SNAP_DIR = "instantanes";
const JOURNAL_DIR = "journal";
const pad = (n: number) => String(n).padStart(9, "0");
const snapName = (seq: number) => `instantane-${pad(seq)}.json`;
const segName = (firstSeq: number) => `journal-${pad(firstSeq)}.ndjson`;

export interface OpenReport {
  /** Instantané de départ (0 = projet vide). */
  fromSnapshot: number;
  replayedEvents: number;
  /** Lignes de journal illisibles ignorées (écriture interrompue par un plantage). */
  skippedLines: number;
  /** Instantanés illisibles ignorés au profit d'un plus ancien. */
  skippedSnapshots: string[];
}

/**
 * Sauvegarde du projet dans son dossier : chaque événement est ajouté au journal
 * dès qu'il se produit (seules les différences sont écrites), et un instantané
 * complet est écrit périodiquement. À l'ouverture : dernier instantané lisible
 * + événements suivants.
 */
export class ProjectStore {
  private segment: string;
  private stepsSinceSnapshot = 0;
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(
    private readonly files: FileStore,
    readonly state: ProjectState,
    private readonly now: () => Date,
  ) {
    this.segment = segName(state.seq + 1);
  }

  static async open(files: FileStore, now: () => Date = () => new Date()): Promise<{ store: ProjectStore; report: OpenReport }> {
    const report: OpenReport = { fromSnapshot: 0, replayedEvents: 0, skippedLines: 0, skippedSnapshots: [] };
    let state = new ProjectState();
    const snaps = (await files.list(SNAP_DIR)).filter((f) => f.endsWith(".json")).sort().reverse();
    for (const name of snaps) {
      const snap = parseSnapshot(await readText(files, `${SNAP_DIR}/${name}`));
      if (snap) {
        state = new ProjectState(snap);
        report.fromSnapshot = snap.seq;
        break;
      }
      report.skippedSnapshots.push(name);
    }

    const segments = (await files.list(JOURNAL_DIR)).filter((f) => f.endsWith(".ndjson")).sort();
    for (const name of segments) {
      const text = (await readText(files, `${JOURNAL_DIR}/${name}`)) ?? "";
      for (const raw of text.split("\n")) {
        if (!raw.trim()) continue;
        let line: JournalLine;
        try {
          line = JSON.parse(raw) as JournalLine;
        } catch {
          report.skippedLines += 1;
          continue;
        }
        if (line.seq <= state.seq) continue;
        state.apply(line.event);
        state.seq = line.seq;
        report.replayedEvents += 1;
      }
    }

    const store = new ProjectStore(files, state, now);
    if (!(await files.read("projet.json"))) {
      await writeText(files, "projet.json", JSON.stringify({ format: PROJECT_FORMAT, cree: now().toISOString() }, null, 2));
    }
    return { store, report };
  }

  /** Applique un événement et l'écrit dans le journal avant de rendre la main. */
  commit(event: ProjectEvent): Promise<void> {
    this.state.apply(event);
    this.state.seq += 1;
    const line: JournalLine = { seq: this.state.seq, at: this.now().toISOString(), event };
    const text = JSON.stringify(line) + "\n";
    const segment = this.segment;
    if (event.type === "step_added") this.stepsSinceSnapshot += 1;
    const takeSnapshot = this.stepsSinceSnapshot >= SNAPSHOT_EVERY_STEPS;
    let snapshot: ProjectSnapshot | undefined;
    if (takeSnapshot) {
      snapshot = this.state.snapshot();
      this.stepsSinceSnapshot = 0;
      this.segment = segName(this.state.seq + 1);
    }
    return this.enqueue(async () => {
      await appendText(this.files, `${JOURNAL_DIR}/${segment}`, text);
      if (snapshot) await this.writeSnapshot(snapshot);
    });
  }

  /** Force un instantané complet (fermeture, export…). */
  snapshotNow(): Promise<void> {
    const snapshot = this.state.snapshot();
    this.stepsSinceSnapshot = 0;
    this.segment = segName(this.state.seq + 1);
    return this.enqueue(() => this.writeSnapshot(snapshot));
  }

  /** Attend la fin de toutes les écritures en cours. */
  flush(): Promise<void> {
    return this.enqueue(async () => {});
  }

  get fileStore(): FileStore {
    return this.files;
  }

  private writeSnapshot(snapshot: ProjectSnapshot): Promise<void> {
    return writeText(this.files, `${SNAP_DIR}/${snapName(snapshot.seq)}`, JSON.stringify(snapshot));
  }

  private enqueue(task: () => Promise<void>): Promise<void> {
    const run = this.queue.then(task);
    // Une écriture échouée ne doit pas bloquer les suivantes ; l'appelant reçoit l'erreur.
    this.queue = run.catch(() => undefined);
    return run;
  }
}

function parseSnapshot(text: string | undefined): ProjectSnapshot | undefined {
  if (text === undefined) return undefined;
  try {
    const snap = JSON.parse(text) as ProjectSnapshot;
    return snap.format === PROJECT_FORMAT && Number.isInteger(snap.seq) ? snap : undefined;
  } catch {
    return undefined;
  }
}

