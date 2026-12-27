// Le téléphone et son invitation : du HTML net, posé devant la 3D. Tout dépend du défilement, sauf le compte à rebours.
// Décors : les cartes Canva du site (public/canva), sans texte dans l'image.
import { FETE } from "./textes.js";
import { calme, doux, entre, ouverture } from "./temps.js";

const $ = (s, d = document) => d.querySelector(s);
const fond = (f) => `<img class="fond" src="/canva/${f}.webp" alt="" draggable="false">`;
const noms = (T) => `<p class="noms"><span>${T.prenoms[0]}</span><i>${T.et}</i><span>${T.prenoms[1]}</span></p>`;
const epingle = '<path d="M0 0c-7-9-11-14-11-20a11 11 0 0 1 22 0c0 6-4 11-11 20z" fill="#6b1224"/><circle cy="-20" r="4.2" fill="#fffdf9"/>';
const carte = `<svg class="carte" viewBox="0 0 220 110" preserveAspectRatio="xMidYMid slice"><path fill="#ece4d3" d="M0 0h220v110H0z"/><path fill="#a9cbd6" d="M0 0h220v14c-30 10-48 4-72 13S96 36 70 31 22 40 0 34z"/><path fill="#c5d3a8" d="M150 62l34-8 10 26-36 9zM14 78l26-7 7 19-27 8z"/>
<g fill="#ddd1ba"><path d="M10 48l24-3 3 16-25 5zM44 43l26 1-1 17-24-1zM80 45l28-5 4 15-30 6zM120 38l24-7 6 15-26 9zM158 28l30-7 6 18-30 8zM56 70l28 1-2 22-24 3zM94 68l32-7 6 20-34 9zM100 96l32-8 5 22h-34zM170 92l40-12 6 20-42 12zM200 24l20-5v20l-16 4z"/></g>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path id="q" d="M-4 41c28 6 48-4 76-3s52-8 78-17 48-9 74-15M40 114c0-26 2-48 2-76M-4 72c44-10 88-4 130-16s62-16 98-26M88 114c2-26 2-50 4-74M140 114c-4-28-12-52-22-82M200 114c-8-30-14-62-22-96" stroke="#fffdf9" stroke-width="5"/><path d="M42 104c0-14 0-24 1-37 32-3 58-3 84-11" stroke="#045588" stroke-width="4" class="route"/></g>
<circle cx="42" cy="104" r="5" fill="#045588" stroke="#fffdf9" stroke-width="2"/><g transform="translate(128 57)">${epingle}</g></svg>`;

export function monterTelephone(T) {
  const t = T.tel, ligne = (cls) => ([a, b]) => `<li class="${cls}"><b>${a}</b><span>${b}</span></li>`;
  const couverture = `${fond("mariage/carte")}<div class="zone"><p class="petit">${t.convie}</p>${noms(T)}<p class="jour">${T.date}</p><p class="geste">${t.ouvrir}</p></div>`;
  const page = (nom, art, corps) => `<section class="page ${nom}">${fond(art)}<div class="zone">${corps}</div></section>`;
  $("#telephone").setAttribute("aria-label", t.resume);
  $("#ecran").innerHTML = [
    page("accueil", "mariage/page", `<p class="petit">${t.accueil}</p>${noms(T)}<p class="jour">${T.date}</p><ol class="rebours">${t.unites.map((u) => `<li><b>0</b><span>${u}</span></li>`).join("")}</ol>`),
    page("programme", "mariage/page", `<h3>${t.programme}</h3><ol>${t.moments.map(ligne("moment")).join("")}</ol>`),
    page("fetes", "henne/page", `<h3>${t.fetes}</h3><ol>${t.jours.map(ligne("fete")).join("")}</ol>`),
    page("reponse", "mariage/page", `<div class="demande"><p class="petit">${t.invite}</p><h3>${t.question}</h3><p class="bouton oui">${t.oui}</p><p class="bouton non">${t.non}</p></div><div class="merci"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/><path d="M14 25l7 7 14-15"/></svg><h3>${t.merci}</h3><p>${t.recu}</p><p class="places">${t.places}</p></div><i class="doigt"></i>`),
    page("lieu", "mariage/page", `<h3>${t.lieu}</h3>${carte}<p class="salle">${t.salle}</p><p>${t.ville}</p><p class="bouton oui">${t.route}</p>`),
    `<section class="page message"><div class="tete"><i>${T.prenoms[0][0]}</i><b>${t.groupe}</b><span>WhatsApp</span></div><div class="fil"><div class="bulle"><p>${t.message}</p><div class="apercu"><div class="vignette">${fond("mariage/carte")}${noms(T)}</div><b>${T.prenoms[0]} ${T.et} ${T.prenoms[1]}</b><span>${t.carte}</span></div><p class="lien" dir="ltr">${t.lien}</p></div></div><div class="saisie"><span>${t.saisie}</span></div></section>`,
    `<div class="couverture battant un">${couverture}</div><div class="couverture battant deux">${couverture}</div>`,
  ].join("");

  const pages = [...document.querySelectorAll("#ecran .page")], battants = document.querySelectorAll(".battant"), chiffres = document.querySelectorAll(".rebours b"), tel = $("#telephone"), sens = T.dir === "rtl" ? -1 : 1;
  const reponse = $(".reponse"), oui = $(".oui", reponse), doigt = $(".doigt"), dedans = $(".accueil .zone");
  const PASSAGES = [6.5, 7.5, 8.5, 9.5, 10.5];
  const pose = (n, f) => { if (n.style.transform !== f) n.style.transform = f; };

  const compter = () => {
    const s = Math.max(0, Math.floor((new Date(FETE) - Date.now()) / 1000));
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => { chiffres[i].textContent = i ? String(v).padStart(2, "0") : v; });
  };
  compter(); setInterval(compter, 1000);

  return function (s) {
    const { e, i, q } = s;
    // la carte s'ouvre en même temps que la porte
    const o = ouverture(s);
    tel.classList.toggle("ouvert", o >= 1);
    dedans.style.opacity = entre(0.35, 0.95, o);
    battants.forEach((b, k) => pose(b, o ? `perspective(900px) rotateY(${(k ? 1 : -1) * o * 105}deg)` : "none"));
    // les pages défilent comme dans une vraie invitation
    const f = PASSAGES.reduce((n, a) => n + (calme ? +(e > a) : doux(entre(a - 0.17, a + 0.17, e))), 0);
    pages.forEach((p, n) => { const d = n - f; p.style.visibility = Math.abs(d) < 1 ? "visible" : "hidden"; pose(p, d ? `translate3d(0,${(d * 100).toFixed(2)}%,0)` : "none"); });
    // thé : le doigt arrive, touche « Je viens », la réponse est confirmée
    const v = i === 9 ? q : i > 9 || e > 9 ? 1 : 0, vient = doux(entre(0.05, 0.3, v)), touche = entre(0.3, 0.36, v) * (1 - entre(0.4, 0.46, v)), fait = doux(entre(0.46, 0.58, v));
    pose(doigt, `translate(${sens * (1 - vient) * 60}%,${(1 - vient) * 160}%) scale(${1 - touche * 0.25})`);
    doigt.style.opacity = vient * (1 - entre(0.44, 0.5, v));
    pose(oui, touche ? `scale(${1 - touche * 0.05})` : "none");
    reponse.style.setProperty("--fait", fait);
    tel.style.setProperty("--route", doux(entre(9.75, 10, e)));
    tel.classList.toggle("envoi", e > 10.6);
  };
}
