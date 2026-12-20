# Digest C : making-of (prompts + pseudocode) pour la vitrine, la commande et les invitations

Contraintes de notre site rappelées pour chaque adaptation : Next 16 / Tailwind v4 / GSAP + ScrollTrigger + Lenis / R3F (héro + Prestige seulement) / next-intl fr+ar (RTL, propriétés logiques) / Cloudflare Workers gratuit / Android moyen en 4G / pas de pin GSAP (position: sticky) / CLS = 0 / invitation < 150 Ko de JS.

Notation : `damp(a,b,rate,dt) = a + (b-a)*(1-exp(-rate*dt))` ; `clamp01`, `smoothstep` classiques.

---

## 1. bayline-showcase (showroom 3D de voitures)

1. **Une seule horloge, un seul canvas, "panes" vides.** Chaque section 3D a un conteneur vide ; à chaque frame on mesure TOUS les panes d'abord (une seule lecture de layout), puis on dessine chaque scène visible dans son rectangle ; les panes hors écran sont ignorés.
   ```
   EVERY FRAME: measure every pane first, then draw   # one layout read per frame
     FOR each pane on screen: progress = scrolled 0..1 ; update room(progress, dt) ; draw in pane box
     panes off screen are skipped and told so
   ```
   Chez nous : notre héro et Prestige ont chacun un canvas. Si on ajoute d'autres décors 3D (vitrine), mutualiser en un canvas fixe + panes (View de drei). Sinon garder 1 canvas et `frameloop="never"` hors écran.

2. **Qualité qui descend avec ANNULATION si ça n'aide pas** (meilleure règle adaptative lue).
   ```
   EVERY FRAME: late frame -> count += 2 ; frame on time -> count -= 1
   IF count high: lower pixel ratio one step (while nothing moves)
     time next frames: IF not clearly faster -> put old sharpness back   # pixels were not the problem
   after a few failed tries, stop trying
   ```
   Chez nous : à brancher dans `AdaptiveQuality` (déjà présent) : ajouter le test "pas plus rapide -> on remet" + "stop après N échecs" pour ne pas flou-ter pour rien. Mesurer avec CPU x4.

3. **Construction des scènes par petits morceaux + premier dessin minuscule.** Pendant que le visiteur est ailleurs : construire la scène suivante en tranches (si le budget de la frame est dépassé, attendre la frame suivante) ; une section proche passe devant ; chaque nouvelle pièce est dessinée une fois, toute petite, dans un coin ("le premier vrai regard n'a plus rien à préparer").
   Chez nous : monter Prestige/ouvertures 3D en `requestIdleCallback` + dessin d'amorçage 1x1 px pour compiler les shaders avant le geste "Ouvrir".

4. **Préchargeur dans un Worker (OffscreenCanvas).** Le film du logo tourne dans un Web Worker pour rester fluide pendant que le 3D charge ; le logo est UNE liste de points partagée entre préchargeur et header (même forme), puis vol sur ressort vers le logo du header et on échange le dessin dans la même frame. Esc/Skip accélère ; reduced-motion = simple fondu.
   Chez nous : transition préchargeur -> logo du header de la vitrine (gain de "wow" sans coût JS si le logo = 1 SVG de points). L'OffscreenCanvas n'est utile que si on dessine en canvas ; sinon animer en CSS transform.

5. **Header qui se cache : seuils asymétriques.**
   ```
   near top -> show ; down past a small step -> hide ; up past a smaller step -> show
   ignore the bounce at page ends ; hold still just after a link click or a rotated phone
   never hide while keyboard focus is inside the bar
   ```
   Chez nous : barre de nav du bas sur téléphone / header vitrine. Ajouter le "ignore le rebond iOS" et "ne jamais cacher si le focus est dedans" (accessibilité).

6. **Mur qui s'ouvre avec hystérésis (deux seuils).** `IF near > openPoint -> open ; IF near < lowerPoint -> close` pour que "se tenir sur le bord" ne fasse pas clignoter. Applicable à tout état déclenché par le scroll (nav active, sections de la vitrine).

7. **Défilement par arrêts fixes + aiguille = position de scroll.** Section = 1 écran par arrêt, caméra = mélange de deux poses par courbe en S (`smoothstep(k)`), swipe/touche glisse jusqu'à un arrêt entier ("on atterrit toujours sur une voiture"). Chez nous : layouts "vues" (table, livre, dossiers, pile de cartes) : snap sur la vue entière après un geste, jamais entre deux.

8. **Passe de réservation = le formulaire lui-même** : la carte à droite est le formulaire ; "Make my pass" imprime un billet, détache le talon, tampon rouge "Demo pass, not a booking", la voiture clignote et part ; "Save the pass" télécharge ; rien n'est envoyé. Une 2e caméra dessine la scène une fois pour la photo du billet.
   Chez nous : page de confirmation de commande / RSVP : billet avec talon + tampon + téléchargement (voir aussi bus et 3d-table).

9. **Prompts de contrôle final** (à reprendre tels quels) :
   ```
   Go through the whole page on a laptop, a small laptop, a phone upright and on its side, a tablet.
   Nothing may be cut off, nothing may stutter, and the console stays clean.
   Check every button with the keyboard and every gesture on touch.
   Check it with reduced motion, and without WebGL, where side pictures replace the 3D.
   Then build the site as static files, and let browsers keep ... files a week.
   ```

---

## 2. bus-3d-ticket-booking-website-showcase (réservation de car en 3D)

1. **Un seul "stage" dans un petit store pilote caméra ET panneaux.** Stages : loading, showroom, entering, cabin, seat, checkout, paying, ticket. Tout (caméra, UI) suit ce stage unique. Chez nous : commande en étapes + espace client : un `stage` dans un store zustand/URL, les panneaux ne lisent que lui.

2. **Carte des places par graine déterministe.**
   ```
   seed = route + date ; random = small seeded generator from hash(coach + seed)
   booked = random() < chance (higher for window places)
   same coach+route+date -> same map ; cached by key ; changing date only recolours
   ```
   Chez nous : démos du catalogue (faux invités, compteurs, aperçu RSVP) cohérents d'un affichage à l'autre sans "faux chiffres" : mêmes entrées = même résultat, pas de Math.random() à l'hydratation (évite aussi le mismatch SSR).

3. **Échelle de qualité mesurée sur vraies frames, mémorisée par appareil.**
   ```
   ladder = levels best first (full sharp, full less sharp, fewer effects)
   REPEAT few times within a deadline: wait until no slow frame for a while ; cost = trimmed average
     IF fits 60 fps done ELSE step down skipping levels whose pixel count is still too big
   key = GPU name + screen size + pixel ratio + tier ; save {ladder, step}  -> next visit starts there
   AFTER landing: only step down, never up (no quality pumping) ; marks higher on >90 Hz screens
   ```
   Chez nous : stocker en localStorage la clé GPU+écran+ratio -> niveau, pour que le 2e chargement d'une invitation n'ait plus à "descendre l'échelle" ; ne jamais remonter la qualité après l'ouverture.

4. **Ombres seulement quand quelque chose bouge.** `busy = something rolls OR tween running OR stage changed ; IF busy OR area moved -> redraw shadow ; ELSE redraw every 8th frame` ; zone d'ombre centrée près de la caméra et alignée sur une grille (ne "nage" pas). Chez nous : Prestige 3D : `shadowMap.autoUpdate=false` + `needsUpdate` sur événement.

5. **Réchauffer les shaders sur la même cible que celle du rendu final.** "A shader depends on where it draws: wrong target = frame one recompiles them all." Compiler tout vers la cible half-float des effets, avant la première frame ; réchauffer les objets hors scène ensuite, par tranches d'idle, le plus proche d'abord.

6. **Logo qui entre en CSS pur, puis vole vers la navbar en 3 couches sur un arc, transform seulement.** Base style = logo fini ; chaque animation part de son "avant" ; flou de mouvement par copie floue ; "then nothing moves until the flight" (un logo immobile ne montre pas de saccade derrière le blanc). Le blanc se lève AVANT le vol ("never fly over a white page"). reduced-motion : pas de vol.

7. **Page de checkout : "every field optional, check only what was typed"** + addition `fare = base*factor arrondi à 10, moins 1 (prix finissent par 9)`, TVA 5 %, frais fixe ; chiffres qui roulent. PNR sans O/0/I/1. QR depuis PNR+siège ; code-barres depuis hash du PNR ; fichier calendrier généré dans le navigateur.
   Chez nous : prix en DA finissant par 9 (déjà logique similaire), codes invités sans caractères ambigus (nos codes de 10 caractères : retirer O/0/I/1/l), bouton "Ajouter au calendrier" = calendar.ts existant.

8. **Garder l'objet dans la bande libre** (entre top bar et carte) : mesurer la bande au resize seulement, projeter la boîte de la voiture, élargir l'objectif jusqu'à une limite ou décaler l'image vers le haut sans bouger la caméra ; facilité d'entrée/sortie. Chez nous : aperçu 3D de l'invitation au-dessus d'un bottom-sheet mobile.

9. **Mobile** : cartes -> bottom sheets, caméra remonte l'objet au-dessus d'elles ; le top view tourne l'objet pour courir vers le haut de l'écran. Mesurer en build de prod, pas en dev. "Keep the heavy sky strip off phones."

---

## 3. kilnhouse-tin-can-playbook (page 3D scrollée, une canette traverse tout)

