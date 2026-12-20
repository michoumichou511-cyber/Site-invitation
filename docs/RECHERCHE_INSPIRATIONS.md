# Recherche : ce qui peut aider Lou'lou'a

Sources lues le 20/12/2026 : les 3 fichiers de Telegram, la page Lumette « Aura », l'article Tint Studio,
et le compte GitHub alagappan567 (33 dépôts, dont 16 de code et 17 « making-of » avec prompts et pseudo-code).
Rien ici n'est du code copié : ce sont des idées et des méthodes à adapter.

## À retenir d'abord (par ordre d'utilité pour le site)

1. **Photo + carte de profondeur (KTM, Bayline)** : une photo réaliste reçoit une 2e image qui stocke la
   profondeur/direction de surface. On peut alors l'éclairer, lui donner de l'ombre et la regarder un peu de côté.
   Cinq motos avec leurs cartes = 1 Mo en tout. Idéal pour nos 4 modèles photo (écrin, parchemin, fanous, jardin de verre) :
   remplace le « glissement du doigt » par une vraie profondeur. Modèle libre cité : Depth Anything V2 Small.
2. **Un seul canevas 3D pour toute la page (Bayline, Kilnhouse, Roost, mariage tamoul)** : chaque section ne contient qu'un
   cadre vide, un seul rendu les dessine tous. Réflexions faites une fois, objet qui passe d'une section à l'autre sans coupure.
3. **Chargement malin (Bayline, mariage, table 3D)** : image fixe d'abord ; salles/scènes construites pendant que le visiteur regarde la
   première, par petits morceaux de quelques ms ; chaque pièce dessinée une fois dans un coin de 2 px pour éviter l'à-coup ;
   qualité mesurée sur l'appareil puis mémorisée ; baisse à 82 % de netteté si les images arrivent en retard ;
   libération des ressources d'un chapitre quand on l'a quitté.
