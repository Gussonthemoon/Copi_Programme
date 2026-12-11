import type { StrokeSample } from "../commands/catalog";
import { beautify, type CleanShape } from "./beautify";
import { decimate, type StrokeRecord } from "./bundle";
import { classifyStroke, type Sample2D } from "./gestures";

/** Boutons du stylet (masque `buttons` des Pointer Events). */
const TIP = 1;
const BARREL = 2;
/** Second bouton latéral : selon les pilotes, il est souvent remonté comme bouton du milieu. */
const SECOND_BARREL = 4;
const ERASER = 32;

export interface StylusHandlers {
  onStroke(stroke: StrokeRecord): void;
  /** Gomme : effacer le dernier trait. */
  onErase(): void;
  /** Bouton latéral maintenu : appuyer pour parler. */
  onTalk(active: boolean): void;
  /** Second bouton latéral : annuler la dernière modification de Claude. */
  onUndo(): void;
}

export interface Projector {
  project(clientX: number, clientY: number): { p: [number, number, number]; entityId?: string };
}

/** Nombre maximal d'échantillons 3D conservés par trait. */
const MAX_SAMPLES = 160;

/**
 * Capture du stylet sur la vue : encre affichée en direct sur un calque 2D,
 * puis trait projeté en 3D et classé (trait, cercle, flèche, hachures…).
 * La souris (bouton gauche) dessine aussi, pour les essais sans tablette.
 */
export class StylusInput {
  private readonly ink: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private current: { id: number; samples: (Sample2D & { tiltX: number; tiltY: number })[] } | undefined;
  /** Encre affichée : trait d'origine, et forme propre tant qu'elle n'est pas refusée. */
  private strokes: { id: string; points: Sample2D[]; clean?: CleanShape }[] = [];
  /** Encre effacée, réaffichable par restoreLastInk. */
  private erasedInk: typeof this.strokes = [];
  private talking = false;
  private secondDown = false;
  private counter = 0;

