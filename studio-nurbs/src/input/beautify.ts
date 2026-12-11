/**
 * Nettoyage du trait (« beautification »), en 2D écran, sans appel réseau :
 * une ellipse en forme de patate devient une ellipse, un trait presque droit
 * une droite, un arc tremblé un arc de cercle ; une courbe libre garde son
 * intention mais perd ses bosses (peu de points de contrôle, courbure régulière).
 * Fonctions pures : testables sans navigateur.
 */
import { isClosedLoop, pathLength, resample, totalTurning } from "./gestures";

export interface Point2 {
  x: number;
  y: number;
}

export type ShapeKind = "ligne" | "arc" | "cercle" | "ellipse" | "libre";

export interface CleanShape {
  kind: ShapeKind;
  closed: boolean;
  /** Points de la forme propre, dans le sens du tracé ; sans doublon de fermeture. */
  points: Point2[];
}

/**
 * Écart toléré entre le trait et la forme idéale, relatif à sa taille.
 * Appui léger = on interprète largement ; appui ferme = on ne corrige que ce qui est presque juste.
 */
export const SHAPE_TOLERANCE = {
  souple: { ellipse: 0.1, rond: 0.1, ligne: 0.05, arc: 0.015, librePx: 6 },
  precis: { ellipse: 0.04, rond: 0.05, ligne: 0.025, arc: 0.008, librePx: 2.5 },
} as const;

const OUT_POINTS = 96;

export function beautify(raw: readonly Point2[], intent: "souple" | "precis"): CleanShape | undefined {
  const length = pathLength(raw);
  if (raw.length < 3 || length < 10) return undefined;
  const tol = SHAPE_TOLERANCE[intent];
  const pts = resample(raw, length / 128);
  const clockwise = totalTurning(pts) < 0;

  if (isClosedLoop(pts, length)) {
    const loop = oneTurn(pts);
    const e = fitEllipse(loop);
    if (e && e.error <= tol.ellipse && e.maxError <= 2.2 * tol.ellipse) {
      const round = Math.abs(e.a - e.b) / Math.max(e.a, e.b) <= tol.rond;
      const a = round ? (e.a + e.b) / 2 : e.a;
      const b = round ? a : e.b;
      const start = Math.atan2(pts[0]!.y - e.cy, pts[0]!.x - e.cx) - e.angle;
      // Angle paramétrique du premier point, pour démarrer la forme là où le trait commence.
      const t0 = Math.atan2(Math.sin(start) * a, Math.cos(start) * b);
      const dir = clockwise ? -1 : 1;
      const points = Array.from({ length: OUT_POINTS }, (_, i) => {
        const t = t0 + (dir * 2 * Math.PI * i) / OUT_POINTS;
        return rotate({ x: a * Math.cos(t), y: b * Math.sin(t) }, e.angle, e.cx, e.cy);
      });
      return { kind: round ? "cercle" : "ellipse", closed: true, points };
    }
    return { kind: "libre", closed: true, points: fairClosed(loop, tol.librePx) };
  }

  const first = pts[0]!;
  const last = pts.at(-1)!;
  const chord = Math.hypot(last.x - first.x, last.y - first.y);
  const maxDev = Math.max(...pts.map((p) => distanceToLine(p, first, last)));
  if (chord > 0 && maxDev / length <= tol.ligne) return { kind: "ligne", closed: false, points: [first, last] };

  const c = fitCircle(pts);
  // Écart mesuré relativement à la longueur du trait : un grand rayon ne doit pas tout absoudre.
  if (c && (c.error * c.r) / length <= tol.arc) {
    const a0 = Math.atan2(first.y - c.cy, first.x - c.cx);
    let sweep = 0;
    for (let i = 1; i < pts.length; i++) {
      sweep += wrap(Math.atan2(pts[i]!.y - c.cy, pts[i]!.x - c.cx) - Math.atan2(pts[i - 1]!.y - c.cy, pts[i - 1]!.x - c.cx));
    }
    if (Math.abs(sweep) >= (20 * Math.PI) / 180 && Math.abs(sweep) <= (300 * Math.PI) / 180) {
      const points = Array.from({ length: OUT_POINTS }, (_, i) => {
        const t = a0 + (sweep * i) / (OUT_POINTS - 1);
        return { x: c.cx + c.r * Math.cos(t), y: c.cy + c.r * Math.sin(t) };
      });
      return { kind: "arc", closed: false, points };
    }
  }
  return { kind: "libre", closed: false, points: fairOpen(pts, tol.librePx) };
}

/** Garde exactement un tour : le chevauchement de fin de boucle fausserait le centre. */
function oneTurn(pts: readonly Point2[]): Point2[] {
  let turn = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const a1 = Math.atan2(pts[i]!.y - pts[i - 1]!.y, pts[i]!.x - pts[i - 1]!.x);
    const a2 = Math.atan2(pts[i + 1]!.y - pts[i]!.y, pts[i + 1]!.x - pts[i]!.x);
    turn += wrap(a2 - a1);
    if (Math.abs(turn) >= 2 * Math.PI) return pts.slice(0, i + 1);
  }
  return pts.slice(0, -1);
}

