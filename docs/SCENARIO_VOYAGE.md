# Scénario « Le Voyage » : entrer dans la fête en faisant défiler

Statut : **scénario à valider, rien n'est construit**. Fusion de quatre idées : la façade (porte de casbah), le patio,
le salon, l'écrin et la carte. Une seule histoire, un seul défilement, une seule caméra qui avance.

## 1. L'idée en une phrase
Le visiteur ouvre le lien WhatsApp, voit une rue de nuit devant une porte de casbah. En faisant défiler, la caméra
glisse lentement : elle passe la porte, traverse le patio, longe la table dressée, plonge dans l'écrin
et arrive sur la carte qui porte les prénoms, la date et le lieu. Ensuite l'invitation continue normalement
(programme, lieu, confirmation de présence).

## 2. Le défilement, chapitre par chapitre
Hauteur de la scène : environ 600 % de l'écran, avec `position: sticky` (pas de pin GSAP, le CLS reste à 0).
La position du défilement (0 à 100 %) choisit le point du chemin de la caméra. Le texte est en HTML (lisible,
traduisible, arabe de droite à gauche), jamais dessiné dans la 3D.

| % | Ce qu'on voit | Caméra | Texte (HTML) | Ambiance |
|---|---|---|---|---|
| 0–10 | Nuit étoilée, croissant, fanous suspendu au premier plan, façade au loin | Fixe, légère respiration | « Vous êtes invités » + prénoms | Bleu nuit, lueur dorée du fanous |
| 10–30 | Rue, zellige, porte sculptée qui grandit | Avance en ligne droite, ralentit à l'approche | Rien (laisser regarder) | Lumière chaude qui sort de la porte |
| 30–45 | La porte s'ouvre (deux battants), on passe le seuil | Glisse à travers, lumière froide puis chaude | Date en grand sur le linteau | Son : porte, puis oud très doux |
| 45–65 | Patio : fontaine, arcs, plantes, pétales qui flottent | Courbe lente autour de la fontaine | Lieu (nom + adresse) | Eau, lueurs de bougies |
| 65–82 | Salon : table dressée, bougies, fleurs | Passe bas au-dessus de la table, vers le fond | Heure et programme court | Plus intime, chaleur maximale |
| 82–92 | L'écrin posé sur la table s'ouvre, les alliances brillent | S'approche, légère rotation | Rien | Éclat des alliances |
| 92–100 | La caméra entre dans l'écrin, la carte remplit l'écran | Plonge, s'arrête face à la carte | Prénoms + « Confirmer ma présence » | Silence, puis le billet de confirmation |

Règles : jamais deux chapitres qui bougent fort en même temps ; la caméra ralentit avant chaque texte pour qu'on ait
le temps de lire ; on peut remonter (le défilement est réversible) ; un bouton « Passer l'intro » reste visible.

## 3. Ce qui change selon le client
- **Prénoms, date, lieu, heure** : texte HTML venant de la base, donc aucune 3D à refaire par client.
- **Palette** : 3 variantes (nuit bleue et or, bordeaux et laiton, vert menthe et blanc) via des variables, la 3D utilise des matières neutres teintées.
- **Événement** : mariage = scénario complet ; fiançailles = sans l'écrin d'alliances (bague seule) ; henné = porte + patio + bougies ; naissance et anniversaire = autre décor final (berceau, gâteau). Un seul chemin de caméra, des objets en plus ou en moins.
- **Langue** : arabe = textes de droite à gauche et alignés à droite ; la scène reste la même (elle est symétrique).

## 4. Fabrication (Blender, avec le skill blender-prototype-3d)
1. **Kit modulaire** : porte, façade, zellige, arcs, fontaine, table, chaises, fanous, écrin, carte. Chaque pièce est construite
   par un script reproductible, rendue en planche de contrôle et corrigée (2 tours minimum), comme pour le fanous.
2. **Lumière cuite** : l'éclairage et les ombres sont calculés dans Blender et enregistrés dans les textures (WebP 1024 px).
   Au chargement, la machine du visiteur n'a presque rien à calculer : c'est ce qui permet la fluidité sur un téléphone moyen.
3. **Export** : un seul fichier `.glb` compressé (meshopt), objectif **≤ 2,5 Mo**, textures comprises.
4. **Chemin de caméra** : une courbe unique dessinée dans Blender, exportée en points ; la page lit cette courbe.
5. **Textures libres** : Poly Haven (licence CC0) seulement, avec ton accord avant tout téléchargement. Aucun modèle d'un autre site.

## 5. Intégration dans le site
- Un seul canevas React Three Fiber, chargé **à la demande** après la première image (le JavaScript de départ reste sous 150 Ko).
- Image fixe de la façade affichée tout de suite, la 3D la remplace quand elle est prête (même principe que les photos).
- Défilement natif sur téléphone, lissage Lenis seulement sur ordinateur, comme aujourd'hui.
- Position du défilement → point de la courbe, avec un amortissement léger pour que la caméra « glisse ».
- `AdaptiveQuality` et le niveau mémorisé par appareil, déjà en place, baissent la netteté si l'appareil peine.
- Les ressources sont libérées à la fin de la scène.

