# Notes sur Millonarios Gordos

Tiré de « Nini FC, le jeu » (dépôt nini-fc) : même jeu, mais on choisit son équipe parmi les huit de la ligue MPG. État au 24 décembre 2026, version 1.1.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `jeu/moteur.js` | Règles, ballon, comportement des joueurs. Ne connaît ni l'affichage ni les clubs. |
| `jeu/donnees.js` | Effectifs et calendrier. Créé par `outils-jeu/notes.py`, ne pas modifier à la main |
| `jeu/clubs.js` | Couleurs, stade, musique et coupes de cheveux de chaque club |
| `jeu/visages.js` | Visages des joueurs, dessinés un par un |
| `jeu/jeu.js` | Clubs (écussons, maillots), menus, saison, sauvegarde, commandes. `VERSION`, en haut, s'affiche sur l'écran titre |
| `jeu/pixel.js` | Dessin du match |
| `jeu/musique.js` | Musiques et bruitages 8 bits, calculés par le code |
| `jeu/index.html` | Écrans et styles |
| `jeu/logos/` | Écussons des adversaires, 33 x 29 pixels au plus |

`outils-jeu/` n'est pas publié : `vercel.json` ne sert que le dossier `jeu/`.

- `releve-mpg-ea.csv` : relevé brut, notes MPG et EA FC 27 ;
- `notes.py` : règle de calcul des notes, plafonds, choix des 18 joueurs ; écrit `joueurs.csv` et `jeu/donnees.js` ;
- `calendrier.csv` : les 56 matchs de la ligue ;

- `simuler.cjs` : simule des matchs entre les vraies équipes pour régler la difficulté ;
- `stade.py` : dessine le stade et les supporters de l'accueil (Python et Pillow) ; avec `vide`, la version sans nom ni écusson que `clubs.js` recolore ;
- `logos/*.py` : un script par écusson, redessiné à la main pixel par pixel (Python et Pillow) ;
- `joueurs-modele.csv` : modèle de fichier pour fournir les joueurs d'une ligue.

## Choix faits avec Axel

- Pixel art uniquement ; musique 8 bits dans l'esprit de Captain Tsubasa ; pas de bruit de foule.
- Ni fautes ni palmarès.
- En défense, aucun pressing automatique : le joueur dirige, un bouton tacle (debout si le ballon est à portée, glissé sinon), l'autre change vers le joueur le plus proche.
- Les coéquipiers ne doivent pas intercepter tout seuls. Ils se placent et marquent, c'est tout.
- Matchs visés : 3 à 5 buts au total environ, avec des tirs adverses de loin et des gardiens battables.
- Jeu pensé d'abord pour le téléphone, tenu à la verticale.

## Régler la difficulté

