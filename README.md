# Kevopolis

Une île. Une journée. Une ville qui s'allume.

Kevopolis est un petit jeu de construction de ville très épuré, jouable dans le navigateur, sur ordinateur comme sur téléphone. Une partie dure environ cinq minutes.

## Le principe

Tu construis une ville sur une île en une seule journée. Chaque bâtiment posé fait avancer l'horloge d'une heure, de 6 h à minuit, et le ciel passe de l'aube au coucher de soleil puis à la nuit. À minuit, seuls les bâtiments « heureux » restent éclairés : ta ville brille selon la qualité de tes choix.

## Les bâtiments

| Bâtiment | Règle |
|---|---|
| Maison | 1 point, +1 par maison voisine |
| Parc | +1 par maison voisine, +1 au bord de l'eau |
| Boutique | +1 par maison ou atelier voisin |
| Atelier | 3 points, −2 par maison voisine |
| Place | +1 par type de voisin différent |
| Phare | 4 points au bord de l'eau, sinon 0 |

Seules les cases qui se touchent par un côté sont voisines. Les bois déjà présents sur l'île ne se construisent pas.

## Trois façons de jouer

- **L'île du jour** : la même pour tout le monde, avec une forme de carte qui change chaque jour
  (ronde, atoll, croissant, jumelles, presqu'île, trois îlots). L'écran de fin montre la semaine et la série de jours joués.
- **L'archipel** : douze îles faites à la main, chacune sa forme, son sac de cartes, ses trois vœux et ses propres
  seuils d'étoiles (calibrés par `npm run calibrer`). Les étoiles gagnées ouvrent les îles suivantes.
- **Une île au hasard** : la forme d'origine, une graine tirée au sort.

## Ce qu'il y a d'autre

- Trois vœux par île, +5 habitants chacun (huit vœux classiques, six de plus dans l'archipel).
- Aperçu des points gagnés ou perdus avant de poser un bâtiment.
- Annuler un coup, changer sa main (coûte une heure, deux fois par partie).
- Score sur trois étoiles (40, 54, 66 pour les îles classiques) et record gardé par île.
- Écran de fin : un titre de victoire qui change à chaque partie (huit titres), une phrase qui nomme la performance,
  barre des étoiles, habitants par bâtiment, vœux, meilleur coup, record, semaine de l'île du jour, île suivante.
  Les éléments arrivent en file, un toutes les 300 ms (d'un coup en mouvements réduits), et la prochaine récompense
  (étoile suivante, île ouverte, île du lendemain) en dernier. Sans étoile, l'écran dit pourquoi en une phrase
  et « Rejouer cette île » relance en un toucher.
- Couleurs : une seule couleur d'action (le vert lagon du timbre, bouton principal), textes à 4,5:1 au moins, jamais d'information
  portée par la couleur seule (gains et pertes signés, vœux cochés, étoiles manquantes creuses, son coupé barré).
- **Accueil à un seul gros bouton** : au lancement, deux cartes postales (le tableau de l'île au recto, le verso ligné
  avec le titre et le cachet du jour) et le timbre « Affranchir l'île du jour » sous le pouce
  (320 × 60 px, centré à 75,5 % de la hauteur) ; l'archipel, l'île au hasard et « Revoir le tutoriel » restent discrets.
  Les règles ne s'affichent plus qu'en partie, derrière « ? ». Un toucher, et l'on joue.
- **Premier geste guidé** : à la toute première partie, une main fantôme montre la carte à choisir, puis la case où la poser
  (« Touche encore pour construire ») ; la cible reste éclairée, le reste s'assombrit, et l'on touche à travers la main.
  Elle s'efface au premier bâtiment posé et ne revient plus (`guide` dans la sauvegarde) ; « Passer » l'efface aussi.
- **Tutoriel de première partie** : quatre bulles courtes (la main, construire, l'heure, les vœux) qui avancent
  quand on joue ; « Passer » ou Échap à tout moment, au clavier comme au doigt. « Revoir le tutoriel » sur l'accueil.
- **Partager l'image** : une carte 1080×1350 avec la ville qui brille à minuit, le score et les étoiles ; le partage
  du téléphone s'ouvre s'il sait envoyer un fichier, sinon le PNG est téléchargé. « Copier mon score » reste là.
- Sons doux, que l'on peut couper.

## L'identité : la carte postale du jour

Le menu est un objet du monde du jeu : une carte postale que l'on affranchit, que l'on remplit en construisant l'île,
et qui est oblitérée à minuit.

| Choix | Dans Kevopolis |
|---|---|
| Matière | Carton de carte postale : verso ligné, bords francs, bord blanc du recto peint. Ni pastille arrondie ni verre dépoli. |
| Lettrage | DM Serif Display (titres), Caveat (ce qui est écrit à la plume), Outfit (l'imprimé). Polices embarquées, licences OFL dans `fonts/`. |
| Bouton | Le timbre dentelé (action principale) ; les choix secondaires sont des lignes d'adresse écrites à la plume. |
| Verbe | « Affranchir » à la place de « Jouer » (`src/poste.js`). |
| Mouvement | La flamme du cachet ondule comme la mer ; le cachet se pose une fois à l'ouverture. Rien ne bouge en mouvements réduits. |

Palette : vert lagon `#2E7D6B`, sable doré `#F3B562`, carton `#F7F2E7`, encre bleu nuit `#1B2A41`.
En partie, l'heure est le cachet rond de la poste, les vœux sont une étiquette à cases, les cartes de la main de petites
cartes postales timbrées, le tutoriel un pli « par avion ». L'archipel est une planche de timbres ; l'écran de fin porte
le cachet « MINUIT » du jour et la prochaine récompense sur une étiquette « par avion ».

## Raccourcis clavier

`1` `2` `3` pour choisir une carte, les **flèches** pour promener un curseur sur l'île (la case et les habitants
gagnés sont lus par les lecteurs d'écran), `Entrée` ou `Espace` pour construire, `R` pour une nouvelle main, `Z` pour annuler,
`Échap` pour passer le tutoriel, fermer l'archipel ou reprendre la partie depuis les règles.

Une partie entière se joue sans souris : le focus entre dans le panneau qui s'ouvre (accueil, archipel, écran de fin),
les panneaux cachés et le jeu derrière un panneau ouvert ne le reçoivent jamais (`inert`).
Une touche maintenue n'agit qu'une fois (`R`, `Z`, `Entrée`) ; seules les flèches se répètent.

## À la manette

Toute manette reconnue par le navigateur (disposition standard : Xbox, PlayStation, Switch Pro…), branchée ou en Bluetooth :

| Manette | En partie | Dans un panneau (accueil, archipel, fin) |
|---|---|---|
| Croix ou stick gauche | promène le curseur sur l'île | passe d'un bouton à l'autre |
| A (croix PlayStation) | montre le curseur, puis construit ; « Suivant » dans le tutoriel | appuie sur le bouton cerné |
| B (rond) | passe le tutoriel | retour (ferme l'archipel, reprend la partie) |
| LB / RB | carte précédente / suivante | |
| X (carré) / Y (triangle) | nouvelle main / annuler | |
| Start | règles (la partie attend) | reprend la partie |

La manette passe par les mêmes chemins que le clavier (`src/manette.js` sans DOM, testé sous Node ; `src/pad.js`).
Un bouton tenu n'agit qu'une fois ; la croix tenue se répète comme une flèche.

## Lancer le jeu

En ligne : https://yankamkevin.github.io/kevopolis/ (une fois GitHub Pages activé).

En local, le jeu est en modules ES : il faut un petit serveur (un double-clic sur `index.html` ne suffit plus).

```bash
npm start          # puis ouvrir http://localhost:8000
```

## Technique

Version 1.8.0 (affichée sur l'accueil). Pas d'étape de compilation : le navigateur charge `src/main.js`.
Tout le JavaScript est vérifié par TypeScript en mode strict (`// @ts-check` + JSDoc, `noImplicitAny`,
`noUnusedParameters`…, `npm run types`) ; les types partagés sont dans `src/types.js`.

| Fichier | Rôle |
|---|---|
| `src/rules.js` | Règles : bâtiments, score de chaque case, vœux, étoiles. Sans DOM. |
| `src/island.js` | Formes de carte et génération d'une île à partir d'une graine. Sans DOM. |
| `src/archipel.js` | Les douze îles de l'archipel, leurs seuils et leur ouverture. Sans DOM. |
| `src/daily.js` | Île du jour : date locale, forme du jour, série, semaine. Sans DOM. |
| `src/game.js` | Déroulé d'une partie : poser, nouvelle main, annuler, minuit, meilleur coup. Sans DOM. |
| `src/stats.js` | Bilan de l'écran de fin. Sans DOM. |
| `src/tutosteps.js`, `src/tuto.js` | Étapes du tutoriel (sans DOM) et sa bulle. |
| `src/guide.js`, `src/guidage.js` | Premier geste guidé : quoi montrer selon l'état (sans DOM), puis la main fantôme et le voile. |
| `src/praise.js` | Mots de l'écran de fin : titres de victoire, phrase de performance, échec expliqué, récompense. Sans DOM. |
| `src/palette.js` | Couleurs qui portent un sens (gain, perte, neutre, action), reprises en jetons dans `style.css`. Sans DOM. |
| `src/poste.js`, `src/render/cachet.js`, `src/habillage.js` | Habillage « carte postale » : verbe et mots du cachet daté (sans DOM), dessin du cachet rond, branchement sur l'accueil et l'écran de fin. |
| `style.css`, `carte-postale.css` | Structure (places, tailles, états), puis habillage (carton, timbres, cachets, écran titre). |
| `src/sharecard.js`, `src/share.js` | Carte de partage : cadrage, dessin, nom de fichier, partage ou téléchargement (sans DOM), puis branchement sur l'écran. |
| `src/save.js` | Sauvegarde versionnée et migrations. |
| `src/state.js`, `src/types.js` | État partagé, types. |
| `src/render/` | `view.js` (canvas, cadrage, case sous le doigt), `frame.js` (boucle d'affichage), `draw.js` (bâtiments), `lights.js` (lumières de la nuit), `icons.js` (cartes, miniatures d'îles). |
| `src/ui.js`, `src/menu.js`, `src/endscreen.js` | Interface en jeu, accueil et archipel, écran de fin. |
| `src/input.js`, `src/audio.js`, `src/art.js` | Souris/doigt/clavier, sons, visuels peints. |
| `src/cursor.js`, `src/panels.js` | Curseur clavier sur l'île et ses annonces (sans DOM) ; focus et `inert` des panneaux. |

Téléphone : devicePixelRatio plafonné à 2, ordre des cases, reflets, scores et aperçu mis en cache
(recalculés seulement quand l'île change), halo flouté calculé une fois, boucle d'affichage arrêtée quand l'onglet est caché.

## Visuels

Les 7 visuels du dossier `art/` ont été peints avec Codex (prompts dans `tools/art/prompts.json`) :
le tableau de l'île sous l'accueil et les 6 cartes de bâtiments (main et règles). L'archipel a deux visuels tirés
de ce tableau par `python3 tools/art/archipel.py` : le fond de l'écran des îles (le tableau passé à l'heure bleue)
et deux motifs peints (la mer, les pavés) qui posent chaque miniature d'île sur un lagon. Un vrai tableau de l'archipel
peut le remplacer : son prompt est prêt (`archipel` dans `prompts.json`, puis `generer.sh` et `finir.py`). Les bâtiments
posés sur l'île restent dessinés en isométrique, pour garder leurs fenêtres qui s'allument la nuit.
Si une image manque, le jeu retombe sur le dessin d'origine.

## Appli Android

Kevopolis existe aussi en appli Android (Capacitor) : plein écran, icône et écran de démarrage tirés de l'illustration de l'accueil, police et images embarquées (aucune connexion nécessaire). Le jeu lui-même reste sans étape de construction : `npm run mobile:www` copie les fichiers listés dans `mobile/mobile.config.json` dans `mobile/www/` et vérifie que rien n'y manque ni ne vient d'Internet.

- **Télécharger** : [kevopolis.apk](https://github.com/yankamkevin/kevopolis/releases/latest/download/kevopolis.apk) (dernière version publiée).
- **Bouton retour** : comme Échap (archipel, tutoriel, règles rouvertes) ; en pleine partie, il ouvre l'accueil par-dessus (un second retour reprend la partie) ; après minuit, il ramène à l'accueil ; à l'accueil, il quitte l'appli.
- **Arrière-plan** : le son se coupe et l'île cesse d'être dessinée ; la partie attend telle quelle.
- **CI** (`.github/workflows/android.yml`) : construction de l'APK, puis parcours au doigt sur un émulateur Android (`tests/android.mjs`, bâtiments posés en touchant deux fois la même case) ; à chaque fusion sur `main`, l'APK est publié dans les Releases (`android-v<version>`).

```bash
npm run mobile:sync     # fichiers du jeu -> mobile/www -> android/
npm run mobile:icones   # icônes et écran de démarrage depuis art/titre.webp
npm run mobile:apk      # APK signé (clé fournie par KEV_KEYSTORE)
npm run mobile:test     # parcours au doigt sur un Android branché (adb)
```

Signature : `bash mobile/creer-cle.sh kevopolis` crée la clé et l'enregistre dans les secrets GitHub (jamais dans le dépôt).

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `tests/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store).
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # fichiers du jeu -> mobile/www -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevopolis` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.

## Sauvegarde

Clé `kevopolis.sauvegarde` dans le navigateur, version 4 :
`{ version, muted, best: { île: habitants }, days: { AAAA-MM-JJ: habitants }, games, tuto, guide }` (400 îles et 120 jours au plus).
Tout changement de format incrémente `SAVE_VERSION` et ajoute une étape à `MIGRATIONS` (la v1 → v2 retrouve
les jours joués dans les records de l'île du jour ; la v2 → v3 marque le tutoriel comme vu pour qui a déjà joué ; la v3 → v4 ajoute `guide`, déjà vrai pour qui a vu le tutoriel ;
l'original est gardé sous `kevopolis.sauvegarde.v<N>`).
Une sauvegarde abîmée ou d'une version plus récente est mise de côté sous `kevopolis.sauvegarde.abimee`, jamais écrasée.
L'ancien format (`kevo-mute` et `kevo-best-<île>`) est repris automatiquement une fois, puis effacé.

## Tests

```bash
npm ci
npx playwright install chromium
npm test            # types + unitaires + fumée + partie complète + manette + grille + performance ; captures dans test-results/
```

- `npm run unit` (182 tests) : score de chaque bâtiment et ses cas limites (bords, lagon, diagonales, bois), les 14 vœux
  au seuil et juste en dessous, chaque forme d'île (taille, d'un seul tenant, bois, sac), l'île d'origine inchangée,
  les 12 îles de l'archipel (valides, jouables, calibrées, ouverture), l'île du jour (date locale, série, semaine),
  la partie (poser, nouvelle main, annuler, minuit, meilleur coup), le bilan de fin, le tutoriel (enchaînement des étapes), le curseur clavier (flèches, mer sautée, annonces), la manette (boutons, stick et zone morte, un appui = une action, répétition de la croix),
  la carte de partage (cadrage, nom de fichier, partage ou téléchargement, contenu), les visuels, le premier geste guidé (carte puis case, second toucher),
  les mots de l'écran de fin (titres, performance, échec, récompense, file), la palette (jetons, contrastes, daltonisme : ΔE ≥ 10 entre gain, perte et neutre
  en protanopie, deutéranopie et tritanopie, `tests/support/vision.mjs`), la sauvegarde (v1 → v2 → v3 → v4, abîmée,
  trop récente, stockage plein ou bloqué, 300 textes au hasard), et des garde-fous de structure (fichiers < 400 lignes).
- `npm run smoke` : le jeu joue tout seul sur ordinateur, iPhone SE et Pixel 7 couché ; échoue sur toute erreur console, un bouton hors écran, une page qui déborde ou une chute d'images/s.
- `npm run partie` (83 vérifications) : police embarquée et aucune requête hors du jeu ; l'île du jour jouée jusqu'à minuit en vrais clics (tutoriel ouvert), écran de fin complet, image du score téléchargée (PNG 1080×1350, ville dessinée), record et son retrouvés après rechargement, archipel peint puis une île et l'île suivante, boucle arrêtée onglet caché, ancien format, sauvegarde abîmée ; le tutoriel au clavier seul (Entrée, touches 1-3, Échap, « Revoir le tutoriel ») ; puis sur iPhone SE : tutoriel passé au doigt, archipel, partie au doigt, partage natif de l'image et partage annulé, cibles d'au moins 44 px ; une partie entière au clavier seul (focus dans les panneaux, panneaux cachés jamais atteints, Échap, curseur aux flèches, écran de fin), clic droit sans effet, son en veille onglet caché, mouvements réduits.
- `npm run manette` (30 vérifications) : une partie entière à la manette seule (fausse manette standard : accueil, archipel, tutoriel, LB/RB, croix et stick, A, X tenu, Y, Start, écran de fin), R / Z / Ctrl+Z maintenus qui n'agissent qu'une fois, et sur cinq tailles de téléphone (320×568 à 667×375) aucun bouton de la partie recouvert, « Annuler » qui répond au doigt.
- `npm run grille` (86 vérifications) : la grille « top 10 mobile » mesurée au doigt sur 412 × 915 et 360 × 640 : taille et place du bouton
  principal, un seul bouton à la couleur d'action, un toucher avant de jouer, premier geste en moins de 10 s, main fantôme touchée à travers
  puis disparue pour de bon, aucun toucher sans effet, contraste réel de chaque texte (alpha composé, `tests/support/lisibilite.mjs`),
  cibles d'au moins 44 px, écran de fin en file, titres qui changent, échec relancé en un toucher, mouvements réduits.
- `npm run perf` : ville finie la nuit, mémoire créée par image (seuil 30 Ko, ~18 Ko mesurés, ~75 Ko avant la passe 3), temps de dessin d'une image (ordinateur, téléphone ralenti ×4) et images/s sur téléphone ralenti.
- Ports des serveurs de test tirés entre 5200 et 5999, serveur lancé par chaque test (`tests/serveur.mjs`), jamais réutilisé ; chaque test vérifie que la page servie est bien Kevopolis avant de commencer.

La CI GitHub (`.github/workflows/tests.yml`) lance tout sur chaque PR et bloque en cas d'échec. GitHub Pages publie directement la branche `main` (fichier `.nojekyll`).

## À décider par Kevin

- **Tutoriel** : aujourd'hui il s'ouvre à la toute première partie, quel que soit le mode (île du jour, archipel, île au hasard). Le garder ainsi, ou seulement sur l'île du jour ?
- **Taille de l'île sur les petits téléphones** : sur un écran de 320 px (iPhone SE de première génération), l'île fait environ 220 px de large (cases d'environ 31 px, qu'on touche deux fois pour poser). Sur 360 × 640, une case fait 67 × 34 px et sur 412 × 915, 77 × 39 px : la hauteur du losange reste sous les 44 px de la grille, compensée par l'aperçu au premier toucher. Faut-il agrandir l'île (en réduisant le panneau des vœux ou les cartes), ou cela convient-il ?
- **Tableau de l'archipel** : l'archipel utilise un fond tiré du tableau existant ; un vrai tableau dédié reste à peindre.
- **Nom public et icône** (grille top 10, points 1 à 3) : « Kevopolis » garde la marque dans le nom ; un nom qui dit le geste ou l'objet, une icône sans texte et la fiche store restent à choisir.
- **Bulle du tutoriel sur téléphone** : elle se place en haut de l'écran et recouvre l'horloge et les boutons ↶ ♪ ? le temps du tutoriel (« Passer » les libère). Choix de mise en page de la 1.3, à confirmer.
