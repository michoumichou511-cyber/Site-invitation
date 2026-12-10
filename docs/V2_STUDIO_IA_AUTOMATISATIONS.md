# V2 — Studio de création, IA « Lou » et automatisations

Ce document complète le PRD. Il décrit trois grands ajouts qui viennent **après le MVP**
(phases 0 à 6 de IMPLEMENTATION_PLAN.md) : le Studio où le client crée son invitation,
l'assistante IA « Lou », et les automatisations qui tournent en permanence.
Les règles de CLAUDE.md (RTL, performance, sécurité, WhatsApp wa.me uniquement, pas de faux avis)
s'appliquent à tout ce qui suit.

Exception : la « version simple » du Studio (section 1.6) peut être faite dès la phase 3.

---

## 1. Le Studio (`/[lang]/studio`)

### 1.1 Objectif

Le client compose lui-même son invitation (couleurs, polices, ouverture, animations, décors,
sections) et la voit **jouer en direct** sur un téléphone à côté. Tout ce qu'il choisit est
enregistré comme un **brief de design** lié à sa commande. L'équipe retrouve ce brief dans le
back-office, avec le même aperçu animé, et finalise l'invitation.

Principe : **combiner, pas dessiner**. Le client choisit parmi des éléments que nous avons
préparés et testés ; il ne déplace pas d'éléments librement. Le résultat est donc toujours
beau, fluide et rapide, même sur un téléphone moyen.

### 1.2 Les étapes (une question par écran sur mobile, aperçu à droite sur ordinateur)

| # | Étape | Choix proposés |
| --- | --- | --- |
| 1 | Événement | mariage, fiançailles, khotba, henné, anniversaire, naissance/aqiqa, réussite, hajj/omra, entreprise |
| 2 | Point de départ | partir d'un modèle du catalogue (« remix ») ou d'une page blanche guidée |
| 3 | Ambiance | cartes photo : Karakou, Zellige, Casbah, Bijoux kabyles, M'zab, Baie d'Alger, Tassili, Aurès, Moderne épuré, Fleuri |
| 4 | Couleurs | palettes algériennes du PRD · sélecteur libre (fond, texte, accent, détail) · **« Mes couleurs depuis une photo »** (robe, salle, fleurs : extraction de 5 couleurs dans le navigateur) |
| 5 | Polices | 4 associations testées FR + AR (ex. Marcellus/Reem Kufi, Pinyon Script/Aref Ruqaa…) + tifinagh si besoin |
| 6 | Ouverture | Enveloppe à sceau, Portes de la Casbah, Sceau de cire qui se brise, Rideau de velours, Parchemin, Coffret 3D (Prestige) |
| 7 | Prénoms | écriture manuscrite animée, lettre par lettre, dorure brillante, simple fondu |
| 8 | Décor vivant | pétales, lanternes qui montent, étoiles, zellige qui se dessine, jasmin qui fleurit, paillettes, aucun |
| 9 | Animations des sections | glisser, fondu, carte qui se déplie, apparition au scroll |
| 10 | Intensité | curseur **Calme · Élégant · Festif** (vitesse + densité de toutes les animations) |
| 11 | Fin | feu d'artifice, youyous, « Mabrouk » animé, simple merci |
| 12 | Musique | bibliothèque (extraits de 15 s) ou MP3 envoyé, synchronisée sur l'ouverture |
| 13 | Sections | activer/ordonner : verset, compte à rebours, programme, lieu, galerie, RSVP, livre d'or, dress code, cortège… |
| 14 | Inspirations | jusqu'à 6 images (captures Pinterest/TikTok) + texte libre + **note vocale** de 60 s |
| 15 | Récapitulatif | aperçu plein écran + prix calculé + « Envoyer mon idée » |

### 1.3 Fonctions du Studio

