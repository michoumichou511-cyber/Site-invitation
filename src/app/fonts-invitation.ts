import { Aref_Ruqaa, Marcellus, Pinyon_Script, Tajawal } from "next/font/google";

// Polices des invitations, seules dans ce fichier : importer celles du site avec elles fait
// télécharger deux fois la même. Budget < 150 Ko : graisses limitées, l'arabe se charge à l'usage.

export const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-marcellus",
});

/** Tajawal allégée pour les invitations (2 graisses). */
export const tajawalInvitation = Tajawal({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-tajawal",
});

export const pinyonScript = Pinyon_Script({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-pinyon",
});

export const arefRuqaa = Aref_Ruqaa({
  weight: "400",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
  variable: "--font-aref-ruqaa",
});