  constructor(
    private readonly surface: HTMLElement,
    private readonly projector: Projector,
    private readonly handlers: StylusHandlers,
  ) {
    this.ink = document.createElement("canvas");
    this.ink.id = "encre";
    surface.parentElement!.appendChild(this.ink);
    this.ctx = this.ink.getContext("2d")!;
    new ResizeObserver(() => this.resizeInk()).observe(surface);
    this.resizeInk();
    surface.addEventListener("pointerdown", (e) => this.down(e));
    surface.addEventListener("pointermove", (e) => this.move(e));
    surface.addEventListener("pointerup", (e) => this.up(e));
    surface.addEventListener("pointercancel", () => this.cancel());
    surface.addEventListener("pointerleave", (e) => e.pointerType === "pen" && this.buttons(0));
    surface.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  /** Efface l'encre affichée (après envoi de la demande ou annulation). */
  clearInk(): void {
    this.strokes = [];
    this.erasedInk = [];
    this.redraw();
  }

  removeLastInk(): void {
    const s = this.strokes.pop();
    if (s) this.erasedInk.push(s);
    this.redraw();
  }

  restoreLastInk(): void {
    const s = this.erasedInk.pop();
    if (s) this.strokes.push(s);
    this.redraw();
  }

  /** « Garde mon trait » : réaffiche le trait d'origine au lieu de la forme propre. */
  showRawInk(strokeId: string): void {
    const s = this.strokes.find((k) => k.id === strokeId);
    if (s) delete s.clean;
    this.redraw();
  }

  private down(e: PointerEvent): void {
    this.buttons(e.buttons, e.pointerType);
    const isEraser = e.pointerType === "pen" && (e.buttons & ERASER || e.button === 5);
    if (isEraser) {
      this.handlers.onErase();
      return;
    }
    const drawing = (e.pointerType === "pen" && e.buttons & TIP) || (e.pointerType === "mouse" && e.button === 0) || e.pointerType === "touch";
    if (!drawing || e.pointerType === "touch") return; // le toucher reste à la navigation
    this.surface.setPointerCapture(e.pointerId);
    this.current = { id: e.pointerId, samples: [] };
    this.add(e);
  }

  private move(e: PointerEvent): void {
    this.buttons(e.buttons, e.pointerType);
    if (!this.current || e.pointerId !== this.current.id) return;
    for (const c of e.getCoalescedEvents?.() ?? [e]) this.add(c);
    this.redraw();
  }

  private up(e: PointerEvent): void {
    this.buttons(e.buttons, e.pointerType);
    if (!this.current || e.pointerId !== this.current.id) return;
    const samples = this.current.samples;
    this.current = undefined;
    if (samples.length < 2) return;
    const id = `geste-${++this.counter}`;
    const ink: (typeof this.strokes)[number] = { id, points: samples };
    this.strokes.push(ink);
    this.erasedInk = [];
    const record = this.toRecord(id, samples);
    ink.clean = record.clean;
    this.redraw();
    this.handlers.onStroke(record.stroke);
  }

  private cancel(): void {
    this.current = undefined;
    this.redraw();
  }

  /** Suit les boutons latéraux, y compris en survol (stylet proche de la tablette). */
  private buttons(mask: number, pointerType = "pen"): void {
    if (pointerType !== "pen") return;
    const talk = (mask & BARREL) !== 0;
    if (talk !== this.talking) {
      this.talking = talk;
      this.handlers.onTalk(talk);
    }
    const second = (mask & SECOND_BARREL) !== 0;
    if (second && !this.secondDown) this.handlers.onUndo();
    this.secondDown = second;
  }

  private add(e: PointerEvent): void {
    const pressure = e.pointerType === "pen" ? e.pressure : 0.5;
    this.current!.samples.push({
      x: e.clientX,
      y: e.clientY,
      t: performance.timeOrigin + e.timeStamp,
      pressure,
      tiltX: e.tiltX,
      tiltY: e.tiltY,
    });
  }

  private toRecord(id: string, samples: readonly Sample2D[]): { stroke: StrokeRecord; clean?: CleanShape } {
    let gesture = classifyStroke(samples);
    const t0 = samples[0]!.t;
    const t1 = samples.at(-1)!.t;
    const hits = new Map<string, number>();
    const decimated = decimate(samples, MAX_SAMPLES);
    const pts: StrokeSample[] = decimated.map((s) => {
      const hit = this.projector.project(s.x, s.y);
      if (hit.entityId) hits.set(hit.entityId, (hits.get(hit.entityId) ?? 0) + 1);
      return { p: hit.p, pressure: Math.round(s.pressure * 100) / 100, t: Math.round(s.t - t0) };
    });
    const picked = [...hits.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const stroke: StrokeRecord = { id, gesture, t0, t1, samples: pts, picked, onSurface: picked.length > 0 };

    // Boucle fermée : sélection si elle entoure une pièce, sinon forme à créer.
    if (gesture.kind === "cercle" && !this.enclosesPart(decimated, hits)) gesture = stroke.gesture = { ...gesture, kind: "contour" };
    if (gesture.kind !== "trait" && gesture.kind !== "contour") return { stroke };

    const clean = beautify(samples, gesture.intent);
    if (!clean) return { stroke };
    const pressure = Math.round(gesture.meanPressure * 100) / 100;
    stroke.raw = pts;
    stroke.shape = { kind: clean.kind, closed: clean.closed };
    stroke.samples = densify(clean.points, clean.closed).map((q, i, all) => ({
      p: this.projector.project(q.x, q.y).p,
      pressure,
      t: Math.round(((t1 - t0) * i) / Math.max(1, all.length - 1)),
    }));
    return { stroke, clean };
  }

  /**
   * La boucle entoure-t-elle une pièce qu'elle ne longe pas ? On sonde le
   * centre et quatre points intérieurs : une pièce visée à l'intérieur mais
   * peu touchée par le trait lui-même est une sélection. Une boucle dessinée
   * sur une surface (contour de prise d'air) touche cette surface partout : c'est une forme.
   */
  private enclosesPart(loop: readonly Sample2D[], strokeHits: ReadonlyMap<string, number>): boolean {
    const cx = loop.reduce((s, p) => s + p.x, 0) / loop.length;
    const cy = loop.reduce((s, p) => s + p.y, 0) / loop.length;
    const probes = [{ x: cx, y: cy }, ...[0, 0.25, 0.5, 0.75].map((f) => {
      const b = loop[Math.floor(f * (loop.length - 1))]!;
      return { x: cx + (b.x - cx) * 0.5, y: cy + (b.y - cy) * 0.5 };
    })];
    return probes.some((q) => {
      const id = this.projector.project(q.x, q.y).entityId;
      return id !== undefined && (strokeHits.get(id) ?? 0) < 0.3 * loop.length;
    });
  }

  private resizeInk(): void {
    const r = this.surface.getBoundingClientRect();
    this.ink.width = r.width * devicePixelRatio;
    this.ink.height = r.height * devicePixelRatio;
    this.ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    this.redraw();
  }

  private redraw(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.ink.width, this.ink.height);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#ff8a3d";
    ctx.shadowColor = "rgb(255 138 61 / 0.6)";
    ctx.shadowBlur = 6;
    // Forme propre : trait régulier, pression moyenne ; le trait d'origine reste en filigrane.
    for (const s of this.strokes) {
      if (!s.clean) continue;
      const pts = densify(s.clean.points, s.clean.closed);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5 + 2 * meanPressure(s.points);
      ctx.beginPath();
      pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)));
      if (s.clean.closed) ctx.closePath();
      ctx.stroke();
    }
    const all = [...this.strokes.map((s) => ({ pts: s.points, ghost: s.clean !== undefined })), ...(this.current ? [{ pts: this.current.samples, ghost: false }] : [])];
    for (const { pts, ghost } of all) {
      ctx.globalAlpha = ghost ? 0.18 : 1;
      for (let i = 1; i < pts.length; i++) {
        ctx.lineWidth = 1 + 3 * pts[i]!.pressure;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1]!.x, pts[i - 1]!.y);
        ctx.lineTo(pts[i]!.x, pts[i]!.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}

function meanPressure(pts: readonly Sample2D[]): number {
  return pts.reduce((a, p) => a + p.pressure, 0) / (pts.length || 1);
}

/** Une droite n'a que deux points : on la subdivise pour la projeter sur une surface courbe. */
function densify(points: readonly { x: number; y: number }[], closed: boolean): { x: number; y: number }[] {
  if (points.length !== 2 || closed) return [...points];
  const [a, b] = points as [{ x: number; y: number }, { x: number; y: number }];
  return Array.from({ length: 24 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 23, y: a.y + ((b.y - a.y) * i) / 23 }));
}
