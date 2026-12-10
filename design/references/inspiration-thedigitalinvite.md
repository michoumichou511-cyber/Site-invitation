# Inspiration : thedigitalinvite.com (analyse du 19/10/2026)

Analyse du site vitrine et de ses 14 démos, faite pour refondre le site Lou'lou'a.
On reprend les **idées et techniques** ; pas leurs textes, images, vidéos, logo ni nom.
Interdit chez nous (CLAUDE.md) : faux avis, faux chiffres, note Trustpilot inventée.

## 1. Pourquoi il paraît « exceptionnel »

Ce n'est pas de la technique lourde : pas de GSAP, pas de 3D, pas de Lenis.
C'est une appli React (Vite + Tailwind + shadcn/ui) avec Framer Motion. Leur effet tient en 4 choses :

1. **Les invitations en vidéo partout** : le téléphone du héro et chaque carte du catalogue
   sont des MP4 muets en boucle (`autoplay muted loop playsinline preload="metadata"`).
   On voit le produit bouger avant même de cliquer.
2. **Des visuels « peints » très haut de gamme** : enveloppes texturées, sceaux de cire
   dorés, paysages aquarelle. C'est l'image qui fait le luxe, pas le code.
3. **Une palette réduite et chaude** : crème, bordeaux presque noir, or. Rien d'autre.
4. **Un rythme calme** : beaucoup d'espace, sections centrées, texte court, apparition
   douce de chaque bloc (fondu + montée de 20 à 30 px).

## 2. Couleurs et typographie

| Rôle | Valeur |
| --- | --- |
| Fond | crème `#FBF7F4` (hsl 30 50% 97%) |
| Texte et bouton principal | bordeaux sombre `#3F1C22` (hsl 350 38% 18%) |
| Texte secondaire | `#7A5258` |
| Accent | or `#D19F47` (hsl 38 60% 55%) |
| Fonds de section alternés | crème foncé `#EDE6DE`, rose poudré (hsl 350 40% 90%) |
| Succès | sauge `#5C8A6B` |

- Titres : **Playfair Display 700**, 36 px mobile → 72 px ordinateur, un mot en or
  et en italique (« *rendez-le unique* »).
- Texte : **Inter**. Boutons : pilule (rayon 9999 px), fond bordeaux, texte crème.
- Rayon des cartes 16 à 24 px, ombres très douces, filets fins dorés.

Chez nous, l'équivalent est déjà là et plus algérien : fond `#EDEAE4`, cèdre `#421A0C`,
laiton `#D7C099`, Marcellus / Reem Kufi. **Le gain vient surtout de la discipline**
(moins de couleurs à l'écran, plus d'espace, des visuels plus riches), pas d'un changement de palette.

## 3. Animations du site, une par une

| Effet | Où | Comment c'est fait | Pour nous |
| --- | --- | --- | --- |
| Mot qui change dans le titre (« pour **Mariages** » → autres événements), en or | Héro | Framer Motion, mot en `absolute`, fondu + glissement | Facile : mariage → fiançailles → henné → naissance, FR et AR |
| Titre et texte qui montent à l'arrivée | Héro | `opacity 0 → 1`, `translateY(30px) → 0` | Déjà en partie chez nous (`.rise`) ; attention : chez eux le titre part invisible (mauvais pour le LCP) |
| Petits cœurs, enveloppes et étoiles dessinés au trait qui flottent | Tout le fond | ~10 SVG en `position:absolute`, opacité 0,45, déplacés et tournés doucement en JS | À faire avec nos motifs : étoile à 8 branches, zellige, jasmin, croissant (CSS seul) |
| **Mur d'invitations qui défile sans fin** (2 rangées, sens opposés) | Sous le héro | CSS `@keyframes` `translateX(0 → -50%)`, 100 s et 140 s, rangée dupliquée | **Le plus fort visuellement.** Rangée 1 : nos écrans d'invitations ; rangée 2 : enveloppes + sceaux |
| Téléphone au centre qui joue une vidéo de l'invitation | Héro, par-dessus le mur | `<video>` dans un cadre de téléphone en CSS | Remplace ou complète notre téléphone 3D (plus léger) |
| Barre fixée en bas « Créer mon invitation · à partir de 175 € » | Mobile, toute la page | Bandeau `fixed` toujours visible | Très efficace pour vendre : « Commander · dès 2 500 DA » |
| Cartes modèles avec vidéo, numéro, badge « Nouveau », bouton « Voir la démo » | Catalogue | Grille 5 colonnes sur ordinateur, carrousel snap sur mobile | Notre catalogue vivant (étape 5 du plan) |
| Ticket de caisse animé « invitation papier » contre carte « numérique » | Comparatif | Texte machine à écrire + prix qui s'additionnent | Bonne idée pour notre `Compare` en DA |
| Faux tableau de bord avec compteurs | Espace RSVP | Maquette HTML animée | À faire avec notre vrai espace client |
| Avis en carrousel | Plusieurs endroits | Carrousel + points | Seulement de **vrais** avis chez nous |