- `NIVEAUX`, en haut de `moteur.js`, contient tous les réglages par niveau, chacun expliqué en commentaire.
- `adapte()` ajuste les adversaires d'un match à l'autre selon l'écart de buts. Le réglage est sauvegardé par équipe et par niveau dans `E.adv5`. Départ : -1.
- `reagit()` les ajuste pendant le match, à chaque but.
- `faim()` rend leur attaque plus tranchante quand ils n'ont pas tiré depuis longtemps.
- `JAUGE` : points de chaque action. Avec 1,2 par passe et 2,2 par ballon repris, le jeu d'origine donnait 0,8 tir spécial par match, jamais deux, et aucun dans 11 à 23 % des matchs. Maintenant : 1,4 par match, et 1 % de matchs sans. `rival` règle la jauge adverse : 0 tir en Facile, 0,6 en Normal, 1 en Expert.
- Tir spécial adverse : `peutSpecialA()` et `specialA()`. Il part dès que la jauge est pleine et qu'un adversaire a le ballon après le milieu de terrain (`ZONE_A`, depuis la 1.12.1), avec `REACTION` (0,8 s) pour laisser une chance de le tacler. Jauge pleine, ils ne gâchent plus l'occasion avec une frappe normale. En Normal, 97 % des tirs prêts sont utilisés (65 % avant la 1.0), après 2,4 s d'attente médiane (14,9 avant). L'issue est tirée au sort au départ du tir, avec la même chance d'arrêt pour les deux gardiens (`ARRET`, 25 %), quelles que soient leurs notes. Axel n'a pas voulu d'un choix de côté pour le plongeon (essayé en 0.4, retiré).
- `GANT` : poids de la note du gardien sur les frappes normales. Avant, elle ne comptait presque pas. Mesuré sur 616 matchs : Courtois (86) arrête 55 % des tirs cadrés contre vous et 76 % pour vous, Dimitrievski (77) 46 % et 71 %. 5,7 buts par match.
- Bilan de fin de saison d'Axel (24 déc. 2026) : facile au début, vraiment dur ensuite. Mesuré en Normal avec un bon joueur simulé, environ 140 matchs par cas, réglage des adversaires / forme de l'équipe : -1 / 100, 97 % de victoires ; 2 / 100, 70 % ; 2 / 35, 45 % ; 5 / 100, 34 % ; 5 / 35, 16 %. Deux effets s'ajoutent : `adapte()` monte jusqu'à 5 après de larges victoires, et un titulaire jamais remplacé tombe à 35 de forme à la 14e journée. Depuis la 1.3, le plafond est réglé par niveau (`x` dans `NIVEAUX`) : 3 en Normal, au choix d'Axel, 5 en Facile et en Expert. À 3 en Normal : 59 % de victoires et 12 % de défaites en pleine forme, 44 et 21 % à 60 de forme, 36 et 30 % à 35 (plus de 300 matchs par cas). À 5 en Facile : 77 % de victoires. Remplacé en 1.14 : plus de fatigue, et adaptation réglée sur le nombre de titres (voir plus bas).
- `ELAN` (donnees.js) : la jauge va 4 % plus vite par point de moyenne en dessous de la ligue, 4 % moins vite au-dessus. De +13 % pour Savidan FC à -8 % pour Valimches CF, qu'on dirige l'équipe ou qu'on l'affronte.
- `ATTENTE` : après leur coup d'envoi, les adversaires ne frappent pas de loin pendant 6 secondes. Sans cela, `faim()` était souvent au maximum à ce moment et un engagement sur deux finissait en tir de 300 unités en moins de 5 secondes. Avec : 6 %, et 5,2 buts par match au lieu de 5,7 (320 matchs simulés, toutes équipes).
- `attaque()` décide pour le porteur adverse : tirer, sinon passer vers l'avant à un joueur libre, sinon conduire le ballon.
- `surPlace()` et `degage()` : un porteur adverse qui n'avance plus depuis `BLOQUE` (1 s) cherche une passe, même en arrière, sinon il repique vers le centre ; après `PATIENCE` (4,5 s) sur un côté, il centre de force. Avant la 1.1, face à un joueur qui ne tacle pas, il restait coincé contre la ligne de touche jusqu'à une minute. Difficulté inchangée (448 matchs simulés). `simuler.cjs` ne montre pas ce genre de défaut, car son joueur tacle toujours : essayer aussi avec un joueur immobile, ou qui suit sans tacler.
- Fin de période (1.4) : `FINS` donne les limites (45, 90, 105, 120). À la limite, `additionnel()` laisse l'action aller jusqu'au bout : ballon sorti, perdu, arrêté ou but. Si l'équipe garde le ballon loin du but, on siffle après `ADDITIONNEL.calme` secondes. Si un gardien a déjà le ballon en main, on siffle tout de suite. Mesuré : 2 s de plus en médiane, 5 s dans 9 cas sur 10, 0,27 but par match dans le temps additionnel, difficulté inchangée.
- `siffle()` et `fete()` : au coup de sifflet final, les vainqueurs se rejoignent autour du mieux noté des trois plus proches du ballon pendant `FETE` secondes ; la caméra suit `M.foyer`. Ensuite, événement `termine`.
- Prolongations : option `prolonge` de `Match`. À égalité à la 90e, événement `egalite` ; `second()` lance la période suivante, `termine()` en reste là. `egalite` est aussi envoyé à la 120e, avec `apres: true`. En amical on choisit entre prolongations, tirs au but et fin du match ; en coupe les prolongations sont obligatoires. Après des prolongations, toujours les tirs au but.
- Tirs au but (1.5) : `seance()`, état `tab`, réglages dans `TAB`. Tous les tirs vont vers le but du haut, en vue rapprochée (`V.zoom` : mêmes dessins, pixels plus gros). L'issue est décidée à la frappe par `frappeTab()` : côté du gardien, puis chance d'arrêt plus faible si le tir est fort et près du poteau. Pour le tir adverse, la course d'élan donne un indice pas toujours juste. Mesuré sur 4000 séances par cas en Normal : 56 % de séances gagnées en plongeant au hasard, 76 % en suivant l'élan, 42 % en tirant n'importe comment, 17 % en tirant au centre sans plonger. Une séance dure environ 45 s.
- Coupe (1.5) : `E.cp`, une par équipe dirigée, séparée de la saison et sans fatigue. `tirage()`, `enCoupe()` (mon prochain match), `avanceCoupe()` (joue les autres matchs et tire le tour suivant), `finCoupe()` (écran de fin). Si l'on est éliminé, la coupe va jusqu'à son vainqueur.
- `touch()` : `B.tried` retient qui a manqué le ballon. Il est vidé quand le ballon ralentit, sinon un ballon arrêté pouvait rester aux pieds d'un joueur qui n'avait plus le droit de le prendre (corrigé en 1.1).
- `marques()` donne à chaque attaquant dangereux un seul défenseur de l'équipe dirigée.
- Si le comportement des adversaires change beaucoup, renommer `adv5` (en `adv6`, etc.) pour que l'adaptation reparte de zéro.

