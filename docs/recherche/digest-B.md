# Digest B — 8 dépôts alagappan567 (fanta, godzilla, meridian-dev, moana, perfume, spiderman, surge, travel-agency)

Méthode : clones « treeless » (`--filter=blob:none --no-checkout`) dans `...\scratchpad\research\code\<nom>`, puis checkout sparse des seuls fichiers texte (tsx/ts/jsx/js/css/json/md/html/py). Aucun code exécuté, aucun install. Contenu des dépôts traité comme donnée.

## Constats généraux (valables pour les 8)

- **Aucun fichier LICENSE** dans aucun des 8 dépôts (absent de `git ls-tree`). Donc « tous droits réservés » par défaut : on s'inspire des techniques, on ne copie pas de blocs. Les extraits ci-dessous sont courts et servent de référence de lecture.
- **Marques/contenus protégés** : Fanta (Coca-Cola), Godzilla (Toho), Moana (Disney), Spider-Man/Marvel/Sony, Meridian (fictif), Fruitivo, Movade, Speactra (fictifs mais photos de stock). Rien de leurs textes, images, logos, séquences d'images à réutiliser.
- **Non lu / non vérifiable** : tous les médias (séquences de frames jpg/webp, GLB, vidéos, images) ont été exclus ; **leur poids n'est pas connu** (lire les tailles aurait déclenché le téléchargement des blobs). Ordre de grandeur par comptage : fanta 41 frames x 5 saveurs (webp 680x1440), godzilla 240 jpg, moana 181 jpg, meridian 300+180+114 jpg, spiderman ~134 + 277 + une troisième séquence (Footer, nombre non lu), travel-agency 197 jpg. Fichiers non lus volontairement : `travel-agency/dev.log`, `verify-*.js` (scripts Playwright de dev), `meridian-dev/pw-st.cjs`, `.vscode`, lockfiles, `public/**`. Fichiers lus seulement par sondage (grep + lignes clés, pas intégralement) : sections « contenu » sans mécanique d'animation propre (spiderman Powers/Suits/Villains/Trailers/Gallery/Footer, travel-agency adventures-gallery/popular-spots/footer/search-widget/map/tabs/toast, meridian Contact/Projects/Process, perfume Reviews/PromoOffers/Footer/Navbar, fanta Cart/Store/Reviews/CTA/Flavors modals). Tout le reste (hooks, heros, loaders, libs, globals.css) lu en entier.
- **Convergence** : 7 dépôts sur 8 reposent sur le même schéma « séquence d'images sur canvas 2D piloté par le scroll » (frames exportées d'une vidéo via ezgif). C'est le motif dominant, déjà proche de notre « repli en images pré-calculées ».
- **Stack commune** : GSAP+ScrollTrigger, Lenis, Framer Motion (fanta, meridian, perfume, spiderman, travel), Next 14/16 ou Vite. R3F seulement dans surge, fanta (Sparkles), travel (particules).
- **Aucune** de ces bases n'a de RTL, de i18n, de `prefers-reduced-motion` complet ni de test perf mobile. Le reduced-motion est partiel (voir risques).

---

## 1. fanta (Next 16, Tailwind 3, framer-motion + GSAP + R3F Sparkles) — site canette « Fanta Guaraná Zero »

**Ce que ça fait** : hero plein écran avec une canette en séquence de 41 frames (webp détourées) jouée en boucle aller-retour sur canvas, parallaxe pointeur, halo coloré par saveur, caroussel de 5 saveurs auto (glissement horizontal), panier/toasts/modales (Framer), sections `useInView` en fondu.

Techniques :

1. **Lecture ping-pong d'une séquence sur canvas avec double tampon** — `src/components/hero/CanPlayer.tsx` l.89-151. Offscreen canvas + visible, accumulateur de temps (70 ms/frame, `FRAME_DURATION_MS` l.10), sens inversé aux extrémités, DPR plafonné à 2 (l.87), démarrage dès que la frame 0 est chargée (l.64-69), `Image` placeholder tant que pas prête (l.206-215), reduced-motion = une seule frame du milieu, pas de boucle (l.132-133).
   ```
   accumulator += delta;
   if (accumulator >= FRAME_DURATION_MS) { accumulator -= FRAME_DURATION_MS;
     let next = frameIndexRef.current + directionRef.current;
     if (next >= FRAME_COUNT-1) { next = FRAME_COUNT-1; directionRef.current = -1; } ...
   ```
   Adaptation : boucle d'objet vivant d'une invitation (flamme de fanous, cachet de cire qui brille, sable) sans WebGL : 20-40 frames webp 500 px, canvas 2D. Plus léger qu'un R3F. Ajouter : pause hors écran (IntersectionObserver) et `document.hidden`, ce que le dépôt ne fait pas (boucle rAF permanente).

2. **Parallaxe pointeur par ressorts** — `CanPlayer.tsx` l.29-36, l.163-176 : `useSpring(pointerY,{stiffness:80,damping:18,mass:.6})` → rotateX/Y ±14°/10°, `perspective:1200`. Flottement idle `animate={{y:[0,-18,0]}} duration 5 repeat Infinity` (l.190-192). Adaptation mobile : remplacer le pointeur par `deviceorientation` (demande de permission iOS) ou par le glissement de doigt ; sinon laisser le flottement seul.

