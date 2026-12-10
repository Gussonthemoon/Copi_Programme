# Studio NURBS — prototype V0

Modeleur NURBS dans le navigateur, sans barre d'outils : le designer s'exprime au
stylet, à la voix et sur une ligne de texte ; Claude (API Anthropic) modélise,
vérifie son travail et rend compte. Chrome/Edge uniquement, tout reste sur
l'ordinateur de l'utilisateur.

## Lancer

```bash
npm install
npm run dev
```

Ouvrir l'adresse affichée dans Chrome ou Edge, puis choisir le dossier du projet.

## Vérifier

```bash
npm test
npm run typecheck
```

## Organisation

| Dossier | Rôle |
|---|---|
| `src/config` | Table de prix des modèles (fichier unique), budgets et tolérances par défaut |
| `src/budget` | Coût des appels, journal des dépenses, plafonds, export CSV |
| `src/commands` | Catalogue typé des opérations (= outils de Claude), validation, rejeu de la recette |
| `src/history` | Étapes, annulation, retours, versions nommées |
| `src/project` | État du projet piloté par événements ; journal + instantanés dans le dossier |
| `src/storage` | Accès au dossier local (File System Access API) |
| `src/kernel` | Noyau OpenCascade (WASM) dans un Web Worker |
| `src/viewport` | Vue 3D WebGPU, éclairage studio |
| `src/input` | Commandes locales (« annule », « reviens 2 étapes », vues…) ; stylet et voix à venir |
| `src/app` | Orchestration |

## Dossier projet

```
projet.json
journal/journal-000000001.ndjson     un événement par ligne, écrit à chaque étape
instantanes/instantane-000000040.json état complet, toutes les 20 étapes
```

## Noyau

`replicad-opencascadejs` (OCCT 7.x compilé en WebAssembly, LGPL-2.1) : courbes et
surfaces NURBS, lecture/écriture STEP. Le paquet `opencascade.js` 1.1.1 a été
écarté : il n'inclut pas les lecteurs/écrivains STEP.