## 6. Plans de secours (obligatoires)
| Cas | Ce qui s'affiche |
|---|---|
| Appareil faible, WebGL absent ou trop lent | 12 images clés (WebP ≈ 40 Ko chacune) qui se fondent l'une dans l'autre avec la carte de profondeur (le relief qu'on vient de faire) |
| « Moins de mouvement » activé | Chapitres empilés, statiques, lisibles, sans caméra |
| 3D qui ne charge pas (4G coupée) | La photo de la façade et le texte, puis l'invitation classique |
| Contexte WebGL perdu | Retour à la photo, sans écran noir |

## 7. Objectifs mesurables (bloquants)
- JavaScript de départ < 150 Ko, scène complète ≤ 2,5 Mo, LCP < 2 s en 4G simulée.
- 60 images/s sur ordinateur, ≥ 30 sur téléphone avec processeur ralenti ×4.
- CLS = 0, textes ≥ 16 px, contraste ≥ 4,5:1, zones tactiles 48 px.
- Vérifié en français et en arabe à 375×812, plus un essai sur un vrai téléphone.

## 8. Étapes et critères « terminé »
1. **Maquette de la scène** (porte + patio seulement), rendue en images : tu valides le style avant la suite.
2. **Scène complète dans Blender** + courbe de caméra : planche de contrôle de chaque chapitre.
3. **Export `.glb`** et mesure de poids ; si > 2,5 Mo, on simplifie avant d'intégrer.
4. **Intégration** : défilement, textes HTML, plans de secours.
5. **Mesures** (CPU ×4, 4G), correction, puis publication.
Terminé quand : les 7 chapitres passent en français et en arabe, les 4 plans de secours sont testés, les objectifs du point 7 sont atteints.

## 9. Risques assumés
- **Poids** : une scène détaillée dépasse vite 2,5 Mo ; on garde peu de pièces, mais très bien finies.
- **Temps** : la scène complète est un vrai chantier (plusieurs séances) ; la maquette de l'étape 1 évite de se tromper de direction.
- **Photoréalisme** : sans GPU puissant, Blender rend en EEVEE (très beau mais pas photographique) ; pour le look « voiture de pub » il faudrait Cycles et des heures de calcul, à voir à l'étape 1.

## 10. Améliorations venues des skills (version 2)
Ce que chaque skill a changé dans le scénario :

**Caméra (crane-shot, dolly-rotate, Blender)**
- Deux courbes au lieu d'une : la **position** de la caméra et le **point regardé** (comme le « target » de ces skills). La caméra peut ainsi
  passer la porte en regardant déjà le patio, ce qui donne le glissement de film.
- La **focale change en chemin** : 35 mm dans la rue (large), 50 mm à la table (intime), comme le dolly qui se resserre.
- Chapitre final = **crane shot inversé** : on part bas, devant l'écrin, et la caméra monte puis plonge dedans, pour que la révélation de la carte soit un vrai moment.
- Le patio utilise le **dolly + rotation** : la caméra tourne de ~90° autour de la fontaine pendant qu'elle avance.
- Export : la courbe est échantillonnée dans Blender (≈ 240 points : position, cible, focale) en un petit JSON de ~6 Ko, lu par la page avec une interpolation douce (Catmull-Rom).

**Chorégraphie (choreograph, animate, animation-vocabulary)**
- **Une seule entrée par bloc** : un texte apparaît d'un coup (fondu + léger glissement vers le haut), ses lignes ne s'enchaînent pas une à une.
- Pas de décalage identique partout : le prénom arrive en premier et plus lentement, la date ensuite, le lieu en dernier.
- **La sortie est plus rapide que l'entrée** (environ 65 %), pour ne jamais encombrer l'écran.
- Courbes : arrivée en douceur (ease-out) pour les textes, **aucun rebond** sur la caméra (elle est amortie, pas élastique).
- Tout est **interruptible** : si le visiteur remonte au milieu d'un chapitre, l'animation repart en arrière sans saut.
- Aucun texte n'empêche de toucher un bouton : « Passer l'intro » et le son restent actifs en permanence.

**Fluidité (animation-performance, modern-web-guidance)**
- Les textes se déplacent avec **transform et opacité seulement**. Quand le navigateur sait le faire, ils sont liés au défilement en CSS
  (`animation-timeline: scroll()`), donc **hors du fil principal** : ils restent fluides même si la 3D est chargée.
- Rendu 3D arrêté hors écran, onglet masqué, ou quand le défilement s'arrête depuis 2 secondes.
- Mesure systématique **CPU ralenti ×4 en 4G simulée**, jamais seulement sur le PC de développement.
- Image fixe d'abord (LCP), 3D ensuite, avec `content-visibility` sur les sections après la scène.

**Usage (ux-heuristics, ui-ux-pro-max, feedback-states, gestures)**
- **Visibilité de l'état** : petits points de chapitre (7) qui montrent où on en est, cliquables pour sauter (zone tactile 48 px).
- **Aide au début** : flèche « Faites défiler » dès l'arrivée, qui disparaît au premier défilement.
- **Liberté de l'utilisateur** : « Passer l'intro » toujours visible ; le retour en arrière marche ; on ne bloque jamais le défilement.
- **Chargement honnête** : tant que la 3D charge, la photo de la façade reste, avec une fine barre de progression ; si ça échoue, message calme et invitation classique.
- Défilement **natif** au doigt (pas de glissement détourné), le geste « Entrer » est un simple appui.

**Son (règle du projet : musique seulement après le geste « Ouvrir »)**
- Le défilement n'autorise pas le son sur les navigateurs ; la première image a donc un bouton **« Entrer »** (le geste d'ouverture).
  Il lance l'oud très doux et les bruitages (porte, eau, bougies fabriqués dans le navigateur comme dans `synth.ts`, sans fichier lourd). Le bouton son reste visible.

