/**
 * Lieux des démos en arabe, ajoutés à leur config par scripts/seed-demo.ts : sans eux, la version
 * arabe affichait la salle et la ville en français. Fichier sans import, comme demos.ts.
 */
const VENUES: Record<string, string> = {
  "Dar El Oued": "دار الوادي",
  "Dar El Yasmine": "دار الياسمين",
  "Dar Mustapha Pacha": "دار مصطفى باشا",
  "Domaine Les Tulipes": "ضيعة التوليب",
  "Domaine des Jasmins": "ضيعة الياسمين",
  "Domaine des Oliviers": "ضيعة الزيتون",
  "Domicile familial": "بيت العائلة",
  "Grand Hôtel des Palmiers": "فندق النخيل الكبير",
  "Hôtel Aurassi": "فندق الأوراسي",
  "Hôtel Le Grand Palais": "فندق القصر الكبير",
  "Jardin des Oliviers": "حديقة الزيتون",
  "Maison Haddad": "دار حداد",
  "Maison des enfants": "دار الأطفال",
  "Maison familiale": "دار العائلة",
  "Palais des Cèdres": "قصر الأرز",
  "Palais des Roses": "قصر الورود",
  "Parc de loisirs": "حديقة التسلية",
  "Salle El Bahdja": "قاعة البهجة",
  "Salle El Baraka": "قاعة البركة",
  "Salle El Yasmine": "قاعة الياسمين",
  "Salle Le Palais": "قاعة القصر",
  "Salle Les Andalous": "قاعة الأندلس",
  "Salle Les Jardins": "قاعة الحدائق",
  "Salle Les Jardins d'Alger": "قاعة حدائق الجزائر",
  "Salle Petits Rêves": "قاعة الأحلام الصغيرة",
  "Salle des fêtes El Djazira": "قاعة الحفلات الجزيرة",
  "Salle des fêtes Les Orangers": "قاعة الحفلات البرتقال",
  "Terrasse des Étoiles": "شرفة النجوم",
  "Villa Rose": "فيلا الورد",
  "Villa des Oliviers": "فيلا الزيتون",
  "Villa des Pivoines": "فيلا الفاوانيا",
};
const TOWNS: Record<string, string> = {
  Alger: "الجزائر العاصمة",
  "Bab El Oued": "باب الوادي",
  "Bab Ezzouar": "باب الزوار",
  Bejaia: "بجاية",
  "Ben Aknoun": "بن عكنون",
  Blida: "البليدة",
  "Bordj El Kiffan": "برج الكيفان",
  Béjaïa: "بجاية",
  Casbah: "القصبة",
  Chéraga: "الشراقة",
  Constantine: "قسنطينة",
  "Dely Ibrahim": "دالي إبراهيم",
  "El Oued": "الوادي",
  Hydra: "حيدرة",
  Imama: "إمامة",
  Kouba: "القبة",
  Oran: "وهران",
  Sétif: "سطيف",
  Tipaza: "تيبازة",
  "Tizi Ouzou": "تيزي وزو",
  Tlemcen: "تلمسان",
};

type Moment = { venueName?: string | null; address?: string | null };

/** `details.places` d'une démo ; une salle ou une ville sans traduction arrête le script. */
export function demoPlaces(events: readonly Moment[]) {
  const arabic = (words: Record<string, string>, word: string) => {
    if (!words[word]) throw new Error(`Lieu de démo sans arabe : ${word} (demo-places.ts)`);
    return words[word];
  };
  const seen = new Map<string, { venue: string; name: object; address?: object }>();
  for (const { venueName, address } of events) {
    if (!venueName || seen.has(venueName)) continue;
    seen.set(venueName, {
      venue: venueName,
      name: { fr: venueName, ar: arabic(VENUES, venueName) },
      ...(address && {
        address: {
          fr: address,
          ar: address
            .split(", ")
            .map((t) => arabic(TOWNS, t))
            .join("، "),
        },
      }),
    });
  }
  return [...seen.values()];
}
