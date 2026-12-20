# Digest A - 8 dépôts alagappan567 (lecture seule, rien exécuté)

Méthode : `git clone --depth 1` puis lecture du code. Drift-ecommerce est dans `research/code/`, les 7 autres dans `research/code2/` (clone `--filter=blob:none` + sparse-checkout limité au code : js/jsx/ts/tsx/css/html/json/md). Numéros de ligne = fichiers tels que clonés.

## Constats transverses (les 8 dépôts)
- AUCUN fichier de licence (LICENSE/COPYING absent partout) : par défaut "tous droits réservés". On s'inspire des idées, on ne copie pas de blocs. Les extraits ci-dessous sont des paraphrases courtes.
- AUCUN `prefers-reduced-motion`, aucun `matchMedia`, aucun `visibilitychange`/`document.hidden`, aucun RTL (`dir="rtl"`) dans tout le code lu. Toute reprise doit ajouter : réduit-mouvement, pause hors écran, RTL (inverser x, rotateY, clip-path).
- Presque tout est desktop : `mousemove` (pas de tactile), 200+ images JPEG chargées d'un coup, canvas sans plafond de DPR (sauf `car`). Pour un Android moyen en 4G : à retravailler.
- Pas de gestion d'erreur de chargement d'images sauf `car` (onerror compté).
- Les fichiers `AGENTS.md`/`CLAUDE.md` (aerionGt, dinosaur, Game-of-Thrones) sont le texte standard Next.js ; lus comme données, rien d'exécuté.

---

