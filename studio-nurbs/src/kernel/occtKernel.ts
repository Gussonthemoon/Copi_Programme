import type {
  Geom_BSplineCurve,
  OpenCascadeInstance,
  TopoDS_Edge,
  TopoDS_Shape,
  TopoDS_Wire,
} from "replicad-opencascadejs";
import type { Command } from "../commands/command";
import type { CommandParams, Vec3 } from "../commands/catalog";
import type { CommandOutcome, EntityInfo, EntityKind, EntityMesh, Kernel } from "./types";

interface Entity {
  id: string;
  kind: EntityKind;
  name?: string;
  shape: TopoDS_Shape;
  /** Géométrie NURBS d'une courbe, gardée pour l'édition des points de contrôle. */
  curve?: Geom_BSplineCurve;
}

/** Tolérance d'approximation d'un trait de stylet selon l'intention (mm). */
export const STROKE_TOLERANCE_MM = { souple: 2, precis: 0.2 } as const;
/** Points d'appui d'une courbe fermée : assez pour la forme, peu pour la souplesse. */
const PERIODIC_POINTS = 32;
/** Tolérance d'approximation d'une courbe donnée par points (mm). */
const POINTS_TOLERANCE_MM = 0.01;

class KernelError extends Error {}

/**
 * Noyau géométrique OpenCascade (OCCT compilé en WebAssembly). Ne dépend ni du
 * DOM ni d'un Worker : le Worker l'enveloppe, les tests l'utilisent sous Node.
 */
export class OcctKernel implements Kernel {
  private readonly items = new Map<string, Entity>();
  private counters: Record<EntityKind, number> = { courbe: 0, surface: 0, piece: 0 };

  constructor(private readonly oc: OpenCascadeInstance) {}

  async reset(): Promise<void> {
    for (const e of this.items.values()) {
      e.shape.delete();
    }
    this.items.clear();
    this.counters = { courbe: 0, surface: 0, piece: 0 };
  }

  async execute(command: Command, ids: readonly string[] = []): Promise<CommandOutcome> {
    const forced = [...ids];
    const created: EntityInfo[] = [];
    const ctx: Ctx = {
      add: (kind, shape, extra = {}) => {
        const id = forced.shift() ?? this.nextId(kind);
        this.bumpCounter(id);
        const entity: Entity = { id, kind, shape, ...extra };
        this.items.set(id, entity);
        created.push(this.info(entity));
        return id;
      },
    };
    try {
      const { modified = [], removed = [], message } = this.dispatch(command, ctx);
      return { ok: true, created, modified, removed, message };
    } catch (e) {
      // Ne laisse pas d'entités à moitié créées.
      for (const c of created) this.items.delete(c.id);
      return { ok: false, error: this.describeError(e) };
    }
  }

  async entities(): Promise<EntityInfo[]> {
    return [...this.items.values()].map((e) => this.info(e));
  }

  async tessellate(ids: readonly string[], deflectionMm: number): Promise<EntityMesh[]> {
    return ids.map((id) => this.mesh(this.get(id), deflectionMm));
  }

  async exportStep(ids?: readonly string[]): Promise<Uint8Array> {
    const oc = this.oc;
    const writer = new oc.STEPControl_Writer();
    const targets = ids ? ids.map((id) => this.get(id)) : [...this.items.values()];
    for (const e of targets) {
      writer.Transfer(e.shape, oc.STEPControl_StepModelType.STEPControl_AsIs, true, new oc.Message_ProgressRange());
    }
    const path = `/export-${Date.now()}.step`;
    const status = writer.Write(path);
    writer.delete();
    if (status !== oc.IFSelect_ReturnStatus.IFSelect_RetDone) throw new Error("Échec de l'écriture STEP.");
    const data = oc.FS.readFile(path, { encoding: "binary" });
    oc.FS.unlink(path);
    return data;
  }

