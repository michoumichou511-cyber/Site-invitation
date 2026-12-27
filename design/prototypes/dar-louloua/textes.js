// Prénoms, date, lieu et horaires fictifs. Dans le site, ces textes iront dans messages/fr.json et messages/ar.json.
export const FETE = "2027-06-12T15:00:00+01:00"; // le samedi 12 juin 2027

export const TEXTES = {
  fr: {
    dir: "ltr", titre: "Dar Lou'lou'a", marque: "Lou'lou'a", autre: "العربية", autreLien: "?lang=ar", passer: "Aller à la fin",
    prenoms: ["Yasmine", "Amine"], et: "&", date: "Samedi 12 juin", bouton: "Créer mon invitation", exemple: "Exemple : prénoms et lieu fictifs",
    pieces: { maries: "Salle des mariés", henne: "Salle du henné", the: "Table du thé", skifa: "Skifa", patio: "Wast ed-dar" },
    etapes: {
      feuille: ["L'invitation de votre fête, dans un lien", "Vos invités l'ouvrent sur leur téléphone."],
      porte: ["Elle s'ouvre comme une porte", "Une ouverture animée, au toucher de l'invité."],
      patio: ["La date reste en tête", "Le compte à rebours avance jusqu'au grand jour."],
      maries: ["Le programme, heure par heure", "Chaque invité sait quand arriver."],
      henne: ["Plusieurs fêtes, une seule invitation", "Henné, mariage, déjeuner : chacun sa date et son heure."],
      the: ["Les réponses en un geste", "L'invité touche « Je viens », vous recevez sa réponse."],
      terrasse: ["Personne ne se perd", "Le lieu exact et l'itinéraire, en un bouton."],
      fin: ["Un message WhatsApp suffit", "Vous partagez le lien à toute la famille."],
    },
    tel: {
      resume: "Une invitation de mariage sur un téléphone : ouverture, date, programme, fêtes, réponse, lieu, puis message WhatsApp.",
      convie: "Vous êtes invités au mariage de", ouvrir: "Touchez pour ouvrir",
      accueil: "Nous nous marions", unites: ["jours", "heures", "min", "s"],
      programme: "Le programme", moments: [["15:00", "Accueil"], ["16:30", "Entrée des mariés"], ["19:00", "Dîner"], ["21:00", "Gâteau et danse"]],
      fetes: "Trois jours de fête", jours: [["Henné", "Jeudi 10 juin, 18:00"], ["Mariage", "Samedi 12 juin, 15:00"], ["Déjeuner", "Dimanche 13 juin, 13:00"]],
      question: "Serez-vous là ?", invite: "Chère Nadia", oui: "Je viens", non: "Je ne peux pas", merci: "Merci, Nadia !", recu: "Votre réponse est enregistrée.", places: "2 places réservées",
      lieu: "Le lieu", salle: "Salle El Bahdja", ville: "Alger, front de mer", route: "Itinéraire",
      groupe: "La famille", message: "Yasmine et Amine se marient ! Voici votre invitation :", carte: "Samedi 12 juin, à Alger", lien: "loulouwa.example/yasmine-amine", saisie: "Message",
    },
  },
  ar: {
    dir: "rtl", titre: "دار لؤلؤة", marque: "لؤلؤة", autre: "Français", autreLien: "?lang=fr", passer: "إلى النهاية",
    prenoms: ["ياسمين", "أمين"], et: "و", date: "السبت 12 جوان", bouton: "أنشئ دعوتي", exemple: "مثال: الأسماء والمكان خيالية",
    pieces: { maries: "قاعة العروسين", henne: "قاعة الحنة", the: "مائدة الشاي", skifa: "السقيفة", patio: "وسط الدار" },
    etapes: {
      feuille: ["دعوة فرحتكم، في رابط واحد", "يفتحها ضيوفكم على هواتفهم."],
      porte: ["تنفتح مثل باب الدار", "افتتاح متحرك بلمسة من الضيف."],
      patio: ["التاريخ يبقى في البال", "العد التنازلي يتقدم حتى يوم الفرح."],
      maries: ["البرنامج ساعة بساعة", "يعرف كل ضيف متى يصل."],
      henne: ["عدة أفراح، دعوة واحدة", "الحنة والعرس والغداء: لكل فرح تاريخه وساعته."],
      the: ["الرد بلمسة واحدة", "يلمس الضيف «سأحضر» ويصلكم رده."],
      terrasse: ["لا أحد يضيع الطريق", "المكان بالضبط والطريق إليه، بزر واحد."],
      fin: ["رسالة واتساب تكفي", "تشاركون الرابط مع كل العائلة."],
    },
    tel: {
      resume: "دعوة عرس على هاتف: الافتتاح، التاريخ، البرنامج، الأفراح، الرد، المكان، ثم رسالة واتساب.",
      convie: "أنتم مدعوون إلى عرس", ouvrir: "المسوا للفتح",
      accueil: "سنتزوج", unites: ["يوم", "ساعة", "دقيقة", "ثانية"],
      programme: "البرنامج", moments: [["15:00", "الاستقبال"], ["16:30", "دخول العروسين"], ["19:00", "العشاء"], ["21:00", "الكعكة والرقص"]],
      fetes: "ثلاثة أيام من الفرح", jours: [["الحنة", "الخميس 10 جوان، 18:00"], ["العرس", "السبت 12 جوان، 15:00"], ["الغداء", "الأحد 13 جوان، 13:00"]],
      question: "هل ستحضرون؟", invite: "عزيزتي نادية", oui: "سأحضر", non: "لا أستطيع", merci: "شكرا نادية!", recu: "تم تسجيل ردك.", places: "مكانان محجوزان",
      lieu: "المكان", salle: "قاعة البهجة", ville: "الجزائر، الواجهة البحرية", route: "الطريق إلى القاعة",
      groupe: "العائلة", message: "ياسمين وأمين سيتزوجان! هذه دعوتكم:", carte: "السبت 12 جوان، الجزائر", lien: "loulouwa.example/yasmine-amine", saisie: "رسالة",
    },
  },
};