## 1. Drift-ecommerce (Next 14, Tailwind 3, GSAP 3.15 + Flip, Lenis) - boutique streetwear
**Ce que ça fait** : accueil e-commerce : préchargeur vidéo, héro avec vidéo détourée (chroma-key canvas), carrousel produit avec GSAP Flip, révélations au scroll, marquee. `.next/` est commité (inutile). 227 Mo surtout des MOV/PNG (non lus).
Lu : lib/lenis.js, Preloader, TiltCard, VideoCutout, Hero, ProductShowcase (L1-230 + grep du reste), globals.css, tailwind.config.js, package.json, next.config.js. Lu seulement par grep (blocs d'animation) : CategoryGrid, FeaturedProduct, Footer, IdentityShowcase, NewArrivals, PopularPicks, PromoBanners, StyleCategories, Testimonials, Navbar. NON lu : data/products.js, final-check.mjs, screenshot.js (scripts, non exécutés), ProductShowcase L230-381 (JSX).

Techniques :
1. **Lenis branché sur le ticker GSAP** - `lib/lenis.js` L12-34 : `lenis.on("scroll", ScrollTrigger.update)`, `gsap.ticker.add(t => lenis.raf(t*1000))`, `gsap.ticker.lagSmoothing(0)`, nettoyage correct (remove + destroy). Réglages : duration 1, easeOutExpo, touchMultiplier 1.4. Chez nous : déjà Lenis ; vérifier ces 3 lignes et le nettoyage.
2. **Titre en "masque" ligne par ligne** - `Hero.jsx` L70-92 : chaque ligne dans un `span overflow-hidden`, enfant `yPercent:110 -> 0` en `power4.out` 0.9 s, chevauchement `-=0.65`, puis sous-titre/CTA/cartes en stagger sur une seule timeline. Chez nous : titres du héro vitrine ; en arabe, découper par mot (pas par lettre, sinon on casse les ligatures).
3. **Parallaxe de sortie du héro** - L118-128 : `yPercent:-6, opacity:.4, scrub:true` sur le contenu quand la section sort. Peu coûteux (opacité+transform).
4. **Révélation inclinée au scroll** - `CategoryGrid.jsx` L73-92 : `opacity 0,y 50,rotateX -40,transformPerspective 1000 -> 1`, `power3.out`, `start:"top 88%"`, délai i*0.06 ; `FeaturedProduct.jsx` L14-29 pareil en stagger 0.08 déclenché par la section. Dans `gsap.context` + `ctx.revert()` (bon réflexe). Chez nous : cartes du catalogue / étapes de commande.
5. **Carrousel "file" avec GSAP Flip + clone sortant** - `ProductShowcase.jsx` L42-78 (clone de l'image principale qui part x:±80% scale 1.15 en 1 s), L110-180 (`Flip.getState/from`, `absolute:true`, `props:"opacity"`, verrou `isAnimatingRef`), vignettes floues `filter: blur(6px/3px)` (L231+). Commentaire de l'auteur : filtre retiré de Flip "pour éviter les saccades CPU". Chez nous : sélecteur de modèles/thèmes dans /commander. Flip = plugin GSAP supplémentaire (poids) ; version simple = deux `transform` + opacité.
6. **Chroma-key vidéo sur canvas** - `VideoCutout.jsx` L63-106 : échantillonne 5 pixels de bord, calcule la distance couleur, alpha en rampe 30->85, `getImageData` plein format à chaque frame. Intéressant pour détourer un objet filmé sur fond uni (enveloppe/cadeau) SANS 3D. Mais voir risques.
7. **Préchargeur vidéo avec filet de sécurité** - `Preloader.jsx` L5-31 : fin sur `ended` OU timer 2400 ms, `body overflow hidden` pendant l'attente, fondu 600 ms. Le filet de sécurité est la bonne idée (contenu lisible si l'anim échoue).

Risques : `getImageData` plein cadre à chaque frame = très lourd sur Android moyen (PROCESS_SCALE=1, aucun plafond) ; carrousel auto (`setInterval` 3000 ms, L183-190) continue hors écran ; vidéos .MOV (non lisibles partout) ; marque fictive "Drify/Drift" et photos de mode : ne rien reprendre côté contenu.

---

## 2. Game-of-Thrones (Next 16, GSAP) - héro "tête qui suit la souris"
Un seul composant, `app/components/Hero.tsx` (327 l), lu en entier (L1-110 + grep du reste ; JSX nav/boutons non analysé en détail). 211 images JPEG (non lues). `globals.css` = gabarit par défaut.
**Ce que ça fait** : canvas plein écran ; X de la souris -> index d'image (image 1 = tête à gauche, dernière = à droite).
Techniques :
1. **Souris -> image** (L65-73) : `ratio = clamp((clientX-left)/width)`, `idx = round(ratio*(N-1))`, redessin seulement si l'index change. Écouteur sur `window` pour que les overlays ne bloquent pas.
2. **Dessin "cover"** (L42-50) : `scale = max(cw/iw, ch/ih)`, centré, `imageSmoothingQuality='high'`.
3. **Première image dessinée dès qu'elle arrive** (L52-63) : l'index de départ est la première image chargée, pas l'image 0 -> pas d'écran vide.
4. **Entrée en timeline** (L77-80) : nav y:-18, contenu x:-40, bas y:18, `power3.out`, chevauchements -0.45/-0.55.
Adaptation : "regard" d'une photo de couple/carte qui tourne selon le doigt (pointermove/touch) ou le gyroscope sur la couverture d'invitation. Risques : 211 images chargées toutes en parallèle (aucune priorité, aucun plafond) ; 100 % souris ; canvas = `innerWidth` sans DPR ; **contenu et marque Game of Thrones (protégés)** : rien à reprendre côté image/texte.

## 3. dinosaur (Next 16, GSAP) - même mécanique, 240 images
`app/components/Hero.tsx` (291 l) lu en entier : copie quasi identique de Game-of-Thrones (L38-68, tl L70-73). Seule nuance : `MIDDLE` image de départ (L8), nav en pilule `backdrop-filter: blur(14px)`, ombre texte colorée. `globals.css` : `html,body{overflow:hidden}` (donc pas de scroll). Mêmes risques (240 JPEG eager, souris seulement). Rien de neuf à retenir hors "image de départ au milieu".

## 4. avatar (Next 16, GSAP+ScrollTrigger, Lenis, framer-motion, three en dépendance mais NON utilisé dans le code lu)
Lu : Loader.tsx (175), FrameSection.tsx (L1-200), page.tsx (L55-135 + grep), GallerySection.tsx (L175-235 + grep), Hero.tsx (L55-110 + grep), globals.css (142). NON lu : JSX complet de page.tsx/GallerySection/Hero/FrameSection (mise en page, textes), README (gabarit).
**Ce que ça fait** : loader en deux portes, héro "regard qui suit la souris", plusieurs chapitres plein écran où le scroll fait défiler 100+ images sur canvas, galerie en marquee + lightbox.
Techniques :
1. **Loader "deux portes"** - `Loader.tsx` L28-69 : trait vertical `scaleY 0->1` (0.85 s, power3.inOut), halo qui grandit, deux moitiés de logo qui apparaissent, flash du halo (scale 2.4 puis 3.5), puis les deux panneaux noirs partent à `x:-100%` / `x:+100%` en `power4.inOut` 1.05 s (`onComplete` démonte). Chez nous : ouverture de l'invitation en "portes" avec CSS/GSAP pur (remplace un modèle 3D de portes). RTL : sans effet (symétrique).
2. **Chapitre pinné piloté par images + texte** - `FrameSection.tsx` L96-141 : une timeline en pause (entrée `rotateY ±18`, `x ±70`, `transformPerspective 900`, maintien 0.56, sortie) attachée via `ScrollTrigger.create({pin:true, scrub:0.6, anticipatePin:1, invalidateOnRefresh:true, animation:tl, onUpdate -> image = round(progress*(N-1))})`. Notre règle projet : pas de pin -> remplacer `pin` par `position: sticky` (comme `car`, voir 7).
3. **Config scroll robuste** - `page.tsx` L81-123 : Lenis 1.3 s ; `ScrollTrigger.config({ignoreMobileResize:true})` (évite les sauts quand la barre d'URL mobile se rétracte - utile Android) ; `setTimeout(ScrollTrigger.refresh, 300)` après les effets enfants ; barre de progression globale `ScrollTrigger.create({onUpdate: self.progress})` qui écrit `style.width` directement (zéro re-render) ; `lenis.scrollTo(y,{duration:2})` pour la navigation interne. Commentaire utile : `ssr:false` pour éviter l'erreur d'hydratation due aux pin-spacers.
4. **Titre lettre par lettre** - `GallerySection.tsx` L179-195 : `rotateX:-70,y:40,opacity 0`, stagger 0.04, `once:true`, `invalidateOnRefresh`. Ne PAS faire lettre par lettre en arabe (ligatures) : mot par mot.
5. **Marquee CSS performant** - `globals.css` L79-101 : `overflow-x: clip` (et non hidden), `will-change: transform`, `backface-visibility:hidden`, `animation-play-state: paused` au survol, deux sens (ltr/rtl) ; cartes `scale(1.07)` au survol ; lightbox en keyframes (`lb-in` scale .96->1, cubic-bezier(.22,1,.36,1)). Facile à reprendre ; inverser le sens en arabe.
6. **Barre de chargement des images par section** (`FrameSection` L83-93) : `progressBar.style.width = pct%`, opacité 0 à 100 %.
Risques : toutes les images de toutes les sections préchargées d'un coup (poids énorme), aucun lazy par section ; canvas sans DPR ; contenu Avatar (marque protégée).

## 5. cafe-3d-scroll (Next 16, GSAP, Lenis, R3F/drei/three, framer-motion en dépendance) - site croisière "NAVIS"
Lu : ScrollCanvas (L1-200), SiteAnimations (88), Preloader (147), ExpandingGallery (118), OceanScene (L1-175), globals.css (72), CanvasWrapper, FeatureCards (L30-100), BentoSection (L55-100), AboutStats (L1-60), + grep de CookingScrollCanvas/ThirdScrollCanvas/FifthScrollCanvas (mêmes ScrollTrigger scrub 0.5-0.6). NON lu : suite des JSX (textes, NightlifeBento, PoolGallery, SpaceMarquee, page.tsx détaillé), 3 variantes de canvas scroll (similaires par grep).
Techniques :
1. **Séquence d'images "sticky" + chapitres** - `ScrollCanvas.tsx` L109-128, L152-153 : conteneur `height:500vh`, enfant `sticky top-0 h-screen`, `ScrollTrigger({start:"top top", end:"bottom bottom", scrub:0.5, onUpdate})` ; l'index d'image = `floor(progress*(N-1))`. Les "scènes" de texte sont des plages d'images (L13-38 : from/to) ; `setStoryIdx` n'est appelé QUE quand la scène change (L122-126) -> pas de re-render à chaque frame. Bonne pratique à garder.
2. **Chargement en deux temps** (L95-107) : image 1 dessinée tout de suite, le reste en arrière-plan. (Mais 300 images en tout.)
3. **Révélations 3D au scroll** - `SiteAnimations.tsx` L13-38 : `.reveal-3d` (y90, rotateX16, 1.2 s, `once:true`, `start "top 88%"`), groupes de cartes `rotateY:-16, scale .92, stagger .1`. Piloté par classes CSS (`.reveal-3d`, `.cards-3d-group`) : un seul composant sans enfants à brancher partout.
4. **Parallaxe d'images de fond** (L40-49) : `.parallax-img` `y:-70` scrub, déclencheur = section parente.
5. **Tilt au survol avec rebond élastique** (L53-79) : `rotateX/Y ±20°`, `scale 1.05`, retour `elastic.out(1,0.75)` 0.7 s.
6. **Galerie accordéon en flex** - `ExpandingGallery.tsx` L255-295 : `flex: active===i ? 5 : 1` avec `transition: flex .65s cubic-bezier(.25,1,.5,1)`, libellé vertical pivoté qui s'efface et titre qui monte (délai 0.2 s). 100 % CSS+state. Chez nous : galerie des thèmes du catalogue ; mobile : en colonne.
7. **Vagues 3D** - `OceanScene.tsx` L9-45 : maillage 120x120 (~14 600 sommets) déformé EN JS à chaque frame (`setZ` + `computeVertexNormals`) ; étoiles `Points` ; anneau torus. À ÉVITER tel quel (voir risques) ; la bonne version serait un vertex shader.
8. **Grain de film** - `globals.css` L388-394 : SVG `feTurbulence` en data-URI, `opacity .025`, calque 200 % qui "saute" en `steps(2)` toutes les 0.6 s. Joli mais calque fixe plein écran animé = coût GPU : version statique (sans animation) conseillée.
9. **Préchargeur 100 % CSS** - `Preloader.tsx` : texte dégradé "shimmer" (`background-clip:text`, `background-position` animé), barre `scaleX` 0->1 en 2.2 s, disparition à 2.6 s + 0.9 s. NB : timer fixe, ne mesure RIEN du vrai chargement.
Risques : AboutStats (L10-30) met `setTilt` (state React) à chaque `mousemove` -> re-render permanent (anti-pattern ; préférer style direct ou CSS vars) ; `OceanScene` en CPU = lourd sur mobile ; 300 images x 4 sections ; R3F ici = `Canvas` toujours monté (chez nous R3F n'est autorisé que héro/Prestige).

## 6. car (Next 14, Tailwind 3, GSAP 3.12, WebGL2 shader) - "VELOX" voiture / moto / legend
Lu : HeroAnimation (L1-235), animated-shader-hero (L1-260), LandingShader, MotoHero/LegendHero (grep + L55-72), PerformanceSection (L10-60), DesignSection (L6-40), tailwind.config.ts, layout.tsx, globals.css (L1-5). NON lu : JSX des autres sections (Specs, Tech, CTA, Footer, Moto*, Legend*), page.tsx (226 l) en détail, suite de HeroAnimation (L235-330 = JSX HUD).
C'est le dépôt le mieux construit techniquement.
Techniques :
1. **Séquence d'images sticky sans pin** - `HeroAnimation.tsx` L142-165 : conteneur `height: calc(100vh + 6000px)`, panneau `position:sticky; top:0; height:100vh`, un objet proxy `{frame:0}` animé par `gsap.to(proxy,{frame:N-1, ease:'none', scrollTrigger:{start:'top top', end:'bottom bottom', scrub:0.5}, onUpdate: requestDraw})`. Pas de pin-spacer -> CLS 0, compatible avec notre règle.
2. **Dessin groupé par rAF** - L71-85 : `requestDraw(frame)` mémorise la cible et ne programme qu'un seul `requestAnimationFrame`; ne redessine que si l'index entier change. Les mises à jour d'HUD (barre `style.height`, opacité du hint, vitesse `textContent` dans MotoHero L64-67) se font directement dans le DOM, sans setState.
3. **ImageBitmap** - L87-118 : après chargement, `createImageBitmap(img)` pour chaque frame (décodage hors dessin) avec repli sur `HTMLImageElement`. Attention mémoire : 215-240 bitmaps 1280x720 = ~0,8-0,9 Go RGBA -> impossible sur Android moyen ; à limiter à ~40-60 images basse def ou décoder à la volée.
4. **Plafond de DPR** - L120-140 : `dpr = min(devicePixelRatio, 2)` ; taille CSS séparée de la taille du buffer ; redessin au resize. Chez nous plafonner à 1.5 mobile.
5. **Écran de chargement avec vrai pourcentage** - L87-118 + JSX : compteur d'images chargées (onerror compté aussi), barre dorée, fondu 1 s. Meilleur que le timer fixe de cafe-3d-scroll.
6. **Compteurs au scroll** - `PerformanceSection.tsx` L13-40 : `IntersectionObserver(threshold .5)`, `easeOutCubic`, rAF + `setDisplay`, une seule fois (`started` ref). Chez nous : uniquement avec de VRAIS chiffres (règle "jamais de faux chiffres").
7. **Révélation par IntersectionObserver sans librairie** - `DesignSection.tsx` L6-26 : `opacity/translate` + `transition 1s cubic-bezier(.16,1,.3,1)` + délai en ms, `o.disconnect()` après le premier passage ; variantes `up/left/right`. Léger, aucun GSAP ; RTL : inverser `left/right`.
8. **Fond shader WebGL2** - `animated-shader-hero.tsx` L190-225 : triangle plein écran, fragment shader fbm "nuages/ruban lumineux" (fichier crédité à un auteur tiers, "Matthias Hurrle (@atzedent)" L19-21 -> NE PAS copier), résolution de rendu = `max(1, 0.5*devicePixelRatio)` (rendu au demi-DPR pour économiser le GPU), `try/catch` si WebGL2 absent, nettoyage `renderer.reset()`. L'idée "aurore de verre" shader de la vitrine est compatible (déjà des taches CSS chez nous) ; boucle rAF permanente sans pause hors écran -> à brider.
Risques : mémoire ImageBitmap (point 3), shader = boucle permanente GPU ; pas de reduced-motion ; contenus voiture/moto (images non lues, probablement générées/tierces).

## 7. aerionGt-master (Next 15, Tailwind 4, GSAP, Lenis, next/image) - concessionnaire "Aerion GT"
Lu : SmoothScroll, Hero, HeroContent, CarShowcase (256), globals.css, FeaturedVehicles (L20-120), CarDetail (L30-100 + grep). NON lu : data/cars.ts et featured.ts (données), Navbar, reste de CarDetail (451 l, JSX), cars/[slug]/page.tsx.
Techniques :
1. **Entrée CSS sans JS** - `HeroContent.tsx` L5-13 + `globals.css` L155-169 : chaque ligne `span.block.overflow-hidden.animate-fade-up` avec `animation-delay: i*0.12s`, `cubic-bezier(.16,1,.3,1)` 0.9 s. Zéro librairie pour un héro ; alternative légère au point 2 de Drift.
2. **Transition de carrousel orchestrée** - `CarShowcase.tsx` L41-94 : timeline unique (sortie x:∓30 % + opacité, `setIndex` en plein milieu via `.add()`, `.set()` position opposée, entrée, titre géant qui tombe en `bounce.out`), verrou `animating` ref. Chez nous : changement de thème dans l'aperçu.
3. **Roues qui tournent par duplication d'image masquée** (L179-209) : une copie de l'image, rognée en cercle (`overflow-hidden rounded-full`), tourne via `rotation:"+=160/+200"`, `transformOrigin` calé sur le centre de la roue. Astuce "faux 3D" sur photo : applicable à un élément circulaire d'une photo de modèle (ex. flamme/disque tournant) SANS Three.js. Calibrage manuel par pourcentages (`wheelPercent`) -> fastidieux.
4. **Coverflow 3D en CSS** - `FeaturedVehicles.tsx` L71-100 : `perspective:1600px`, par carte `translateX(offset*spacing) translateZ(-abs*120) rotateY(clamp(offset*-32, ±50)) scale(max(.72, 1-abs*.14))`, `opacity 1-abs*.22`, `transition-all duration-700`, cartes hors fenêtre `pointer-events:none`. Chez nous : sélecteur de modèles ; RTL : inverser le signe de `offset`/`rotateY`.
5. **Tilt par style direct** - `CarDetail.tsx` L36-43 : `perspective(1000px) rotateX/rotateY ±10° scale3d(1.02)` écrit dans `el.style.transform`, `transition 300ms` ; pas de re-render (mieux que cafe `AboutStats`). `will-change-transform`.
6. **Barre compacte qui apparaît** - `CarDetail.tsx` L77-87 : `IntersectionObserver` sur le héro avec `rootMargin:"-96px 0 0 0"` -> bascule d'une barre fixe (`translate-y-full -> 0`, flou). Utile pour un bouton "Commander" persistant sur les pages modèle.
7. **Fondu de sortie du héro** (Hero.tsx L52-62, CarShowcase L25-35) : `yPercent:-25, opacity:0, scrub:true` sur la couche contenu.
Bug repéré : `SmoothScroll.tsx` L23-31 ajoute une flèche anonyme au ticker mais appelle `gsap.ticker.remove(lenis.raf)` (autre référence) : la fonction n'est jamais retirée (fuite au démontage/HMR). Drift et avatar le font correctement.
Risques : images 4 couleurs + vidéo héro `object-contain` (fond noir, bandes) ; images de "Porsche 918 Spyder" dans les captures -> marque protégée : ne rien reprendre.

## 8. THAR (Vite + React 19, Tailwind 4, GSAP, framer-motion 12) - site "Thar"
Lu : cinematic-landing-hero.tsx (L1-330), spiral-animation.tsx (309, entier), Cursor.tsx, index.css, TharSeen (L40-175), Features (L66-92), MarqueeBanner (L1-30), + grep Specs/Navbar/Toasts/modales. NON lu : Specs, Footer, Navbar, BookModal, ConfigureModal, LoginModal, Toasts, UIContext, App.tsx (en détail), fin de cinematic-landing-hero (JSX L330-574). `node_modules/` est commité dans le dépôt (ignoré).
Techniques :
1. **Scénario scroll unique en timeline** - `cinematic-landing-hero.tsx` L229-311 : une `gsap.timeline` pinnée (`end:"+=7000"`, `scrub:1.2`, `anticipatePin:1`) enchaîne : héro texte flou+zoom qui s'efface, une carte qui monte (`y:0`), s'agrandit en plein écran (`width/height 100%, borderRadius 0`), trois chapitres (image proxy `cp.frame` 0-79, 80-159, 160-239 `ease:none`, texte `x:-50 -> 0 expo.out`, pastille `back.out(1.4)`), puis CTA qui se "dé-floute" (`filter blur(28px)->0`), la carte se réduit à 90vw/86vh arrondie puis sort par le haut. Modèle d'écriture : état initial posé avec `gsap.set` dans un `gsap.context`, `autoAlpha` partout. Chez nous : séquence "ouverture -> lecture" de l'invitation ; remplacer `pin` par sticky (comme 6.1).
2. **Entrée de texte en CSS pur** - L14-33 : `chFadeUp` (translateY40 + blur14 -> 0, cubic-bezier(.16,1,.3,1)) et `chClipReveal` (`clip-path: inset(0 100% 0 0) -> inset(0 0 0 0)`, `cubic-bezier(.76,0,.24,1)`) en cascade de délais ; le texte du héro n'attend pas GSAP. RTL : le clip doit partir de `inset(0 0 0 100%)`.
3. **Reflet qui suit le pointeur** - L195-210 + `.ch-sheen` L72-76 : mousemove throttlé par rAF écrit `--mx/--my` sur la carte ; `radial-gradient(700px circle at var(--mx) var(--my), rgba(or,.04))` `mix-blend-mode:screen`. Un seul repaint, aucun état. Chez nous : effet "verre" sur cartes de la vitrine (desktop ; mobile -> inclinaison via gyroscope ou rien).
4. **Verre / grille masquée / texte dégradé** - L35-60, 78-86 : bruit SVG `feTurbulence` en `mix-blend-mode:overlay` à 4,5 %, grille 60 px avec `mask-image: radial-gradient`, `backdrop-filter: blur(28px)` + ombres internes, texte `background-clip:text` or/argent avec `drop-shadow`. Reprenables en tokens CSS pour "aurore de verre" (bords dorés `#D7C099`).
5. **Séquence d'images pilotée par framer-motion** - `TharSeen.tsx` L96-140 : `useScroll({target, offset:["start start","end end"]})`, section `600vh` + panneau sticky, `scrollYProgress.on("change")` -> index entier -> `requestAnimationFrame(drawFrame)` ; overlays de texte via `useTransform(progress,[a,b,b+0.7(c-b),c],[0,1,1,0])` (L44-53). Variante sans GSAP ; intéressant si on veut éviter ScrollTrigger pour une section.
6. **Curseur personnalisé** - `Cursor.tsx` L1-45 : anneau (ressort `stiffness 200, damping 25, mass .5`) + point (500/30), `mix-blend-mode:difference`, grossit au survol de a/button, `cursor:none` global. Desktop seulement ; `setPos` à chaque mousemove = re-render ; à refaire avec `gsap.quickTo`. Nuit à l'accessibilité (cursor:none) : à réserver au pointeur fin (`@media (pointer:fine)`).
7. **Tilt à ressorts** - `Features.tsx` L66-92 : `useMotionValue` -> `useSpring(150/20)` -> `useTransform [-0.5,0.5] -> ±6°` + `useInView(once, margin -80px)` + compteur animé.
8. **Spirale d'étoiles** - `spiral-animation.tsx` (309 l) : 5000 étoiles dessinées en canvas 2D à chaque tick d'un `gsap.timeline` répété 15 s (le temps `time` est tweené, `onUpdate -> render`), trajectoire en spirale (L92-99), projection 3D maison (L115-128), easing élastique. Pour un préchargeur "poussière d'étoiles" : à diviser par 10 (500 points) ; ATTENTION L41-50 remplace temporairement `Math.random` global par un générateur à graine (monkey-patch, à ne pas reproduire).
9. **Marquee framer-motion** - `MarqueeBanner.tsx` : contenu triplé, `x: 0% -> -33.33%` linéaire infini. La version CSS d'avatar est plus légère (pas de JS).
Risques : marque Mahindra Thar (images réelles de véhicule, textes de marque) -> aucun contenu à reprendre ; 240 images chargées d'un coup, sans plafond DPR (`devicePixelRatio` brut, L163-173) ; `cursor:none`; pas de gestion tactile ; framer-motion + GSAP = deux moteurs d'animation (poids).

---

## Classement des 10 techniques les plus rentables pour nous
(rentabilité = effet visible / (poids + risque mobile), compatible avec : pas de pin, RTL, 60 i/s, Android moyen)

1. **Séquence sticky + proxy tween + rAF groupé + plafond DPR** (car/HeroAnimation L71-85, L120-165) : base de toute scène "photo animée au scroll" sans Three.js, CLS 0. Mais limiter à 40-60 images WebP basses def avec chargement progressif (jamais 240, jamais ImageBitmap pour tout).
2. **Config scroll Lenis+GSAP complète** (avatar page.tsx L81-123 + Drift lenis.js) : `lagSmoothing(0)`, `ignoreMobileResize`, refresh différé, progression directe dans le DOM, nettoyage correct (éviter le bug d'aerion). Gain de stabilité immédiat sur Android.
3. **Loader "deux portes"** (avatar Loader L28-69) : transforms seulement, symétrique donc RTL sans effort ; remplace un modèle 3D de portes.
4. **Révélations IntersectionObserver sans librairie** (car DesignSection L6-26, courbe `cubic-bezier(.16,1,.3,1)`) + entrée CSS en cascade (aerion HeroContent) : zéro JS lourd, prend en charge reduced-motion en une règle ; RTL = signe de x.
5. **Titre en masque ligne par ligne + clip-path/flou** (Drift Hero L81-92, THAR L19-32) : fort effet "premium" pour presque rien ; RTL : mot par mot, clip inversé.
6. **Chapitres de texte 3D flip attachés au scrub** (avatar FrameSection L96-121) et `setState` seulement au changement de scène (cafe ScrollCanvas L122-126) : structure de l'histoire de l'invitation.
7. **Reflet de verre qui suit le pointeur par variables CSS + rAF** (THAR L195-210, L72-76) et tilt par style direct (aerion CarDetail L36-43) : "aurore de verre" sans re-render ; gyroscope sur mobile.
8. **Galerie accordéon `flex` 5:1** (cafe ExpandingGallery L259-261) : catalogue de thèmes interactif en CSS pur ; en colonne sur mobile.
9. **Coverflow 3D CSS** (aerion FeaturedVehicles L71-100) ou **carrousel Flip** (Drift ProductShowcase L110-180) : sélecteur de modèles ; le coverflow est plus léger (pas de plugin Flip).
10. **Regard sur image (souris/doigt/gyro -> index)** (GoT L65-73, dinosaur L60-68, avatar Hero) adapté au tactile avec 16-24 images : couverture d'invitation "vivante" avec photo réaliste ; très peu de code, 0 Three.js.

À NE PAS reprendre : vagues CPU 120x120 (cafe OceanScene), `getImageData` plein cadre par frame (Drift), spirale 5000 étoiles (THAR), grain animé plein écran, curseur `cursor:none`, préchargement de 240+ images, shader tiers crédité à un auteur (car).

## Ce que je n'ai pas pu / pas voulu lire
- Images, vidéos, MOV, PNG, modèles : volontairement non récupérés (sparse-checkout) ; pas de vérification visuelle du rendu.
- Pas d'exécution (aucun install/build/dev) : les comportements décrits viennent du code, non vérifiés dans un navigateur.
- JSX de mise en page/textes de nombreuses sections (voir "NON lu" par dépôt) et fichiers de données : sans intérêt pour les mécaniques d'animation.
- Aucun LICENSE dans les 8 dépôts : statut juridique inconnu, d'où la règle "idées seulement, pas de copie de blocs".
- Dans ce même dossier de travail il y a aussi d'autres dépôts (fanta, godzilla, meridian-dev, moana ...) qui ne sont pas de mon périmètre (un autre agent) ; non lus.
