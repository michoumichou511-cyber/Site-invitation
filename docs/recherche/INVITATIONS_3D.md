# Collection 3D : invitations à 5 000 DA

Demande de la propriétaire, 27/12/2026 : des invitations normales dès 1 000 DA, et une collection exclusive à
5 000 DA avec de la vraie 3D et de belles animations fluides. Les deux sont vendues par lien.

## Ce qui justifie le prix

| | Normale, dès 1 000 DA | Collection 3D, 5 000 DA |
| --- | --- | --- |
| Ouverture | animée, en images | objet en vraie 3D, à tourner avec le doigt avant de l'ouvrir |
| Suite | on défile de haut en bas | la caméra avance dans le même décor : chaque information a sa place dans la scène |
| Prénom de l'invité | non | écrit dans l'objet (lien personnel) |
| Fonctions | pack Essentiel | pack Premium : réponses, tableau de bord, galerie, livre d'or, programme |

Un modèle 3D exige le pack Premium (`min_pack = premium`, prix de base 1 000 : le total affiché est 5 000 DA).
`scripts/seed-demo.ts` n'écrit pas encore `min_pack` : à ajouter avec le premier modèle.

## Règle : rien ne se répète

Demande de la propriétaire, 27/12/2026 : pas les mêmes paysages, animations ni fonds d'une invitation à l'autre (une
porte ou une chambre sur plusieurs invitations, par exemple) ; la musique et tout le reste changent aussi.

- Chaque ligne du tableau n'a qu'un propriétaire : lieu, objet, geste d'ouverture, mouvement de caméra, matières,
  lumière, musique, motif. Avant de commencer un modèle, comparer sa ligne à toutes les autres **et** au catalogue.
- Même idée = répétition, même avec une image différente (deux patios, deux portes, deux écrins).
- Seuls le moteur, les boutons et la lisibilité sont communs.
- Déjà pris par le catalogue, donc interdits ici : enveloppe à sceau, écrin de velours, porte et arche de palais, patio
  à fontaine, lanterne, dunes et parchemin, mobile de nuages, plaque de verre fleurie, gilet brodé.

L'ancien plan (coffret de velours, porte du palais, lanterne, mobile du berceau) est abandonné : il reprenait quatre
de ces idées.

## Les modèles, un monde chacun

| | Fête | Lieu | Geste et animation | Caméra | Couleurs et lumière | Musique |
| --- | --- | --- | --- | --- | --- | --- |
| 1. La perle | mariage | fond de la Méditerranée | un coquillage s'ouvre, la perle monte et les prénoms y brillent | descend dans l'eau | turquoise et nacre, rayons du soleil | harpe et vagues |
| 2. Le métier à tisser | fiançailles | atelier de tissage | on tire un fil, les deux prénoms se tissent | suit le fil | laine écrue, garance et indigo, jour doux | mandole |
| 3. Le plateau de henné | henné | table de fête vue de dessus | le henné se dessine tout seul en relief | tourne au-dessus du plateau | cuivre, vert henné et fuchsia, bougies | derbouka et chants sans paroles |
| 4. La boîte à musique | naissance | petit manège en bois | on tourne la manivelle, le manège démarre | tourne avec le manège | menthe, crème et bois clair, matin | boîte à musique |
| 5. Le cavalier | circoncision | plaine au printemps | le cheval de fantasia part au galop, l'étendard se déroule | court à côté du cheval | vert, blanc et rouge cerise, plein soleil | gallal et flûte |
| 6. La montgolfière | anniversaire | ciel au-dessus des collines | on souffle, le ballon gonfle et s'envole | monte avec le ballon | corail, jaune et bleu ciel, fin d'après-midi | guitare et sifflement |

On commence par **La perle**, seule : c'est aussi le sens du nom du site. Les suivantes seulement si elle plaît et si
elle est fluide.

## Exigences techniques

- 3D chargée à la demande : JS initial < 150 Ko ; image fixe identique affichée tout de suite, puis la 3D prend le relais.
- Scène dans un Worker, lumière et reflets précalculés dans Blender, moins de 2,5 Mo au total.
- 55 images/s ou plus avec un processeur ralenti 4 fois ; repli en images si l'appareil ne suit pas.
- Tout se lit et se touche sans 3D, avec « moins de mouvement » et au lecteur d'écran. Sens inversé en arabe.

## Contrôle complet avant de montrer (toute invitation, 3D ou non)

- [ ] aucune répétition : lieu, objet, geste, caméra, couleurs, motif et musique comparés à toutes les autres
- [ ] chaque écran en français et en arabe, 375 x 812 et 360 x 640 : rien de coupé, rien de recouvert
- [ ] chaque bouton : son, langue, carte, Waze, calendrier, réponse oui et non, youyou
- [ ] ouverture, retour en arrière, rechargement, prénoms longs, moins de mouvement, sans 3D
- [ ] contraste 4,5:1, textes 16 px, zones de 48 px, poids, fluidité, erreurs de console
- [ ] vérifiée une seconde fois en ligne après publication ; seul un vrai téléphone confirme la fluidité et le micro

## Outils repérés (vidéos de la propriétaire, 27/12/2026)

- **Google Colab + `googlecolab/colab-mcp`** (Apache-2.0) : rendus Blender sur une carte graphique de Google, au lieu
  de ce PC. Google AI Pro donne environ 200 unités par mois. La carte de 96 Go (G4, environ 10 unités par heure) serait
  réservée à Pro+ selon plusieurs sources : à vérifier dans le menu du compte. Une carte plus petite suffit. Rendu
  Blender sur Colab et conditions d'usage : pas encore vérifiés.
- **`Leonxlnx/earshot`** (MIT) : crée des sons sur le processeur et décrit un fichier audio. Sert au son d'ouverture
  propre à chaque modèle et au premier contrôle des musiques. Environ 350 Mo, plus 2,2 Go pour l'écoute : sur D:.
