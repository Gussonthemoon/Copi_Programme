# Tests de l'Atelier NURBS

Tests de bout en bout : un navigateur (Playwright + Chromium) pilote l'atelier comme un utilisateur.

```bash
python3 regen.py     # construit dbg.html = index.html + un accès de test (window.__t)
node t67.js          # un test ; il finit par « FAILS 0 » si tout passe
```

Relancer `regen.py` après chaque modification d'`index.html`.

- `t40.js` à `t67.js` : non-régression des outils (t40 : 49 parcours ; t43 : raccords ; t59 : découpes ;
  t64/t65 : historique ; t67 : fenêtre Raccorder G0-G3 ; t68 : Project avec historique ; t69 : découpe par un cercle ;
  t70 : cube de vues et pavé numérique ; t71 : échelle du gumball ; t72 : DupEdge ; t73 : Ctrl+gumball et arcs de rotation ;
  t74 : rotation au gumball, pivot, axes qui suivent la pièce et rapporteur ;
  t75 : vue Perspective, projection parallèle automatique en vue de face et retour en perspective en tournant ;
  t76 : cotes, textes, repères et mesures ;
  t77 : Make2D, mise en plan avec lignes cachées et export PDF/AI/SVG, vérifié avec pdfinfo et pdftotext ;
  t78 : fenêtres de raccord MatchCrv (G2 et G4 vérifiés par les dérivées) et BlendCrv, congé de courbes ;
  t79 : palettes détachées du menu de gauche (ouverture, déplacement, mémoire entre les sessions) ;
  t80 : outils de courbes (chanfrein, prolonger, décaler, carénage, ajuster, périodique, points et nœuds…) ;
  t81 : courbes depuis les surfaces (intersection, contours, coupe, silhouette, plaquer, isocourbes, géodésique…) ;
  t82 : création de surfaces et de solides (plane à trous, Sweep2, Patch, drapé, boîte, cône, tore, tuyau…) ;
  t83 : outils de surfaces (congés et chanfreins de surfaces avec ajustement, prolonger exact, décaler, fusionner,
  extruder, alléger, déplier, bords libres) ;
  t84 : modelage au stylet (trait élastique : tirer un point ou tout le trait, dureté, gomme, Ctrl+Z dans l'outil,
  trait commencé à côté de la surface, trait droit avec Ctrl ;
  ligne de caractère, pousser / creuser, coupe voulue, redessiner le reflet) ;
  t85 : dessin au stylet (trait juste : fusion des passages, repasser, trait de construction, accroche, boucle
  fermée périodique, gomme et touche E, trait droit avec Ctrl ; symétrie en direct ; ruban adhésif ; pistolet) ;
  t86 : revue au stylet (remarques avec leur vue, texte, gomme, Make2D, sauvegarde ; zone entourée qui répond ;
  mesure : cote et rayon ; gestes entourer, V, pont, flèche, zigzag, gribouillis ; mini tutos, guide, barre latérale)).
  Les traits sont de vrais événements `pointer` de type `pen` avec pression (`penlib.js`).
  t87 : barre du haut (menus Fichier et Vue à la souris et au clavier, fichiers récents gardés en copie,
  Enregistrer sous, Quitter ; onglets façon Rhino avec tous leurs outils, repli, barre de gauche masquable ;
  points roses des icônes de points de contrôle, Courbe en points blancs).
  t88 : touche Tab façon Adobe (plein écran des 4 vues avec la seule ligne de commande, messages en bulle,
  retour des panneaux ; Tab pendant la saisie d'un point verrouille toujours la direction).
  t89 : mode stylet visible (bouton ✎ Stylet pour entrer et sortir, dernier outil repris, pointeur crayon
  t90 : points 1 et 2 de Raccorder une courbe et de la Courbe de raccord, montrés au survol avant le clic, aimants (bout, milieu), glissé SurCourbe, poignées sur tangentes en pointillés, carte qui s'écarte des points et se déplace par son titre
  t91 : ouverture d'un fichier Rhino .3dm (rhino3dm embarqué, hors ligne) : courbes, surfaces, faces découpées, extrusions, calques, couleurs, unités ; `rhino.3dm` est généré avec rhino3dm 8.35.0.
  t92 : Ajuster (Trim) sur des courbes : courbes de coupe qui se coupent entre elles, morceau du milieu, Ctrl+Z.
  t93 : Reconstruire une courbe (fenêtre façon Rhino) : points, degré, continuité G0 à G4 gardée aux extrémités (vérifiée sur les dérivées), segments, écart maximum, original gardé ou non.
  t94 : Points de contrôle d’une courbe reliée à une autre : le raccord garde sa continuité (auto = celle mesurée, ou G0 à G4 au choix dans le panneau du point), le bout reste sur l’autre courbe, mode Libres.
  t95 : Un bord de surface compte comme une courbe (Loft, Balayages, BlendCrv…) ; courbe posée sur le bord : menu de sélection Courbe / Bord de surface / Aucun ; courbes de bord temporaires retirées à la fin.
  t96 : Balayage 2 rails sur des bords de surface : bords A, B, C, D (lettres dans la vue et dans la fenêtre), continuité G0 à G4 sur les 4 bords, G0 seul pour une simple courbe), aperçu, rangées ajoutées pour G3/G4, raccords vivants après Accepter.
  t97 : Raccorder : bords A et B (lettres dans la vue), choix de la surface qui se déforme (A, B ou les deux à mi-chemin), G2 tenu, lien vivant, Ctrl+Z.
  t98 : Surface par bords avec 3 courbes : U ouvert (4e bord = droite entre les bouts libres), triangle fermé (4e bord réduit à un coin), historique.
  t99 : Raccorder aux voisines : voisines trouvées sur chaque bord A..D, Libre ou G0 à G4 par bord, une rondeur par bord, G0 exact et tangence au milieu des bords, liens vivants, Annuler.
  t100 : Ligne de force : nouvelle courbe sur un bord entre deux croisements, bouts fixés, G0 à G4 avec ce qui la prolonge (G2 vérifié), points glissés, surfaces inchangées.
  t101 : Arête de contrôle : rangée posée exactement où on clique (rangée ajoutée, forme inchangée), glissée en bloc, dureté en direct, autre rangée par un clic, annuler, un seul pas d’annulation ; curseur Dureté du panneau des points.
  t102 : Réparer les cassures : surface à nœuds empilés (cassure de pente), avertissement en mode points, un seul nœud par ligne après réparation, surface lisse.
  t103 : Poids : poids des points sélectionnés (sans points : ils s’affichent), ×5 en direct, annuler, valeur exacte, un seul pas d’annulation.
  ou gomme, cadre rose ; conseil quand le stylet trace une fenêtre de sélection hors du mode stylet).
- `t2.js` à `t34.js` : tests plus anciens, certains peuvent ne plus correspondre à l'interface actuelle.
- `tbig*.js`, `tlag.js`, `tclick.js`, `tbatch*.js`, `tprof*.js` : mesures de performance sur de gros STEP,
  générés par `python3 genbig.py 25 big25.step` (25 Mo, copies de `out214.step`).
- Les captures d'écran vont dans `out/` (ignoré par git).