Version 1.0, 448 matchs simulés en Normal : 3,7 buts à 2,4. Distances des 10 tirs adverses par match (1 m = 6,9 unités) : moins de 14 m, 33 % ; 14 à 22 m, 23 % ; 22 à 31 m, 22 % ; 31 à 39 m, 7 % ; 39 à 51 m, 15 %. Même répartition aux trois niveaux.

Version 0.5, `simuler.cjs normal 24 -1` : de 5,5 à 5,8 buts par match, 5,7 en moyenne ; de 69 à 80 % de victoires selon l'équipe ; de 1,1 (Valimches CF) à 1,6 (Savidan FC) tirs spéciaux par match.

Version 0.1, `simuler.cjs normal 24 -1` : de 5,4 buts par match avec l'Olympique Barcelone à 6,0 avec Valimches CF. Le jeu Nini FC donnait 5,4 à 5,6 avec le même joueur artificiel, pour un vrai match à 5 buts.

Effet des écarts de niveau (300 matchs simulés, Normal, réglage -1) : Savidan FC, onze type à 70,7, bat Nasser Team, 77,3, dans 81 % des cas ; l'inverse, 85 %. En Expert : 36 % et 50 %. L'adaptation des adversaires pèse plus que les notes.

Effet des notes extrêmes, mesuré avant les plafonds : un gardien à 92 au lieu de 80 enlève environ 0,3 but ; deux attaquants à 97 en ajoutent 0,3 à 0,7.

Dernière vraie partie d'Axel dans le jeu Nini FC, en Normal avec ces réglages : victoire 3-2, 13 tirs à 15, 12 cadrés à 12, 33 % de possession.

Leçon retenue : les joueurs simulés ne jouent pas comme lui. `simuler.cjs` indique une tendance, mais c'est l'écran de fin de ses vraies parties qui tranche. Toujours vérifier aussi quelle version il a testée : la page de test affichait un numéro sur l'écran titre pour cette raison.

