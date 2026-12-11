import { describe, expect, it } from "vitest";
import { parseLocalCommand } from "./localCommands";

describe("commandes locales", () => {
  it.each([
    ["annule", { kind: "annule" }],
    ["Annule !", { kind: "annule" }],
    ["annule la dernière étape", { kind: "annule" }],
    ["stop", { kind: "stop" }],
    ["reviens 2 étapes", { kind: "reviens", steps: 2 }],
    ["Reviens deux étapes en arrière", { kind: "reviens", steps: 2 }],
    ["montre les reflets", { kind: "affichage", mode: "reflets", on: true }],
    ["cache les zébras", { kind: "affichage", mode: "zebra", on: false }],
    ["affiche les peignes de courbure", { kind: "affichage", mode: "peignes", on: true }],
    ["vue de profil", { kind: "vue", view: "profil" }],
    ["vue trois-quarts avant", { kind: "vue", view: "trois-quarts avant" }],
    ["Vue 3/4 arrière", { kind: "vue", view: "trois-quarts arriere" }],
    ["monte le plafond journalier à 10 €", { kind: "plafond", scope: "jour", eur: 10 }],
    ["plafond mensuel 80,5 euros", { kind: "plafond", scope: "mois", eur: 80.5 }],
    ["exporte en STEP", { kind: "export_step" }],
    ["exporte les dépenses", { kind: "export_depenses" }],
    ["parle-moi", { kind: "voix_parlee", on: true }],
    ["tais-toi", { kind: "voix_parlee", on: false }],
    ["garde mon trait", { kind: "garde_trait" }],
    ["plein écran", { kind: "plein_ecran" }],
    ["passe en plein écran", { kind: "plein_ecran" }],
    ["quitte le plein écran", { kind: "plein_ecran" }],
    ["remets le trait d'origine", { kind: "garde_trait" }],
  ])("« %s »", (text, expected) => {
    expect(parseLocalCommand(text)).toEqual(expected);
  });

  it("« reviens à hier 15 h »", () => {
    const now = new Date(2026, 11, 10, 9, 0);
    const cmd = parseLocalCommand("reviens à hier 15 h", now);
    expect(cmd?.kind).toBe("reviens_a");
    if (cmd?.kind !== "reviens_a") return;
    expect(cmd.when.getDate()).toBe(9);
    expect(cmd.when.getHours()).toBe(15);
  });

  it("versions nommées : garde le nom tel que dit", () => {
    expect(parseLocalCommand("garde cette version : revue client")).toEqual({ kind: "garde_version", name: "revue client" });
    expect(parseLocalCommand("Reviens à la version Revue Client")).toEqual({ kind: "reviens_version", name: "Revue Client" });
  });

  it("le reste va à Claude", () => {
    expect(parseLocalCommand("toit -20 mm")).toBeUndefined();
    expect(parseLocalCommand("annule le congé sur l'aile")).toBeUndefined();
    expect(parseLocalCommand("jeu 4 mm, affleurement zéro")).toBeUndefined();
  });
});
