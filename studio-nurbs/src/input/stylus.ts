import type { StrokeSample } from "../commands/catalog";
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
  private strokes: { id: string; points: Sample2D[] }[] = [];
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
    this.redraw();
  }

  removeLastInk(): void {
    this.strokes.pop();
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
    this.strokes.push({ id, points: samples });
    this.redraw();
    this.handlers.onStroke(this.toRecord(id, samples));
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

  private toRecord(id: string, samples: readonly Sample2D[]): StrokeRecord {
    const gesture = classifyStroke(samples);
    const t0 = samples[0]!.t;
    const hits = new Map<string, number>();
    const pts: StrokeSample[] = decimate(samples, MAX_SAMPLES).map((s) => {
      const hit = this.projector.project(s.x, s.y);
      if (hit.entityId) hits.set(hit.entityId, (hits.get(hit.entityId) ?? 0) + 1);
      return { p: hit.p, pressure: Math.round(s.pressure * 100) / 100, t: Math.round(s.t - t0) };
    });
    const picked = [...hits.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    return { id, gesture, t0, t1: samples.at(-1)!.t, samples: pts, picked, onSurface: picked.length > 0 };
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
    const all = [...this.strokes.map((s) => s.points), ...(this.current ? [this.current.samples] : [])];
    for (const pts of all) {
      for (let i = 1; i < pts.length; i++) {
        ctx.lineWidth = 1 + 3 * pts[i]!.pressure;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1]!.x, pts[i - 1]!.y);
        ctx.lineTo(pts[i]!.x, pts[i]!.y);
        ctx.stroke();
      }
    }
  }
}