3. **Particules R3F conditionnelles** — `src/components/hero/ParticleField.tsx` l.38-60 : `<Sparkles count=40 + 25>`, `dpr={[1,1.5]}`, `antialias:false`, désactivé si `prefers-reduced-motion` OU écran ≤ 640 px (l.39-45) ; chargé en `dynamic(..., {ssr:false})` (`HeroBackground.tsx` l.7). Adaptation : bonne base du garde-fou « pas de Three sauf Prestige » ; chez nous le mobile garde les animations (décision 13/12) → remplacer le test `small` par un test de capacité (cœurs/mémoire/fps mesurés) + AdaptiveQuality existant.

4. **Entrée orchestrée GSAP + scroll Framer sans conflit** — `Hero.tsx` l.66-76 (timeline `.fromTo` en cascade avec chevauchements `"-=0.9"`), règle écrite dans `HeroBackground.tsx` l.45 : « GSAP possède l'opacité (entrée), Framer possède le scale (scroll) » → éviter que deux libs animent la même propriété. Bon principe à reprendre (une propriété = un propriétaire).

5. **Easing premium unique et variants réutilisables** — `src/lib/motion.ts` l.3 `EASE_PREMIUM=[0.16,1,0.3,1]`, `fadeUp/stagger` l.5-57. Equivalent à `--ease-expo` de meridian. Adaptation : un seul jeu d'easings dans `tokens.css` (+ constantes TS) plutôt que des valeurs éparses.

6. **Pipeline de préparation des frames (Python)** — `scripts/process_frames.py` l.1-10 (stratégie), l.59-75 (`chroma_key` distance RGB + feather + médian 3x3), l.85-87 (`even_indices`), l.126-155 (centroïde/bbox sur le pool de toutes les frames, **une seule fenêtre de recadrage fixe pour toutes les frames** → pas de saut de position). Adaptation : très pertinent pour notre script `scripts/demo-videos.ts`/Blender : extraire N frames d'un rendu Blender, découper avec un cadre commun, exporter en webp q85. Idée clé : calculer le cadre sur l'ensemble, jamais frame par frame. (Lu, pas exécuté.)

7. **StickyNav qui apparaît après 85 % du hero** — `src/components/ui/StickyNav.tsx` l.17-21, `AnimatePresence` y:-64. Simple, passif.

Risques fanta : marque Coca-Cola ; double bibliothèque (framer-motion ≈ 30+ Ko gz + gsap) ; `html{scroll-behavior:smooth}` (globals.css l.28) entre en conflit avec Lenis ; cart/modales sans piège de focus lu ; saveurs/couleurs dépendent de frames détourées lourdes (poids non lu) ; `useInView once` partout = pas de reduced-motion explicite côté sections (seul CanPlayer/ParticleField le gèrent).

---

## 2. godzilla (Next 16, GSAP seul, un seul fichier `app/components/Hero.tsx`, 291 l.)

**Ce que ça fait** : hero plein écran où la **position horizontale de la souris** choisit la frame (sur 240) d'une rotation de tête de Godzilla ; nav-pilule en verre, bas de page en barre glassmorphism. Pas de scroll, `overflow:hidden` sur html/body (`globals.css` l.5-8).

Techniques :
1. **Scrub de séquence par pointeur** — `Hero.tsx` l.60-68 : `ratio=(clientX-left)/width; idx=round(ratio*(N-1)); if(idx!==frameRef.current){draw(idx)}` ; écoute sur `window` pour que les overlays ne bloquent pas (le commentaire est dans la copie moana l.60). Adaptation : sur téléphone, remplacer par `pointermove` (touch) ou `touchmove` horizontal sur la carte → « tourner l'objet 3D photo » (écrin, fanous) sans WebGL ; pour nos « quatre modèles photo ». Ne pas le faire en `mousemove` seul.
2. **Dessin cover-fit + chargement paresseux des frames** — l.38-58 : `Math.max(cw/iw, ch/ih)` ; la première image chargée s'affiche (`ready`), ne bloque pas. Même code que meridian/spiderman/travel (voir travel pour la version progressive, meilleure).
3. **Entrée GSAP en trois temps** — l.70-73 : nav y:-18, contenu x:-40, barre du bas y:18, `power3.out`, chevauchement `-=0.45/-=0.55`.