- **Aperçu en direct** dans un cadre de téléphone, mis à jour à chaque choix, en FR et AR.
- **▶ Rejouer** l'invitation depuis l'ouverture, et **« Voir comme un invité »** (plein écran, avec un prénom d'exemple).
- **« Surprends-moi »** : tire une combinaison harmonieuse au hasard (palette + polices + ouverture + décor cohérents).
- **Annuler / rétablir** et **brouillon sauvegardé** automatiquement (sur le téléphone, puis en base dès que le client laisse son e-mail ou WhatsApp).
- **Reprendre plus tard** : lien personnel envoyé par e-mail.
- **Ouvrir sur mon téléphone** : QR affiché sur ordinateur pour continuer sur mobile.
- **Mode duo** : lien partagé avec le/la fiancé(e) ou la famille, qui peut voir et laisser des commentaires (pas modifier).
- **Vote famille** : le client crée 2 ou 3 variantes et envoie un lien de vote ; il voit les résultats.
- **Garde-fous automatiques** : contraste vérifié en direct (texte illisible → avertissement + correction proposée), maximum de décors simultanés, version allégée calculée pour téléphone faible.
- **Prix en direct** : le prix change selon les options (pack, Prestige, options payantes).
- **Lou dans le Studio** (voir section 2) : « Décris ta fête en une phrase » → Lou propose une combinaison complète que le client accepte ou modifie.

### 1.4 Le brief de design (ce que l'équipe reçoit)

Tous les choix sont enregistrés dans une config JSON **versionnée** et validée par zod, qui est
exactement celle que le moteur d'invitation sait afficher. Dans le back-office, la page
`/admin/briefs/[id]` montre :

- l'aperçu animé **identique** à celui du client (même moteur, même config), avec ▶ Rejouer ;
- la palette avec les codes hex, copiables ; les polices ; chaque animation choisie, nommée ;
- les images d'inspiration, la note vocale, le texte libre ;
- le **résumé de Lou** (« Ce qu'elle veut vraiment, points d'attention ») ;
- l'historique des versions et les commentaires du mode duo ;
- les boutons : **Copier le prompt pour Claude Code** (créer un thème à partir de ce brief),
  **Télécharger le brief en PDF** (pour Canva), **Convertir en commande**, **Publier tel quel**,
  **Proposer en modèle du catalogue** (avec l'accord du client).

### 1.5 Deux niveaux de service

| Niveau | Ce qui se passe | Prix (hypothèse) |
| --- | --- | --- |
| Personnalisé | La config du Studio est rendue directement par notre moteur. L'équipe vérifie, corrige un détail, publie. ~15 min. | Premium + 1 500 DA |
| Sur mesure | Le client veut un élément nouveau (illustration de sa salle, motif unique…). L'équipe crée les éléments dans Canva, Claude Code en fait un thème, aperçu envoyé, 2 séries de retouches max. | Prestige (≥ 10 000 DA) |

### 1.6 Version simple (possible dès la phase 3)

Formulaire en 5 écrans : événement, ambiance, couleurs (palettes + sélecteur), inspirations
(images + texte), contact. Pas d'aperçu animé. Création du brief + page Brief dans l'admin +
e-mail à l'équipe. C'est le socle sur lequel le Studio complet se construit.

---

## 2. L'assistante IA « Lou »

Nom provisoire, comme la marque. Elle a quatre rôles, chacun activable séparément.

### 2.1 Pour les visiteurs et clients (site public)

- Bulle de discussion discrète (ne cache jamais un bouton). FR, AR et darja.
- Répond **uniquement** à partir d'une base de connaissances que nous écrivons : packs, prix,
  délais, modèles, FAQ, conditions de vente (`content/lou/*.md`).
- Aide dans le Studio : transforme une description (« mariage d'été chic au bord de la mer »)
  en combinaison de Studio, et propose 3 textes d'invitation.
- Rédige les textes d'invitation (3 propositions, ton au choix) ; versets et formules
  **uniquement** depuis notre bibliothèque validée.
- Passe la main à un humain dès qu'elle ne sait pas : bouton WhatsApp `wa.me` prérempli avec
  le résumé de la conversation.

### 2.2 Pour l'équipe (back-office `/admin/lou`)

- Résumé de chaque brief et de chaque commande.
- Classement des avis et des retours (contents / pas contents / sujet) et résumé hebdomadaire.
- **Radar des tendances** : couleurs, ambiances et animations les plus choisies dans le Studio,
  questions fréquentes sans réponse, recherches du catalogue sans résultat → idées de modèles.
- Questions en langage naturel sur les chiffres (« commandes ce mois ? », « modèle le plus
  vendu ? ») : Lou appelle des fonctions de lecture prédéfinies, **jamais** du SQL libre.
- Suggestions de réponses aux clients, que l'équipe relit avant d'envoyer.

### 2.3 Pour les invités (V3)

- Petit « Une question ? » dans l'invitation : « Où se garer ? », « À quelle heure le cortège ? ».
  Lou répond **seulement** avec les informations de cette invitation ; sinon « Contactez la famille ».

### 2.4 Modération

- Filtre du livre d'or et des avis (insultes, spam, liens) avant affichage ; les messages
  douteux vont en file de modération.

### 2.5 Technique et garde-fous

- Moteur : **Cloudflare Workers AI** (10 000 Neurons gratuits par jour, inclus dans les offres
  Free et Paid ; au-delà 0,011 $ / 1 000 Neurons sur Workers Paid) pour le classement, les
  résumés et la modération. Option : un modèle plus puissant (API Claude) pour la rédaction en
  arabe/darja, derrière une variable d'environnement et un **budget journalier** strict.
- Une couche `src/lib/ai/` unique : choix du modèle, prompts système versionnés dans
  `src/lib/ai/prompts/`, limite de requêtes par IP et par jour, coupure automatique si le
  budget du jour est atteint (Lou affiche alors le bouton WhatsApp).
- Lou ne promet jamais un prix, un délai ou une remise absents de la base de connaissances.
- Lou n'invente jamais de texte religieux ; elle ne cite que la bibliothèque validée.
- Données personnelles : pas de numéro ni de nom dans les journaux d'IA ; conversations
  supprimées après 30 jours ; aucune donnée d'invité envoyée à un service extérieur sans
  nécessité (loi 18-07).
- Un avis n'est publié qu'avec le consentement explicite du client.
- Tests : jeu de 30 questions de référence (FR/AR/darja) avec réponses attendues, exécuté en CI.

---

## 3. Automatisations (toujours allumées)

### 3.1 Dans le site (Cloudflare Cron Triggers + Queues, gratuits)

| Déclencheur | Action | Résultat |
| --- | --- | --- |
| Nouvelle commande ou brief | Lou résume + e-mail à l'équipe | Personne n'oublie une commande |
| Reçu de paiement envoyé, non traité depuis 6 h | Rappel à l'équipe | Validation rapide |
| Brouillon Studio abandonné 24 h (si le client a laissé son e-mail et accepté) | 1 e-mail « Votre invitation vous attend » avec le lien de reprise | Ventes récupérées |
| J-7 avant la date limite RSVP | E-mail au client avec le nombre de « sans réponse » et le bouton de relance WhatsApp | Plus de réponses |
| Lendemain de l'événement | E-mail « Mabrouk ! » + demande d'avis (note + texte + accord de publication) | Vrais avis |
| J+30 | Page souvenir (meilleurs vœux du livre d'or) envoyée au client | Fidélité, bouche-à-oreille |
| J+365 (mariage) | « Joyeux anniversaire de mariage » + code de parrainage (V3) | Réachat |
| Chaque nuit | **Gardienne** : ouvre l'accueil, le catalogue, 5 invitations publiées au hasard et une démo ; vérifie statut 200, temps de réponse, liens, images | Alerte e-mail si problème |
| Chaque nuit | Purge des données expirées, contrôle de l'usage D1/R2/Workers vs limites gratuites (alerte à 80 %) | Jamais de surprise |
| Chaque lundi 8 h | Rapport hebdo : ventes, CA, panier moyen, avis, tendances du Studio, problèmes détectés, usage IA | Pilotage simple |

Toutes les tâches sont **idempotentes**, journalisées dans `automation_runs`, et désactivables
une par une depuis `/admin/automatisations`.

### 3.2 Centre de contrôle (`/admin`)

Page d'accueil de l'admin : santé du site (vert/orange/rouge), dernières alertes de la
Gardienne, tâches du jour (paiements à vérifier, briefs à traiter, commandes en retard),
radar des tendances, usage IA et limites Cloudflare.

### 3.3 En dehors du site (tâches programmées dans Claude, pas dans le code)

Créées par l'équipe dans Claude (pas par Claude Code) : veille concurrents hebdomadaire,
idées de vidéos TikTok, contrôle du site public. Elles lisent uniquement ce qui est public.
Si un jour elles doivent lire des statistiques, prévoir une route `GET /api/stats` en lecture
seule, protégée par un jeton secret, qui ne renvoie que des chiffres agrégés (aucune donnée
personnelle).

---

## 4. Autres idées retenues

| Idée | Pour qui | Priorité |
| --- | --- | --- |
| Widget « Qu'est-ce qui vous manque ? » en bas du site → classé par Lou | Visiteurs | V2 |
| Galerie « Créations de nos clients » (avec accord) alimentée depuis le Studio | Visiteurs | V2 |
| Défi du mois : thème imposé dans le Studio, la création la plus votée devient un modèle | Communauté | V3 |
| Export vidéo 9:16 de l'invitation animée (story WhatsApp/Instagram) | Clients | V3 |
| Kit partenaire : salles et photographes obtiennent un lien Studio à leur nom (code partenaire automatique) | Partenaires | V2 |
| Mode « Ramadan / Aïd » : palettes et animations de saison mises en avant automatiquement selon le calendrier hégirien | Tous | V2 |

---

## 5. Données à ajouter (migration Drizzle, une par sous-phase)

Ne pas modifier les tables existantes sans migration. Ajouts proposés :

| Table | Champs clés |
| --- | --- |
| `design_briefs` | id, order_id (nullable), owner_id (nullable), contact (e-mail/WhatsApp), consent_marketing, event_type, config_json, config_version, price_estimate_da, status (brouillon, envoyé, en cours, converti, abandonné), lou_summary, resume_token, created_at, updated_at |
| `brief_versions` | brief_id, version, config_json, created_at |
| `brief_assets` | brief_id, kind (inspiration, audio, couleur_photo), r2_key |
| `brief_comments` | brief_id, author_name, message, created_at (mode duo) |
| `brief_votes` | brief_id, variant, voter_hash, created_at |
| `ai_conversations` | id, scope (public, studio, admin, invité), locale, messages_json (sans données perso), handed_off, created_at, expires_at (30 j) |
| `ai_usage` | day, scope, requests, neurons_or_tokens, cost_estimate |
| `feedback` | source (widget, avis, lou), text, sentiment, topic, created_at |
| `insights` | week, kind (tendance, question_sans_reponse, idee_modele), payload_json |
| `automation_runs` | job, started_at, finished_at, status, details_json |
| `site_checks` | url, status_code, duration_ms, ok, checked_at |

---

## 6. Ordre de construction (après la phase 6)

| Phase | Contenu | Terminé quand |
| --- | --- | --- |
| 7 — Studio simple + Brief admin | 1.6 + table design_briefs + page `/admin/briefs/[id]` + e-mail équipe | Un brief envoyé depuis un téléphone apparaît dans l'admin avec ses images et son texte |
| 8 — Automatisations | 3.1 + 3.2 + tables automation_runs, site_checks | La Gardienne détecte une page cassée en test et envoie l'alerte ; le rapport du lundi arrive |
| 9 — Studio animé complet | 1.2 à 1.5 (aperçu en direct, animations, remix, duo, vote, couleurs depuis photo) | Un client compose, rejoue et envoie ; l'admin rejoue exactement la même invitation ; LCP de l'invitation finale toujours < 2 s en 4G |
| 10 — Lou | 2.1, 2.2, 2.4 + couche `src/lib/ai/` + tables IA | Les 30 questions de référence passent ; budget journalier respecté ; passage à WhatsApp fonctionne |
| V3 | 2.3, export vidéo, défi du mois, anniversaire de mariage | — |
