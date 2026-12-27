# Prompt « Dar Lou'lou'a » : le plan à l'encre qui devient une fête

Adaptation du prompt « 3D house » fourni par la propriétaire (23/12/2026). Gardé : un seul modèle 3D, le plan dessiné
qui devient un lieu réel au défilement, les matières qui se révèlent pièce par pièce, tout réversible.
Changé : la maison fictive devient une maison de fête algérienne ; chaque pièce vend une partie de l'invitation.
Retiré : page en anglais, hébergement externe, fiche technique d'architecte.

---

## Rôle et but

Crée une page qui se parcourt au défilement pour Lou'lou'a, invitations digitales algériennes. **But unique : donner envie
de commander son invitation.** À la fin, le visiteur a vu tout ce que contient une invitation et trouve « Créer mon
invitation ».

## L'histoire

Une carte blanche. Une plume trace à l'encre le plan d'une dar algérienne et, au centre, les prénoms. On défile : les murs
montent du papier, les matières arrivent, les lampes s'allument, la fête se remplit. À la fin la caméra remonte, la maison
redevient un dessin : c'est la carte d'invitation, dans le téléphone d'un invité.

| Lieu | Ce que l'on voit | Ce que l'on vend |
|---|---|---|
| Feuille | plan à l'encre, prénoms, date | la carte aux prénoms du client |
| Skifa (entrée) | porte cloutée qui s'ouvre avec le défilement | l'ouverture animée |
| Wast ed-dar (patio) | arcs outrepassés, zellige, fontaine, jasmin | date et compte à rebours |
| Salle des mariés | sedari brodés, lanternes, tapis | programme de la fête |
| Salle du henné | bougies, plateau, velours | plusieurs fêtes, une seule invitation |
| Table du thé | théière, verres, gâteaux | confirmation de présence |
| Stah (terrasse) | la vraie Casbah au crépuscule, la mer, le cortège | lieu exact et itinéraire |
| Retour à la feuille | la maison redevient dessin, dans un téléphone | bouton « Créer mon invitation » |

## Un seul modèle

- Unités en mètres, hauteur sur Y dans three.js (sur Z dans Blender). Le même modèle donne le plan, la coupe et les pièces.
- Pièces, portes et fenêtres sont des **données** dans un seul fichier. Deux pièces voisines partagent un seul mur ; les
  ouvertures sont de vrais trous. Cotes de départ, à vérifier sur des photos et marquées « supposé » : patio 9 × 9 m,
  galerie de 2,2 m, pièces de 3 × 9 m, hauteur 3,6 m, murs de 0,45 m, arcs de 1,45 m.
- La terrasse donne sur le vrai quartier (`ville_donnees.py` et `ville_reelle.py`), avec le crédit OpenStreetMap.

## Du plan au réel

- Départ presque à la verticale, focale de 3° : on doit croire à un dessin imprimé. Papier ivoire, encre brune #2B140A,
  un seul accent laiton #D7C099. Traits forts pour les murs coupés, fins pour le mobilier.
- Un plan de coupe horizontal monte de 0 au sommet des murs ; les murs coupés restent pleins et foncés.
- Dans chaque pièce, la matière s'étend depuis l'objet principal : `masque = 1 - smoothstep(r - b, r + b, distance)`. L'encre
  reste visible jusqu'à l'arrivée de la matière : jamais d'écran vide.
- Matières du skill `film-3d-realiste` : zellige, enduit à la chaux, noyer, laiton, velours brodé, marbre.
- Lumière : papier neutre, fin d'après-midi dans le patio, lampes chaudes (2 700 K), crépuscule sur la terrasse.

## Caméra

- Chaque arrêt : cible, angle, inclinaison, focale, distance, durée d'arrêt, durée de trajet. Départs et arrivées adoucis.
- Passer par les portes, jamais à travers un mur : contrôler le trajet tous les 5 cm.
- Tout dépend de la position du défilement (porte, coupe, matières, lumière) : remonter la page remet tout exactement.
- Arrêt long quand un texte est à lire ; un seul message par pièce, une phrase courte.

## Règles du site (non négociables)

- Français et arabe, sens inversé en arabe, textes dans `messages/`. Aucun texte religieux, prix, avis ou chiffre inventé.
- `position: sticky`, pas de pin GSAP ; CLS à 0. Même expérience sur téléphone et ordinateur, 60 images/s visées, calcul 3D
  dans un Worker, netteté adaptée, shaders compilés d'avance.
- Repli : images fixes ordonnées si la 3D ne démarre pas, si `prefers-reduced-motion` est actif ou si le contexte est perdu.
- Musique seulement après un geste, bouton son visible. Zones tactiles de 48 px, clavier, contrastes de 4,5:1.
- Images et objets originaux ou à licence claire.

## Étapes, avec accord à chaque fois

1. La feuille à l'encre seule, fixe. **Montrer.**
2. La maison en gris et le trajet de caméra. **Montrer.**
3. Une seule pièce finie, le patio : c'est le niveau de qualité à tenir. **Montrer.**
4. Toutes les pièces, puis les textes et les boutons.
5. Contrôles : aller-retour du défilement, 375 × 812 en français et en arabe, CPU ×4, 4G lente, sans WebGL.
6. Publication seulement après un oui explicite.