## Ce qui dépend de l'équipe choisie

- `dirige(club)` prend une équipe en main : `EFF`, `LOOK`, `SPECIAL`, `ADV`, `CAL` et `KITS` sont recalculés.
- `E.eq` garde une partie par équipe (saison, onze, dispositif, maillot, adaptation des adversaires). `E.s`, `E.xi`, `E.form`, `E.kit`, `E.am` et `E.adv5` désignent toujours celle de l'équipe dirigée. Clé de sauvegarde : `millonarios-jeu`.
- `meilleurs(club, dispositif)` choisit le onze des adversaires, et le vôtre au départ. Même règle dans `simuler.cjs`.
- `tenues(club)` : maillots de domicile et extérieur, d'après `CLUBS` (`x` pour l'extérieur). Nini FC a les siens dans `KITS`, sans third, retiré à la demande d'Axel. Chaque extérieur a sa couleur et son motif, dessiné par `maillot()` : éclats, bande, chevron, damier, quartiers, cerceaux, fines rayures, bande centrale.
- `choixKits()` : votre maillot change si les deux se confondent, puis celui de l'adversaire. `GROUPES` dit quelles familles se confondent ; les deux maillots d'un club doivent être dans deux groupes différents. `gants()` choisit ensuite des gardiens qui ne ressemblent à aucun des deux maillots.
- `Theme` (clubs.js) : chaque bleu d'origine a son équivalent par club. En CSS, `var(--b2350d8,#2350d8)` ; en JavaScript, `bleu("#2350d8")`. Nini FC garde les couleurs d'origine.
- `Px.drapeaux(club)` (pixel.js) : trois drapeaux aux couleurs du club, avec son écusson sans réduction. Le stade porte ceux du club qui reçoit ; le coin des visiteurs garde ceux de l'équipe dirigée. Le nom formé par le public se lit au-dessus du premier rang.
- `STADES` : noms donnés par Axel pour les huit clubs. `auStade()` accorde l'article (« au QG », « à l'Estadio »).
- Musique d'accueil : « Vamos » pour Nini FC, « Soirée » pour les autres.
- `VISAGES` (visages.js) : 138 joueurs dessinés un par un, case par case, d'après leur portrait EA FC 27 regardé en grand (ceux du site pour Nini FC) (contour des cheveux, ligne de front, tempes, sourcils, barbe, couleurs). Le format est décrit en tête du fichier. Les photos ne sont ni copiées ni utilisées dans le jeu.
- `TRAITS` (clubs.js) : les six joueurs sans portrait chez EA, d'après une photo envoyée par Axel (Diomande, G. Martín, Canales, Zabiri, Sangaré, Á. Pérez). Pour 17 joueurs de Nini FC, `LOOK_NINI` (jeu.js) donne encore le profil, le dos, les tatouages, le brassard, le bandeau et les locks.
- `moteur.js` vient de Nini FC, avec quatre différences : la sortie des blocages (`degage()`, `touch()`), `ATTENTE`, les tirs spéciaux adverses avec une jauge plus rapide (`JAUGE`), et des gardiens un peu plus sûrs sur les tirs ordinaires, pour compenser. Son paramètre `nini` désigne l'équipe dirigée.

## Mettre à jour les effectifs

Modifier `releve-mpg-ea.csv`, lancer `python3 outils-jeu/notes.py`, puis vérifier avec `simuler.cjs`. Les parties en cours sont gardées ; un onze qui contient un joueur parti est refait.

## Points d'attention

