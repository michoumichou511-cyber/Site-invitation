# La maison des fêtes : plan de construction

Demande de la propriétaire du 23/12/2026. Remplace, sur l'accueil, la première ville (`SiteCasbah`) et le patio à portes
(`PatioFetes`). Tout le reste de l'accueil est gardé, **le téléphone 3D qui flotte aussi**.

## Le parcours du visiteur

1. **La vraie ville d'Alger** (données OpenStreetMap) à l'ouverture. On défile : la caméra descend vers la baie et les toits.
2. **Le téléphone 3D flottant** : inchangé.
3. **La maison.** Pas de plan, pas de crayon : la maison est là, réelle, en fin de journée. La caméra entre dans la cour.
   Autour de la cour, une porte par fête, avec son nom.
4. **On touche une porte** : elle s'ouvre, la caméra traverse le seuil et entre dans la chambre.
5. **Dans la chambre**, une main au henné tient le téléphone, un doigt touche l'écran, l'invitation de cette fête s'ouvre et
   défile. Deux boutons : « Créer mon invitation » (principal) et « Voir les modèles ».
6. **« Retour à la cour »** : la caméra recule, la porte se referme. On choisit une autre porte. Depuis une chambre, les autres
   fêtes restent accessibles sans repasser par la cour (la caméra ressort puis entre).

But unique : **voir l'invitation de sa fête et la commander en deux gestes.** L'invitation est l'héroïne, la chambre est l'écrin.

## Les chambres

Sources et fiabilité : `docs/recherche/CULTURE_ALGERIENNE.md`. Ne montrer que des usages sourcés, jamais « on fait toujours ».
Aucun texte religieux, aucun visage, aucun lettrage dans le décor.

| Id | Chambre | Décor propre à la fête | Lumière | Modèle montré |
|---|---|---|---|---|
| `mariage` | Salon des mariés | deux trônes dorés, karakou de velours brodé posé sur un mannequin sans tête, sedari vert et or, lanternes, miroir | or, lustre de laiton | `bordeaux-soie` |
| `fiancailles` | Salon de la visite | plateaux de gâteaux, bouquet, coffret et bague, théière et verres, sedari ivoire et rose | fin d'après-midi | celui de la porte actuelle |
| `henne` | Chambre du henné | bougies, bol de henné, pièce d'or, eau de fleur d'oranger (mrach), coussins bordeaux et vert | bougies, nuit | `fanous-henne` |
| `naissance` | Chambre du bébé | berceau de bois et voile, petits burnous, dragées, panier, coussins pastel | matin doux | `berceau-nuages` |
| `anniversaire` | Salon de fête | grand gâteau, ballons, guirlandes, cadeaux, zellige de couleur | chaude et gaie | `univers-fete` |
| `reussite` | Bureau du lauréat | bureau de noyer, livres, toque et diplôme roulé, vue sur la baie, bouquet | soleil franc | `pop-diplome` |

La circoncision viendra ensuite, avec son propre modèle d'invitation (pas encore créé).

## Comment obtenir du réel qui reste fluide

Une chambre ultra détaillée calculée en direct ne tient pas 60 images/s sur un téléphone moyen. Donc :

- **Un seul modèle Blender** de la maison : une cour et six chambres. Rendu Cycles en haute qualité.
- Pour chaque lieu, une **image 2K** en paysage et une en portrait, prises depuis la caméra du site.
- La même scène exporte une **forme simple** (quelques centaines de triangles). Le site projette l'image sur cette forme :
  la perspective bouge vraiment quand la caméra avance.
- **En direct par-dessus** : battants, flammes, poussière, pétales, voilages, eau, téléphone, main et écran.
- Même contenu sur ordinateur et téléphone. Netteté adaptée. Deux chambres au plus en mémoire.

### Contrat entre Blender et le site

Dossier `public/maison/`, unités en mètres, repère three.js (x à droite, y en haut, z vers le visiteur) :

```
cour-l.webp   cour-p.webp         2048×1152 et 1152×2048
<id>-l.webp   <id>-p.webp         idem, une paire par chambre
maison.json   voir ci-dessous
```

```ts
type Vue = { pos: [number, number, number]; vers: [number, number, number]; fov: number; aspect: number };
type Forme = { p: number[]; i: number[] };              // positions et triangles, dans le repère du lieu
type Lieu = {
  vues: { l: Vue; p: Vue };                               // caméras exactes des images (fov vertical, degrés)
  formes: Forme[];
  flammes: [number, number, number, number][];            // x, y, z, taille
  table?: [number, number, number];                       // où repose le téléphone
};
type Porte = { id: string; pos: [number, number, number]; cap: number; l: number; h: number }; // milieu du seuil
type Maison = { cour: Lieu; portes: Porte[]; chambres: Record<string, Lieu> };
```

Chaque chambre a son origine au milieu de son seuil, le regard vers −z.

## Partage du travail

| Agent | Fait | Fichiers à lui seul |
|---|---|---|
| `maison` | modèle Blender, rendus, export du contrat | `design/blender/maison-fetes/`, `public/maison/` |
| `ville` | remplace la première ville par la vraie Alger | `design/blender/ville-alger/`, `src/components/home/alger/`, `public/alger/` |
| `interface` | moteur de la maison, main 3D, boutons, fr et ar | `src/components/home/maison/`, `MaisonFetes.tsx`, `messages/` |
| `films` | vidéos publicitaires fabriquées dans Blender, sans image du site | `design/video/films/` |
| chef | page d'accueil, assemblage, contrôles, publication | `src/app/[locale]/(site)/page.tsx` et le reste |

**Blender : un seul à la fois** (PC faible, 500 Mo libres). Avant tout rendu, prendre le verrou :
`mkdir <scratchpad>/blender.verrou` ; s'il existe déjà, faire autre chose et réessayer. Le rendre avec `rmdir`.

## Terminé quand

- Six portes, six chambres, aller, retour et changement direct, au doigt, à la souris et au clavier.
- Fluide sur ordinateur et téléphone, mesuré ; décalage de page nul ; première image avant la 3D.
- Sans WebGL ou en « moins de mouvement » : images fixes et liens, tout reste commandable.
- Contrôlé en français et en arabe à 375 × 812 et 1440 × 900, tests du projet au vert.
- Montré à la propriétaire, puis publié seulement après son oui.