  async importStep(data: Uint8Array): Promise<EntityInfo[]> {
    const oc = this.oc;
    const path = `/import-${Date.now()}.step`;
    oc.FS.writeFile(path, data);
    const reader = new oc.STEPControl_Reader();
    try {
      if (reader.ReadFile(path) !== oc.IFSelect_ReturnStatus.IFSelect_RetDone) {
        throw new Error("Fichier STEP illisible.");
      }
      reader.TransferRoots(new oc.Message_ProgressRange());
      const created: EntityInfo[] = [];
      for (let i = 1; i <= reader.NbShapes(); i++) {
        const shape = reader.Shape(i);
        const kind: EntityKind = shape.ShapeType() === oc.TopAbs_ShapeEnum.TopAbs_EDGE ? "courbe" : "piece";
        const id = this.nextId(kind);
        this.items.set(id, { id, kind, shape });
        created.push(this.info(this.get(id)));
      }
      return created;
    } finally {
      reader.delete();
      oc.FS.unlink(path);
    }
  }

  // ---------------------------------------------------------------- commandes

  private dispatch(command: Command, ctx: Ctx): { modified?: string[]; removed?: string[]; message: string } {
    switch (command.name) {
      case "create_curve_from_points":
        return this.curveFromPoints(command.params, ctx);
      case "fit_curve_to_stroke":
        return this.curveFromStroke(command.params, ctx);
      case "loft":
        return this.loft(command.params, ctx);
      case "sweep":
        return this.sweep(command.params, ctx);
      case "offset":
        return this.offset(command.params, ctx);
      case "fillet":
        return this.fillet(command.params);
      case "move_control_points":
        return this.movePoles(command.params);
      case "rename_entity": {
        this.get(command.params.target).name = command.params.name;
        return { modified: [command.params.target], message: `Renommé en « ${command.params.name} ».` };
      }
      case "delete_entity": {
        const e = this.get(command.params.target);
        e.shape.delete();
        this.items.delete(e.id);
        return { removed: [e.id], message: `${e.id} supprimé.` };
      }
      case "network_surface":
      case "trim":
      case "split_surface_along_curve":
      case "match_continuity":
      case "create_split_gap":
        throw new KernelError(`L'opération « ${command.name} » n'est pas encore disponible dans ce prototype.`);
    }
  }

  private curveFromPoints(p: CommandParams["create_curve_from_points"], ctx: Ctx) {
    const degree = Math.min(p.degree ?? 3, p.points.length - 1);
    const curve = this.approximate(p.points, degree, degree, POINTS_TOLERANCE_MM);
    const id = ctx.add("courbe", this.edgeOf(curve), { curve, ...named(p.name) });
    return { message: `Courbe ${id} : degré ${curve.Degree()}, ${curve.NbPoles()} points de contrôle.` };
  }

  private curveFromStroke(p: CommandParams["fit_curve_to_stroke"], ctx: Ctx) {
    if (!p.samples) throw new KernelError(`Geste ${p.stroke ?? ""} introuvable : échantillons absents.`);
    const pts = dedupe(p.samples.map((s) => s.p));
    if (pts.length < 2) throw new KernelError("Trait trop court.");
    if (p.closed) {
      const curve = this.periodic(pts);
      const id = ctx.add("courbe", this.edgeOf(curve), { curve, ...named(p.name) });
      return { message: `Courbe fermée ${id} : degré ${curve.Degree()}, ${curve.NbPoles()} points de contrôle, sans raccord.` };
    }
    const maxDeg = Math.min(p.max_degree ?? 5, pts.length - 1);
    const minDeg = Math.min(3, maxDeg);
    const curve = this.approximate(pts, minDeg, maxDeg, STROKE_TOLERANCE_MM[p.intent]);
    const id = ctx.add("courbe", this.edgeOf(curve), { curve, ...named(p.name) });
    return {
      message: `Courbe ${id} (${p.intent}) : degré ${curve.Degree()}, ${curve.NbPoles()} points de contrôle, tolérance ${STROKE_TOLERANCE_MM[p.intent]} mm.`,
    };
  }

