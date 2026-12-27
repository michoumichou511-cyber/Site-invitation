/**
 * Sept façades d'Alger, une par bâtiment (hasard propre à chacun), dessinées par la carte graphique. Une case = une travée × un étage.
 * 0 volets bleus · 1 balcons filants en fer bleu · 2 baies en arc · 3 immeuble à corniches et balcons alternés
 * 4 loggias et climatiseurs · 5 petites fenêtres grillagées de la Casbah · 6 persiennes vertes et linge aux balcons
 */
export const FACADE = /* glsl */ `
vec2 gF, gI; // fwidth(U.xy), posé avant toute sortie anticipée
// rectangle centré : 1 dedans, bord net à un pixel près
float rc(vec2 q, vec2 c, vec2 t){ vec2 e = clamp(.5 - (abs(q - c) - t) * gI, 0., 1.); return e.x * e.y; }
vec3 facade(vec3 mur, vec4 U, float net, out float lum, out vec3 reflet){
  vec2 i = floor(U.xy), q = fract(U.xy) - vec2(.5, 0.), a = gF * .6 + .002;
  float s = floor(fract(U.w * 7.13) * 7.), hz = hh(i + U.w * 91.), hy = hh(i.yx + U.w * 37.);
  vec3 bleu = mix(vec3(.016, .095, .20), vec3(.05, .20, .30), fract(U.w * 31.)), fer = vec3(.02, .07, .13), bois = bleu;
  vec3 verre = mix(vec3(.018, .024, .032), vec3(.05, .055, .06), hz), c = mur; reflet = vec3(0.); lum = 0.;
  vec2 F = vec2(.17, .27); float y0 = .50, volet = 1., arc = 0., balcon = 0.;
  if (s < .5) F = vec2(.15, .25);
  else if (s < 1.5) { F = vec2(.17, .36); y0 = .41; balcon = 1.; }
  else if (s < 2.5) { F = vec2(.17, .30); arc = 1.; volet = 0.; }
  else if (s < 3.5) { F = vec2(.15, .35); y0 = .42; balcon = step(.5, fract((i.x + i.y) * .5)); bois = vec3(.30, .32, .31); }
  else if (s < 4.5) { F = vec2(.33, .30); y0 = .52; volet = 0.; }
  else if (s < 5.5) { F = vec2(.10, .15); y0 = .56; volet = 0.; q.x += (hy - .5) * .25; }
  else { F = vec2(.15, .34); y0 = .42; balcon = step(.55, hy); bois = vec3(.03, .13, .085); }
  // enduit : soubassement plus sombre, bandeau et corniche d'étage, chaînage
  c *= 1. - .22 * (1. - smoothstep(.0, .035 + a.y, q.y)) * net;
  c = mix(c, mur * 1.18, rc(q, vec2(0., .965), vec2(1., .03)) * step(2.5, s) * step(s, 3.5) * net);
  // encadrement clair, puis ombre portée du linteau
  float f = rc(q, vec2(0., y0), F);
  if (arc > .5) f *= 1. - smoothstep(-a.x, a.x, length(vec2(q.x, max(0., q.y - (y0 + F.y - F.x)) * .95)) - F.x);
  c = mix(c, mur * 1.22, max(0., rc(q, vec2(0., y0), F + vec2(.035, .035)) - f) * net * .8);
  c *= 1. - .35 * rc(q, vec2(0., y0 - F.y - .06), vec2(F.x + .03, .03)) * net;
  // vitrage : croisée, rideau, reflet du ciel ; certaines fenêtres ont leurs persiennes fermées
  float ferme = volet * step(.66, hy), croix = max(rc(q, vec2(0., y0), vec2(.008, F.y)), rc(q, vec2(0., y0 + F.y * .35), vec2(F.x, .010)));
  vec3 lame = bois * (.72 + .5 * step(.5, fract(q.y * 22.)));
  vec3 vitre = mix(verre, vec3(.42, .39, .34), step(.6, hz) * smoothstep(.03, .10, abs(q.x)) * .55);
  vitre = mix(vitre, vec3(.45, .44, .42), croix * .8);
  if (s > 3.5 && s < 4.5) vitre = mix(mur * .33, vitre, rc(q, vec2(0., y0 + .02), F * vec2(.55, .8))); // loggia creuse
  c = mix(c, mix(vitre, lame, ferme), f * mix(.55, 1., net));
  reflet = vec3(.30, .36, .42) * f * (1. - ferme) * step(.72, hh(i + 3.)) * .30 * net;
  // chaque immeuble a sa part de fenêtres allumées (de presque aucune aux deux tiers), et des pièces plus ou moins claires
  float plein = .12 + .52 * fract(U.w * 53.7), piece = hh(floor(i / vec2(2., 1.)) + U.w * 17.);
  lum = step(1. - plein, mix(hz, piece, .45)) * f * (1. - ferme) * (1. - croix * .7) * (.35 + .9 * hh(i * 1.7 + U.w * 5.)) * mix(.6, 1., net);
  // persiennes ouvertes de chaque côté
  if (volet > .5) c = mix(c, lame, (rc(q, vec2(F.x + .075, y0), vec2(.06, F.y)) + rc(q, vec2(-F.x - .075, y0), vec2(.06, F.y))) * (1. - ferme) * net);
  if (s > 4.5 && s < 5.5) c = mix(c, fer, f * step(.62, max(fract(q.x * 26.), fract(q.y * 13.))) * net * .8); // grille
  // balcon : dalle claire, ombre dessous, barreaux et main courante en fer bleu
  if (balcon > .5 && i.y > .5) {
    float l = s < 1.5 ? .5 : F.x + .16;
    c = mix(c, mur * 1.1, rc(q, vec2(0., .035), vec2(l, .03)) * net);
    float g = rc(q, vec2(0., .20), vec2(l, .14)) * net;
    c = mix(c, fer, g * max(step(.66, fract(q.x * 24.)) * .85, rc(q, vec2(0., .325), vec2(l, .014))));
    if (s > 5.5 && hz < .5) { // linge qui sèche
      float k = floor((q.x + .5) * 9.), h = hh(vec2(k, i.y + U.w * 50.));
      vec3 t = h < .45 ? vec3(.80, .78, .74) : h < .6 ? vec3(.45, .06, .05) : h < .75 ? vec3(.05, .20, .42) : vec3(.62, .40, .08);
      c = mix(c, t, g * step(.18, fract((q.x + .5) * 9.)) * step(.2, h) * step(.12 + .1 * h, q.y));
    }
  }
  c *= 1. - .30 * rc(q, vec2(0., .985), vec2(.5, .02)) * net * step(.5, balcon);
  // climatiseur : caisson clair et sa grille ronde
  if (hy < (s > 3.5 && s < 4.5 ? .42 : .14) && i.y > .5) {
    vec2 o = q - vec2(.40, .28);
    c = mix(c, vec3(.62, .62, .59), rc(o, vec2(0.), vec2(.075, .07)) * net);
    c = mix(c, vec3(.08), (1. - smoothstep(.040, .046, length(o * vec2(1., 1.05)))) * net * .8);
  }
  // rez-de-chaussée des immeubles : arcades ou boutiques et leur store
  if (i.y < .5 && U.z < 3.4 && s > .5 && s < 4.5) {
    float r = .37, o = arc > .5 || s > 2.5 ? 1. - smoothstep(-a.x, a.x, max(abs(q.x) - r, length(vec2(q.x, max(0., q.y - .50) * .95)) - r)) : rc(q, vec2(0., .36), vec2(.40, .36));
    vec3 fond = mix(vec3(.030, .026, .024), vec3(.36, .37, .37) * (.8 + .3 * step(.5, fract(q.y * 26.))), step(.62, hz) * step(s, 1.5));
    c = mix(mur * .98, fond, o * mix(.6, 1., net)); lum = o * step(hz, .34) * .26 * (.5 + hy);
    vec3 t = hy < .33 ? vec3(.36, .045, .035) : hy < .66 ? vec3(.03, .15, .09) : vec3(.03, .12, .28);
    if (s < 1.5) c = mix(c, mix(t, vec3(.70, .68, .62), step(.5, fract(q.x * 9.))), rc(q, vec2(0., .80), vec2(.44, .07)) * net);
  }
  return c;
}`;
