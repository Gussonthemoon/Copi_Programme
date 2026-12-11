import type { StrokeSample, Vec3 } from "../commands/catalog";
import type { ShapeKind } from "./beautify";
import type { Gesture } from "./gestures";

/** Un trait du stylet, projeté dans la scène 3D. */
export interface StrokeRecord {
  id: string;
  gesture: Gesture;
  /** Début et fin du trait (ms, époque Unix). */
  t0: number;
  t1: number;
  /** Échantillons 3D (mm), instants relatifs au début du trait. */
  samples: StrokeSample[];
  /** Entités touchées par le trait, de la plus touchée à la moins touchée. */
  picked: string[];
  /** Le trait a-t-il été projeté sur une surface (sinon sur le plan de vue) ? */
  onSurface: boolean;
  /** Forme reconnue : `samples` porte alors la forme propre, et `raw` le trait d'origine. */
  shape?: { kind: ShapeKind; closed: boolean };
  raw?: StrokeSample[];
}

/** Mot transcrit avec ses instants absolus (ms). */
export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

/** Mots qui désignent quelque chose montré au stylet. */
const DEICTIC = new Set([
  "ici", "là", "ça", "ceci", "cela", "celle-ci", "celui-ci", "celle-là", "celui-là", "ceux-ci", "celles-ci",
  "jusqu'ici", "jusque-là", "ce", "cet", "cette", "ces",
]);
/** Fenêtre de correspondance : le mot peut précéder le geste ou le suivre de peu. */
const BEFORE_MS = 1500;
const AFTER_MS = 2500;

export function isDeictic(word: string): boolean {
  return DEICTIC.has(word.toLowerCase().replace(/[.,!?;:«»"]/g, "").replace("’", "'"));
}

export interface DeixisLink {
  wordIndex: number;
  strokeId: string;
}

/**
 * Associe chaque mot déictique au trait le plus proche dans le temps :
 * on dit « ici » pendant qu'on montre, ou juste avant / juste après.
 */
export function resolveDeixis(words: readonly TimedWord[], strokes: readonly StrokeRecord[]): DeixisLink[] {
  const links: DeixisLink[] = [];
  words.forEach((w, wordIndex) => {
    if (!isDeictic(w.text)) return;
    const mid = (w.start + w.end) / 2;
    let best: { id: string; d: number } | undefined;
    for (const s of strokes) {
      if (mid < s.t0 - BEFORE_MS || mid > s.t1 + AFTER_MS) continue;
      const d = mid < s.t0 ? s.t0 - mid : mid > s.t1 ? mid - s.t1 : 0;
      if (!best || d < best.d) best = { id: s.id, d };
    }
    if (best) links.push({ wordIndex, strokeId: best.id });
  });
  return links;
}

/** Texte de la demande avec les renvois aux gestes, ex. « mets un congé ici⟨geste-2⟩ ». */
export function annotate(words: readonly TimedWord[], links: readonly DeixisLink[]): string {
  const byWord = new Map(links.map((l) => [l.wordIndex, l.strokeId]));
  return words
    .map((w, i) => (byWord.has(i) ? `${w.text}⟨${byWord.get(i)}⟩` : w.text))
    .join(" ")
    .replace(/\s+([,.!?;:])/g, "$1");
}

const fmt = (v: Vec3) => `(${v.map((c) => Math.round(c * 10) / 10).join(", ")})`;

/** Description compacte d'un geste pour Claude (sans la liste complète des points). */
export function describeStroke(s: StrokeRecord): string {
  const first = s.samples[0]?.p;
  const last = s.samples.at(-1)?.p;
  const parts = [
    `${s.id} : ${GESTURE_LABEL[s.gesture.kind]}`,
    ...(s.shape ? [`nettoyé en ${SHAPE_LABEL[s.shape.kind]}${s.shape.closed ? " fermé(e)" : ""}`] : []),
    `appui ${s.gesture.intent === "precis" ? "ferme (contrainte précise)" : "léger (intention souple)"}`,
    s.onSurface ? `sur ${s.picked.join(", ") || "une surface"}` : "dans le vide (plan de vue)",
  ];
  if (first && last) {
    parts.push(`de ${fmt(first)} à ${fmt(last)} mm`, `longueur ${Math.round(length3D(s.samples))} mm`);
  }
  if (s.gesture.direction) parts.push(`direction écran ${s.gesture.direction.map((c) => c.toFixed(2)).join(", ")}`);
  parts.push(`${s.samples.length} points`);
  return parts.join(" ; ");
}

const GESTURE_LABEL: Record<Gesture["kind"], string> = {
  trait: "trait (courbe, ligne de caractère, section ou ligne de séparation ; ou trajet de reflet si l'utilisateur le dit)",
  trait_court: "trait court (à travers une arête = congé, longueur = largeur du congé)",
  cercle: "boucle autour d'une pièce (sélection de cette pièce ou zone)",
  contour: "forme fermée à créer (courbe fermée : ellipse, cercle ou contour libre)",
  fleche: "flèche (pousser/tirer un volume dans cette direction)",
  hachures: "hachures (zone à retravailler)",
};

const SHAPE_LABEL: Record<ShapeKind, string> = {
  ligne: "droite",
  arc: "arc de cercle",
  cercle: "cercle",
  ellipse: "ellipse",
  libre: "courbe libre lissée",
};

export function length3D(samples: readonly StrokeSample[]): number {
  let l = 0;
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1]!.p;
    const b = samples[i]!.p;
    l += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return l;
}

/** Réduit un trait à au plus `max` échantillons, extrémités conservées. */
export function decimate<T>(items: readonly T[], max: number): T[] {
  if (items.length <= max) return [...items];
  const out: T[] = [];
  for (let i = 0; i < max; i++) out.push(items[Math.round((i * (items.length - 1)) / (max - 1))]!);
  return out;
}