  private loft(p: CommandParams["loft"], ctx: Ctx) {
    const oc = this.oc;
    const algo = new oc.BRepOffsetAPI_ThruSections(p.closed ?? false, false, 1e-6);
    for (const s of p.sections) algo.AddWire(this.wireOf(s));
    algo.Build(new oc.Message_ProgressRange());
    if (!algo.IsDone()) throw new KernelError("Le loft n'a pas abouti.");
    const id = ctx.add(p.closed ? "piece" : "surface", algo.Shape(), named(p.name));
    algo.delete();
    return { message: `Surface ${id} construite sur ${p.sections.length} sections.` };
  }

  private sweep(p: CommandParams["sweep"], ctx: Ctx) {
    const oc = this.oc;
    const algo = new oc.BRepOffsetAPI_MakePipeShell(this.wireOf(p.path));
    algo.Add(this.wireOf(p.profile), false, false);
    algo.Build(new oc.Message_ProgressRange());
    if (!algo.IsDone()) throw new KernelError("Le balayage n'a pas abouti.");
    const id = ctx.add("surface", algo.Shape(), named(p.name));
    algo.delete();
    return { message: `Surface ${id} balayée.` };
  }

  private offset(p: CommandParams["offset"], ctx: Ctx) {
    const oc = this.oc;
    const src = this.get(p.target);
    const algo = new oc.BRepOffsetAPI_MakeOffsetShape();
    algo.PerformBySimple(src.shape, p.distance_mm);
    if (!algo.IsDone()) throw new KernelError("Le décalage n'a pas abouti.");
    const id = ctx.add(src.kind === "courbe" ? "surface" : src.kind, algo.Shape(), named(p.name));
    algo.delete();
    return { message: `${id} décalé de ${p.distance_mm} mm depuis ${p.target}.` };
  }

  private fillet(p: CommandParams["fillet"]) {
    const oc = this.oc;
    const e = this.get(p.target);
    const edge = this.closestEdge(e.shape, p.edge_point);
    const algo = new oc.BRepFilletAPI_MakeFillet(e.shape, oc.ChFi3d_FilletShape.ChFi3d_Rational);
    algo.Add(p.radius_mm, edge);
    algo.Build(new oc.Message_ProgressRange());
    if (!algo.IsDone()) throw new KernelError(`Congé de ${p.radius_mm} mm impossible sur cette arête.`);
    e.shape = algo.Shape();
    algo.delete();
    return { modified: [e.id], message: `Congé de ${p.radius_mm} mm ajouté sur ${e.id}.` };
  }

  private movePoles(p: CommandParams["move_control_points"]) {
    const oc = this.oc;
    const e = this.get(p.target);
    if (!e.curve) throw new KernelError("Déplacement de points de contrôle : seules les courbes sont prises en charge pour l'instant.");
    for (const m of p.moves) {
      const i = m.index_u + 1;
      if (i > e.curve.NbPoles()) throw new KernelError(`Point de contrôle ${m.index_u} inexistant (${e.curve.NbPoles()} points).`);
      const pole = e.curve.Pole(i);
      e.curve.SetPole(i, new oc.gp_Pnt(pole.X() + m.delta[0], pole.Y() + m.delta[1], pole.Z() + m.delta[2]));
    }
    e.shape.delete();
    e.shape = this.edgeOf(e.curve);
    return { modified: [e.id], message: `${p.moves.length} point(s) de contrôle déplacé(s) sur ${e.id}.` };
  }

  // ---------------------------------------------------------------- outils

  private approximate(points: readonly Vec3[], degMin: number, degMax: number, tol: number): Geom_BSplineCurve {
    const oc = this.oc;
    const arr = new oc.NCollection_Array1_gp_Pnt(1, points.length);
    points.forEach((q, i) => arr.SetValue(i + 1, new oc.gp_Pnt(q[0], q[1], q[2])));
    const fit = new oc.GeomAPI_PointsToBSpline(arr, degMin, degMax, oc.GeomAbs_Shape.GeomAbs_C2, tol);
    if (!fit.IsDone()) throw new KernelError("Approximation de la courbe impossible.");
    const curve = fit.Curve();
    fit.delete();
    arr.delete();
    return curve;
  }

