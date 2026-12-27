/**
 * Coordonnées publiques de la marque.
 * À REMPLACER avant le lancement : numéro WhatsApp, e-mail et réseaux réels.
 */
export const SITE = {
  name: "Lou'lou'a",
  /** Numéro WhatsApp au format international sans + (ex. 213550123456). */
  whatsapp: "213000000000",
  email: "bonjour@louloua.example",
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/",
  /** Paiement BaridiMob / CCP (affiché à l'étape paiement). */
  payment: {
    ccpAccount: "0000000000 clé 00",
    ccpName: "NOM PRÉNOM",
    rip: "00799999000000000000",
    baridimob: "00799999000000000000",
  },
} as const;

/**
 * Vrai dès que les coordonnées d'exemple ci-dessus sont remplacées. Tant que c'est faux, le site
 * n'affiche aucun compte de paiement : personne ne doit envoyer d'argent sur un numéro inventé.
 */
export const SITE_READY = {
  whatsapp: !/^2130+$/.test(SITE.whatsapp),
  email: !SITE.email.endsWith(".example"),
  instagram: new URL(SITE.instagram).pathname !== "/",
  tiktok: new URL(SITE.tiktok).pathname !== "/",
  payment: !/^0+ /.test(SITE.payment.ccpAccount) && !/0{12}$/.test(SITE.payment.rip),
};

export const waLink = (phone: string, text?: string) =>
  `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