Risques : **charge** : 240 requêtes d'images partent d'un coup (`for` l.50-58), aucune priorité ni limite → mauvais sur 4G (voir technique travel-agency #1) ; `mousemove` inutilisable au toucher ; pas de reduced-motion ; polices en `Georgia`, tailles `0.42rem` (illisible, viole notre minimum 16 px) ; IP Toho. Fichier `moana` : **copie quasi identique** (181 frames, diff = textes/couleurs/`borderRadius`), donc aucune technique supplémentaire.

---

## 3. moana (Next 16, GSAP) — même gabarit que godzilla

Diff réalisé ligne à ligne : seules différences = `FRAME_COUNT=181`, dossier, palette (`#020e1a`, `rgba(0,212,170,…)`), textes, `borderRadius:30px` des boutons, `fontSize` du titre `clamp(3rem,7vw,7rem)`, `lineHeight:0.9`. Les deux commentaires ajoutés l.60 et l.71 (« Window-level listener so nav/overlay elements never block events », « Entrance animations ») sont les seules notes. Rien de plus à en tirer ; voir godzilla. Contenu Disney protégé.

---

## 4. meridian-dev (Next 16, Tailwind 4, GSAP+ScrollTrigger, Lenis, Framer) — immobilier de luxe, 3 séquences pinnées

**Ce que ça fait** : 3 sections canvas pinnées successives (hero 300 frames x 8 écrans, « Client Words » 114 frames x 5, « Our Work » 180 frames x 6), préloader à barre réelle, légendes cinématiques liées à `progress`, grain de pellicule, nav en verre avec indicateur partagé (`layoutId`), compteurs, grille bento.

Techniques :

1. **Lenis ↔ GSAP : un seul ticker, reduced-motion respecté** — `src/hooks/useLenis.ts` l.20-45 : `new Lenis({duration: reduced?0:1.15, smoothWheel: !reduced, touchMultiplier:2})`, `lenis.on("scroll", ScrollTrigger.update)`, `gsap.ticker.add(t=>lenis.raf(t*1000))`, `gsap.ticker.lagSmoothing(0)`, nettoyage correct (la fonction est nommée `tickerFn`, l.37/41). CSS associé : `globals.css` l.51-56 (`html.lenis`, `.lenis-stopped`, `data-lenis-prevent`). Les copies de perfume (l.17-24) et travel (l.30-37) **ont un bug** : `gsap.ticker.remove(lenis.raf)` ne retire pas la lambda anonyme ajoutée → fuite au démontage. Adaptation : prendre la version meridian (tickerFn nommé). Lenis déjà chez nous : vérifier notre propre nettoyage.

2. **Séquence scrub sans re-rendu React + saut des frames identiques** — `src/hooks/useImageSequence.ts` l.49-62 (`if (clamped === lastIdxRef.current) return;`) ; `ScrollSection.tsx` l.66-93 : dans `onUpdate` tout se fait en DOM direct : `bar.style.transform=scaleX(p)`, `textContent` du numéro de chapitre, titre animé par `transition` CSS + `requestAnimationFrame` (opacité/translateY 14 px), et le `chapter` n'est recalculé que s'il change (`lastChapRef`, l.76-77). À l'inverse `HeroSection.tsx` l.94-95 appelle `setActiveTag` à chaque tick (re-rendu React, mauvais). Adaptation : légendes d'invitation (« Bismillah… », nom des mariés) pilotées par `progress` sans `useState`.
   ```
   const ci = CHAPTERS.findIndex(ch => p >= ch.range[0] && p <= ch.range[1]);
   if (ci !== -1 && ci !== lastChapRef.current) { lastChapRef.current = ci; /* mettre à jour le DOM */ }
   ```

3. **Préchargeur lié au chargement réel** — `Preloader.tsx` l.33-52 : barre `scaleX(progress)` ; `useImageSequence.ts` l.95-117 compte aussi `onerror` pour que la barre finisse (l.112-116) ; sortie : barre à 1 puis fondu 0.6 s. Adaptation : afficher « l'enveloppe se prépare » avec progression réelle sur le chargement des premières frames seulement (voir travel #1) plutôt que les 300.

4. **Séquencement de pins** — `app/page.tsx` l.19-21, 28-38 : chaque pin n'est créé qu'après que le spacer du précédent est dans le DOM (états `heroReady`/`testimonialReady`). Piège réel de ScrollTrigger. **Chez nous : pas de pin GSAP (règle CLS=0 → `position: sticky`)** ; donc inutile, mais confirme qu'il faut `ScrollTrigger.refresh()` après chaque changement de hauteur.

5. **Repli mobile / reduced-motion = image fixe** — `HeroSection.tsx` l.119-131 : si `innerWidth<768` ou reduced-motion → une seule image `object-cover` + dégradé + titre, aucune séquence. Adaptation : nos « appareils faibles » (AdaptiveQuality) : même repli (frame 0 ou frame du milieu) ; mais attention, la décision du 13/12 exige les mêmes animations sur téléphone, donc ne l'utiliser que sur détection de faiblesse mesurée, pas sur la largeur.

6. **Grain de pellicule CSS** — `GrainOverlay.tsx` + `globals.css` l.69-90 : div `fixed` 200 %, SVG feTurbulence en data-URI, `opacity:.04`, animation `steps(2)` 0.6 s, `will-change:transform`. Désactivé en reduced-motion (l.209-214). Coût GPU non nul sur Android moyen (couche plein écran fixe 200 %) → à tester CPU x4 ; à utiliser seulement sur la vitrine, pas dans les invitations.

7. **Verre « Apple » multi-couches** — `globals.css` l.172-207 : `.glass-dark/.glass-light` = fond blanc 7-9 %, `backdrop-filter: blur(20-48px) saturate(160-190%)`, ombre intérieure `inset 0 1.5px 0 rgba(255,255,255,.28)`. Coût : `blur(48px)` est très cher sur mobile → plafonner à 16-20 px.

8. **Compteur d'entrée en vue** — `StatsSection.tsx` l.13-36 : rAF + easeOutCubic `1-(1-t)^3`, 1,8 s, `useInView once`. (Travel fait la même chose avec `gsap.to(counter,…onUpdate)`, plus simple.) Interdit chez nous : faux chiffres ; utile pour compte à rebours / nombre d'invités réels.

9. **Dépôt incohérent avec son README** : README parle d'un « manifesto word reveal » (`.word-wrapper/.word-inner`, `globals.css` l.98-110) et d'une « horizontal scroll gallery » ; **le code lu n'a ni l'un ni l'autre** (Projects = grille bento, Process = grille 3 colonnes ; classes CSS orphelines). Ne pas compter dessus.

Risques meridian : `ScrollReveal.tsx` l.37 (return si reduced-motion) mais le wrapper garde `style={{opacity:0}}` (l.62) → **contenu invisible à vie** pour les utilisateurs reduced-motion : bug d'accessibilité à ne pas reproduire ; 3 pins x 5-8 écrans de scroll = énorme ; 594 images ; `@studio-freight/lenis` ET `lenis` en dépendances (doublon) ; `setIsMobile(innerWidth<768)` au montage = flash/CLS SSR ; canvas non DPR-aware (`canvas.width=innerWidth`) = flou sur écrans rétina, mais économise la VRAM.

---

## 5. perfume (Vite + React 19, GSAP, Framer, Lenis, CSS) — marque de parfums « Fruitivo »

**Ce que ça fait** : hero avec 4 parfums, fond/cercles/texte qui changent de couleur en fondu, scène qui glisse, **le flacon « vole » dans la page** pour atterrir dans sa carte « Best Sellers » ; bandeau offres, accordéon d'humeurs, galerie à survol, vagues SVG entre sections.

Techniques :

1. **L'élément héros qui voyage entre deux sections (scrub)** — `src/components/Hero.jsx` l.39-122 : mesure `getBoundingClientRect()` source/destination après `document.fonts.ready` + 650 ms, calcule `x,y,scale` relatifs au centre, puis `gsap.to(flyEl,{x,y,scale,ease:'none',scrollTrigger:{trigger:hero,start:'top top',endTrigger:card,end:'top 140px',scrub:true,onUpdate…}})`. Le vrai élément est animé (pas de clone), la carte de destination est masquée (`opacity:0`) puis révélée `onLeave` ; z-index du hero relevé seulement pendant le trajet (l.97-99). Adaptation : **l'objet de l'invitation (enveloppe, cachet) qui se déplace de l'ouverture vers sa place dans la première section** ; mesurer après fonts/ready, recalculer au resize (le dépôt ne le fait pas : pas d'`invalidateOnRefresh`). Rapide sur mobile (transform seulement).

2. **Variants à direction (AnimatePresence custom)** — `Hero.jsx` l.17-21, 211-224 : `enter/exit` dépendent de `dir` (±100 %), ease `[0.32,0.72,0,1]`. En arabe/RTL il faut **inverser `dir`**. Même schéma que fanta Hero.tsx l.80-90 et spiderman CharactersSection l.95-104.

3. **`useReveal` : révélations groupées avec 3D** — `src/lib/useReveal.js` l.11-48 : un conteneur, plusieurs groupes `{selector,x,y,rotateX,rotateY,scale,perspective,stagger,start}` en `gsap.from` + `ScrollTrigger` ; usage `OfferGallery.jsx` l.59-64 (colonnes gauche x:-80, centre y:-50 scale .9, droite x:+80). Bon modèle de « révélation en éventail ». RTL : inverser le signe de `x`. Reduced-motion : **absent** (à ajouter).

4. **`useTilt` avec `gsap.quickTo`** — `src/lib/useTilt.js` l.18-47 : `quickTo(target,'rotateX',{duration:.45,ease:'power3.out'})` ×3 (rotX, rotY, scale 1.04), `pointermove/leave`. Plus léger que Framer `useSpring` (travel `tilt-card.tsx` l.18-41 en fait pareil). Adaptation : cartes de modèles du catalogue (déjà « cartes animées ») ; non pertinent au toucher.

5. **Accordéon d'images par `flex-grow`** — `MoodSelector.jsx` l.101-127 + `MoodSelector.css` l.69-83 : `flex: 7 1 0%` actif / `1 1 0%` inactif, `transition: flex-grow .7s, background-size .7s`, apparition échelonnée 130 ms par `setTimeout`/`IntersectionObserver` (l.57-80). Adaptation : sélecteur de thèmes/ambiances dans la vitrine ; en mobile passer en pile verticale (hauteur) ; `flex-grow` provoque du layout à chaque frame → coûteux : préférer `grid-template-columns` animé ou limiter à 5-7 éléments.

6. **Loader CSS pur** — `Loader.jsx` l.7-19 + `Loader.css` l.1-75 : phases `loading→exiting→done` par `setTimeout` (1300/2050 ms), sortie `translateY(-100%)` `cubic-bezier(.65,0,.35,1)`, barre CSS 1,1 s ; `body.overflow='hidden'` pendant l'affichage. Zéro JS d'animation. Défaut : **durée fixe, pas liée au chargement réel**.

7. **Bandeau marquee** — `OfferMarquee.css` l.15-23, 59-63 : deux pistes dupliquées, `translateX(0→-50%)` linéaire 26 s, pause au survol, désactivé en reduced-motion. À appliquer tel quel pour un bandeau d'infos (fixe en bas, 46 px) ; en RTL inverser le sens.

8. **Vague SVG de transition** — `MoodSelector.jsx` l.84-94, `OfferGallery.jsx` l.68-78 : `<svg viewBox="0 0 1440 100" preserveAspectRatio="none">` fixé en `top:-60px`. Gratuit en perf, utile entre sections claires/sombres de la vitrine.

9. **Découpe `clip-path` objectBoundingBox** — `Testimonial.jsx` l.66-73 (S-curve) ; `@media (hover:none)` pour révéler l'overlay au toucher (`OfferGallery.css` l.48-53, très bon réflexe).

Risques perfume : `useLenis.js` l.24 fuite (voir meridian #1) ; Vite (pas Next) ; avis chiffrés fictifs (« 4.9 / 2 400+ ») → **interdit chez nous** ; ressources photos de stock ; aucun reduced-motion sauf marquee ; `height 460px` fixe MoodSelector.

---

## 6. spiderman (Next 16, GSAP, Framer) — site film « Brand New Day »

**Ce que ça fait** : préchargeur « rideau qui s'ouvre », hero scroll-scrub 134 frames avec légendes et compte à rebours, sections personnages/costumes avec carrousels, bandes (ticker), CTA et footer eux aussi en séquences (277 frames…).

Techniques :

1. **Hero « sticky + scrub » sans pin** — `app/components/FrameHero.tsx` l.88-103, 131-133 : conteneur `height:600vh` + enfant `sticky top-0 100vh` ; **timeline GSAP avec `scrollTrigger:{start:'top top',end:'bottom bottom',scrub:1.2}`** qui anime un objet `{idx}` (`ease:'none'`, `onUpdate: draw`) ; titre qui s'efface (l.106), 4 légendes en fondu entrée/sortie positionnées en fraction du temps (`at:0.05…0.76`, l.14-19, l.109-114), compte à rebours qui apparaît à 0.5 (l.117-122). **C'est exactement la règle « pas de pin, position: sticky, CLS 0 »** du CLAUDE.md : le seul modèle des 8 dépôts qui y correspond (travel pin dans hero.tsx l.25 ; meridian pin partout).
   ```
   <div style={{height:"600vh"}}> <div className="sticky top-0 ... 100vh"> <canvas/> ...
   tl.to(frameObj.current,{idx:TOTAL-1,ease:"none",duration:1,onUpdate:()=>draw(frameObj.current.idx)},0);
   ```
   Adaptation : séquence d'ouverture/lecture de l'invitation en plein scroll avec 3-4 phrases de légendes en 600 vh (réduire à 300-400 vh sur téléphone). `scrub:1.2` = lissage naturel, plus simple que de lisser soi-même.

2. **Rideau de chargement en deux battants** — `Loader.tsx` l.6-14, 22-48, 51-77 : phases `hold(1600 ms)→split(→2800)→done`, deux panneaux (gauche/droite) à `x:±100 %` en `0.95 s [0.76,0,0.24,1]`, logo en deux moitiés avec halo, ligne de couture verticale et lueur centrale qui s'éteignent à l'ouverture. Adaptation directe : **ouverture de portes/rideaux d'une invitation** (nos « portes ») : deux demi-écrans qui s'écartent, avec la couture dorée ; durée fixe, à lier au chargement réel et à `prefers-reduced-motion` (absent ici).

3. **Compte à rebours à cartes qui « tressautent »** — `QuoteSection.tsx` l.5-23 (hook), l.27-107 (`TimeUnit` : `flip` → `scaleY(.88)` 150 ms quand la valeur change, séparateur central, barre colorée), `tabular-nums`. Adaptation : **compte à rebours « J-xx » de l'invitation** (date du mariage) ; remplacer la date codée en dur (`new Date("2026-07-31T00:00:00")`, l.25 — bug fuseau : sans `Z` ni offset) par la date de l'évènement avec fuseau Algérie (UTC+1) ; chiffres arabes-indiques en AR ; `setInterval 1 s` → ok. Piège : le hook ne remet pas à zéro quand `diff<=0` (reste figé sur l'ancienne valeur).

4. **Carrousel à direction + clavier + auto-avance** — `CharactersSection.tsx` l.95-104 (variants `custom=dir`), l.108-163 (`go`, `startTimer` 2 s qui se réinitialise après action manuelle, flèches clavier), préchargement de toutes les images (l.37-43), mobile/desktop par `matchMedia` (l.20-26) avec deux rendus. Adaptation : galerie de l'invitation ; **ajouter swipe tactile** (absent), inverser en RTL, pause `visibilitychange`.

5. **Ticker infini + ligne de scan + grille « toile »** — `FrameHero.tsx` l.152-184 (bande basse en défilement), l.226-232 ; `globals.css` l.33-37 (`.web-bg` grille repeating-linear-gradient), l.72-75 keyframes `scanline`. Décor pur CSS.

6. **Navbar qui se teinte via `ScrollTrigger.create({start:'top -60', onUpdate})`** — `Navbar.tsx` l.14-26 : écrit `style.background` en direct. Alternative sans ScrollTrigger : IntersectionObserver sentinelle (moins cher).

Risques spiderman : **`ScrollTrigger.getAll().forEach(t=>t.kill())` dans le cleanup** (`FrameHero.tsx` l.127, `CTASection.tsx` l.76, `Footer.tsx` l.73) → détruit TOUS les triggers de la page à chaque démontage d'un composant (bug de cohérence) : utiliser `gsap.context().revert()` ; 3 séquences de 134-277 frames + cinq `new Image()` en boucle sans limite ; `canvas.width = innerWidth` sans DPR ; **pas de Lenis** ici (scroll natif, `scrollIntoView smooth`) ; IP Marvel/Sony (logos « left intro logo.PNG », titre, dates) ; dépendance forte à 600 vh de scroll (fatigue sur mobile) ; `html{scroll-behavior:auto}` ok.

---

## 7. surge (Vite + React 19, R3F + drei + three 0.185, GSAP, Leva) — vitrine d'un vélo 3D

**Ce que ça fait** : un seul `<Canvas>` fixe plein écran, transparent, derrière du contenu HTML de 6 sections (`#scroll-root`, ~750 vh) ; la caméra suit 6 « keyframes » interpolés au scroll ; carrousel de 3 modèles GLB qui glisse en DOM ; préchargeur en anneau SVG.

Techniques :

1. **Caméra pilotée par le scroll via keyframes interpolés** — `src/useScrollCamera.js` l.10-23 (6 keyframes `{position,target,fov}` réglés à la main), l.53-84 (`applyProgress` : index de segment + `gsap.utils.interpolate` pour position/cible/fov), l.86-92 (`ScrollTrigger.create` sur `#scroll-root`, `scrub:1`). La caméra réelle suit en lissage `lerp(0.08)` — `Scene.jsx` l.97-116 (`CameraRig`/`useFrame`) — et le FOV n'est mis à jour que si l'écart > 0.01 (économie de `updateProjectionMatrix`). **Dead-zone de 1 % au départ** (l.45-61) pour que le cadrage du hero reste identique malgré le jitter du scroll. Adaptation : visite de scène 3D Prestige (enveloppe → carte → cachet) en une séquence de keyframes ; seul Prestige charge Three.

2. **Panneau de réglage `?debug=true` (Leva)** — `DebugCameraPanel.jsx` (74 l., lu) : sliders de position/cible/fov, sélecteur de keyframe, bouton qui **imprime la ligne `{position:[…],target:[…],fov:…}` prête à coller** (`formatKeyframe` l.13-17) ; en debug la caméra suit 1:1 (`lerpFactor=1`, `Scene.jsx` l.106). Adaptation : outil de dev excellent pour caler les caméras de nos 13 modèles ; **à garder hors du bundle de prod** (import dynamique sous `?debug`), Leva pèse lourd.

3. **Normalisation d'un GLB inconnu** — `Scene.jsx` l.25-64 : réinitialise échelle/position à l'identité AVANT de mesurer `Box3` (piège « oscillation grand/petit » expliqué l.29-34 : `useGLTF` met en cache la scène et la remonte déjà mise à l'échelle), normalise par la **hauteur** (`TARGET_HEIGHT=1.1`, l.16-21) et pose le modèle sur le sol (`-box.min.y*scale`). Adaptation : tous nos modèles Blender/Poly Haven/Hunyuan arrivent à des échelles différentes → même normalisation avant de poser les caméras.

4. **Ombre de contact en texture radiale** — `Scene.jsx` l.70-95 : `ContactShadows` de drei est invisible sur canvas transparent (multiply) → `CanvasTexture` en dégradé radial + `meshBasicMaterial transparent depthWrite:false toneMapped:false`. Adaptation : ombre sous un objet posé sur un fond HTML (rapide, aucune ombre dynamique, parfait en 4G).

5. **Réglages perf du Canvas** — l.140-150 : `dpr={[1,2]}`, ACES filmic `toneMappingExposure .75`, `fog` noir 9-22, 4 lumières directionnelles + `Environment preset="studio" environmentIntensity={0.4}`, ombre `mapSize 2048`. `useGLTF.preload(...)` x3 (l.184-186) → pour nous : précharger **au repos seulement** et jamais 3 GLB d'un coup. `shadow-mapSize 2048` et `dpr 2` : trop pour Android moyen → 1024 et `[1,1.5]` (comme fanta/travel).

6. **Préchargeur à anneau SVG aux « rayons »** — `Preloader.jsx` l.13-56 : pourcentage affiché qui rattrape une cible (`p+(target-p)*0.08+0.15`), cible gonflée au hasard jusqu'à 90 % puis 100 % à l'évènement `load` ; anneau `strokeDashoffset`, 12 rayons. Honnête (ne dit pas 100 % avant la fin), mais la progression « inventée » entre 0-90 % est cosmétique ; faire plutôt la barre sur le chargement réel des premières frames/GLB. Adaptation : anneau sous forme de sceau/cachet/lanterne. Le `setState` à chaque `rAF` re-rend en permanence → utiliser une ref + `style` direct.

7. **Fondu d'éléments HTML au passage dans la section** — `App.jsx` l.130-155 (`Fade`: `transition-all duration-700` + `IntersectionObserver` via `useSectionInView.js` l.6-22 avec `threshold .45`) ; `useHeroScrollFade` l.5-18 (`setOpacity` sur chaque scroll → re-rendu, à remplacer par une variable CSS écrite directement). Carrousel : `gsap.to(el,{xPercent:-35,opacity:0})` puis changement de GLB puis retour (l.55-91), avec verrou `isSwitchingBike`. Mini « like » avec `back.out(3)` yoyo (`LikeWidget.jsx` l.9-13).

Risques surge : 3 GLB (poids non lu), `three` + `drei` + `leva` = trop lourd pour la vitrine ; **une scène WebGL fixe plein écran sous TOUTE la page** (rendu continu pendant ~750 vh) = coût batterie ; `fixed inset-0 z-2` canvas capte les évènements si `pointer-events` non géré ; Google Fonts via `@import url(...)` dans le CSS (bloquant, hors RGPD) ; faute « Speactra » ; pas de reduced-motion ni fallback sans WebGL.

---

## 8. travel-agency (Next 14, React 18, R3F 8, GSAP, Framer, Lenis) — agence de voyage « Movade »

**Ce que ça fait** : hero 197 frames pinné (nav qui se cache via évènement), formulaire de recherche 3D, sections à révélations GSAP, galerie parallaxe 4 colonnes, « constellation » d'avis flottants, carte du monde en points avec routes animées, préloader vidéo.

Techniques :

1. **Séquence d'images à chargement progressif par lots + repli sur l'image chargée la plus proche** — `components/hero-scroll-canvas.tsx` l.63-106 (3 frames d'amorce → lots de 6 pour les frames 3-29 → lots de 12 jusqu'à la fin, `cancelled` pour annuler), l.108-135 (`tick` rAF : si l'image courante n'est pas prête, cherche jusqu'à 20 frames en arrière, l.123-131), l.54-56 (DPR ≤ 2), `img.decoding="async"` (l.70), `progressRef` partagé (le scroll écrit, le canvas lit). C'est **la meilleure technique de chargement des 8 dépôts** : jamais d'écran blanc, congestion réseau limitée, ordre de priorité cohérent avec le scroll. Adaptation : à copier comme principe pour nos séquences (ouverture d'invitation, phone) : amorce de 3, lots de 6 puis 12, abandon propre au démontage ; ajouter `fetchpriority`/`AbortController`, arrêt du rAF hors écran (le dépôt le laisse tourner en permanence, l.133).

2. **Hero pinné + progression diffusée par évènement** — `components/hero.tsx` l.18-48 : `pin:true, end:"+=180%", scrub:1`, `onUpdate` écrit `progressRef` et émet un `CustomEvent("hero-scroll-progress")` ; la `navbar.tsx` l.36-45 l'écoute pour se cacher entre 0.08 et 0.95 (`gsap.to(nav,{y:-120,opacity:0})`). Titre : mots dans un `overflow-hidden`, `yPercent:120→0` stagger .08 (l.57-71). **Pin = à éviter chez nous** (CLS). Retenir : le motif « mots masqués qui montent » (compatible `SplitText`), et l'idée de découpler par un ref partagé plutôt que par un `useState`.

3. **Particules R3F montées seulement quand visibles** — `components/3d/lazy-depth-scene.tsx` l.12-32 : `IntersectionObserver threshold .1` puis `dynamic(() => import("./depth-scene"),{ssr:false})`, désactivé si reduced-motion ; `depth-scene.tsx` l.7-46 : 400 points `Float32Array`, rotation lente `y`, `dpr [1,1.5]`, `pointer-events-none`. Adaptation : poussière dorée/étincelles derrière un titre ; **ne pas démonter la scène une fois sortie de l'écran** (le dépôt ne le fait pas : `disconnect` puis rendu continu) → ajouter `frameloop="demand"` ou `visible` pour économiser la batterie.

4. **Révélation « rideau » par `clip-path`** — `components/ui/reveal.tsx` l.21-41 : `clipPath:"inset(0 0 100% 0)"`→`inset(0 0 0% 0)`, opacité .4→1, 1 s `power3.out`, `start:"top 85%"`, `gsap.context(...,ref)` + `revert()` au démontage. Léger (compositing seul). RTL ok (vertical). Pas de reduced-motion ici (à ajouter).

5. **Cartes en flou → net** — `why-choose.tsx` l.28-47, `popular-destinations.tsx` l.6-24 : `{opacity:0,y:40,filter:'blur(6px)'}`→net, `delay:i*0.12`. `filter:blur` animé est **coûteux sur Android moyen** → utiliser seulement sur de petits éléments, ou remplacer par opacité+translate.

6. **Compteur GSAP sur objet** — `why-choose.tsx` l.7-26 : `const counter={n:0}; gsap.to(counter,{n:value,onUpdate:()=>el.textContent=…, scrollTrigger…})`. Plus court que le rAF de meridian.

7. **Parallaxe d'image interne (scrub)** — `popular-destinations.tsx` l.27-44 : chaque image `y:-24→+24` (ou 36) en `scrub:true` dans sa carte. Adaptation : profondeur douce dans les cartes de modèles du catalogue.

8. **Galerie parallaxe à 4 colonnes (Framer `useScroll`)** — `parallax-gallery.tsx` l.54-63 : `useTransform(scrollYProgress,[0,1],[0,height*{2,3.3,1.25,3}])`, colonnes décalées, **version mobile séparée en CSS pur** (`hidden md:flex` / `md:hidden`, « no JS branching », l.84-96) avec révélation GSAP. Bonne pratique : pas de `isMobile` en JS.

9. **Accordéon animé en hauteur** — `ui/accordion-item.tsx` l.8-37 : `gsap.to(el,{height:"auto",opacity:1})`/`height:0`, icône `rotate:45`. Pour la FAQ (déjà dépliante chez nous).

10. **Ressorts utiles** — `ui/magnetic-button.tsx` l.23-47 (`spring 150/12/.2`, portée 12 px), `ui/tilt-card.tsx` l.18-41 (rotation ±7° springs 200/20, `transformPerspective:1000`). Constellation d'avis : `constellation-testimonials.tsx` l.30-50 (chaque avatar flotte `[t.y, t.y-12, t.y+8, t.y-6, t.y]` en boucle de 6-8,5 s décalée, devient immobile quand actif).

11. **Préloader vidéo à filet de sécurité** — `components/preloader.tsx` l.14-41 : `<video autoPlay muted playsInline>` webm+mp4, `mix-blend-screen`, sortie à `ended` OU après **5 s** (`failSafe`), **saute si reduced-motion**, `body.overflow:hidden` pendant l'affichage. Le filet de sécurité 5 s et le saut reduced-motion sont à copier ; une vidéo de préchargeur est trop lourde pour 4G.

12. **Carte du monde en points avec trajets animés** — `ui/map.tsx` l.99-101 (`dotted-map` en `useMemo`, SVG), l.188-190 (`pathLength:[0,0,1,1,0]` en boucle), l.214 (`offsetDistance` pour un point qui parcourt la route). Adaptation : trajet de la famille/itinéraire d'un invité vers le lieu (Google Maps externe à côté) ; dépendance `dotted-map` (poids non lu).

13. **Reduced-motion global propre côté CSS** — `app/globals.css` l.49-56 : `*{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}` ; Lenis non créé si reduced (`lenis-provider.tsx` l.15-19). Meilleure base reduced-motion des 8 (mais GSAP/ScrollTrigger continuent : à doubler par `gsap.matchMedia()`).

Risques travel-agency : Next 14/React 18 (pas notre version) ; `navbar.tsx` l.11-31 crée un `gsap.to` à chaque évènement `scroll` (tweens empilés) et les deux branches font la même chose (code mort) ; `hero-scroll-canvas` boucle rAF toujours active ; `pin:true` ; photos de stock et textes de marque fictive ; `dev.log` et `verify-*.js` dans le dépôt (scripts Playwright, non lus) ; `three@0.160` + `drei@9`.

---

## Techniques à NE PAS reprendre (récapitulatif)

- `pin:true` / `anticipatePin` (meridian, travel) → CLS ; utiliser `sticky` (spiderman).
- `mousemove` seul pour piloter une séquence (godzilla/moana) → pas de souris sur téléphone.
- `ScrollTrigger.getAll().forEach(kill)` (spiderman) → utiliser `gsap.context` + `revert`.
- `gsap.ticker.remove(lenis.raf)` (perfume, travel) → fuite ; utiliser une fonction nommée (meridian).
- `setState` dans `onUpdate` du scroll (meridian hero l.95, surge `useHeroScrollFade`) → DOM direct ou variable CSS.
- Wrapper `opacity:0` inline + `return` si reduced-motion (meridian `ScrollReveal`) → contenu invisible.
- `blur(48px)` plein écran et `filter:blur` animé sur mobile.
- Charger N images d'un coup sans limite (godzilla, moana, spiderman, meridian).
- Tailles de police `0.42rem` (godzilla/moana) et avis/chiffres inventés (perfume, travel) : interdits chez nous.
- Aucune copie de contenu/marque : Fanta, Godzilla, Moana, Spider-Man/Marvel.

## Classement des 10 techniques les plus rentables pour notre site

1. **Chargement de séquence progressif par lots + repli sur la frame chargée la plus proche** (travel `hero-scroll-canvas.tsx` l.63-135) — le plus gros gain 4G/mobile, applicable à nos « images pré-calculées ».
2. **Section « sticky » de 300-600 vh + timeline GSAP `scrub:1.2` qui anime un index de frame et des légendes** (spiderman `FrameHero.tsx` l.88-133) — seul modèle compatible avec notre règle « pas de pin, CLS 0 ».
3. **Mises à jour DOM directes dans `onUpdate` (barre `scaleX`, `textContent`, chapitre mémorisé) + saut des frames identiques** (meridian `ScrollSection.tsx` l.66-93, `useImageSequence.ts` l.60) — INP/60 i/s sans re-rendu React.
4. **Lenis ↔ GSAP ticker unique, reduced-motion respecté, nettoyage correct** (meridian `useLenis.ts` l.20-45) + correction du bug de `remove`.
5. **R3F monté à la demande (IntersectionObserver + dynamic import + reduced-motion + dpr [1,1.5] + antialias off)** (travel `lazy-depth-scene.tsx` l.12-32, fanta `ParticleField.tsx` l.38-60) — étincelles/poussière sans Three dans le bundle initial.
6. **Caméra pilotée par keyframes interpolés + lerp 0.08 + dead-zone + panneau `?debug` qui exporte la ligne de keyframe** (surge `useScrollCamera.js` l.10-92, `Scene.jsx` l.97-116, `DebugCameraPanel.jsx` l.13-17) pour la 3D Prestige.
7. **Normalisation GLB par hauteur avec remise à zéro avant mesure + ombre radiale sur canvas transparent** (surge `Scene.jsx` l.25-95) — indispensable pour nos 13 modèles de sources variées.
8. **Rideau de chargement à deux battants avec couture et lueur** (spiderman `Loader.tsx` l.6-104) + filet de sécurité 5 s et saut reduced-motion (travel `preloader.tsx` l.14-41) — pour les portes/ouvertures.
9. **Compte à rebours à cartes qui tressautent** (spiderman `QuoteSection.tsx` l.5-107) en corrigeant fuseau Algérie et le cas « date passée » — contenu réel (date de l'évènement), pas de faux chiffre.
10. **Boucle ping-pong sur canvas à double tampon, avec frame fixe en reduced-motion** (fanta `CanPlayer.tsx` l.89-151) + **cadre de recadrage commun calculé sur toutes les frames** (fanta `scripts/process_frames.py` l.126-155) pour nos flammes/sable/cachets.

Mentions : objet qui voyage entre deux sections par mesure des rectangles (perfume `Hero.jsx` l.39-122), `gsap.quickTo` pour tilt (perfume `useTilt.js`), `clip-path inset` reveal (travel `reveal.tsx`), marquee CSS reduced-motion (perfume `OfferMarquee.css`), `@media (hover:none)` pour révéler les overlays (perfume `OfferGallery.css` l.48-53).
