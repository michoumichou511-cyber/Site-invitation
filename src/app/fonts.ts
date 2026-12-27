import { Marcellus, Pinyon_Script, Reem_Kufi, Tajawal } from "next/font/google";

// Polices auto-hébergées par next/font (téléchargées au build, servies depuis notre domaine).
// Celles des invitations sont dans fonts-invitation.ts : réunies ici, une invitation téléchargeait
// deux fois la même police.

export const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-marcellus",
});

/** `subsets` = polices préchargées ; les caractères arabes se chargent quand la page en a besoin. */
export const tajawal = Tajawal({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-tajawal",
});

export const reemKufi = Reem_Kufi({
  weight: ["500", "700"],
  subsets: ["arabic"],
  display: "swap",
  preload: false,
  variable: "--font-reem-kufi",
});

/** Même police pour le site (sceau de la vitrine) : sans préchargement, sous la ligne de flottaison. */
export const pinyonScriptLazy = Pinyon_Script({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-pinyon",
});
