/**
 * Reconnaissance des gestes du stylet sur le trait 2D (pixels écran).
 * Fonctions pures : testables sans navigateur.
 */
export interface Sample2D {
  x: number;
  y: number;
  /** Instant absolu (ms depuis l'époque Unix). */
  t: number;
  /** Pression 0..1 (0,5 pour une souris). */
  pressure: number;
}

/**
 * `cercle` : boucle fermée tracée autour d'une pièce (sélection) ;
 * `contour` : boucle fermée à créer comme courbe (ellipse, cercle, contour libre).
 * Le classement 2D ne produit que `cercle` ; le stylet tranche ensuite selon ce que la boucle entoure.
 */
export type GestureKind = "trait" | "trait_court" | "cercle" | "contour" | "fleche" | "hachures";

export interface Gesture {
  kind: GestureKind;
  /** Direction écran normalisée (flèche : de la queue vers la pointe). */
  direction?: [number, number];
  lengthPx: number;
  meanPressure: number;
  /** Appui léger = intention souple, appui ferme = contrainte précise. */
  intent: "souple" | "precis";
}

/** Longueur en dessous de laquelle un trait est « court » (congé, petite retouche). */
export const SHORT_STROKE_PX = 70;
/** Pression moyenne à partir de laquelle un trait est une contrainte précise. */
export const FIRM_PRESSURE = 0.55;

export function classifyStroke(raw: readonly Sample2D[]): Gesture {
  const lengthPx = pathLength(raw);
  const meanPressure = raw.length ? raw.reduce((a, s) => a + s.pressure, 0) / raw.length : 0.5;
  const base = { lengthPx, meanPressure, intent: meanPressure >= FIRM_PRESSURE ? "precis" : "souple" } as const;
  if (raw.length < 2 || lengthPx < SHORT_STROKE_PX) return { kind: "trait_court", ...base };

  const pts = resample(raw, Math.max(4, lengthPx / 80));
  const first = pts[0]!;

  // Cercle : trait refermé qui tourne d'environ un tour complet.
  if (isClosedLoop(pts, lengthPx)) return { kind: "cercle", ...base };

  const reversals = reversalIndices(pts);
  if (reversals.length >= 1) {
    const at = (i: number) => arcLengthAt(pts, i) / lengthPx;
    const allNearEnd = reversals.every((i) => at(i) > 0.6);
    // Flèche : un long fût, puis la tête dessinée en revenant sur ses pas.
    if (allNearEnd && reversals.length <= 3) {
      const tip = pts[reversals[0]!]!;
      const dx = tip.x - first.x;
      const dy = tip.y - first.y;
      const n = Math.hypot(dx, dy) || 1;
      return { kind: "fleche", direction: [dx / n, dy / n], ...base };
    }
    if (reversals.length >= 3) return { kind: "hachures", ...base };
  }
  return { kind: "trait", ...base };
}

/** Trait refermé sur lui-même qui fait environ un tour (points rééchantillonnés). */
export function isClosedLoop(pts: readonly { x: number; y: number }[], lengthPx = pathLength(pts)): boolean {
  if (pts.length < 4) return false;
  const gap = Math.hypot(pts.at(-1)!.x - pts[0]!.x, pts.at(-1)!.y - pts[0]!.y);
  return gap < 0.2 * lengthPx && Math.abs(totalTurning(pts)) > 1.5 * Math.PI;
}

export function pathLength(pts: readonly { x: number; y: number }[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  return l;
}

/** Rééchantillonne à pas constant pour neutraliser le tremblement et la vitesse. */
export function resample<T extends { x: number; y: number }>(pts: readonly T[], step: number): { x: number; y: number }[] {
  if (pts.length === 0) return [];
  const out = [{ x: pts[0]!.x, y: pts[0]!.y }];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    let seg = Math.hypot(b.x - a.x, b.y - a.y);
    let ax = a.x;
    let ay = a.y;
    while (carry + seg >= step) {
      const k = (step - carry) / seg;
      ax += (b.x - ax) * k;
      ay += (b.y - ay) * k;
      out.push({ x: ax, y: ay });
      seg = Math.hypot(b.x - ax, b.y - ay);
      carry = 0;
    }
    carry += seg;
  }
  const end = pts.at(-1)!;
  const tail = out.at(-1)!;
  if (Math.hypot(end.x - tail.x, end.y - tail.y) > step * 0.3) out.push({ x: end.x, y: end.y });
  return out;
}

function angleAt(pts: readonly { x: number; y: number }[], i: number): number {
  const a = pts[i - 1]!;
  const b = pts[i]!;
  const c = pts[i + 1]!;
  const a1 = Math.atan2(b.y - a.y, b.x - a.x);
  const a2 = Math.atan2(c.y - b.y, c.x - b.x);
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

export function totalTurning(pts: readonly { x: number; y: number }[]): number {
  let t = 0;
  for (let i = 1; i < pts.length - 1; i++) t += angleAt(pts, i);
  return t;
}

/** Indices des demi-tours (changement de direction > 120°), sur une fenêtre de 2 pas. */
function reversalIndices(pts: readonly { x: number; y: number }[]): number[] {
  const out: number[] = [];
  for (let i = 2; i < pts.length - 2; i++) {
    const a = pts[i - 2]!;
    const b = pts[i]!;
    const c = pts[i + 2]!;
    const u = [b.x - a.x, b.y - a.y];
    const v = [c.x - b.x, c.y - b.y];
    const cos = (u[0]! * v[0]! + u[1]! * v[1]!) / ((Math.hypot(u[0]!, u[1]!) * Math.hypot(v[0]!, v[1]!)) || 1);
    if (cos < Math.cos((120 * Math.PI) / 180) && (out.length === 0 || i - out.at(-1)! > 3)) out.push(i);
  }
  return out;
}

function arcLengthAt(pts: readonly { x: number; y: number }[], index: number): number {
  return pathLength(pts.slice(0, index + 1));
}