  /**
   * Courbe fermée périodique (C2 partout, y compris au point de départ) passant
   * par une sélection régulière des points : la forme est déjà propre, on
   * l'interpole sans en rajouter.
   */
  private periodic(points: readonly Vec3[]): Geom_BSplineCurve {
    const oc = this.oc;
    let pts = [...points];
    const [a, b] = [pts[0]!, pts.at(-1)!];
    if (pts.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3) pts = pts.slice(0, -1);
    if (pts.length > PERIODIC_POINTS) {
      const step = pts.length / PERIODIC_POINTS; // boucle : pas régulier, sans doubler le départ
      pts = Array.from({ length: PERIODIC_POINTS }, (_, i) => pts[Math.floor(i * step)]!);
    }
    if (pts.length < 3) throw new KernelError("Forme fermée trop petite.");
    const arr = new oc.NCollection_Array1_gp_Pnt(1, pts.length);
    pts.forEach((q, i) => arr.SetValue(i + 1, new oc.gp_Pnt(q[0], q[1], q[2])));
    const h = new oc.NCollection_HArray1_gp_Pnt(arr);
    const algo = new oc.GeomAPI_Interpolate(h, true, 1e-6);
    algo.Perform();
    if (!algo.IsDone()) throw new KernelError("Interpolation de la courbe fermée impossible.");
    const curve = algo.Curve();
    algo.delete();
    arr.delete();
    return curve;
  }

  private edgeOf(curve: Geom_BSplineCurve): TopoDS_Edge {
    const mk = new this.oc.BRepBuilderAPI_MakeEdge(curve);
    const edge = mk.Edge();
    mk.delete();
    return edge;
  }

  private wireOf(id: string): TopoDS_Wire {
    const e = this.get(id);
    if (e.kind !== "courbe") throw new KernelError(`${id} n'est pas une courbe.`);
    const mk = new this.oc.BRepBuilderAPI_MakeWire(this.oc.TopoDS.Edge(e.shape));
    const wire = mk.Wire();
    mk.delete();
    return wire;
  }

  private closestEdge(shape: TopoDS_Shape, point: Vec3): TopoDS_Edge {
    const oc = this.oc;
    const vertex = new oc.BRepBuilderAPI_MakeVertex(new oc.gp_Pnt(point[0], point[1], point[2])).Vertex();
    let best: TopoDS_Edge | undefined;
    let bestDist = Infinity;
    const ex = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum.TopAbs_EDGE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    for (; ex.More(); ex.Next()) {
      const edge = oc.TopoDS.Edge(ex.Current());
      const d = new oc.BRepExtrema_DistShapeShape(vertex, edge);
      const v = d.Value();
      d.delete();
      if (v < bestDist) {
        bestDist = v;
        best = edge;
      }
    }
    ex.delete();
    if (!best) throw new KernelError("Aucune arête trouvée.");
    return best;
  }