1. **Lenis piloté par le ticker GSAP, EN PREMIER, lagSmoothing off, vue mise en cache.**
   ```
   smooth = Lenis(lerp 0.085, wheelMultiplier 0.95, smoothTouch OFF)   # touch keeps native momentum
   TICKER.addFirst(time -> smooth.raf(time)) ; TICKER.lagSmoothing(OFF)
   smooth.onScroll(y -> VIEW.y = y ; ScrollTriggers.update())
   ON RESIZE: VIEW.height = hidden 100vh probe element.height   # stable on phones
   RULE: per-frame code reads VIEW, never window.scrollY / innerHeight (forced layout flush)
   ```
   Chez nous : vérifier que notre Lenis est bien le 1er callback du ticker, que `lagSmoothing(0)`, et remplacer toute lecture de `scrollY/innerHeight` dans les boucles par un objet `VIEW` mis en cache. Hauteur stable = sonde 100vh cachée (barre d'URL Android).

2. **Un objet `rig` muté + une seule timeline scrubée en pixels de document.** GSAP écrit dans le rig, la boucle de rendu lit le rig et amortit : `can = damp(can, target, 7, dt)`. La timeline a pour unité le pixel : `AT sectionTop - 0.3vh OVER 0.3vh + 0.4*pin : dive 0->1`. Poses en unités de viewport (responsive automatique) ; 3 jeux de poses : desktop, mobile, mobile court (`h/w < 1.95`). Reconstruction après chargement des polices et au resize (debounce 180 ms, ignorer les resize de hauteur seule sur tactile = barre d'URL).
   Chez nous : pour le héro 3D et les ouvertures scrollées : unité = pixel, un seul ScrollTrigger scrub, pas de pin (sections sticky + `Stage` = section haute avec panneau sticky 100svh).

3. **Composant `Stage` : section de N vh avec panneau "back" (texte géant) et "front" (copie) sticky 100svh.** Exactement notre règle "pas de pin GSAP, position: sticky, CLS 0".

4. **Vitesse de scroll -> inclinaison/étirement du texte, limité aux éléments proches** (IntersectionObserver marge 25 %), parce que changer l'axe de largeur d'une police variable re-layout chaque glyphe.
   ```
   v = (VIEW.y - lastY)/dt ; vel = damp(vel, v, 10, dt)
   skew = damp(skew, clamp(vel*-0.0016, -2.5, 2.5), 8, dt)
   stretch = min(46, |skew|*18) ; write --vskew / --vst only on near-viewport tagged elements
   ```
   Chez nous : marquee de la vitrine qui penche avec la vitesse (skew seul, pas d'axe de largeur : l'arabe ne s'étire pas). Désactiver sur téléphone faible.

5. **Préchargeur : compteur qui monte à 86 % puis attend la scène ; écrit dans le DOM sans React.**
   ```
   tween shown% 0 -> 86 over 2.2s ease-out (text written straight to the DOM)
   WHEN ready: -> 100 over 0.35s ; pop scale 1.25
   build timeline stepped by WALL-CLOCK time (max step 0.25s) so busy main thread doesn't slow it
   gate wipes up with clip-path (0.95s expo.inOut), logo flies slot->nav slot 1.5s: arc lift 40px*sin(PI*t), spin 12deg*sin(PI*t)
   seen the intro this session -> play finale faster (speed 2.2 vs 1.6)
   ```
   Chez nous : l'écran "Ouvrir" des invitations : barre de progression sans re-render React, animation pilotée au temps réel, version rapide si déjà vu (sessionStorage).

6. **Surface de liquide = ressort amorti qui reste de niveau quand le logo penche** (`slopeVel += (target-slope)*70*dt - slopeVel*6*dt`), bulles 9. Idée générale : un ressort + bruit donne un "vivant" gratuit en SVG (utile pour la flamme/sable/pétales des modèles photo).

7. **Hero slider infini : position fractionnaire jamais enroulée, ne rendre que ±1.2 positions.** `slidePos += steps` tweené (0.95 s + 0.15 s par pas, power3.inOut) ; noms à `x = (n - slidePos)*screenWidth` ; étirement `1 + min(48, speed*k)*0.012` ; flou de mouvement seulement desktop Chrome/Firefox (pas Safari/tactile) ; fond croisé en OPACITÉ seulement ; textes qui glissent depuis le côté d'où vient le nouvel élément.
   Chez nous : carrousel de modèles du catalogue (RTL : inverser le signe de `dir`).

8. **Perf : tenir le tick à ~4 fps et sauter le dessin GPU tant que le "gate" est affiché**, compiler `compileAsync` par lots de ~10 ms, textures une grosse par frame APRÈS le link des programmes, "primeDraw" (dessiner chaque mesh une fois hors écran), timeout 2,5 s ("never hold the gate more than ~2.5s"), désactiver le check d'erreur des shaders en prod, `<link rel=preload>` des GLB mais PAS sur Safari (double téléchargement).

9. **Bake des SVG-filtres en WebP transparents** (Safari exécute les filtres SVG sur CPU à chaque frame) : screenshot Playwright à 2x -> WebP + srcset, URL versionnée. Chez nous : tout filtre `feTurbulence`/`feDisplacement` animé est interdit sur Android moyen ; statique OK, sinon pré-cuire en WebP.

10. **Caniveaux "pas de transition d'une custom property héritée sur :root"** : fondu croisé d'opacité de deux couches, variables par frame uniquement sur de petits sous-arbres, jamais de lecture de layout dans une frame.

11. **Fly-to-cart** : jeton 2D qui porte la vraie étiquette, Bézier quadratique levée au-dessus du point le plus haut.
    ```
    P1 = (lerp(P0.x,P2.x,0.35), min(P0.y,P2.y) - clamp(0.35*|dy|+60, 70, 220))
    over 0.85s power2.in: pos = bezier(P0,P1,P2,t) ; rotate ±(14..24deg)*sin(PI*t) ; scale -> badge size
    ON land: cart.add ; badge pop ; cart pill squash (1.08, .9 -> elastic)
    re-read positions at take-off (the page may have scrolled) ; reduced motion: just add
    ```
    Chez nous : "Commander ce modèle" depuis une carte du catalogue : la vignette vole vers le badge panier / l'étape suivante. Peu coûteux (DOM transform).

12. **Prix pack arrondi : `ceil((sum*0.88+1)/10)*10-1`** (12 % de remise, finit par 9). Format monétaire local. Statut ouvert/fermé calculé dans le fuseau du lieu (`Asia/Kolkata`) -> pour nous Africa/Algiers, utile pour le bandeau "WhatsApp : réponse sous X".

13. **Prompt "Performance pass" réutilisable** (profiler avec CPU x4 + Safari, 3 listes : préchargeur / héro / partout, "measure before and after each change and report the numbers"). Prompt "Mobile pass" : 390x844, 360x740, 16:9 court ; "each section must fit one screen with no horizontal overflow".

---

## 4. ktm-bikeville-showcase (showroom de motos, le plus riche en règles)

1. **Règles globales à coller en tête de tout prompt** :
   ```
   - Every section fits ONE screen on every device. Nothing overflows sideways, ever.
   - Animate transform and opacity. Read the layout once and cache it, never on every scrolled frame.
   - Anything off screen must stop: loops, videos, 3D scenes.
   - Fingers are not mice. Every hover effect needs a touch version or must be off on touch.
   - Respect "reduced motion": show the finished state, without the ride.
   - Keyboard and screen readers must be able to use everything.
   ```
2. **Sections endormies** : un seul IntersectionObserver (marge 10 %) pose `asleep` sur chaque section hors écran ; règle CSS : toute boucle décorative (halos, brillances, flèches clignotantes) en pause dans `asleep`. "A running animation costs style work on every frame even when nobody can see it."
   ```css
   [data-asleep] *, [data-asleep] *::before, [data-asleep] *::after { animation-play-state: paused !important; }
   ```
   Chez nous : indispensable sur la vitrine (taches animées de l'aurore de verre, halos de boutons). Idéal pour Android moyen.
3. **watchCue : règle unique d'entrée des animations.** Une fois, quand l'élément entre dans la vue ; dans un parent qui s'allume/s'éteint, rejouer à chaque allumage ; rien ne joue derrière le préchargeur ; sans JS le texte est simplement là.
   ```
   check(): IF NOT due OR NOT seen OR preloader showing: return ; due=false ; IF host none: unobserve ; play()
   Text is only hidden by script. Without script it is simply there.
   ```
   Chez nous : unifier `useReveal.ts` + reveals de la vitrine sous cette règle ; garantit "contenu lisible si l'animation ne se lance pas".
4. **Préchargeur qui n'attend jamais** : film joué une fois ; fin -> fondu 0,6 s ; pas en lecture à 1,4 s -> sauter ; quoi qu'il arrive disparu à 3,2 s. Pendant ce temps, mettre en page les sections suivantes une par une en idle puis `ScrollTrigger.refresh()`. Scroll verrouillé, aucune entrée jouée avant la sortie.
5. **Titre à lettres qui s'élargissent sous le curseur sans bouger le mot** (somme conservée : "what one letter gains, its neighbours give up") — à LIRE comme référence mais NE PAS adopter pour l'arabe (lettres liées) ; desktop Latin seulement ; tactile : mots entiers qui montent.
   Entrée de titre : lettres de 26 ms d'écart, 0,95 s, inclinées -26 deg qui se redressent, masque en bas uniquement. Paragraphe : mots 24 ms d'écart, orange puis refroidis. Label roulant : lettres 12 ms d'écart. Odomètre : chaque chiffre = tambour 0-9.
   Chez nous : en arabe on découpe par MOT, jamais par lettre (sinon ruptures de liaison) ; en FR par lettre OK sur desktop.
6. **Bouton unique pour tout le site** : pilule + disque rond ; entrée = le disque roule et la pilule s'ouvre ; hover = disque inonde la pilule depuis l'endroit d'entrée, flèche sort/entre ; aimant = 22 % de la distance, max 9 px ; clic = ondulation depuis le point + un anneau de choc ; sur tactile : pas d'aimant, état "pressé" net. Chez nous : en RTL le disque est à l'autre bout (`ms-`/`me-`), flèche inversée.
7. **Header** : `compact = y > 24 ; hidden = going down AND y > 320 AND no menu open AND no menu click in the last 1.7 s ; progress = y/pageLength ; current = last section whose top < 45% screen` ; pastille foncée qui glisse sur le lien courant, pastille claire qui suit le curseur ; panneau "Bikes" ferme 160 ms après sortie ; mesurer les positions seulement au resize ; sur tactile/étroit fond SOLIDE (flou sur une vidéo en mouvement = trop cher). Chez nous : même règle des 45 % pour le lien actif ; backdrop-filter interdit sur Android moyen.
8. **Lecteur de film "coarse-to-fine"** (hero film 300 images) : charger 1/16, puis 1/8, 1/4, 1/2, puis tout ; 4 téléchargements simultanés ; ne décoder que ~20 images autour de la position, hors thread principal, 3 à la fois, plus en avant qu'en arrière ; toujours dessiner l'image prête la plus proche ; sur tactile glisser vers la position `position += (goal-position)*ease(13)` ; relâcher les images à plus d'un écran ; phones : 150 images plus petites ; 1re image dans le HTML. Sur ligne lente s'arrêter à 1/4.
   Chez nous : seulement si on met un film scrollé dans le héro ; sinon les `demo-videos` existantes. Coût réseau élevé : réserver aux Wi-Fi/`saveData` false.
9. **Pan d'un film sur écran étroit** : au lieu de recadrer, dessiner jusqu'à 2,6 largeurs d'écran et panoramiquer (ensemble -> arrière -> pièces -> avant -> ensemble) ; si la hauteur manque, étirer la 1re/dernière ligne de pixels vers les bords en assombrissant. Idée réutilisable pour des photos de modèle larges sur 375 px.
10. **Photo plate avec profondeur** (carte de normales + profondeur) : déplacer chaque sommet le long du rayon vers la caméra de repos (`point += ray*(depth-0.45)*relief`) : "from the resting camera nothing moves ; from anywhere else near parts shift against far parts". Éclairage dans le shader (clé, rim, bande lumineuse), miroir au sol avec ondulation. **C'est la technique parfaite pour nos "modèles photo réalistes"** (écrin, parchemin, fanous, jardin de verre) : plan subdivisé + carte de profondeur générée = vrai parallaxe 3D au gyroscope/curseur sans modèle 3D. Génération de la carte : à faire hors-ligne.
11. **Arrivée des motos "au temps, pas au scroll"** (personne ne peut figer une moto à mi-course) : `SPEED 13 u/s ; BRAKING 1.1 s ; GAP 0.2 s`
    ```
    distanceLeft(t): braking: SPEED*t^2/(2*BRAKING) ; before: SPEED*(t - BRAKING/2)
    stopTime >= previous + GAP ; pitch = nose down while braking, then -0.024*exp(-5*since)*cos(10*since)
    TRIGGER at 0.3 screen before pin ; RESET when section left below screen
    ```
    Chez nous : entrée des invités/cartes dans la mise en page "pile de cartes" ; le ressort amorti `exp(-5t)cos(10t)` = rebond "frein + assise" gratuit.
12. **Trois ambiances d'éclairage = listes complètes de valeurs interpolées** : `current = current + (chosen - current)*ease(5)` valeur par valeur (clé, remplissage, rebond, rim, phare, mur trois couleurs + un spot, rails, flaque, humidité, ombre, numéral). Chez nous : thèmes d'invitation jour/coucher/nuit = une liste de valeurs, une seule interpolation.
13. **Repeinte dans le shader** par teinte/saturation (`isOrange = red largest AND hue in range AND high saturation AND not near black ; shade = brightest^1.25 ; painted = new*shade + photo whites`) + masque (panneaux/ombres/garniture) pour les photos blanches ou bleues ; coût zéro quand la photo garde sa couleur ; vérifier les 20 combinaisons sur une planche. Chez nous : couleur de thème appliquée à une photo de modèle (vert/or/rose) sans régénérer les images ; planche de contrôle de toutes les combinaisons modèle x palette.
14. **Ouvrir un modèle depuis n'importe où = 5 lattes oranges qui balaient l'écran, saut derrière, balayage de sortie**, puis rendre le focus au déclencheur. Transition de navigation à bas coût (5 divs, transform seulement).
15. **Couloir de galerie 860vh : marche calculée UNE fois, lissée par gaussienne, lue par la distance parcourue** : "the view depends on the distance walked and on nothing else, so it cannot shake". Distance suit le scroll via ressort critique (rigidité 7,5, vitesse max 15 m/s) -> les crans de molette fondent en une allure régulière.
    ```
    ONCE for every 10 cm: weight = bell(thing ~3 m ahead)*importance ; look = path dir pulled to weighted middle ; side = step away from wall
    BLUR the 3 lists (turn,nod,side) with wide Gaussian keeping both ends ; fade weights near end -> end square to last wall
    walked = criticallyDampedSpring(walked -> target), stiffness 7.5, max 15 m/s
    ```
    Chez nous : parcours caméra de l'enveloppe 3D / des portes 3D / de Prestige : pré-calculer + lisser plutôt que scripter à la main.
16. **Bandeau d'offres incliné sur la couture** : `speed += (dir*(70+min(|v|*26,1500)) - speed)*0.08 ; x = wrap(x - speed*dt, widthOfOneSet) ; lean = -v*0.4 max 16deg` ; deux jeux consécutifs = pas de couture ; ne prend aucune place. Chez nous : bandeau "Livraison WhatsApp / Paiement / Délais" entre sections vitrine (en RTL, direction du défilement inversée).
17. **Portes inclinées (accordéon)** : chaque porte skew -6deg, contenu +6deg ; fermée = 11,5 % ; ouverte = le reste ; nom : chaque lettre va d'étroit à la largeur qui remplit exactement la porte ; ouverture au survol après 90 ms (balayer n'ouvre pas tout) ; au tap sur tactile ; debout : empilées. Chez nous : page "Modèles" : catégories (mariage, fiançailles, naissance...) en bandes qui s'ouvrent. Version simple : `flex: 6 / 1` en transition (comme vinara/restaurant).
18. **Roue de reels (anneau)** : `x = sign(o)*1.12*|o|^1.055 ; depth = -0.4*|o|^1.4 ; turn = sign(o)*min(|o|*9, 45)deg` ; dérive 0,13 carte/s, pause sous curseur/clavier/2,5 s après un geste ; relâcher = carte entière la plus proche d'après l'élan ; "le clic qui termine un drag est avalé" ; seules la carte du milieu et ses 2 voisines jouent (téléphone : seule celle du milieu), sans son, depuis petits fichiers.
    Chez nous : avis/démos vidéo sur la vitrine (vraies démos uniquement, jamais de faux avis).
19. **Viewer plein écran (stories)** : la vidéo grandit depuis la carte cliquée ; barres de progression ; tap tiers gauche/droite, milieu pause, maintien 220 ms = pause, glisser bas >110 px ferme (la carte suit le doigt) ; un seul élément `<video>` pour tous (une permission son accordée une fois le reste) ; `<dialog>` natif, scroll bloqué, focus rendu.
    ```
    PRESS: after 220ms without moving: holding -> pause ; MOVE >10px: not a hold ; mostly down: pulling
    RELEASE: pulling >110px -> close else spring back ; sideways >45px -> next/prev ; tap thirds
    SOUND: try with sound ; IF refused mute + show it on the button + play again
    ```
20. **Compteurs adaptatifs de netteté** (la meilleure version) :
    ```
    ratio = min(dpr, 1.75) (touch 1.5) ; floor = 0.85 (touch 1.1)
    EVERY FRAME with duration d (ignore gaps > 200ms): IF d > 24ms late+=1 ELSE late=max(0,late-1)
    IF late > 45 AND ratio > floor: remember usual frame time ; ratio *= 0.8 ; watch next 40 frames
      IF not at least 12% faster: put old ratio back and never try again
    ```
21. **Script de matrice d'écrans** (prompt 25) : 320x568, 360x640, 375x667, 390x844, 430x932, 768x1024, 820x1180, 1024x768, 1280x720, 1366x768, 1440x900, 1920x1080 + paysages 667x375, 844x390, 932x430 ; "Write a script that opens each size, measures every section and reports any that is taller than the screen or wider than the page. Fix until the list is empty." **Choisir la mise en page par FORME (portrait/large/bas) et pas seulement par largeur ; tailles qui viennent de largeur ET hauteur.**
22. **Final check prompt** : liste pass/fail pour chaque lien, chaque survol, clavier seul, reduced-motion, téléphone tourné en pleine page ; "Report every step with pass or fail, plus any console error. Fix what fails and run the whole list again, not just the part you fixed." À réutiliser mot pour mot pour nos Playwright e2e.
23. **Footer : la moto entre en 2 s et DÉCOUVRE le titre exactement où passe la roue arrière** ; sur tactile la même animation est une seule animation navigateur (WAAPI/CSS) sans script par frame. Chez nous : fin d'invitation "à bientôt" : un élément traverse et révèle le texte (clip-path animé en CSS pur).

---

## 5. shoe-showcase (Roost, 13 chaussures)

1. **Écrans qui "tiennent" : l'écran reste en place et le scroll supplémentaire devient sa progression** ; pour la section "histoires", un petit coup de scroll = photo suivante et la page glisse à l'emplacement de la photo ("so the next push always gives the next photo") ; si scroll violent : retenir la page à la fin jusqu'à la fin du mouvement ; un clic de menu passe tout droit. Chez nous : sections sticky à étapes (commande en 4 étapes, mise en page livre/dossiers) avec snap par scroll-end.
2. **Constructions de pièces en file d'attente, la plus proche d'abord, seulement quand la page est immobile** :
   ```
   before the visitor: only first room + one shoe ; rest = to-do list
   WHILE list not empty: take room nearest the visitor ; wait until page stands still unless almost in view
     build in small steps, one per frame ; draw once in a tiny corner that same frame paints over
   afterwards one at a time: other shoes, films, photos, physics engine
   ```
3. **Ombre une frame, reflet la suivante ; deux salles voisines prennent des tours opposés** (économie ~50 %). Chez nous : Prestige 3D : alterner mises à jour d'ombre et de reflet.
4. **Netteté choisie une fois par mesure du moment le plus chargé, avec un plancher par type d'écran** ; "phones start with the small texture and swap in the sharp one when the page stands still".
5. **Une chaussure qui voyage de l'écran 1 à 2 à 3, chemin droit dans la FENÊTRE (pas dans la salle) car la caméra bouge** ; rotation unique lente ; `f` seul décide donc elle remonte aussi en sens inverse ; dessinée en dernier au-dessus des deux salles avec une copie "ombre seulement" à l'arrivée. Chez nous : un objet 3D qui accompagne le visiteur du héro vers la section modèles (même scène, objet DOM-aligned).
6. **Nav = fil pincé** : chaque point tiré vers ses deux voisins + traînée ; le poids de l'oiseau/sac règle la courbure ; l'atterrissage pince le fil, le curseur pousse les points ; boucle arrêtée dès que tout est presque immobile ("an idle menu costs nothing"). Idée : coût nul au repos.
7. **Soleil + sol mouillé bon marché** : le reflet = regarder le soleil "comme en miroir" et l'étirer en traînées, assombri là où l'objet fait obstacle ("cheaper than a real mirror"). Chez nous : reflets du Fanous/écrin sans vrai miroir.
8. **Boîte qui se plie seule** : chaque paroi pend à sa propre charnière donc plier = une rotation ; une timeline : parois -> papier -> chaussure -> couvercle -> posée -> vole vers le sac ; "if visitor taps again or moves on, run the same timeline faster, never cut it off". Chez nous : la carte-invitation qui se plie/dépose avant l'étape "Commander".
9. **Marche en pas entiers** (le scroll dit la distance, arrondie à des pas entiers, la paire marche à son rythme) : un état animé ne reste jamais à mi-geste. À généraliser : "snap sur états entiers".
10. **Photo avec un verso** : au "Lire le verso", poser le vrai texte HTML sur le papier mesuré à l'écran (texte net, sélectionnable, lisible à voix haute). Chez nous : texte des invitations sur support 3D = vrai HTML superposé après la fin du mouvement (a11y + RTL net).
11. **Cadres avec profondeur** : trou à la forme du cadre, film suspendu un peu derrière => parallaxe de fenêtre ; démarrer les 5 films l'un après l'autre à quelques instants d'écart ("starting five at once makes the page stutter").
12. **Physique en différé** : charger le moteur 2 écrans avant la fin, une forme convexe simple par objet, sommeil quand rien ne bouge. Chez nous : confettis/pétales finaux (déjà `confetti.ts`) : mettre en veille.
13. **Phones prompt** : "The canvas keeps its size when the address bar slides away, and bottom buttons sit above that bar. Swipe sideways to change shoes and up to scroll. A sideways swipe must never scroll the page. Phones on their side get a wide layout with smaller words. Keep the notch clear."

---

## 6. lays-crunch-experience

1. **Carrousel en arc avec distance circulaire la plus courte** : `offset = wrap(i - active) ; target = arcLayout(offset) ; pose = lerp(pose, target, damping)` ; le thème de la page (variables CSS) change avec la saveur : `flavor.color / deep / glow / ink`. Chez nous : un thème actif -> 4 variables CSS posées sur la racine par un abonnement de store, pas par un re-render (kilnhouse).
2. **Fond d'anneaux : mélange de l'ancien et du nouveau, "outward from the center behind a feathered front"** : transition de couleur en cercle qui grandit avec bord adouci (mask radial) — remplaçable par un `clip-path: circle()` animé sur une couche d'opacité. Très bas coût.
3. **Pipeline hors-ligne de textures de paquets** (`tools/prep_packs.py`) : détourage auto du fond blanc, redresser le contour "pillow", poser les soudures, export 1024x1536 JPG bord à bord. Chez nous : même méthode pour préparer les textures des modèles photo.
4. **Perf en une phrase de prompt** : "optimize models (meshopt, WebP), shrink the HDR, and show real progress in the loader." ; "Phones and tablets should keep the laptop composition. Use a stable viewport and make sure it works on Safari and Windows." (cohérent avec notre décision "téléphone = mêmes animations").
5. **Box builder** : 3 saveurs -> chacune atterrit dans un emplacement du plateau ; compteur + points ; plateau plein = CTA actif. Chez nous : sélecteur de pack d'options (musique/vidéo/langue) en 3 emplacements.

---

## 7. lipstick-3d-site-notes (Roselle)

1. **Préchargeur "vidéo à fond vert détourée en shader"** : un MP4 tourné sur vert, le vert est supprimé EN DIRECT par un shader WebGL ("so a plain MP4 works everywhere"), joué dès la fin du chargement sans pause, repli WebP animé puis shader codé. Chez nous : alternative aux vidéos alpha (WebM/HEVC alpha non supportés partout) pour les overlays (flamme, étincelles) sur Android ; coût : un petit shader.
2. **Petite scène WebGL séparée qui ne rend que visible** (héro vente) ; caméra et objet suivent des poses à chaque chapitre : "cap lifts off, bullet twists up, ingredient cutouts orbit" ; étiquettes avec lignes de repère qui suivent les parties 3D ; boutons de chapitre avec anneaux de progression.
3. **Ruban qui se dessine du haut vers le bas au scroll** (`stroke-dashoffset` ou masque) + tornade de pétales ; "Give this section its own scroll room so the ribbon finishes before the next section arrives, then fade out". Chez nous : le trait/ruban doré entre sections de l'invitation.
4. **Anneau de cartes vu de l'intérieur qui dérive et se met en pause au pointeur, drag + flick** ; texte en boucle (gras + italique) le long de la courbe sous les cartes ; deux CTA côte à côte sur une ligne.
5. **Bandes de film (coverflow 9:16)** : dérive, courbe vers le noir aux bords, pause au survol, drag/fling/scroll latéral ; carte = n° de reel, timer, play, tag, titre, barre de progression ; viewer "stories" : fond flou, barre de progression, avatar, bascule son, voisins qui dépassent, tap bords pour passer, maintenir pour pause, glisser bas pour fermer.
6. **Essayage SVG unique** : peau, pores, ombrage, plis, brillance dessinés en UN SVG ; choix de teinte -> tweening des couleurs (changer fond/teinte sans image). Chez nous : prévisualiser l'invitation en changeant la palette en direct (SVG miniature), pour la page de commande.
7. **Mise à l'échelle par container-query** : "Build everything in container-query units so the whole set scales as one picture." -> `cqw`/`cqh` pour que une composition entière (nature morte, aperçu d'invitation) ne se ré-agence jamais. Utile pour nos aperçus de thème (public/themes/<slug>/preview.svg) dans cartes de tailles variables.
8. **Mode "Low Power" explicite** + "Sharper 3D on phones" : prévoir un interrupteur qualité manuel (utile quand `AdaptiveQuality` se trompe ; iOS Low Power plafonne à 30 fps).
9. **Titres qui montent mot par mot depuis un masque de ligne, scrubé par ScrollTrigger**, pastille de nav flottante qui met en évidence la section courante, pourcentage de scroll en bas. Détail : lecteur "scroll-percent" = petit repère de progression pour la vitrine.

---

## 8. matchday-arena-showcase (choix de siège dans un stade)

1. **Rendu à la demande (le plus grand gain batterie)**
   ```
   EVERY ANIMATION FRAME
     dirty <- camera moved OR seats repainted OR screens changed OR flight in progress OR resized
              OR more than 1 second since the last draw   // safety net
     IF NOT dirty -> skip (GPU idle)
     IF shadows stale -> re-render shadow map once
   ```
   Chez nous : Prestige/ouverture 3D : `frameloop="demand"` + `invalidate()` sur geste, au minimum une fois par seconde ; au repos GPU à 0 %.
2. **Ombres en cache** : re-rendre l'ombre seulement quand la zone couverte bouge ; pour un vol de caméra, UNE ombre qui couvre tout le trajet.
3. **Cadence mesurée, pas supposée.**
   ```
   cadence <- measured natural frame interval (16ms, or 33ms when capped by iOS Low Power Mode)
   budget  <- max(21ms, cadence*1.35)
   IF two consecutive windows slower than budget: step down one at a time (AO off -> sharpness slightly lower (never below preset minimum) -> smaller shadow map)
   ```
   "Only treat weak Android phones (3 GB RAM or less, or 4 cores or fewer) as low-end. iPhones hide their RAM, so never mark them low-end." -> règle de détection directement réutilisable (`navigator.deviceMemory`, `hardwareConcurrency`). Prévoir `?mobile`/`?desktop`/`?hq` forcés pour tests.
4. **Pas de blocages en plein vol** : compiler tous les shaders et téléverser toutes les textures pendant le chargement, y compris les objets cachés au départ ; image "Ta vue" rendue dans une petite cible et relue en asynchrone.
5. **Écrans vidéo "live" limités (6 desktop / 3 téléphone)** classés par distance et visibilité toutes les 1,5 s, seulement quand la caméra est immobile ET non touchée, avec hystérésis ; nouveaux lecteurs échelonnés ~1 s ; placeholder tant que la vidéo ne joue pas vraiment. Chez nous : galerie de démos vidéo : un seul lecteur actif, celui au centre.
6. **Robustesse "écran noir"** : redessiner dans la même frame après resize, retour d'onglet, focus, et après restauration de contexte WebGL (`webglcontextlost` -> `preventDefault` ; `restored` -> reconstruire l'éclairage d'environnement, marquer les ombres périmées). **À ajouter chez nous** (Android qui tue le contexte en arrière-plan).
7. **Machine à états explicite** `mode ∈ {AERIAL, STAND, BLOCK, SEAT, VIEW, SKYBOX}` + bouton retour, fil d'Ariane, Esc : chaque vol de caméra `flyTo(pose, duration)` avec `t = easeInOut(elapsed/duration)`. Chez nous : navigation de l'ouverture -> invitation -> vue ; Esc/retour partout.
8. **Étalonnage couleur dans le shader de tone mapping, pas en filtre CSS** : "a neutral PBR tone curve, a contrast S-curve and about 1.3 saturation" -> évite le rendu gris délavé ; vert saturé, rouges riches. Chez nous : même courbe pour les modèles photo (couleurs vives sur écrans OLED Android).
9. **Préchargeur minimal** : une balle qui rebondit (gravité, squash/stretch, lueur au sol), uniquement transform/opacity, fondu vers le vol d'entrée. Bouton "Rafraîchir" qui réaffiche le préchargeur tout de suite (pas de flash blanc).
10. **Budget de poids annoncé** : "first load to about 11 MB on a laptop and 7 MB on a weak phone" ; textures en WebP, ciel plus petit pour téléphones faibles.

---

## 9. noolam-saree-showcase (prompts de sections e-commerce)

(Seulement PROMPTS.md, 9 prompts. Pas de pseudocode. Valeur = formulations de sections.)
1. **Arches de gopuram avec photos** + survol : l'arche se soulève et brille -> cadres en arche pour "Six humeurs" ; chez nous : cadres en arche (mihrab) pour les catégories de modèles.
2. **Carrousel centre net / côtés flous et fondus**, panneau "Dans ce look" avec miniatures, prix, coeur, plus ; bundle -10 % + "Ajouter le look complet" -> pack "invitation + vidéo + musique".
3. **Cartes en éventail colorées avec titre condensé géant DERRIÈRE le modèle**, cartes inclinées vers le curseur, appui à la pression, "Tilt a card, press it, poke the silk." -> catalogue de modèles : titre géant derrière la photo.
4. **"The Rack" : tringle chromée + cintres**, filtres avec compteurs, survol amène la pièce devant, filtrer = glisser les cintres hors/dans la tringle ; "Rack Detail" : pièce soulevée au centre, reste flou derrière, bascule Face/Dos, tailles, flèches, "Close ×".
5. **Film central 16:9 dans cadre fin doré avec crochets de coin**, "Sound off" pill, colonnes de photos défilant en sens opposés, fondu en haut/bas vers le blanc.
6. **Reels sur arc 3D** (centre plus grand, play + barre de progression dorée), plein écran avec son au tap.
7. **Prompt de conception formulé avec précision** (palette, légende, hint "Scroll or drag") : bonne grille pour rédiger nos prompts de sections : *composition + contenu exact + interactions + état au repos + hint*.

---

## 10. perfume-ecorce-showcase

1. **Un seul objet 3D dans un canvas fixe qui ne se démonte jamais ; il suit des "placeholders" DOM chaque frame.**
   ```
   for each registered (element, bottle, poseFn): IF on screen:
     rect = element.measure() ; bottle.position = screen_to_world(rect.center) ; scale = rect.height*k ; rotation = poseFn(progress)
   ```
   (+ éléments hors écran : flag IntersectionObserver, pas de mesure). Chez nous : le même principe pour que l'objet 3D du héro "atterrisse" dans les cartes du catalogue (cf. kilnhouse §16).
2. **Hand-off sans saut** : la pose du carrousel et la pose de départ de la page produit sont LA MÊME fonction ; au clic : tween de la pose actuelle vers la pose cible, les autres "tombent", `route.push` tôt pour que la page suivante soit prête quand le tween finit. Chez nous : carte catalogue -> page /commander avec le même modèle.
3. **Arc diagonal** `x = d*spacing ; y = d*rise + small_bow(d) ; scale = falloff(|d|) ; opacity = fade_outside(range)`, `d = i - u`. Carrousel glissant avec élan : `offset += velocity ; velocity *= friction until ~0` ; clic bloqué si bougé > seuil ; survol = pause auto-rotation.
4. **Règle d'empilement écrite dans le prompt** : "photos < DOM text < WebGL canvas ; side lanes hold photos so they don't overlap the bottle's path". À mettre dans chaque prompt avec un objet 3D qui traverse du texte.
5. **Brume (particules GPU)** : émission en rafale à la buse au clic maintenu, advection par bruit "curl", croissance et fondu ; quand l'anneau "remplir" atteint 100 %, la brume ouvre un voile crème qui révèle le site. Chez nous : intro "souffler la bougie / maintenir pour ouvrir" : maintenir pour remplir -> pétales/brume -> invitation. Coût raisonnable en `Points`.
6. **Matériaux** : "Warm the label stock so it doesn't bleach" (le mapping filmique blanchit le blanc pur -> blanc légèrement chaud) ; "Refraction backdrops exist only inside the glass pass so glass bends cream instead of white" ; tiers d'appareils : phones = textures 1K, ratio plus bas, réfraction demi-résolution ; compilation des variantes (écran ET passe de réfraction) en parallèle derrière le préchargeur.
7. **Conseils de prompt** (à retenir) : "Say 'replicate exactly' and give frames — otherwise the AI invents its own flow. Describe feel and give concrete rejections ('no ribbons on this arc'). State layering rules explicitly. Ask it to measure frame timing, not just look at screenshots."
8. **Vitesse de scroll -> inclinaison de marquee ; titre géant qui éclate en 3D ; mots qui se retournent** : tout piloté par une progression `s ∈ [0,1]`.

---

## 11. restaurant-premium

1. **Pas de 3D : table tournante en CSS pur** : `table.rotation = -current*45deg ; each dish.rotation = +table.rotation` (les plats restent droits) ; flèches + drag + snap au plus proche ; image petite d'abord, grande échangée seulement après `decode()` (évite le flou/clignotement). Chez nous : carrousel de modèles très léger pour Android moyen.
2. **Pré-commande** : `order = {dishId: qty}` ; "+" fait tomber le plat sur la table (chute + rebond), badge x2 ; ticket collant avec total live ; "Commander avec ma réservation" fait défiler vers le formulaire et transporte le résumé. Chez nous : page commande : récapitulatif collant (ticket) qui se remplit en direct.
3. **Livre de menu scrubé** (couverture, pages qui tournent)
   ```
   section height = viewport*(1 + pages*0.8) ; measure once ; re-measure on resize
   every frame (only while near): p = p + (target - p)*0.09 ; IF p unchanged skip
   for each leaf i: t = ease(clamp((p - i - 0.1)/0.8, 0, 1))
     IF t is exactly 0 or 1: lay it flat with NO depth (pixel-sharp text) ; draw only top page of each pile
     ELSE lift = sin(pi*t) ; rotateY(-180*t), raise, small bend, darken while lifted
   ```
   Leçon : "pages lying flat still had a tiny 3D depth, which scales the text under perspective. Fix: flat pages go to exactly zero depth" -> texte net. Directement applicable à notre mise en page "livre".
4. **Bug tap vs scroll** (bandes qui reviennent en arrière sur mobile) : `on tap: open it and remember scrollY ; ignore scroll-opening until the user has scrolled ~1/3 screen further`. À appliquer à tout "ouverture pilotée par scroll" + tap.
5. **Reel horizontal** : section haute, cartes translatées `x = x + (-p*maxX - x)*0.1`, inclinaison des cartes proportionnelle à `(target - x)` ; ne mettre à jour la barre/compteur que si `p` a changé ; ne rien faire si hors écran et stabilisé.
6. **Ruban gélatine** : chaîne de points sinus lent ; la souris tire/pousse les points ; texte le long du chemin (`textPath`) ; ne tourne que visible. (même ressort que vinara §8).
7. **Vidéos paresseuses** : `data-src`, charger à 600 px de l'écran, version téléphone si petit écran ou `saveData`, jouer à >= 15 % visible, pause sinon.
8. **Boucle infinie CSS sans JS** : liste rendue deux fois côte à côte, `translateX(-50%)` en `animation` -> pas de couture ; carte = photo + pastille de jour + barre blanche + flèche ; survol/tap = redresse, soulève, ouvre un panneau de détails, met en pause.
9. **Carte de réservation d'un écran** : jours (aujourd'hui + N, jours fermés grisés d'après les horaires), créneaux, zones avec photos, stepper invités, nom, téléphone, TICKET live qui se remplit ; submit -> valider -> tampon "Requested". Sur mobile : la photo tournante devient une courte couverture avec le titre dessus.
10. **Prompts de CORRECTION utiles (format "corrige ça")**, directement réutilisables :
    ```
    The dish photos look soft on a big screen. Load a small version first and swap in the big one after it's decoded.
    On mobile, when I tap a strip it should open that one, but it jumps back to another one.
    On laptop and mobile the menu text must be sharp and clear.
    On mobile there's empty space under the book. Remove it and bring the next section up.
    On mobile it's too congested. Make it next level with an image.
    ```
    Modèle : *symptôme observable + où (mobile/laptop) + résultat attendu*, puis noter la CAUSE dans le prompt suivant.
11. **Génération d'images de plats en une seule conversation** pour garder lumière/assiettes cohérentes ; règles gabarit : "Camera exactly straight down (90° top-down). Soft warm daylight from top-left. Same tableware in every image. Images 2-10: transparent background... If you cannot make a transparent background, use a perfectly flat solid pure black background." -> à reprendre pour fabriquer les PNG de nos modèles photo (même prompt de style partagé = cohérence).

---

## 12. vinara-website-build-story (site entreprise, 19 prompts)

1. **Couche de mouvement montée UNE fois dans le layout racine** (TextReveal + SectionFx + ButtonFx) : anime tout le site sans éditer les composants ; opt-out par attribut `data-no-reveal` / `data-no-sx` ; sauté si reduced-motion.
   ```
   TextReveal: on route change + DOM mutation: for el in main h1,h2,h3,p not [data-no-reveal]:
     heading -> split into words in line masks, ScrollTrigger(top 85%) -> words from yPercent 110, stagger
     else -> from opacity 0, y 24
   SectionFx: curtain clipPath inset(4% round 32px) -> inset(0) scrubbed ; cards rows >=3 siblings batch from y 70, rotateX -14, opacity 0 ; media img from scale 1.15 + clip wipe, then parallax
   ```
   Chez nous : le gain le plus rentable en lignes de code pour la vitrine : un composant `MotionLayer` en délégation. Attention RTL (séparer par mots), CLS 0 (réserver la place : transform/opacity seulement), "rangées de >= 3 cartes" -> `batch`.
2. **Boutons par délégation d'événements** (pointerover/move/leave/click sur `document`) : remplissage depuis le point d'entrée, aimant léger, 8 étincelles au clic avec gravité. Zéro handler par bouton.
3. **Préchargeur "planche d'ingénieur"** : coins repères, étiquettes, grand pourcentage, dessin trait par trait (`stroke-dashoffset 1 -> 0` en cascade), logo qui "respire" comme une méduse (scaleY 1 -> 1.06 -> .95, scaleX opposé) ; durée entre 3 s et 7 s max ; le logo vole ensuite sur une courbe vers le logo de la navbar (x en `power3.inOut`, y en `power4.inOut` : DEUX eases différentes = une courbe) ; bloquer le scroll (`lenis.stop()`, wheel/touchmove) ; jamais sur /admin.
   Chez nous : pour nous, plafonner à 1,4-3,2 s (ktm) plutôt que 3 à 7 s ; mais l'astuce "x et y avec deux eases = arc sans Bézier" est gratuite.
4. **Barre de nav flottante** : pastille active partagée (`layoutId` de Motion), projecteur qui suit le curseur via variables `--x/--y` + `radial-gradient`, ligne de progression bleu-ambre `scaleX = scrollY/(docHeight - viewport)`, compacte après 40 px, cachée en descendant après 200 px ; bouton de menu mobile toujours visible au-dessus de l'overlay.
5. **Vidéo scrubée par images** : 361 images WebP (1920/2560), ordre coarse-to-fine 32,16,8,4,2,1, au plus 6 requêtes en vol ; si le scroll saute sur une image non chargée, passer les 12 images autour en tête de file ; dessiner l'image décodée la plus proche en cherchant dans les deux sens ; hauteur de section `100lvh` (plus grand viewport) pour qu'aucun vide n'apparaisse quand la barre d'URL se cache ; `ScrollTrigger.config({ignoreMobileResize:true})` ; pins mobiles `pinType: "fixed"`. Titres + intro qui s'effacent dès le premier scroll ; 4 légendes alternant bas-droite / haut-gauche ; maintien de la dernière image pendant que la section suivante glisse par-dessus.
6. **Ticker fixe en bas qui suit une onde sinus** : `<textPath startOffset={offset}>` répété deux fois, `offset -= SPEED*dt*pace ; if offset < -oneCopyWidth: offset += oneCopyWidth` ; la phase de l'onde dérive aussi ; `pace` tend vers 0 au survol ; pause hors écran. Chez nous : ruban "WhatsApp • paiement à la livraison..." en bas (les textes passent par messages/fr.json et ar.json, `dir` inversé).
7. **Arc de cartes en cylindre intérieur** : `transform = perspective(CAMERA) rotateY(angle) translateZ(-RADIUS)` avec `angle = (i - position)*stepAngle` ; auto-défilement, drag (>6 px = drag, pas clic), élan puis retour à l'auto ; téléphone : anneau plus serré, ~3 cartes visibles. Variables `--u = clamp(px, 1vw, px)` pour que tout s'échelonne avec le viewport.
8. **Ruban/cadre "gélatine"** : chaîne de points avec ressort `force = PULL*(target-p.y) + TENSION*(neighbourAvg-p.y) - DAMPING*vel` + répulsion du pointeur dans `POKE_REACH` ; tracé lisse (courbes quadratiques par milieux) ; cadre = tracé comme `clip-path` d'une image ; sur téléphone comprimer la chaîne dans la partie visible.
9. **Modèle 3D "live" en différé** : `requestIdleCallback(() => import("./Scene"))` + `IntersectionObserver(rootMargin 400px)` pour monter le Canvas ; zoom molette seulement après un clic (le scroll de la page reste libre), pincer pour zoomer ; GLB meshopt ; un InstancedMesh par mesh quel que soit le nombre de copies.
10. **Galerie** : forme stable `hash(i) % 3 == 0 ? "4:5" : "16:9"` (identique serveur/client = pas d'écart d'hydratation) ; lightbox qui suit le même ordre ; filtres collants.
11. **Services en chapitres horizontaux scrollés** (desktop haut seulement) : `track.x = -progress*(COUNT-1)*100vw`, barre de rail, `scrollEnd -> snap au chapitre le plus proche dans le sens du déplacement`, `#slug` dans l'URL = scroll vers ce chapitre ; mobile : empilé. Panneaux de héros `flex: 6 / flex: 1` en transition CSS.
12. **Règles mobile** :
    ```css
    .cards{display:grid} @media (max-width:767px){ .cards{display:flex;overflow-x:auto;scroll-snap-type:x mandatory} .cards>*{flex:0 0 80%;scroll-snap-align:start} }
    ```
    "Every row of cards becomes a horizontal swipe row on mobile only. Hero text must never overlap; use shorter text on mobile. Curved arcs and ribbons keep the same curved look. No flicker in pinned sections (native scroll, fixed pins). The mobile menu's close button is always visible."
13. **API d'enquête** (POST /api/enquiry) : type parmi liste blanche, valeurs trim + plafond 4000 caractères, nom + email valides, destinataire par variable d'environnement selon le type, `reply_to` = email de la personne, HTML = tableau avec échappement. **Admin** : scrypt, cookie signé httpOnly 8 h `{expiry}.{sessionVersion}.{hmac}`, verrou IP 15 min après 3 échecs, reset par lien à usage unique 30 min (3 par heure), "changer le mot de passe" incrémente `sessionVersion` (déconnecte les autres), règles mot de passe >= 10 caractères lettres+chiffres sans le nom d'utilisateur. Chez nous : Better Auth + Turnstile + 2FA existent déjà ; reprendre uniquement le verrou IP/`sessionVersion` s'ils manquent (KV/D1, attention aux 100 000 écritures/jour : compter les échecs en KV avec TTL).
14. **Prompt de passe finale vitesse** : "defer until idle or near viewport ; cap concurrent requests ; pick asset size from the device (DPR, width, pointer type)".

---

## 13. 3d-table-booking/docs (restaurant 3D marchable)

1. **Poster d'abord** : rendre une image de la vue d'entrée (capture de la scène 3D) et l'afficher tout de suite (< 1 s) ; retenir le travail lourd de la scène jusqu'à ce que le poster soit à l'écran (max 6 s) ; compiler les shaders avec la cible de post-traitement avant la 1re frame ; décoder les textures hors thread (`ImageBitmapLoader`) ; cible : 1re frame < 4 s à 50 Mbps. Chez nous : image de repli pré-calculée déjà prévue (CLAUDE.md) -> l'utiliser comme "poster" LCP avant le 3D.
2. **Pipeline d'assets** : `gltf-transform optimize --compress meshopt --texture-compress webp` ; originaux `*.orig.glb` hors git ; CREDITS.md avec auteur + licence ; "Report the triangle count and file size before and after for each model." ; instancier les répétitions et fusionner les statiques ; ~9 -> ~5 M triangles.
3. **Prompt "Setup" avec règles pour chaque étape** : "Keep all code modular: one file per scene area. Make every change visible: after each step, show what the user should see and how to check it. Use only CC0 or CC-BY assets, record in CREDITS.md. Keep the guest in control: no forced tours, no pop-ups on arrival. Performance first: 60 fps and first frame < 4 s." + chaque étape se termine par un **Check** observable ("the script passes", "no console errors") -> format de prompt à reproduire.
4. **Test de non-chevauchement** : `check-place-settings.mjs` échoue si deux objets sur une table se chevauchent ou dépassent le bord ; à relancer après chaque modification de disposition. Idée : tests de géométrie pour nos mises en page (zone tactile 48 px, texte >= 16 px, contrastes >= 4,5:1) en Playwright.
5. **Crochets de test dans la page** : `window.app.setPreset(mood), skip(), view(pos,target), seat(n), plan()` + script de captures de chaque scène dans chaque ambiance à 1600x900 + échec si erreur console. Chez nous : exposer `window.__invit` (en dev/test seulement) avec `open()`, `setScroll(p)`, `setTheme(slug)` pour que Playwright prenne des captures déterministes sans attendre les animations.
6. **Ombre du soleil qui suit la caméra (~30 m devant) et s'aligne sur les texels** : stoppe le scintillement. Bloom `threshold ~1.6` (seules les lampes brillent) ; rayons de soleil écran avec moins de pas quand le soleil est hors champ ; LUT 17x17x17 par ambiance en fin de chaîne ; drapeaux d'URL `?grade=0 ?film=0 ?sharp=0` pour comparer avec/sans chaque effet.
7. **Feuille de réservation** : une carte à deux colonnes avec bords crantés et perforation en pointillé (talon à gauche, formulaire à droite), tient dans 1600x900 sans scroll, empilée sur téléphone ; confirmation avec coche dessinée, code de référence, fichier `.ics`, sauvegarde localStorage. Chez nous : confirmation RSVP en "billet" + `.ics`.
8. **Choses essayées puis retirées** (précieux) : photos IA reprojetées sur la 3D = scintillement + changements de lumière (on n'a gardé que le grade de couleur appris) ; vidéo IA complète comme visite = pilote non fini. "Realism came first. Stylised looks were rejected early on." Velours : ne pas utiliser de carte de rugosité.
9. **Prompt vidéo -> 3D** (optionnel) : "Follow the camera path exactly... no cuts... Negative prompt: people, camera shake, motion blur, cuts, zoom, morphing furniture, text, watermark". Utile pour nos `demo-videos` générées par IA.

---

## 14. clara-julian-prompt.md (invitation de mariage, 920 lignes) : CSS à partir de la ligne 700 + le reste utile

Ce document est le plus proche de notre produit (invitation de mariage). Valeurs précises :

1. **Courbe d'easing signature** `--ease: cubic-bezier(.22, 1, .36, 1)` ; révélation `.rv { opacity:0; transform: translateY(26px); transition: opacity 1s var(--ease), transform 1.1s var(--ease) } .rv.in {opacity:1; transform:none}` ; déclencheur `IntersectionObserver` avec `rootMargin: '0px 0px -12% 0px'`, puis `unobserve`.
2. **Révélation de photo par volet** : `.wipe img { clip-path: inset(0 0 100% 0); transform: scale(1.15); transition: clip-path 1.3s var(--ease), transform 1.6s var(--ease) } .wipe.in img { clip-path: inset(0); transform: none }` (déclenché par l'hôte). Très bas coût (compositor). Pour RTL : inset(0 0 100% 0) est vertical, donc sans impact.
3. **Papier déchiré : filtre SVG UNIQUE, statique**
   ```html
   <filter id="torn" x="-5%" y="-5%" width="110%" height="110%">
     <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="4" seed="7" result="n"/>
     <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G"/>
   </filter>
   ```
   ```css
   .paper { position: relative; isolation: isolate; }
   .paper::before { content:""; position:absolute; inset:0; z-index:-1; background: var(--paper) var(--noise);
     filter: url(#torn) drop-shadow(0 10px 18px rgba(60,50,35,.14)); }
   ```
   Le filtre n'est appliqué qu'au pseudo-élément de FOND (le texte reste net) et il est statique. **Limite Android moyen : ne jamais l'animer** ; si le bloc bouge, le filtre se recalcule -> pré-cuire en WebP ou en SVG `clip-path path()` (cf. kilnhouse §9).
4. **Grain papier en data-URI SVG, 0 requête** : `--noise: url("data:image/svg+xml,...feTurbulence baseFrequency='.85' numOctaves='3' stitchTiles='stitch' ... feColorMatrix values='0 0 0 0 .35 0 0 0 0 .32 0 0 0 0 .28 0 0 0 .22 0'")` (160x160 répété) -> ajoute du grain sur papier/enveloppe/carte à coût nul.
5. **Sceaux de cire dessinés en code (aucune image)** : contour = 90 points `r = 44 + 2.6*sin(11a) + 1.6*sin(7a+1) + 1.2*cos(4a)` (bord irrégulier organique), dégradé radial `cx 38% cy 32% r 75%` : `#f6dc9c -> #d4a453 (.45) -> #8f5d22`, deux cercles intérieurs (anneau sombre + liseré clair décalé de .8 px), pictogramme gravé deux fois : en clair décalé (`#fff1c8`, opacité .55, `translate(.9 .9)`) puis en foncé (`#6e4415`, opacité .8) = effet de relief ; `filter: drop-shadow(0 6px 10px rgba(110,70,20,.25))`. 7 pictos (coeur, portail, alliances, verres, assiette, musique, voiture) en SVG `path` de 1 ligne chacun. Directement adaptable : sceau avec le monogramme du couple, ou croissant/étoile/motif géométrique pour nos thèmes algériens ; en arabe le monogramme `<text>` doit utiliser Reem Kufi.
6. **Enveloppe en CSS pur** (clic sur le sceau)
   ```css
   .env { width: clamp(280px,27vw,540px); aspect-ratio: 545/372; perspective: 1400px }
   .env-flap { transform-origin: 50% 0; transition: transform 1s var(--ease), z-index 0s .35s }
   .env.open .env-flap { transform: rotateX(180deg); z-index: 1 }       /* z-index passe sous la carte */
   .env-card { transition: transform 1.2s var(--ease) .45s }
   .env.open .env-card { transform: translateY(-62%) }                  /* la carte sort */
   .env.open .env-seal { opacity:0; transform: translate(-50%,-50%) scale(.6) }
   .env:hover .env-seal { transform: translate(-50%,-50%) scale(1.06) rotate(-4deg) }
   .env-wrap.opened { margin-top: clamp(140px,17vw,330px); transition: margin-top 1.2s var(--ease) .45s }
   ```
   Astuce clé : `z-index` du rabat décalé de .35 s pour qu'il passe sous la carte au milieu de la rotation. Dès que la carte sort, la marge de l'enveloppe s'agrandit en transition : pas de saut de layout (CLS contrôlé car animé). Chez nous : modèle `Envelope.tsx` (version sans three) : vérifier ce décalage de z-index et l'animation de marge.
7. **Titre de héros qui s'ajuste à la largeur du cadre, mesure unique** : `names.style.fontSize='100px'; fontSize = 100*avail/names.scrollWidth` après `document.fonts.ready` et au resize. Prénoms de longueurs variables toujours pleine largeur sans coupure : à reprendre pour les prénoms (Pinyon Script / Aref Ruqaa) ; mesurer après chargement de la police (sinon mauvais calcul), et NE PAS animer `font-size`.
8. **Hero qui se révèle par `clip-path`** : `.hero-frame { clip-path: inset(0 0 26% 0 round var(--r)); transition: clip-path 1.5s cubic-bezier(.7,0,.2,1) .1s } .loaded .hero-frame { clip-path: inset(0 0 0 0 round var(--r)) }` ; image `scale(1.12) -> 1` en 2,6 s ; prénoms : `span:nth-child(n) { transform: translateY(70%); transition: transform 1.3s var(--ease), opacity 1s ease; transition-delay: 1.15s / 1.25s / 1.35s }` ; sous-titres entrant de côté (`translateX(±30px)`, délais 1,6 s / 1,75 s). Le tout déclenché par UNE classe `.loaded` sur body (une seule écriture DOM).
9. **Boucle de scène unique `requestAnimationFrame` avec Lenis** (`lerp: .09, smoothWheel: true`) : `parallaxe = translate(0, y*0.25)` du héros seulement si `y < vh*1.2` ; lignes de chronologie `scaleY(clamp((vh*0.62 - b.top)/b.height))` -> le trait vert se remplit quand la ligne passe au milieu de l'écran ; polaroïds `translateY((1-p)*60px) rotate(rot*(0.35+p*0.65))` avec `p = clamp((vh - b.top)/(vh*0.9))` (se posent en s'inclinant) ; parallaxe des arrière-plans `translate(0, (center - vh/2)*-0.12)` avec image à `scale(1.1-1.12)` ; **toujours `if (b.top > vh || b.bottom < 0) return`** pour ne rien faire hors écran. Un seul `getBoundingClientRect` par élément visible.
10. **Cartes "photo + note" qui se redressent** : carte inclinée `rotate(dir*6*(1-p)deg) translateY((1-p)*4vw)` et la note glisse de dessous `translate(-(1-p)*9vw, (1-p)*16vw) rotate(-dir*2*(1-p)deg)` ; sur mobile seulement `rotate(dir*4*(1-p))`. `dir = +1/-1` selon `.alt` -> **en RTL inverser `dir`**.
11. **Chronologie (programme de la journée)** : grille `grid-template-columns: 1fr 86px 1fr` (desktop avancé `60px clamp(150px,13vw,240px) 1fr`), trait central 2 px blanc avec remplissage vert `scaleY` ; aquarelle `mix-blend-mode: multiply` + `mask-image: radial-gradient(ellipse 72% 70% at 50% 50%, #000 62%, transparent 100%)` (fond blanc de l'illustration disparaît, bords fondus) ; heure en gris, titre `clamp(22px,1.75vw,34px)`. Chez nous : sections "programme" avec illustrations sur fond clair : `multiply` + masque radial (pas de PNG transparent nécessaire).
12. **Cadre de lieu en arche** : `border-radius: 48% 48% 14px 14px / 26% 26% 14px 14px` + 4 anneaux concentriques par `box-shadow inset` (`0 0 0 10px #f7f4ec, 12px or, 18px #f7f4ec, 19px sauge`) = double filet or + sauge, zéro image ; fioritures SVG en haut/bas (`stroke-width 2`). Chez nous : fenêtre en arche (mihrab) pour la section "lieu" des thèmes algériens.
13. **Polaroïds** : `padding: 1vw 1vw 0 ; box-shadow: 0 18px 40px rgba(50,40,30,.16) ; légende en script `clamp(22px,1.9vw,36px)` ; rotation `--rot` par carte (-5deg, 8deg, ...) ; `will-change: transform`. Sur mobile : `width: 58vw / 62vw`, `height: 92vw` pour que les inclinaisons ne sortent pas (`html { overflow-x: clip }`).
14. **FAQ en `<details>`** : marqueur natif masqué, étoile qui tourne `details[open] summary .star { transform: rotate(45deg) }`, contenu `animation: faqIn .5s var(--ease)` ; desktop : 2 colonnes de cartes `grid-template-columns: 1fr 1fr`, la dernière impair en pleine largeur (`:last-child:nth-child(odd){grid-column:1/-1}`). Chez nous : FAQ de la vitrine sans JS (accessible et gratuite).
15. **RSVP en `<dialog>` natif** : `.modal::backdrop { background: rgba(30,28,22,.55); backdrop-filter: blur(4px) }` (flou ici OK : écran fixe), `.modal[open] { animation: modalIn .6s var(--ease) }` (`from {opacity:0; translateY(30px) scale(.97)}`), Lenis `stop()` à l'ouverture / `start()` à la fermeture ; soumission remplace les champs par un message de remerciement (`el.hidden = true`). Chez nous : modale RSVP = `<dialog>` + `lenis.stop()`.
16. **Barre RSVP de bas de section** (`.rsvp-bar`) : fond `rgba(170,174,152,.45)`, titre + sous-ligne à gauche, bouton à droite, empilé en colonne en mobile.
17. **Squelette "avant" (wireframe) -> site réel** (optionnel, retiré du prompt par la règle 5 mais très instructif) : couches `.wb` qui glissent depuis `--x: -55vw` avec `transition-delay: calc(var(--d)*45ms)` (cascade), `pulse` 1,1 s, barre de progression de 3 px `scaleX`, sortie `transition-delay: calc(var(--d)*18ms)`. Alternative à notre préchargeur : "squelette qui se transforme" au lieu d'un spinner ; version reduced-motion : `.wire { display:none }`.
18. **Responsive** : breakpoint 900 px ; en dessous : nav sans liens (`justify-content: space-between`), chronologie `1fr 40px 1fr`, `rsvp-card` `padding: 90px 22px 70px` ; au-dessus de 901 px "section redesign" qui reconfigure 2x2 (infos) et 2 colonnes (FAQ). `@media (prefers-reduced-motion: reduce) { *,*::before,*::after { transition-duration:.01ms !important; transition-delay:0s !important; animation-duration:.01ms !important } }` -> la règle reduced-motion la plus courte et la plus efficace (à coller telle quelle dans `globals.css`).
19. **Fiche "Faits de conception"** (début du fichier) : rappel de format de prompt de reconstruction : liste des variables CSS, polices, bibliothèques externes, fichiers, **"Shared style for photos"** = suffixe de prompt à ajouter à CHAQUE prompt photo ("fine-art wedding photography, soft natural light, muted sage, ivory and warm stone tones, light film grain, shot on Kodak Portra 400, elegant and timeless, no text, no logos, no watermarks") et pour aquarelles ("delicate loose watercolour illustration on textured cold-press paper, soft washes of sage, blush and gold, isolated on a plain off-white paper background, lots of empty space, no text") + "same couple in every photo, generate in one batch with the same seed or character reference". Très utile pour nos images de thèmes (mêmes bases : style partagé + même seed).
20. **Critères d'acceptation** (section 5) : "All files unchanged ; loads without console errors, all images appear ; scroll animations, hover effects and mobile view (< 768 px) behave as described." Court mais testable.

---

# CLASSEMENT des 15 idées les plus rentables pour nous (effort faible / gain fort, compatibles Cloudflare gratuit + Android moyen)

1. **Sections endormies** (ktm §2) : un IntersectionObserver pose `asleep`, CSS met `animation-play-state: paused` sur tout ce qui boucle (taches de l'aurore, halos, brillances). 15 lignes ; gain CPU immédiat sur la vitrine.
2. **Règle reduced-motion en 3 lignes** + "contenu visible sans JS, texte caché seulement par script" (clara §18 + ktm watchCue) : conformité + robustesse.
3. **Horloge unique + vue en cache** (kilnhouse §1) : Lenis en premier dans le ticker GSAP, `lagSmoothing(0)`, objet `VIEW`, plus aucune lecture `scrollY/innerHeight` dans les boucles, hauteur via sonde 100vh. Corrige jank et CLS iOS/Android.
4. **Amortissement indépendant du framerate** `1-exp(-rate*dt)` partout (kilnhouse/ktm) à la place de `lerp(…, 0.1)` : même ressenti à 60 et 120 Hz, `dt` plafonné à 0,05.
5. **Qualité adaptative avec annulation + mémoire par appareil** (bayline §2, ktm §20, bus §3) : compteur late+2/-1, test "pas plus rapide -> on remet", abandon après N essais, clé GPU+écran+ratio en localStorage, ne jamais remonter après l'ouverture ; détection Android faible `deviceMemory <= 3 || cores <= 4`, ne jamais classer iPhone faible.
6. **Rendu à la demande + pause hors écran + reprise après perte de contexte** (matchday §1, §6) : `frameloop="demand"`, minimum 1 rendu/s, redessin sur retour d'onglet/resize/`webglcontextrestored`. Évite écrans noirs Android et vide la batterie.
7. **Réchauffement derrière le préchargeur avec plafond de temps** (kilnhouse §8, bus §3, ktm §25) : `compileAsync` par lots de 10 ms, textures une par frame, dessin d'amorçage, shaders compilés sur la même cible que le rendu final, timeout 2,5 s ; préchargeur qui ne bloque jamais (sortie forcée à 3,2 s, saut si rien ne joue à 1,4 s).
8. **Enveloppe + sceau de cire + papier déchiré + grain, tout en code** (clara §3-6) : zéro image, quelques Ko, thématisable (monogramme, croissant, motif zellige) ; rabat à `z-index` décalé, carte qui sort, marge animée.
9. **Couche de mouvement montée une fois à la racine, par délégation** (vinara §1-2) : TextReveal/SectionFx/ButtonFx avec opt-out `data-no-*`, découpe par MOTS (compatible arabe), seuil 85 %, `batch` pour rangées >= 3 : toute la vitrine s'anime sans toucher chaque composant.
10. **Photo plate + carte de profondeur = vrai parallaxe 3D** (ktm §10) pour les 4 modèles photo (écrin, parchemin, fanous, jardin de verre) : plan subdivisé, vertex déplacé le long du rayon de la caméra de repos, éclairage par normales, bande de lumière ; rendu exact au repos, parallaxe dès que la caméra/le gyroscope bouge ; cartes générées hors-ligne.
11. **Carte de "ticket" de confirmation** (bayline §8, bus §15-17, 3d-table §7) : talon + tampon "Démo"/"Confirmé" + code sans O/0/I/1 + `.ics` généré dans le navigateur (calendar.ts) + téléchargement ; rien envoyé côté démo.
12. **Navigation par arrêts entiers et snap** (bayline §7, shoe §2, vinara §11) : après un geste, glisser vers la vue entière ; hystérésis à deux seuils ; règle tap-contre-scroll (ignorer l'ouverture pilotée par scroll jusqu'à 1/3 d'écran après un tap).
13. **Trajectoire caméra pré-calculée et lissée** (ktm §15) : calculer UNE fois regard/position tous les 10 cm, flou gaussien, lire par distance parcourue, ressort critique avec vitesse max ; supprime les tremblements dans enveloppe 3D/portes 3D/Prestige.
14. **Boucle de contrôle "Playwright matrice d'écrans + rapport pass/fail + relancer TOUTE la liste"** (ktm §21-22, 3d-table §4-5) : taille x section -> sections plus hautes que l'écran / plus larges que la page ; crochets `window.__invit`, échec si erreur console, contrastes et zones tactiles ; mesurer CPU x4 avant/après avec chiffres rapportés.
15. **Format de prompt "corrige ça" + style partagé + Check observable** (restaurant §10, clara §19, 3d-table setup) : symptôme + appareil + résultat attendu ; suffixe de style partagé et même seed pour les images ; chaque étape finit par un "Check" vérifiable ; règle d'empilement écrite ("photos < texte < canvas").

Idées à ÉVITER ou à adapter fortement : lettres qui s'élargissent (axe de largeur, casse la liaison arabe) ; filtres SVG animés (CPU Safari/Android) ; `backdrop-filter` sur éléments mobiles (ktm l'écarte sur tactile) ; pin GSAP (nous : sticky) ; lecteur de film 300 images (coût réseau trop élevé pour 4G, sauf héro optionnel en `saveData` faux) ; vol de logo avec Worker/OffscreenCanvas (seulement si le logo est dessiné en canvas) ; wireframe de chargement (clara l'exclut lui-même).

---

# Ce que je n'ai pas pu lire / limites

- Non lus car hors périmètre demandé : les `README.md`, `how-we-made*.md` / `HOW-WE-MADE.md` / `HOW-WE-DID-IT.md`, `DESIGN.md` seulement lu pour perfume, `CREDITS.md`, les screenshots (images) et `lipstick-3d-site-notes/how-we-made-it.md`, `vinara/README.md`. Les `how-we-made.md` de bayline, bus, kilnhouse, ktm, shoe (14 à 27 Ko chacun) contiennent probablement des chiffres de mesures avant/après et des impasses à lire en priorité si on veut les benchmarks.
- noolam-saree, lipstick, perfume (prompts seulement), vinara : pas de fichier `pseudocode` séparé (vinara a son pseudo-code inclus dans PROMPTS.md, lu en entier).
- clara-julian-prompt.md : lu intégralement à partir de la ligne 546 (CSS complet) plus `script.js` (379-545), les variables et les règles (1-24, 62-70) et la définition du filtre `#torn` ; PAS lu : le balisage `index.html` (lignes 130-378) sauf extraits, notamment la construction SVG de l'enveloppe (`.env-front`, forme du rabat `.env-flap`), qui donne la forme exacte de l'enveloppe.
- Les extraits sont courts et paraphrasés ; vérifier les détails dans les fichiers sources avant de les copier (licences des dépôts non vérifiées).
- Rien exécuté, rien modifié dans le projet.