**Lumière et matières (blender-product-polish, polyhaven-scene-builder)**
- Éclairage en 3 points par chapitre cuit dans les textures ; **écrin et alliances en matière vernie** (clearcoat) pour l'éclat ;
  ciel nocturne éclairé par un HDRI libre Poly Haven (CC0, sur ton accord avant téléchargement).
- Pas de cartes de relief « bruitées » : les surfaces sont propres, avec le détail dans la géométrie et le zellige.

**Direction artistique (impeccable, design-taste-frontend)**
- Parti pris assumé : **nuit chaude**, deux couleurs seulement (bleu nuit profond + or laiton) plus l'accent du client ; pas de dégradé violet générique, pas d'effet gratuit.
- Chaque mouvement raconte quelque chose (on approche, on entre, on s'installe) ; sinon on l'enlève.

## 11. Décisions prises par moi (tu m'as laissé choisir), modifiables
1. **Décor : casbah d'Alger** (porte clouée, zellige, patio à fontaine). Le riad andalou viendra ensuite comme deuxième décor avec les mêmes pièces.
2. **Mariage d'abord**, mais la scène est déjà paramétrée pour les autres fêtes (point 3).
3. **Son** : oud très doux + bruitages (porte, eau), activés par « Entrer », bouton son toujours visible, silence respecté si l'appareil est en mode silencieux.

## 12. Ordre de fabrication (version 2)
1. Fiche de références (photos de portes de la casbah, zellige d'Alger, patios) : proportions, matières, palette.
2. **Porte seule** dans Blender (script reproductible, planche de contrôle, 2 tours minimum) : première image à valider.
3. Patio + fontaine, puis salon + table, puis écrin + carte.
4. Courbes de caméra et lumière cuite, export `.glb` + JSON, mesure du poids.
5. Intégration, plans de secours, mesures CPU ×4, vérifications français et arabe, publication.
À chaque étape je te montre l'image avant de continuer.

## 13. Idées en plus (version 3)
- **Le prénom de l'invité sur la carte finale** : « Pour Amel B. » (le lien WhatsApp contient déjà son nom). Personnel, et sans coût.
- **Les lanternes s'allument une à une** quand la caméra passe devant : la lumière guide l'œil le long du chemin.
- **Le nom écrit en lumière sur l'eau de la fontaine** (reflet) au chapitre du patio : un seul effet « waouh », au bon endroit.
- **Date double** sur le linteau : grégorienne + hégirienne (déjà calculée par le site pour la plupart des fêtes).
- **Aucune figure humaine ni animale** dans le décor (pas de risque religieux ou culturel), seulement architecture, lumière, fleurs.
- **Cohérence avec le reste de l'invitation** : à la fin du voyage, la carte se prolonge sans coupure dans la section « Programme » (même papier, même or).
- **Porte entrouverte dès le premier plan** : un trait de lumière chaude s'échappe, c'est l'invitation à avancer.

## 14. Grille de contrôle avant toute présentation (je la passe moi-même)
Je ne te montre une image qu'après avoir vérifié :
1. **Composition** : un seul point d'intérêt (la porte), lignes de fuite vers elle, la porte dans le tiers central haut, de la place en haut pour le texte.
2. **Lumière** : chaude sur la porte, froide ailleurs, jamais de noir bouché ni de blanc brûlé ; contraste du texte futur ≥ 4,5:1 sur la zone prévue.
3. **Matières** : le bois, la chaux, la pierre, le laiton se distinguent ; aucune surface plate et lisse « jouet ».
4. **Détails** : chaque clou, bord et joint est biseauté ou cassé ; rien ne flotte, rien ne se traverse.
5. **Lisibilité mobile** : l'image reste claire réduite à 375 px de large.
6. **Style** : deux couleurs dominantes (bleu nuit, or laiton) plus l'accent ; pas de dégradé violet, pas d'effet gratuit.
7. **Culture** : décor reconnaissable comme la casbah d'Alger (porte cloutée, chaux blanche, zellige bas, encorbellement en bois).