  private mesh(e: Entity, deflection: number): EntityMesh {
    const oc = this.oc;
    const positions: number[] = [];
    const indices: number[] = [];
    const lines: Float32Array[] = [];

    if (e.kind !== "courbe") {
      new oc.BRepMesh_IncrementalMesh(e.shape, deflection, false, 0.35, false).delete();
      const faces = new oc.TopExp_Explorer(e.shape, oc.TopAbs_ShapeEnum.TopAbs_FACE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
      for (; faces.More(); faces.Next()) {
        const face = oc.TopoDS.Face(faces.Current());
        const loc = new oc.TopLoc_Location();
        const tri = oc.BRep_Tool.Triangulation(face, loc, 0);
        if (!tri) continue;
        const trsf = loc.Transformation();
        const base = positions.length / 3;
        for (let i = 1; i <= tri.NbNodes(); i++) {
          const p = tri.Node(i).Transformed(trsf);
          positions.push(p.X(), p.Y(), p.Z());
        }
        const reversed = face.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED;
        for (let i = 1; i <= tri.NbTriangles(); i++) {
          const t = tri.Triangle(i);
          const a = t.Value(1) - 1 + base;
          const b = t.Value(2) - 1 + base;
          const c = t.Value(3) - 1 + base;
          if (reversed) indices.push(a, c, b);
          else indices.push(a, b, c);
        }
        loc.delete();
      }
      faces.delete();
    }

    const edges = new oc.TopExp_Explorer(e.shape, oc.TopAbs_ShapeEnum.TopAbs_EDGE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    for (; edges.More(); edges.Next()) {
      const adaptor = new oc.BRepAdaptor_Curve(oc.TopoDS.Edge(edges.Current()));
      const u0 = adaptor.FirstParameter();
      const u1 = adaptor.LastParameter();
      const n = 128;
      const line = new Float32Array((n + 1) * 3);
      for (let i = 0; i <= n; i++) {
        const p = adaptor.Value(u0 + ((u1 - u0) * i) / n);
        line.set([p.X(), p.Y(), p.Z()], i * 3);
      }
      lines.push(line);
      adaptor.delete();
    }
    edges.delete();

    const pos = new Float32Array(positions);
    const idx = new Uint32Array(indices);
    return { id: e.id, kind: e.kind, positions: pos, normals: vertexNormals(pos, idx), indices: idx, lines };
  }

  private get(id: string): Entity {
    const e = this.items.get(id);
    if (!e) throw new KernelError(`Entité inconnue : ${id}.`);
    return e;
  }

  private info(e: Entity): EntityInfo {
    const info: EntityInfo = { id: e.id, kind: e.kind, ...named(e.name) };
    if (e.curve) {
      info.degree = [e.curve.Degree()];
      info.poles = [e.curve.NbPoles()];
    }
    return info;
  }

  private nextId(kind: EntityKind): string {
    this.counters[kind] += 1;
    return `${kind}-${this.counters[kind]}`;
  }

  /** Après un identifiant imposé, évite qu'un identifiant automatique le réutilise. */
  private bumpCounter(id: string): void {
    const m = /^(courbe|surface|piece)-(\d+)$/.exec(id);
    if (m) {
      const kind = m[1] as EntityKind;
      this.counters[kind] = Math.max(this.counters[kind], Number(m[2]));
    }
  }

  private describeError(e: unknown): string {
    if (e instanceof Error) return e.message;
    if (typeof e === "number") {
      try {
        const failure = this.oc.OCJS.getStandard_FailureData(e);
        return `Erreur du noyau : ${failure.GetMessageString() || "échec géométrique"}.`;
      } catch {
        return "Erreur du noyau géométrique.";
      }
    }
    return String(e);
  }
}

interface Ctx {
  add(kind: EntityKind, shape: TopoDS_Shape, extra?: { name?: string; curve?: Geom_BSplineCurve }): string;
}

function named(name: string | undefined): { name?: string } {
  return name === undefined ? {} : { name };
}

/** Retire les échantillons consécutifs confondus (stylet immobile). */
function dedupe(points: readonly Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (const p of points) {
    const last = out.at(-1);
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) > 1e-6) out.push(p);
  }
  return out;
}

function vertexNormals(pos: Float32Array, idx: Uint32Array): Float32Array {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3];
    const ux = pos[b]! - pos[a]!, uy = pos[b + 1]! - pos[a + 1]!, uz = pos[b + 2]! - pos[a + 2]!;
    const vx = pos[c]! - pos[a]!, vy = pos[c + 1]! - pos[a + 1]!, vz = pos[c + 2]! - pos[a + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k]! += nx;
      n[k + 1]! += ny;
      n[k + 2]! += nz;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!) || 1;
    n[i]! /= l;
    n[i + 1]! /= l;
    n[i + 2]! /= l;
  }
  return n;
}
