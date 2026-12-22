"use client";

import "leaflet/dist/leaflet.css";
import type { Map as Carte, Marker } from "leaflet";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  ALGER,
  chercherLieux,
  lienGoogle,
  lieuAuPoint,
  pointDuLien,
  type Lieu,
  type Point,
} from "@/lib/lieux";
import { ghostBtn, inputClass, primaryBtn, secondaryBtn } from "./fields";

export type PlaceChoice = { venueName: string; address: string; mapsUrl: string };

const REPERE = `<svg viewBox="0 0 40 52" width="40" height="52" aria-hidden="true"><path d="M20 1C9.5 1 1 9.4 1 19.8 1 33.6 20 51 20 51s19-17.4 19-31.2C39 9.4 30.5 1 20 1Z" fill="#045588" stroke="#fff" stroke-width="2"/><circle cx="20" cy="19.5" r="7" fill="#fff"/></svg>`;

const Epingle = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-5 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
  >
    <path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z" />
    <circle cx="12" cy="9" r="2.5" />
  </svg>
);

const Viseur = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-5 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="6" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
  </svg>
);

/** Bouton « Chercher sur la carte » : ouvre la recherche, puis remplit nom, adresse et lien. */
export function PlacePicker({
  value,
  onPick,
}: {
  value: PlaceChoice;
  onPick: (v: PlaceChoice) => void;
}) {
  const t = useTranslations("order.place");
  const [ouvert, setOuvert] = useState(false);
  const choisi = pointDuLien(value.mapsUrl);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={`${secondaryBtn} w-full gap-2`}
        onClick={() => setOuvert(true)}
      >
        <Epingle />
        {choisi ? t("change") : t("open")}
      </button>
      <p role="status" className={`text-sm ${choisi ? "font-bold text-zellige" : "text-ink-soft"}`}>
        {choisi ? t("saved") : t("intro")}
      </p>
      {ouvert && (
        <Fenetre
          value={value}
          fermer={() => setOuvert(false)}
          choisir={(v) => {
            onPick(v);
            setOuvert(false);
          }}
        />
      )}
    </div>
  );
}