4. **Mouvements pilotés par le scroll (mariage tamoul, Kilnhouse, KTM)** : une position de scroll → une pose de caméra.
   Trois sortes de mouvements séparés : liés au scroll, minutés (partent d'une position puis vont seuls), liés au curseur.
   Sur téléphone : le défilement natif, pas de scroll lissé.
5. **Gestes par rituel (mariage tamoul)** : tracer un motif au doigt, allumer des mèches, tirer un rouleau, faire pivoter une maquette.
   Toujours un bouton clavier équivalent ; le scroll seul suffit pour passer.
6. **Confirmation de RSVP en « sceau » (mariage tamoul, Clara & Julian)** : maintenir appuyé pour sceller ; compte à rebours
   et « ajouter au calendrier » (.ics + Google) depuis un même enregistrement avec fuseau ; prénom de l'invité pré-rempli
   depuis le lien ; refus = 0 place ; anti-double envoi.
7. **Livre de bénédictions (mariage tamoul)** : un message devient une lampe flottante ; compteur partagé. Proche de notre
   zaghrouta collective.
8. **Cire, papier déchiré, polaroïds (Clara & Julian)** : sceaux de cire dessinés en SVG (aucune image), bord de papier avec
   `feTurbulence` + `feDisplacementMap`, grain en SVG inline, cartes polaroïd qui se posent en s'inclinant, titre qui s'ajuste à
   la largeur, révélation par `clip-path`. Tout en HTML/CSS/JS sans framework, léger : bon pour une ouverture « lettre à sceau ».
9. **Son fabriqué dans le navigateur (Bayline)** : Web Audio, bruit + quelques notes, aucun fichier audio.

## Ce qui est déjà fait chez nous
Un seul canevas + qualité adaptative, musique après le geste, repli sans animation, mesure CPU ×4, RTL, version téléphone
allégée, enveloppe 3D, démos vidéo. Donc le gain est surtout dans les points 1, 3 (warm-up, mémorisation de l'appareil),
6, 7 et 8.

## Dépôts GitHub (alagappan567)
**Making-of avec prompts + pseudo-code (lus)** : vikram-nila-wedding-showcase (invitation mariage 3D), bayline (showroom voitures),
bus-3d-ticket-booking (choix de siège), 3d-table-booking (réservation restaurant), matchday-arena (stade), cineverse (cinéma),
kilnhouse (canette), ktm-bikeville, shoe-showcase (Roost), lays-crunch, lipstick, perfume-ecorce, noolam-saree, restaurant-premium
(The Wok), vinara, + profil.
**Dépôts de code (piles lues via package.json, code non parcouru)** : Drift-ecommerce, Game-of-Thrones, THAR, aerionGt, avatar,
cafe-3d-scroll, car, dinosaur, fanta, godzilla, meridian-dev, moana, perfume, spiderman, surge, travel-agency.
Pile quasi unique : Next.js + GSAP + Lenis + Tailwind ; React Three Fiber dans fanta, cafe-3d-scroll, surge, travel-agency, avatar.
Aucune surprise : c'est la même pile que la nôtre (Next, GSAP, Lenis, R3F).

## Idées utiles par dépôt
- **KTM** : chaque section tient sur un écran ; photos relumières ; images en pyramide (1/16, puis 1/8…) pour scrubber vite ;
  20 images en mémoire à la fois ; rien ne tourne hors écran.
- **Kilnhouse** : un objet « rig » (poses 0→1) + un « directeur » (une timeline GSAP en pixels du document) ; 3 jeux de poses
  (bureau, téléphone, petit téléphone) ; couleur d'accent par variables CSS, sans re-rendu React.
- **Roost** : un objet choisi qui voyage jusqu'en bas ; ressorts à la main pour tout ce qu'on touche ; sections qui « tiennent »
  pendant qu'on scrolle.
- **Bus / Matchday / Cineverse / Table 3D** : parcours de réservation (siège → fiche → billet avec code et calendrier),
  « meilleurs sièges », caméra qui ne traverse jamais les murs. Utile si on propose un plan de tables / placement d'invités.
- **Lipstick** : objet en code (tournage) donc sans droits ; préchargement vidéo « chroma-key » ; Worker Cloudflare qui sert
  les vidéos avec requêtes Range (nécessaire pour iOS Safari — **à vérifier sur nos vidéos de démo**).
- **Lays** : modèles passés à gltf-transform (WebP 512 px, meshopt) ; vitrine rendue depuis les mêmes 3D.
- **Perfume Écorce** : règle de couches (photos < texte < objet 3D), horloge unique pour le scroll et la 3D.
- **The Wok (restaurant)** : tout le contenu dans un fichier de données ; vidéos chargées à l'approche, version 540p pour
  téléphone ; mesure en « 4G lente + CPU ×4 » (déjà notre règle).
- **Vinara / Noolam** : prompts section par section + captures d'écran + « corrige ça » (2-4 tours par section).

## Les 7 règles Tint Studio, appliquées à la vitrine
1. Haut de page compris en 5 s : « ce que c'est / pour qui / quoi faire ».
2. Un seul bouton par section, qui dit ce qui se passe (« Créer mon invitation », pas « En savoir plus »).
3. Mots du client, avant les nôtres.
4. **Preuves vraies seulement** (jamais de faux avis : règle du projet). Tant qu'il n'y en a pas : vraies photos, vraies démos.
5. Les réponses (prix, délai, « et si je change un détail ? ») juste avant le bouton de commande.
6. Chaque image doit aider le visiteur, sinon on la retire.
7. Page ≤ 2,5 s sur téléphone ; texte visible sans clic ni animation (utile pour Google et pour l'arabe).
Un formulaire de 4 champs au plus : **notre assistant de commande en demande plus** → à regarder.
Mesurer l'entonnoir (visiteurs → commandes) pour savoir ce qui marche.

## Fichier « 13 styles d'animation » (PDF)
Treize prompts pour fabriquer des **vidéos verticales 1080×1920, 30 i/s** : une page HTML avec `draw(t)`, capture Playwright,
4 sous-images moyennées (flou de mouvement), ffmpeg, courbes douces (cubic-bezier(.2,0,0,1)), cascade de 60-100 ms.
Styles : itinéraire 3D, gros titre, encre, vue éclatée, bureau papier, stat graphique, avant/après, grille suisse, globe/arcs,
iso-flux, notifications, compteur de jours, portable 3D. Utile pour **nos vidéos de démo et pour des pubs WhatsApp/TikTok** :
« avant/après », « compteur de jours avant le mariage », « notifications » (RSVP qui arrivent) et « vue éclatée » d'une carte.
Les trois réglages à garder : courbes douces, flou de mouvement par sous-images, éléments en cascade.

## Guide « animation 3D au scroll » (Markdown)
4 ingrédients : modèle `.glb` (1 à 8 Mo), textures d'écran, éclairage `.hdr` (Poly Haven), fond en CSS/lumières. Nous avons déjà
`studio.hdr` et des `.glb`. Vérifier le nom des surfaces avec gltf.report avant de poser une texture.

## Lumette « Aura » (kit payant)
**Limite : je n'ai vu que la page publique** (pas ton compte, donc pas le zip). Elle décrit : bague en code (profil tourné,
≈ 25 700 triangles), `MeshPhysicalMaterial` + `RoomEnvironment`, tone mapping ACES 1,65, rotation 24 s, cartes en verre sur
un ciel qui suit le pointeur, graphiques SVG, son synthétisé, 3 ambiances. Pile : Vite + React + three.js + Tailwind, 1,1 Mo.
Licence : projets clients illimités, une personne, pas de revente. **Pour que je lise les fichiers, télécharge le zip toi-même
depuis ton compte et dis-moi où il est** (je ne me connecte pas à ton compte et je n'ai pas tes identifiants).

## Prompt « Clara & Julian » (fichier clara-julian-prompt.md, 66 Ko)
Site de mariage 100 % HTML/CSS/JS + Lenis (3 fichiers). Lu en entier : le HTML, le JS (sceaux SVG, enveloppe qui s'ouvre,
dialogue RSVP, scène au scroll) et le début du CSS (variables, papier, nav, hero, enveloppe, histoire). Non relu : la fin du CSS
(calendrier de la journée, lieu, infos, RSVP, FAQ, responsive). Les photos viennent d'URL Vercel Blob de quelqu'un d'autre :
**ne pas les réutiliser**, produire les nôtres.

## Attention aux licences
Le mariage tamoul cite des modèles **CC BY-NC** (usage non commercial) : interdit pour nous, qui vendons. CC BY demande un crédit.
Poly Haven (CC0) est libre. Vérifier la licence de chaque modèle avant de l'utiliser.

## Ce que je n'ai pas fait (honnêteté)
- Je n'ai pas lu « chaque ligne » : les `prompts.md` et `pseudocode.md` des 15 dépôts, ni le code des 16 dépôts de code
  (volume ≈ 1 Go, surtout des images). J'ai lu les documents « comment c'est fait » et les piles techniques.
- Je n'ai rien branché dans le site.

## Suite (21/12/2026) : lecture complète par trois agents
Détails dans `docs/recherche/` : `digest-A.md` (Drift, Game of Thrones, THAR, aerionGt, avatar, cafe-3d-scroll, car, dinosaur),
`digest-B.md` (fanta, godzilla, meridian-dev, moana, perfume, spiderman, surge, travel-agency), `digest-C.md` (tous les prompts
et pseudo-codes + fin du prompt Clara & Julian). Les images, vidéos et modèles 3D de ces dépôts n'ont pas été lus.

**Verdict : nous faisions déjà** la pause des boucles pendant le défilement tactile, `lagSmoothing(0)`, le nettoyage correct du
ticker GSAP (bug trouvé dans plusieurs dépôts), le fichier `.ics`, la qualité adaptative et « moins de mouvement ».
**Appliqué ici** : accueil selon les 7 règles Tint Studio (bouton principal, promesse prix/délai, réponses avant le bouton),
pied de page rendu à la demande (`content-visibility`), guide Google installé en skill (`.claude/skills/modern-web-guidance`).
**À faire ensuite (avec ton accord)** : profondeur sur les photos, billet de confirmation, mémorisation du niveau de qualité par
appareil, enveloppe/sceau/papier déchiré en code. **À ne pas reprendre** : lettres qui s'élargissent (arabe), vague 3D en JS,
séquences de 200+ images (4G), contenus de marque, code sans licence copié tel quel.
