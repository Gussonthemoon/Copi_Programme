import { bool, int, list, num, obj, ref, str, vec3, type Schema } from "./schema";

/**
 * Catalogue des opérations de modélisation. Chaque commande est nommée, typée,
 * et sert telle quelle d'outil à Claude. Unités : millimètres et degrés.
 */
export type Vec3 = [number, number, number];
export type Continuity = "G0" | "G1" | "G2" | "G3";

export interface StrokeSample {
  p: Vec3;
  /** Pression du stylet 0..1. */
  pressure: number;
  /** Instant relatif au début du trait (ms). */
  t: number;
}

export interface CommandParams {
  create_curve_from_points: { points: Vec3[]; degree?: number; name?: string };
  fit_curve_to_stroke: {
    /** Échantillons du trait (toujours présents dans la recette enregistrée). */
    samples?: StrokeSample[];
    /** Identifiant d'un geste de la demande en cours ; remplacé par ses échantillons avant exécution. */
    stroke?: string;
    intent: "souple" | "precis";
    max_degree?: number;
    /** Courbe fermée (périodique, sans raccord visible). */
    closed?: boolean;
    name?: string;
  };
  loft: { sections: string[]; closed?: boolean; name?: string };
  sweep: { profile: string; path: string; name?: string };
  network_surface: { u_curves: string[]; v_curves: string[]; name?: string };
  fillet: { target: string; edge_point: Vec3; radius_mm: number };
  trim: { surface: string; cutter: string; keep_point: Vec3 };
  split_surface_along_curve: { surface: string; curve: string };
  offset: { target: string; distance_mm: number; name?: string };
  match_continuity: { target: string; reference: string; level: Continuity };
  move_control_points: {
    target: string;
    moves: { index_u: number; index_v?: number; delta: Vec3 }[];
  };
  create_split_gap: {
    part_a: string;
    part_b: string;
    split_curve: string;
    gap_mm: number;
    flush_mm: number;
    flange_depth_mm: number;
    edge_radius_mm: number;
  };
  rename_entity: { target: string; name: string };
  delete_entity: { target: string };
}

export type CommandName = keyof CommandParams;

export interface CommandSpec {
  readonly name: CommandName;
  /** Description donnée à Claude. */
  readonly description: string;
  /** Libellé court affiché dans la frise d'historique. */
  readonly label: string;
  readonly schema: Schema & { type: "object" };
}

const name = str("Nom lisible donné à l'entité créée");
const continuity = ["G0", "G1", "G2", "G3"] as const;