function Fenetre({
  value,
  fermer,
  choisir,
}: {
  value: PlaceChoice;
  fermer: () => void;
  choisir: (v: PlaceChoice) => void;
}) {
  const t = useTranslations("order.place");
  const titre = useId();
  const dialogue = useRef<HTMLDialogElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const carte = useRef<Carte | null>(null);
  const repere = useRef<Marker | null>(null);
  const attente = useRef<AbortController | null>(null);
  const [depart] = useState(() => pointDuLien(value.mapsUrl));
  const dernier = useRef<Point | null>(depart);
  const [texte, setTexte] = useState(depart ? "" : value.venueName);
  const [liste, setListe] = useState<Lieu[] | null>(null);
  const [etat, setEtat] = useState<"" | "cherche" | "erreur" | "position">("");
  const [lieu, setLieu] = useState<Lieu | null>(
    depart && { ...depart, nom: value.venueName, adresse: value.address },
  );

  // Nom affiché sur l'invitation : celui du lieu trouvé, modifiable (« Chez les Haddad »…).
  const [nom, setNom] = useState(value.venueName);

  /** Pose le repère ; sans nom connu, on demande l'adresse du point touché. */
  const poser = useCallback((p: Point, connu?: Lieu, zoom?: number) => {
    // Connexion lente : le choix compte même si la carte n'est pas encore chargée.
    dernier.current = p;
    const m = carte.current;
    if (m) {
      repere.current?.setLatLng(p).addTo(m);
      if (zoom) m.setView(p, zoom);
    }
    setListe(null);
    setEtat("");
    attente.current?.abort();
    if (connu) {
      setNom(connu.nom);
      return setLieu(connu);
    }
    setLieu({ ...p, nom: "", adresse: "" });
    const c = (attente.current = new AbortController());
    lieuAuPoint(p, c.signal)
      .then((l) => l && setLieu({ ...p, nom: "", adresse: adresseDe(l) }))
      .catch(() => {}); // sans adresse, le point suffit
  }, []);

  useEffect(() => {
    const d = dialogue.current!;
    d.showModal();
    const avant = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    let fini = false;
    void import("leaflet").then(({ default: L }) => {
      if (fini || !zone.current) return;
      const p = dernier.current;
      const m = L.map(zone.current, { zoomControl: false, attributionControl: true }).setView(
        p ?? ALGER,
        p ? 16 : 11,
      );
      m.attributionControl.setPrefix(false);
      L.control.zoom({ position: "topright" }).addTo(m);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        referrerPolicy: "strict-origin-when-cross-origin",
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(m);
      const r = L.marker(p ?? ALGER, {
        draggable: true,
        keyboard: false,
        icon: L.divIcon({ html: REPERE, className: "", iconSize: [40, 52], iconAnchor: [20, 51] }),
      });
      carte.current = m;
      repere.current = r;
      if (p) r.addTo(m);
      // De loin, un doigt couvre tout un quartier : on s'approche pour pouvoir corriger.
      m.on("click", (e) => poser(e.latlng, undefined, m.getZoom() < 15 ? 16 : undefined));
      r.on("dragend", () => poser(r.getLatLng()));
    });
    return () => {
      fini = true;
      attente.current?.abort();
      carte.current?.remove();
      carte.current = null;
      document.documentElement.style.overflow = avant;
    };
  }, [poser]);

  // Recherche pendant la frappe, un appel à la fois.
  useEffect(() => {
    const q = texte.trim();
    if (q.length < 3) return;
    const p = pointDuLien(q);
    const c = new AbortController();
    const delai = setTimeout(() => {
      if (p) return poser(p, undefined, 17);
      setEtat("cherche");
      const m = carte.current?.getCenter();
      chercherLieux(q, m ? { lat: m.lat, lng: m.lng } : ALGER, c.signal)
        .then((l) => {
          setListe(l);
          setEtat("");
        })
        .catch(() => !c.signal.aborted && setEtat("erreur"));
    }, 400);
    return () => {
      clearTimeout(delai);
      c.abort();
    };
  }, [texte, poser]);

  const maPosition = () =>
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => poser({ lat: coords.latitude, lng: coords.longitude }, undefined, 17),
      () => setEtat("position"),
      { enableHighAccuracy: true, timeout: 10_000 },
    );

  return (
    <dialog
      ref={dialogue}
      aria-labelledby={titre}
      onClose={fermer}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-[#0b1230] text-ink backdrop:bg-ink/60 sm:m-auto sm:h-[min(46rem,92dvh)] sm:max-w-2xl sm:rounded-card"
    >
      <div className="flex h-full flex-col">
        <div className="relative z-20 space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id={titre} className="font-display text-xl">
              {t("title")}
            </h2>
            <button type="button" className={ghostBtn} onClick={fermer}>
              {t("close")}
            </button>
          </div>
          <div className="relative">
            <input
              type="search"
              autoFocus
              enterKeyHint="search"
              autoComplete="off"
              className={inputClass}
              value={texte}
              maxLength={300}
              placeholder={t("placeholder")}
              aria-label={t("search")}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault(); // ne pas envoyer le formulaire de commande
                if (liste?.[0]) poser(liste[0], liste[0], 17);
              }}
              onChange={(e) => {
                setTexte(e.target.value);
                if (e.target.value.trim().length < 3) setListe(null);
              }}
            />
            {liste && (
              <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-[45dvh] overflow-y-auto rounded-field border border-wall bg-[#141c40] shadow-lg">
                {liste.map((l) => (
                  <li key={`${l.lat},${l.lng},${l.nom}`} className="border-b border-wall">
                    <button
                      type="button"
                      className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-start hover:bg-white/10"
                      onClick={() => poser(l, l, 17)}
                    >
                      <span className="text-sea">
                        <Epingle />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">
                          <bdi>{l.nom}</bdi>
                        </span>
                        <span className="block text-sm text-ink-soft">
                          <bdi>{l.adresse}</bdi>
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
                <li className="space-y-1 px-3 py-3 text-sm text-ink-soft">
                  <p>{liste.length ? t("notListed") : t("none")}</p>
                  <a
                    className="inline-flex min-h-12 items-center font-bold text-sea underline"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(texte)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("google")}
                  </a>
                </li>
              </ul>
            )}
          </div>
          <p
            role="status"
            className={`min-h-6 text-sm ${lieu?.zone && !etat ? "font-bold text-sea" : "text-ink-soft"}`}
          >
            {etat === "cherche"
              ? t("searching")
              : etat === "erreur"
                ? t("error")
                : etat === "position"
                  ? t("noPosition")
                  : lieu
                    ? t(lieu.zone ? "wide" : "adjust")
                    : t("tip")}
          </p>
        </div>
        <div className="relative isolate z-0 min-h-0 flex-1">
          <div ref={zone} dir="ltr" className="absolute inset-0" />
          <button
            type="button"
            onClick={maPosition}
            className="absolute start-3 bottom-8 z-[1000] flex min-h-12 items-center gap-2 rounded-full border border-wall bg-[#0b1230] px-4 font-bold text-sea shadow-lg"
          >
            <Viseur />
            {t("mine")}
          </button>
        </div>
        <div className="space-y-3 border-t border-wall p-4">
          {lieu && (
            <div className="space-y-1.5">
              <label htmlFor={`${titre}-nom`} className="block font-bold">
                {t("name")}
              </label>
              <input
                id={`${titre}-nom`}
                className={inputClass}
                dir="auto"
                maxLength={120}
                value={nom}
                onChange={(e) => setNom(e.target.value)}
              />
              <p className="line-clamp-2 text-sm text-ink-soft" dir="auto">
                {lieu.adresse || `${lieu.lat.toFixed(5)}, ${lieu.lng.toFixed(5)}`}
              </p>
              <a
                className="inline-flex min-h-12 items-center text-sm font-bold text-sea underline"
                href={lienGoogle(lieu)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("check")}
              </a>
            </div>
          )}
          <button
            type="button"
            disabled={!lieu}
            className={`${primaryBtn} w-full`}
            onClick={() =>
              lieu &&
              choisir({
                venueName: nom.trim(),
                address: lieu.adresse || value.address,
                mapsUrl: lienGoogle(lieu),
              })
            }
          >
            {lieu ? t("confirm") : t("choose")}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Rue et quartier ; le nom du point voisin n'est utile que si l'adresse est trop courte. */
const adresseDe = (l: Lieu) =>
  (l.adresse.includes(",") ? l.adresse : [l.nom, l.adresse].filter(Boolean).join(", ")).slice(
    0,
    200,
  );
