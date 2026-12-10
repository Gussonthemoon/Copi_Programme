import type { Tolerances } from "../config/defaults";
import type { Step } from "../history/history";
import { describeStroke, type StrokeRecord } from "../input/bundle";
import type { EntityInfo } from "../kernel/types";

/** Contexte du projet joint à chaque demande (variable : jamais dans le prompt système). */
export function buildContext(input: {
  entities: readonly EntityInfo[];
  recentSteps: readonly Step[];
  tolerances: Tolerances;
  glossary: Readonly<Record<string, string>>;
  strokes: readonly StrokeRecord[];
}): string {
  const lines: string[] = ["[Contexte du projet]"];
  lines.push(
    input.entities.length === 0
      ? "Entités : aucune (projet vide)."
      : "Entités :\n" + input.entities.map((e) => `- ${describeEntity(e)}`).join("\n"),
  );
  if (input.recentSteps.length > 0) {
    lines.push("Dernières étapes :\n" + input.recentSteps.map((s) => `- « ${s.words} » → ${s.summary}`).join("\n"));
  }
  const t = input.tolerances;
  lines.push(
    `Tolérances : G0 ${t.g0Mm} mm, G1 ${t.g1Deg}°, G2 ${t.g2Ratio * 100} %, jeu ±${t.gapMm} mm, affleurement ±${t.flushMm} mm.`,
  );
  const words = Object.entries(input.glossary);
  lines.push(
    words.length === 0
      ? "Glossaire de l'utilisateur : vide."
      : "Glossaire de l'utilisateur (ses mots → termes techniques) :\n" + words.map(([w, term]) => `- ${w} → ${term}`).join("\n"),
  );
  if (input.strokes.length > 0) {
    lines.push("[Gestes du stylet pendant cette demande]\n" + input.strokes.map((s) => `- ${describeStroke(s)}`).join("\n"));
  }
  return lines.join("\n");
}

function describeEntity(e: EntityInfo): string {
  const parts = [`${e.id}${e.name ? ` « ${e.name} »` : ""} (${e.kind}`];
  if (e.degree) parts.push(`, degré ${e.degree.join("×")}`);
  if (e.poles) parts.push(`, ${e.poles.join("×")} points de contrôle`);
  return parts.join("") + ")";
}
