/**
 * Commandes courtes exécutées localement, sans appeler Claude.
 * Entrée : texte libre (transcription vocale ou ligne clavier).
 */
export type ViewName = "profil" | "face" | "dessus" | "trois-quarts avant" | "trois-quarts arriere" | "arriere";

export type LocalCommand =
  | { kind: "annule" }
  | { kind: "retablis" }
  | { kind: "reviens"; steps: number }
  | { kind: "reviens_a"; when: Date }
  | { kind: "reviens_version"; name: string }
  | { kind: "garde_version"; name: string }
  | { kind: "stop" }
  | { kind: "affichage"; mode: "reflets" | "zebra" | "peignes"; on: boolean }
  | { kind: "vue"; view: ViewName }
  | { kind: "plafond"; scope: "jour" | "mois"; eur: number }
  | { kind: "export_step" }
  | { kind: "export_depenses" }
  | { kind: "voix_parlee"; on: boolean }
  | { kind: "garde_trait" }
  | { kind: "plein_ecran" };

const NUMBERS: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
};

export function normalizeSpeech(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/€/g, " € ")
    .replace(/(\d),(\d)/g, "$1#$2")
    .replace(/[.,!?;:«»"\-/]/g, " ")
    .replace(/#/g, ",")
    .replace(/\s+/g, " ")
    .trim();
}

/** Reconnaît une commande locale, ou renvoie `undefined` (la demande ira à Claude). */
export function parseLocalCommand(text: string, now: Date = new Date()): LocalCommand | undefined {
  const raw = text.trim();
  const t = normalizeSpeech(raw);
  if (/^(annule|annuler|defais)( ca| la derniere( etape| modif\w*)?)?$/.test(t)) return { kind: "annule" };
  if (/^(retablis|refais|retablir)( ca)?$/.test(t)) return { kind: "retablis" };
  if (/^(stop|arrete|arrete toi|stoppe)$/.test(t)) return { kind: "stop" };

  const back = /^reviens (\d+|\w+) etapes?( en arriere)?$/.exec(t);
  if (back) {
    const n = /^\d+$/.test(back[1]!) ? Number(back[1]) : NUMBERS[back[1]!];
    if (n) return { kind: "reviens", steps: n };
  }

  const at = /^reviens a (aujourd hui|hier|avant hier)?\s*(\d{1,2}) ?h ?(\d{2})?$/.exec(t);
  if (at) {
    const daysAgo = at[1] === "hier" ? 1 : at[1] === "avant hier" ? 2 : 0;
    const when = new Date(now);
    when.setDate(when.getDate() - daysAgo);
    when.setHours(Number(at[2]), Number(at[3] ?? 0), 59, 999);
    return { kind: "reviens_a", when };
  }

  // Les noms de version gardent leur casse et leurs accents.
  const keep = /^garde (?:cette|la) version\s*[:\-–]?\s*(.+?)[.!]?$/iu.exec(raw);
  if (keep) return { kind: "garde_version", name: keep[1]!.trim() };
  const toVersion = /^reviens (?:à|a) la version\s*[:\-–]?\s*(.+?)[.!]?$/iu.exec(raw);
  if (toVersion) return { kind: "reviens_version", name: toVersion[1]!.trim() };

  const display = /^(montre|affiche|cache|enleve) (les )?(reflets|zebras?|peignes?( de courbure)?)$/.exec(t);
  if (display) {
    const on = display[1] === "montre" || display[1] === "affiche";
    const what = display[3]!;
    const mode = what.startsWith("reflet") ? "reflets" : what.startsWith("zebra") ? "zebra" : "peignes";
    return { kind: "affichage", mode, on };
  }

  const cap = /^(?:monte|releve|passe|mets|fixe)? ?(?:le )?plafond (journalier|du jour|quotidien|mensuel|du mois) (?:a )?(\d+(?:[ ,]\d+)?) ?(?:€|e|eur|euros?)?$/.exec(t);
  if (cap) {
    const scope = cap[1] === "mensuel" || cap[1] === "du mois" ? "mois" : "jour";
    return { kind: "plafond", scope, eur: Number(cap[2]!.replace(" ", ".").replace(",", ".")) };
  }
  if (/^export(e|er)? (en |le |au format )?step$/.test(t)) return { kind: "export_step" };
  if (/^export(e|er)? (les |le )?(depenses|couts|budget)$/.test(t)) return { kind: "export_depenses" };
  if (/^(parle moi|reponds a voix haute|active la voix parlee)$/.test(t)) return { kind: "voix_parlee", on: true };
  if (/^(tais toi|coupe la voix|desactive la voix parlee)$/.test(t)) return { kind: "voix_parlee", on: false };
  if (/^(garde|laisse|remets) (mon|le) trait( d origine)?$/.test(t)) return { kind: "garde_trait" };
  if (/^((passe |mets |mode )?(en )?plein ecran|quitte le plein ecran|sors du plein ecran)$/.test(t)) return { kind: "plein_ecran" };

  const view = /^vue (de )?(profil|face|dessus|arriere|trois quarts avant|3 ?4 avant|trois quarts arriere|3 ?4 arriere)$/.exec(t);
  if (view) {
    const v = view[2]!;
    const name: ViewName = v.includes("avant")
      ? "trois-quarts avant"
      : v.includes("quart") || /^3 ?4/.test(v)
        ? "trois-quarts arriere"
        : (v as ViewName);
    return { kind: "vue", view: name };
  }
  return undefined;
}
