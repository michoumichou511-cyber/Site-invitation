# Prompts photos pour « Le Voyage » (à générer avec Gemini ou un autre générateur)

À quoi elles servent : chaque photo devient une scène du voyage. Je calcule sa carte de profondeur (Depth Anything V2, licence libre),
je la transforme en relief dans Blender, et la caméra avance dedans quand le visiteur fait défiler. Les photos « matière » remplacent
mes motifs fabriqués (zellige, bois, plâtre) par de vraies surfaces. Les planches d'objets me servent à modéliser en 3D fidèlement.

## Règles à respecter (important pour que ça marche)
1. **Format portrait 3:4, le plus grand possible** (4K si l'outil le permet : 3072×4096). Jamais en dessous de 2048×2730.
2. **Aucun texte, aucune personne, aucun animal** dans les photos (les prénoms sont ajoutés par le site ; une personne ferait un relief raté).
3. **Même axe, même hauteur de caméra, même lumière** pour les photos 1 à 6 : vue de face, centrée, symétrique, à hauteur d'yeux (1,5 m).
   Si l'outil le permet, **joins la photo 1 comme référence** pour les suivantes et écris : « garde exactement la même porte, les mêmes
   matières, la même palette et la même lumière que l'image jointe ».
4. **Ne retouche pas** (pas de filtre, pas d'agrandissement par IA qui lisse) : je veux le grain et les défauts, ce sont eux qui font le réel.
5. Génère **4 variantes** de chaque et garde la plus nette. Si un détail est faux (mains, symétrie cassée, motifs flous), relance.
6. Nomme les fichiers comme indiqué et dépose-les dans `design/references/voyage/` (dis-moi quand c'est fait).

## Bloc commun (à coller à la fin de CHAQUE prompt)
```
Photorealistic architectural photograph, shot on a full-frame mirrorless camera with a 35mm lens at f/4, ISO 400, RAW look, tack-sharp
focus across the whole frame, natural fine film grain, ultra high resolution, 4K, 3:4 portrait, extreme micro-detail on every material,
physically accurate light and reflections, centered symmetrical one-point perspective, camera at eye level (1.5 m).
Color palette: deep midnight blue (#0b1a3a) moonlight ambience, warm brass-gold lantern light (#e3a857), creamy limewashed walls,
dark walnut wood, cobalt-blue and cream zellige.
Strictly NO text, NO letters, NO numbers, NO logos, NO watermark, NO signature, NO people, NO animals, NO cars, NO modern objects,
NO neon, NO cartoon, NO CGI look, NO plastic look, NO oversaturated colors, NO blur, NO fisheye distortion.
```

---

## A. Les 6 scènes du voyage (dans l'ordre du défilement)

### 1. `01-ruelle-porte.png` : la ruelle et la porte (chapitre 1)
```
A narrow ancient alley of the Casbah of Algiers at night, seen perfectly head-on, converging toward a heavy double-leaf walnut door at the
end. The door is framed by a weathered ochre stone surround with a horseshoe-arch molding above; it is studded with hundreds of
hand-forged brass nails arranged in a diamond lattice of carved wooden slats; an ornate brass ring knocker hangs on an eight-pointed
star plate. The left leaf is slightly ajar and a thin vertical ribbon of warm golden light spills out and glows on the wet cobblestones.
The side walls are hand-limewashed lime plaster with fine cracks, patina and subtle moisture stains. The lower 75 cm of the walls is
covered with cobalt-blue, turquoise and cream hand-cut zellige tiles finished with a thin brass line. Above the door a carved cedar
wooden overhanging upper floor (encorbellement) rests on cedar corbels and shows three small mashrabiya lattice windows glowing amber.
Two wrought-iron wall brackets carry brass eight-sided lanterns whose warm light creates soft pools on the walls. Two large terracotta
jars stand either side of the door. A crescent moon and a few stars in a deep blue sky above. The cobblestones are wet and reflect the
lantern light.
```

### 2. `02-seuil.png` : le seuil (chapitre 2, on passe la porte)
```
Same alley door as the reference image (same walnut door, same brass nails, same stone frame), now photographed from one step in front of
the doorstep with both door leaves wide open. Through the opening we see a glowing courtyard bathed in warm golden candlelight, with a
distant fountain and arches. The two open door leaves frame the view on the left and right in sharp detail, showing the diamond lattice
and brass nails from the inside. Warm light spills onto the worn stone threshold and the first cobblestones, a few jasmine petals on
the ground. Cold moonlight on the outer wall, warm light inside: strong contrast between cool blue and warm gold.
```

### 3. `03-patio.png` : le patio à fontaine (chapitre 3)
```
Inner courtyard (wast ed-dar) of a traditional Algerian Casbah house at night, perfectly symmetrical, seen from the entrance axis.
A central octagonal white marble fountain with gently flowing water reflecting warm light, floating rose and jasmine petals on the water.
Around it, horseshoe arches on slender white marble columns with carved capitals, finely carved plaster arabesque (gypsum fretwork) above
the arches, lower walls covered in cobalt-blue and cream zellige, a floor of polished terracotta and white marble tiles in a geometric
pattern. Potted jasmine, an orange tree in a glazed pot, brass lanterns and white candles on the ground casting warm pools of light.
An open sky of deep midnight blue with a crescent moon above the courtyard. Warm gold light inside, cool blue moonlight from above.
```

### 4. `04-salon.png` : le salon et la table (chapitre 4)
```
Traditional Algerian reception hall at night, seen in the axis of a long wedding table. A long table dressed with white embroidered linen,
gold-rimmed porcelain plates, crystal glasses, tall brass candlesticks with lit candles, and low bouquets of white roses, jasmine and
eucalyptus. Behind it, a wall of carved white plaster arabesques with a horseshoe-arch niche, a ceiling of painted cedar beams, a floor of
geometric zellige mosaic. Low banquettes with embroidered cushions along the side walls. Everything lit only by candles and brass
lanterns: warm, intimate, golden, with soft reflections on the polished brass and glass. Deep blue night visible through a small
mashrabiya window. Perfect symmetry, the vanishing point at the center of the far wall.
```

### 5. `05-ecrin-table.png` : l'écrin posé sur la table (chapitre 5)
```
Macro photograph at 85mm f/2.8 of a round engraved brass tray on a wedding table, holding an open deep-burgundy velvet ring box
containing two polished 18-carat gold wedding bands with a tiny diamond on one, tiny jasmine petals scattered around, a sprig of
eucalyptus. In the soft out-of-focus background (creamy bokeh) a candlelit table with warm golden lights and blurred white flowers.
The gold rings catch the candlelight with crisp specular highlights. Shallow depth of field but the rings and the velvet texture
perfectly sharp, every fibre of the velvet visible.
```

### 6. `06-carte.png` : la carte vierge (chapitre 6, arrivée)
```
Top-down flat lay of a blank rectangular wedding invitation card in thick cream cotton paper with softly deckled torn edges, a thin
gold-foil border and an arabesque eight-pointed-star (khatem) pattern in gold foil in the four corners; the large center is completely
EMPTY, smooth, with no writing at all, ready for text. A small burgundy wax seal with an eight-pointed star imprint rests at the bottom
center. The card lies on a dark walnut surface with a fine wood grain, a sprig of jasmine and a few petals on one corner, soft warm
candlelight from the upper left with a gentle realistic shadow. Perfectly flat and square to the camera, no perspective.
```

---

## B. Surfaces « matière » (vues à plat, pour remplacer mes motifs fabriqués)
Pour celles-ci, remplace le bloc commun par : *« flat orthographic top-down photograph, perfectly frontal, even diffuse lighting,
no shadows, no perspective, square 1:1, 4096×4096, seamless tileable texture, ultra detailed, NO text, NO objects »*.

### 7. `07-zellige.png`
```
Authentic hand-cut zellige tile wall from Algiers, glazed ceramic in cobalt blue, turquoise, cream white and thin black-and-gold outlines,
a geometric eight-pointed-star (khatem) pattern repeating, tiny irregularities between the tiles, glossy glaze with subtle crazing and
slightly uneven grout lines, realistic age.
```
### 8. `08-bois-porte.png`
```
Carved dark walnut door panel with a diamond lattice of raised slats and hand-forged brass round-head nails at each intersection, visible
wood grain, tool marks, slight wear and darker patina around the edges, aged brass with fine scratches and a warm tarnish.
```
### 9. `09-mashrabiya.png`
```
Turned cedar-wood mashrabiya lattice screen, tiny spindles forming a regular geometric grid, warm honey-brown wood with age patina,
backlit by warm amber light so the openings glow.
```
### 10. `10-platre-sculpte.png`
```
Carved white gypsum plaster panel with deep arabesque and floral relief, eight-pointed star medallions, soft cream tone, crisp shadows
in the carved recesses (light from the upper left), hand-made imperfections.
```

---

## C. Planches d'objets (pour que je les modélise fidèlement en 3D)
Pour celles-ci : fond **blanc pur**, objet seul, **4 vues dans la même image** (face, côté, dos, dessus), éclairage doux et uniforme,
mêmes proportions sur les 4 vues. Remplace le bloc commun par : *« product reference sheet, pure white seamless background, soft even
studio lighting, orthographic views, 4K, ultra detailed, NO text, NO labels, NO people »*.

### 11. `11-fanous.png`
```
Four orthographic views (front, side, back, top) of the same hand-made eight-sided Algerian brass lantern (fanous): carved and pierced
brass panels with eight-pointed-star arabesques, amber glass behind each panel, a domed bulb-shaped roof with a finial, a ring handle,
a stepped octagonal base. Warm polished brass with fine tool marks, lit candle inside giving an amber glow through the pierced panels.
```
### 12. `12-jarre.png`
```
Four orthographic views of the same large hand-thrown terracotta water jar (jarre kabyle): round belly, narrow neck, rolled lip, small
foot, warm ochre-red clay with a few darker burnt spots, fine geometric black-and-ochre painted bands around the shoulder, visible
potter's wheel marks, slight irregularities.
```
### 13. `13-heurtoir.png`
```
Four views of the same antique brass door knocker: a ring about 12 cm wide hanging from a decorative eight-pointed-star backplate with
a small raised dome and four rivets, hand-cast brass with warm tarnish, fine engraved arabesque lines, scratches and wear on the ring.
```
### 14. `14-ecrin.png`
```
Four orthographic views of the same rectangular deep-burgundy velvet ring box, open at 100 degrees: padded cream satin interior with a
slit holding two gold wedding rings, a thin gold hinge, rounded corners, visible velvet pile texture and a fine gold piping edge.
```

---

## Ce que je fais ensuite avec les photos
1. Cartes de profondeur (Depth Anything V2, déjà installé) pour les photos 1 à 6.
2. Relief dans Blender : chaque photo devient 2 à 3 plans de profondeur, la caméra les traverse (effet « glissement » du voyage), et j'ajoute
   de la vraie 3D autour (porte qui s'ouvre, lumière, pétales) pour que ce ne soit pas qu'une photo qui bouge.
3. Surfaces 7 à 10 : appliquées sur mon décor modélisé (zellige, bois, moucharabieh, plâtre) à la place des motifs fabriqués.
4. Planches 11 à 14 : modélisation fidèle dans Blender avec le skill `blender-image-to-3d`, comparée à la photo à chaque tour.
5. Contrôle beauté + UX avec les skills, puis intégration au site.

**Priorité si tu veux aller vite : 1, 3 et 6 d'abord**, puis 7 et 11.

Note de licence : les images générées par toi sont les tiennes (vérifie les conditions de ton générateur pour l'usage commercial). Je n'utilise ni photos
trouvées sur internet, ni le modèle Apple SHARP (licence recherche seulement).