- Les notes des vrais joueurs changeront la difficulté : si deux clubs ont des niveaux très différents, revérifier avec `simuler.cjs`. Plafonds : 91 pour les joueurs de champ, 86 pour les gardiens.
- Deux maillots trop proches se confondent sur la pelouse : `choixKits()` règle les conflits à partir de la famille de couleur (`fam`).
- Les images du stade peuvent être prêtes avant la fin de `jeu.js` : rien d'appelé par `Scene.habille()` ne doit dépendre d'un objet créé plus bas (bug corrigé en 1.0, le jeu restait bloqué au chargement).
- Le jeu doit être ouvert par un serveur, sinon la musique n'est pas calculée en arrière-plan.
- L'apparence iPhone et la lecture automatique du son sur iPhone n'ont jamais été vérifiées.
- Aperçu du lien (WhatsApp et autres) : balises `og:` en tête de `index.html`, image `jeu/apercu-lien.png` (1200 × 630, à garder sous 300 Ko). Si l’image change, augmenter le `?v=` de son adresse, sinon les messageries gardent l’ancienne.
- Bouton « Séance de tirs au but » de l'accueil : `seule()` lance une séance sans match (`info.seance`), contre le prochain adversaire, sans rien enregistrer.
- Célébrations de but (1.8) : liste `CELEBRATIONS`, déroulé dans `joue()` (moteur.js), dessins dans `celebre()` (jeu.js). Celles de `EN_CHOEUR` sont faites par toute l'équipe. `SIGNATURES` (jeu.js) donne la leur à certains joueurs, deux fois sur trois. Pour en ajouter une : un nom dans la liste, un cas dans `joue()`, un dessin dans `celebre()`.
- Après un but (1.7) : toute l'équipe court bras levés (`joy`, sprites `b`), la caméra suit le buteur après le ralenti (`JOIE - .65`) et le bandeau « But ! » monte (`haut`), pour ne cacher ni le ballon ni le buteur.
- Le bouton du tir spécial porte le nom du tir du porteur (`TIRS`) : Fire Shot (`fusee`), Raiju Shot (`eclair`), Drive Shot (`feuille`), Boomerang Shot (`banane`). Les clés d'origine restent dans `donnees.js`. Le tir vient du point fort du joueur (`tir_special()`), sauf les choix faits à la main pour l'équilibre (`CHOIX` dans `notes.py`, 24 joueurs en 1.10).
- `affiches.js` (1.9) : illustrations animées du bandeau d'annonce (ballon en feu, bête de foudre, rapace, boomerang), dessins originaux tracés par le code. `Affiche.ouvre()` est appelé par `evt()`, `Affiche.image()` par `Fx.charge()`, vingt fois par seconde ; image fixe si le téléphone demande moins d'animations.
- `effets.js` (1.9) : effets de ces tirs, sans influence sur le jeu. `depart()` et `impact()` sont appelés par `evt()`, `dessous()`, `ballon()`, `dessus()` et `charge()` par `dessinePx()`. Couleurs dans `Fx.C`, bandeau d'annonce dans `index.html` (`#cut.t-…`). Le Drive Shot est affiché plus haut que dans le moteur (`Fx.haut`) pour qu'on voie le ballon passer au-dessus de la barre puis plonger ; les collisions gardent la vraie hauteur. Pas de clignotement plein écran, et moins de particules si le téléphone demande moins d'animations.
- Tristesse des battus (1.6) : `p.peine` vaut `tete`, `mains`, `genoux`, `assis` ou `quatre`. Attribuée par `siffle()` à la fin d'un match ou d'une séance, et par `finTab()` au tireur qui manque ou au gardien battu. Dessin : `triste()` (jeu.js), larmes : `larmes()` (pixel.js).
- Dégagements (1.12) : dans son camp (`o.y > H / 2`) ou avec le gardien, le bouton Tir dégage (`doitDegager()`, `chute()`, `degagement()`, réglages `DEGAGE`). Le ballon retombe dans le terrain et perd la moitié de sa vitesse au premier rebond (`B.long`). Le gardien relance à la passe vers un partenaire libre (`relance()`), en l'air si la ligne est coupée : 92 % de ballons gardés contre 68 % avant.
- Gestes (1.12) : `geste()` choisit volée, tête (`coup`), ciseau ou retourné selon la hauteur du ballon et l'orientation ; `gesticule()` l'anime, `celebre()` le dessine. Les centres du bord vers la surface partent en l'air. Tir fonctionne aussi sur un ballon repoussé par le gardien ou contré près du but (`rebond()`). Pour les adversaires, mêmes gestes, mais leurs chances de marquer sont celles d'avant.
- Icône (1.11) : image fournie par Axel, gardée dans `outils-jeu/icone-source.png`. `icone-*.png` est l'image entière ; `icone-masque-*.png` est la même à 90 %, pour que les icônes rondes d'Android ne coupent rien ; le favicon est resserré sur les deux visages. `manifest.webmanifest` ouvre le jeu sans la barre d'adresse.
- Arrêts des tirs spéciaux (1.12.1) : `ARRET` est un sac de quatre tirages dont un arrêt, mélangé puis vidé (`tirage()`), un sac par camp, gardé dans `E.sacs` d'un match à l'autre : jamais plus de six tirs de suite sans arrêt. Quand l'arrêt est tiré, `volSpecial()` amène le gardien sur la trajectoire. Avant, 14 % de ces arrêts finissaient en but contre Axel et 8 % contre les adversaires. `ZONE_A` : l'adversaire ne lance le sien qu'après le milieu de terrain. Vérification : `special.cjs` (simulation hors dépôt).
- Difficulté de la coupe (1.13) : objectif d'Axel, gagner au moins 3 coupes sur 5. Réglage à part (`COUPE`, `reglageCoupe()`, `apresCoupe()` dans `moteur.js`, valeur dans `E.cpN` par niveau), sans lien avec la saison ni les amicaux, et les matchs de coupe ne touchent plus `adv5`. Un cran de plus à chaque tour ; + 0,5 après une coupe gagnée, - 1 après une coupe perdue. Mesuré avec `coupe.cjs … suite`, 130 coupes par cas : Normal 68 % (bon joueur) et 61 % (joueur moins bon), Expert 58 %, Facile 67 %. Avant, adversaires au maximum en Normal : 45 % de chances par tour, soit 1 coupe sur 10.
- Fatigue supprimée (1.14), à la demande d'Axel : les adversaires n'en avaient pas, et faire tourner l'équipe ne rapportait rien.
- Championnat (1.14) : objectif de 3 titres sur 5. `adapte()` et ses pas `ADAPTE` sont réglés avec `saison.cjs`, qui joue des saisons entières. Mesuré sur 40 à 64 saisons par cas : Normal 69 % (bon joueur) et 56 % (moins bon), Expert 57 %, Facile 72 %. Seuls les matchs de championnat modifient `E.adv5` ; les amicaux l'utilisent sans le changer.
- Gardien d'Axel (1.14), réglages `SORTIE` : `plonge()` le fait plonger dans les pieds d'un attaquant collé à lui, ou se jeter sur un ballon libre, même celui qu'il vient de repousser ; `keeper()` le fait aller vers un ballon qui traîne. Avant : 4 % des ballons libres proches et 8 % des contacts gagnés, son coefficient de duel étant de .35 contre .8 en face. Après : 41 % et 54 %, environ 0,2 but encaissé en moins par match. Le gardien adverse n'a pas changé.
- Trophées et remise (1.14) : `trophees.js`. `dessinTrophee("coupe" | "championnat", couleurs, taille)` et `Ceremonie.ouvre(genre, suite)`, appelée par `termine()` après une finale gagnée ou à la 14e journée si l'équipe est première. La scène dépend du temps `t`, donc `image(dt)` suffit pour la tester. Image fixe si le téléphone demande moins d'animations.
- Célébrations (1.14) : quinze, dont cinq nouvelles (chut, coeur, archer, salut, pompes). Un joueur ne refait pas l'une de ses quatre dernières (`FAITES`) ; celles de `SIGNATURES` reviennent environ une fois sur quatre.