## 4. Structure de l'accueil (de haut en bas)

1. En-tête : logo, liens, devise, langue, bouton « Créer mon invitation ».
2. Héro : titre + mot qui change, une phrase en italique, une phrase de description, note Trustpilot.
3. Mur d'invitations qui défile + téléphone vidéo au centre.
4. Bouton principal + deux liens (Save the Date, Catalogue) + carrousel d'avis.
5. « Votre invitation dans toutes les langues ».
6. Catalogue des modèles en vidéo.
7. « Enveloppe personnalisée avec sceau de cire » (gros plan du sceau doré).
8. Comment ça marche en 4 étapes (icône + titre + phrase).
9. Comparatif papier contre numérique (ticket de caisse).
10. Tableau de bord RSVP.
11. Multilingue.
12. Tarifs (onglets Mariage / Autres événements, pack mis en avant « La plupart des couples choisissent ceci »).
13. Avis.
14. Professionnels (fond bordeaux plein).
15. Contact, pied de page.

## 5. Leurs démos d'invitations (14 vues)

Toutes ont la même recette :

- **Écran 1** : une enveloppe illustrée en plein écran avec un sceau de cire aux initiales
  et « Tap to open ». C'est une image.
- **Au toucher** : une **vidéo d'intro** (MP4) montre l'enveloppe qui s'ouvre.
- **Héro de l'invitation** : une **deuxième vidéo** (paysage peint qui bouge doucement)
  avec les prénoms en écriture manuscrite par-dessus.
- **Suite** : sections sur fond crème avec cadres à filets dorés, petites illustrations
  aquarelle, frise « Notre histoire », compte à rebours, lieu + carte, calendrier, RSVP, musique.
- Les Save the Date sont des gadgets interactifs (machine à sous, cœur doré, rose brodée).

Thèmes vus : Palm & Calm, Heritage, Rose Fountain, Golden Hour, Midnight Vows, Azura,
Sweet Love, Wonderlust, Bloom, Pure + 3 Save the Date. The Maison n'a pas de lien de démo.

**Point faible** : 2 vidéos par invitation, écran blanc pendant le chargement sur
plusieurs démos. En 4G algérienne, il faut une image d'attente et des vidéos compressées.

## 6. Canva + Claude Code pour les invitations

**Faisable, avec une répartition claire des rôles :**

| Qui | Fait quoi |
| --- | --- |
| Canva | Les visuels : enveloppe, sceau, fonds, cadres, illustrations, et les animations simples exportées en MP4 (ouverture, fondus, éléments qui bougent) |
| Un outil vidéo IA (optionnel) | Les animations « cinéma » à partir d'une image Canva (paysage qui bouge, enveloppe qui s'ouvre en vrai). Canva seul fait des animations plus simples |
| Claude Code | Le thème dans notre moteur : place les images et vidéos, prénoms, dates, compte à rebours, RSVP, musique, FR/AR, version légère, image d'attente |

- Canva ne fabrique **pas** le site interactif (RSVP, compte à rebours, lien nominatif) :
  c'est notre moteur qui le fait, Canva fournit les décors.
- Connexion : le connecteur Canva existe dans Claude mais **n'est pas encore autorisé**
  sur ce compte. Une fois connecté, Claude peut chercher et ouvrir tes designs, en créer,
  et les exporter (PNG, PDF, MP4).
- Licences : utiliser seulement des éléments Canva autorisés pour un usage commercial
  dans un produit vendu (voir docs/ANIMATIONS.md).
- Le moteur actuel n'affiche pas encore de vidéo d'ouverture : il faudra ajouter une
  ouverture « vidéo » (image d'attente → vidéo au toucher → invitation), chargée seulement
  après le geste, pour rester sous LCP < 2 s.
