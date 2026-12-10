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
Ajouter `?webgl` à l'adresse force le rendu WebGL2 (machine sans WebGPU).

## Utiliser

- **Clé API** : coller la clé Anthropic (`sk-ant-…`) dans la ligne de texte. Elle reste
  dans ce navigateur, jamais dans le dossier projet.
- **Stylet** : la pointe dessine (la souris aussi, bouton gauche). Bouton latéral
  maintenu = parler. Gomme = effacer le dernier trait. Second bouton latéral = annuler
  la dernière intervention de Claude. Navigation : bouton droit (rotation), molette.
- **Voix** : appuyer pour parler uniquement (bouton du stylet ou barre d'espace
  maintenue). Transcription locale par Whisper ; le modèle (environ 250 Mo) est
  téléchargé une fois depuis Hugging Face au premier usage, l'audio ne quitte jamais
  la machine. Dire « annule » juste après une demande l'empêche de partir.
- **Commandes locales** (sans appel à Claude) : « annule », « rétablis », « stop »,
  « reviens 2 étapes », « reviens à hier 15 h », « garde cette version : revue client »,
  « reviens à la version revue client », « vue de profil », « vue trois-quarts avant »,
  « monte le plafond journalier à 10 € », « exporte en STEP », « exporte les dépenses »,
  « parle-moi » / « tais-toi » (réponses à voix haute, désactivées par défaut).
- **Opus** : dire « avec Opus » dans la demande ; l'accord est demandé à chaque fois.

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
| `src/input` | Stylet (gestes), voix (Whisper local), mots « ici / ça » reliés aux gestes, commandes locales |
| `src/claude` | Prompt système, outils, boucle d'outils avec contrôle budgétaire |
| `src/app` | Orchestration |

## Dossier projet

```
projet.json
journal/journal-000000001.ndjson     un événement par ligne, écrit à chaque étape
instantanes/instantane-000000040.json état complet, toutes les 20 étapes
vignettes/<étape>.jpg                 vignette de chaque intervention
exports/maquette-AAAAMMJJ-HHMM.step   exports STEP
depenses/depenses-AAAA-MM.csv         export des dépenses du mois
```

## Noyau

`replicad-opencascadejs` (OCCT 7.x compilé en WebAssembly, LGPL-2.1) : courbes et
surfaces NURBS, lecture/écriture STEP. Le paquet `opencascade.js` 1.1.1 a été
écarté : il n'inclut pas les lecteurs/écrivains STEP.