const specs: { [N in CommandName]: Omit<CommandSpec, "name"> } = {
  create_curve_from_points: {
    label: "Courbe par points",
    description:
      "Crée une courbe NURBS passant au plus près des points donnés (approximation, degré bas). À utiliser pour une courbe décrite numériquement.",
    schema: obj(
      {
        points: list("Points de passage en mm", vec3("point"), 2),
        degree: int("Degré souhaité (3 par défaut)", { minimum: 1, maximum: 7 }),
        name,
      },
      ["points"],
    ),
  },
  fit_curve_to_stroke: {
    label: "Courbe au stylet",
    description:
      "Convertit un trait de stylet en une courbe NURBS propre, de degré bas et avec peu de points de contrôle. Donner `stroke` (identifiant du geste, ex. « geste-2 ») plutôt que recopier les points. intent « souple » = intention approximative (lissage fort), « precis » = contrainte à respecter fidèlement (appui ferme).",
    schema: obj(
      {
        samples: list(
          "Échantillons du trait",
          obj({ p: vec3("position mm"), pressure: num("0..1", { minimum: 0, maximum: 1 }), t: num("ms") }, ["p", "pressure", "t"]),
          2,
        ),
        stroke: str("Identifiant du geste (ex. « geste-2 »)"),
        intent: str("Niveau de contrainte", ["souple", "precis"]),
        max_degree: int("Degré maximal (5 par défaut)", { minimum: 2, maximum: 7 }),
        closed: bool("Courbe fermée (renseigné automatiquement pour une forme fermée)"),
        name,
      },
      ["intent"],
    ),
  },
  loft: {
    label: "Surface par sections",
    description: "Construit une surface passant par une suite ordonnée de courbes de section (loft).",
    schema: obj(
      {
        sections: list("Courbes de section, dans l'ordre", ref("courbe"), 2),
        closed: bool("Fermer la surface en solide"),
        name,
      },
      ["sections"],
    ),
  },
  sweep: {
    label: "Balayage",
    description: "Balaye une courbe profil le long d'une courbe chemin.",
    schema: obj({ profile: ref("profil"), path: ref("chemin"), name }, ["profile", "path"]),
  },
  network_surface: {
    label: "Surface sur réseau",
    description: "Construit une surface s'appuyant sur un réseau de courbes dans deux directions.",
    schema: obj(
      {
        u_curves: list("Courbes direction U", ref("courbe"), 1),
        v_curves: list("Courbes direction V", ref("courbe"), 1),
        name,
      },
      ["u_curves", "v_curves"],
    ),
  },
  fillet: {
    label: "Congé",
    description: "Ajoute un congé (rayon) sur l'arête de la pièce la plus proche du point donné.",
    schema: obj(
      {
        target: ref("pièce"),
        edge_point: vec3("Point proche de l'arête à arrondir (mm)"),
        radius_mm: num("Rayon (mm)", { minimum: 0.01 }),
      },
      ["target", "edge_point", "radius_mm"],
    ),
  },
  trim: {
    label: "Détourage",
    description: "Détoure une surface par une courbe ou une surface ; garde le côté contenant keep_point.",
    schema: obj(
      { surface: ref("surface"), cutter: ref("courbe ou surface de coupe"), keep_point: vec3("point du côté à garder") },
      ["surface", "cutter", "keep_point"],
    ),
  },
  split_surface_along_curve: {
    label: "Découpe",
    description: "Coupe une surface en deux le long d'une courbe (ligne de séparation).",
    schema: obj({ surface: ref("surface"), curve: ref("courbe") }, ["surface", "curve"]),
  },
  offset: {
    label: "Décalage",
    description: "Crée une surface ou pièce décalée à distance constante (positif = selon la normale).",
    schema: obj({ target: ref("surface ou pièce"), distance_mm: num("Distance (mm)"), name }, ["target", "distance_mm"]),
  },
  match_continuity: {
    label: "Raccord",
    description: "Raccorde le bord d'une surface à une surface de référence avec la continuité demandée (G0 à G3).",
    schema: obj(
      { target: ref("surface à modifier"), reference: ref("surface de référence"), level: str("Continuité", continuity) },
      ["target", "reference", "level"],
    ),
  },
  move_control_points: {
    label: "Points de contrôle",
    description:
      "Déplace des points de contrôle d'une courbe (index_u) ou d'une surface (index_u, index_v), indices à partir de 0.",
    schema: obj(
      {
        target: ref("courbe ou surface"),
        moves: list(
          "Déplacements",
          obj(
            {
              index_u: int("Indice U", { minimum: 0 }),
              index_v: int("Indice V (surfaces)", { minimum: 0 }),
              delta: vec3("Déplacement (mm)"),
            },
            ["index_u", "delta"],
          ),
          1,
        ),
      },
      ["target", "moves"],
    ),
  },
  create_split_gap: {
    label: "Ligne de séparation",
    description:
      "Sépare deux pièces voisines le long d'une ligne de séparation : jeu constant, affleurement, bords tombés (retours) et rayons d'arête.",
    schema: obj(
      {
        part_a: ref("première pièce"),
        part_b: ref("seconde pièce"),
        split_curve: ref("ligne de séparation"),
        gap_mm: num("Jeu (mm)", { minimum: 0 }),
        flush_mm: num("Affleurement (mm, 0 = à fleur)"),
        flange_depth_mm: num("Profondeur des retours (mm)", { minimum: 0 }),
        edge_radius_mm: num("Rayon d'arête (mm)", { minimum: 0 }),
      },
      ["part_a", "part_b", "split_curve", "gap_mm", "flush_mm", "flange_depth_mm", "edge_radius_mm"],
    ),
  },
  rename_entity: {
    label: "Renommer",
    description: "Renomme une entité.",
    schema: obj({ target: ref("entité"), name: str("Nouveau nom") }, ["target", "name"]),
  },
  delete_entity: {
    label: "Supprimer",
    description: "Supprime une entité.",
    schema: obj({ target: ref("entité") }, ["target"]),
  },
};

export const COMMANDS: readonly CommandSpec[] = (Object.keys(specs) as CommandName[]).map((n) => ({
  name: n,
  ...specs[n],
}));

export function isCommandName(value: string): value is CommandName {
  return Object.hasOwn(specs, value);
}

export function commandSpec(n: CommandName): CommandSpec {
  return { name: n, ...specs[n] };
}