// ---------------------------------------------------------------- ellipse

interface EllipseFit {
  cx: number;
  cy: number;
  a: number;
  b: number;
  angle: number;
  /** Écart radial moyen (RMS), relatif. */
  error: number;
  /** Écart radial maximal, relatif (un creux local ne se noie pas dans la moyenne). */
  maxError: number;
}

/**
 * Centre et axes par analyse en composantes principales (points rééchantillonnés
 * à pas constant), puis demi-axes par moindres carrés linéaires.
 */
export function fitEllipse(pts: readonly Point2[]): EllipseFit | undefined {
  const n = pts.length;
  if (n < 6) return undefined;
  const cx = pts.reduce((s, p) => s + p.x, 0) / n;
  const cy = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of pts) {
    sxx += (p.x - cx) ** 2;
    syy += (p.y - cy) ** 2;
    sxy += (p.x - cx) * (p.y - cy);
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const local = pts.map((p) => rotate({ x: p.x - cx, y: p.y - cy }, -angle));
  // u·x² + v·y² = 1, avec u = 1/a², v = 1/b².
  let x4 = 0, y4 = 0, x2y2 = 0, x2 = 0, y2 = 0;
  for (const p of local) {
    const xx = p.x * p.x, yy = p.y * p.y;
    x4 += xx * xx; y4 += yy * yy; x2y2 += xx * yy; x2 += xx; y2 += yy;
  }
  const det = x4 * y4 - x2y2 * x2y2;
  if (Math.abs(det) < 1e-12) return undefined;
  const u = (x2 * y4 - y2 * x2y2) / det;
  const v = (y2 * x4 - x2 * x2y2) / det;
  if (!(u > 0 && v > 0)) return undefined;
  const a = 1 / Math.sqrt(u);
  const b = 1 / Math.sqrt(v);
  let sq = 0;
  let maxError = 0;
  for (const p of local) {
    const phi = Math.atan2(p.y, p.x);
    const re = (a * b) / Math.hypot(b * Math.cos(phi), a * Math.sin(phi));
    const rel = Math.abs(Math.hypot(p.x, p.y) - re) / re;
    sq += rel * rel;
    maxError = Math.max(maxError, rel);
  }
  return { cx, cy, a, b, angle, error: Math.sqrt(sq / n), maxError };
}

// ---------------------------------------------------------------- cercle

/** Cercle des moindres carrés (méthode algébrique de Kåsa). */
export function fitCircle(pts: readonly Point2[]): { cx: number; cy: number; r: number; error: number } | undefined {
  // x² + y² + D·x + E·y + F = 0
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const rhs = [0, 0, 0];
  for (const p of pts) {
    const row = [p.x, p.y, 1];
    const z = -(p.x * p.x + p.y * p.y);
    for (let i = 0; i < 3; i++) {
      rhs[i]! += row[i]! * z;
      for (let j = 0; j < 3; j++) m[i]![j]! += row[i]! * row[j]!;
    }
  }
  const sol = solve(m, rhs);
  if (!sol) return undefined;
  const [D, E, F] = sol as [number, number, number];
  const cx = -D / 2, cy = -E / 2;
  const r2 = cx * cx + cy * cy - F;
  if (!(r2 > 0)) return undefined;
  const r = Math.sqrt(r2);
  const err = Math.sqrt(pts.reduce((s, p) => s + ((Math.hypot(p.x - cx, p.y - cy) - r) / r) ** 2, 0) / pts.length);
  return { cx, cy, r, error: err };
}

// ---------------------------------------------------------------- courbes libres

/**
 * Courbe ouverte : B-spline cubique aux moindres carrés, extrémités tenues,
 * avec le plus petit nombre de points de contrôle qui reste dans la tolérance.
 */
export function fairOpen(pts: readonly Point2[], tolPx: number): Point2[] {
  const params = chordParams(pts);
  const maxCtrl = Math.min(14, Math.max(4, Math.floor(pts.length / 3)));
  let best: Point2[] | undefined;
  for (let n = 4; n <= maxCtrl; n++) {
    const ctrl = fitBSpline(pts, params, n);
    if (!ctrl) continue;
    best = ctrl;
    const err = Math.max(...pts.map((p, i) => dist(p, evalBSpline(ctrl, params[i]!))));
    if (err <= tolPx) break;
  }
  if (!best) return [...pts];
  const ctrl = best;
  return Array.from({ length: OUT_POINTS }, (_, i) => evalBSpline(ctrl, i / (OUT_POINTS - 1)));
}

/**
 * Contour fermé : série de Fourier tronquée à pas d'abscisse constant —
 * on garde le moins d'harmoniques possible, d'où une courbure sans bosses.
 */
export function fairClosed(pts: readonly Point2[], tolPx: number): Point2[] {
  const n = pts.length;
  const coef = (k: number) => {
    let ax = 0, bx = 0, ay = 0, by = 0;
    pts.forEach((p, i) => {
      const t = (2 * Math.PI * k * i) / n;
      ax += p.x * Math.cos(t); bx += p.x * Math.sin(t);
      ay += p.y * Math.cos(t); by += p.y * Math.sin(t);
    });
    return { ax: (2 * ax) / n, bx: (2 * bx) / n, ay: (2 * ay) / n, by: (2 * by) / n };
  };
  const cx = pts.reduce((s, p) => s + p.x, 0) / n;
  const cy = pts.reduce((s, p) => s + p.y, 0) / n;
  const harmonics: ReturnType<typeof coef>[] = [];
  const at = (u: number) => {
    let x = cx, y = cy;
    harmonics.forEach((h, j) => {
      const t = 2 * Math.PI * (j + 1) * u;
      x += h.ax * Math.cos(t) + h.bx * Math.sin(t);
      y += h.ay * Math.cos(t) + h.by * Math.sin(t);
    });
    return { x, y };
  };
  for (let k = 1; k <= Math.min(12, Math.floor(n / 2)); k++) {
    harmonics.push(coef(k));
    if (k >= 2 && Math.max(...pts.map((p, i) => dist(p, at(i / n)))) <= tolPx) break;
  }
  return Array.from({ length: OUT_POINTS }, (_, i) => at(i / OUT_POINTS));
}

function chordParams(pts: readonly Point2[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1]! + dist(pts[i]!, pts[i - 1]!));
  const total = out.at(-1)! || 1;
  return out.map((d) => d / total);
}

/** Nœuds uniformes bornés pour une B-spline cubique à `n` points de contrôle. */
function knots(n: number): number[] {
  const inner = n - 4;
  return [0, 0, 0, 0, ...Array.from({ length: inner }, (_, i) => (i + 1) / (inner + 1)), 1, 1, 1, 1];
}

function basis(n: number, t: number): number[] {
  const k = knots(n);
  const p = 3;
  // Cox–de Boor ; t = 1 tombe dans le dernier intervalle non vide.
  let N: number[] = Array.from({ length: k.length - 1 }, (_, i) => (t >= k[i]! && (t < k[i + 1]! || (t === 1 && k[i + 1] === 1 && k[i]! < 1)) ? 1 : 0));
  for (let d = 1; d <= p; d++) {
    const next: number[] = [];
    for (let i = 0; i < k.length - 1 - d; i++) {
      const l = k[i + d]! - k[i]! > 0 ? ((t - k[i]!) / (k[i + d]! - k[i]!)) * N[i]! : 0;
      const r = k[i + d + 1]! - k[i + 1]! > 0 ? ((k[i + d + 1]! - t) / (k[i + d + 1]! - k[i + 1]!)) * N[i + 1]! : 0;
      next.push(l + r);
    }
    N = next;
  }
  return N.slice(0, n);
}

function evalBSpline(ctrl: readonly Point2[], t: number): Point2 {
  const N = basis(ctrl.length, t);
  return ctrl.reduce((acc, c, i) => ({ x: acc.x + N[i]! * c.x, y: acc.y + N[i]! * c.y }), { x: 0, y: 0 });
}

function fitBSpline(pts: readonly Point2[], params: readonly number[], n: number): Point2[] | undefined {
  const first = pts[0]!, last = pts.at(-1)!;
  const m = n - 2; // inconnues : points de contrôle intérieurs
  const A = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const bx = new Array<number>(m).fill(0);
  const by = new Array<number>(m).fill(0);
  pts.forEach((q, s) => {
    const N = basis(n, params[s]!);
    const rx = q.x - N[0]! * first.x - N[n - 1]! * last.x;
    const ry = q.y - N[0]! * first.y - N[n - 1]! * last.y;
    for (let i = 0; i < m; i++) {
      bx[i]! += N[i + 1]! * rx;
      by[i]! += N[i + 1]! * ry;
      for (let j = 0; j < m; j++) A[i]![j]! += N[i + 1]! * N[j + 1]!;
    }
  });
  const sx = solve(A, bx);
  const sy = solve(A, by);
  if (!sx || !sy) return undefined;
  return [first, ...sx.map((x, i) => ({ x, y: sy[i]! })), last];
}

// ---------------------------------------------------------------- outils

/** Élimination de Gauss avec pivot partiel ; undefined si le système est singulier. */
function solve(A: number[][], b: number[]): number[] | undefined {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[piv]![c]!)) piv = r;
    if (Math.abs(M[piv]![c]!) < 1e-12) return undefined;
    [M[c], M[piv]] = [M[piv]!, M[c]!];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r]![c]! / M[c]![c]!;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  return M.map((row, i) => row[n]! / row[i]!);
}

function rotate(p: Point2, angle: number, ox = 0, oy = 0): Point2 {
  const c = Math.cos(angle), s = Math.sin(angle);
  return { x: ox + p.x * c - p.y * s, y: oy + p.x * s + p.y * c };
}

function distanceToLine(p: Point2, a: Point2, b: Point2): number {
  const l = dist(a, b) || 1;
  return Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / l;
}

const dist = (a: Point2, b: Point2) => Math.hypot(a.x - b.x, a.y - b.y);

function wrap(d: number): number {
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
