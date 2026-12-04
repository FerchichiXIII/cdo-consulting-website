# CDO Consulting — site web officiel

Site vitrine bilingue (FR / EN) de **CDO Consulting — Cabinet Dhia Ouni De Consulting**, orienté marché français :
comptabilité & fiscalité, paie & social, finance & contrôle de gestion, consulting & stratégie.

- **Site statique** généré par un script Node sans dépendance (`build.mjs`) → dossier `dist/`
- **Formulaire de demande en 7 étapes** avec envoi réel par email (Cloudflare Pages Function + Resend) et message WhatsApp prérempli
- **Hébergement : Cloudflare Worker + fichiers statiques** (offre gratuite)

---

## 1. Démarrage rapide

Prérequis : Node.js 18 ou plus. Aucune installation `npm install` n'est nécessaire.

```bash
npm run dev        # construit le site et lance http://localhost:8788
npm test           # construit + tests de la fonction email + vérification des liens/SEO
npm run build      # construit uniquement dist/
npm run images     # régénère og-fr.png, og-en.png, icônes (nécessite Google Chrome)
```

Pour tester l'envoi d'email en local : copier `.dev.vars.example` en `.dev.vars` et renseigner une vraie clé Resend.
Sans clé, le formulaire affiche honnêtement « votre demande n'a pas été transmise » et propose WhatsApp / email.

## 2. Structure

```
build.mjs                     Générateur (pages FR + EN, sitemap, robots, manifest)
src/config.mjs                ★ Configuration PUBLIQUE : contact, réseaux sociaux, pixels, Turnstile
src/content/services.mjs      Contenu détaillé des 4 départements (FR/EN)
src/templates/layout.mjs      En-tête dynamique, méga-menu, menu mobile, pied de page, consentement
src/templates/pages.mjs       Toutes les pages (accueil, services, cabinet, qualité, demande, contact, légal)
src/templates/illustrations.mjs  Illustrations SVG originales aux couleurs de la marque
src/templates/icons.mjs       Jeu d'icônes SVG
shared/form-schema.js         ★ Schéma du formulaire (questions, options, validation) — partagé client/serveur
functions/api/inquiry.js      ★ Fonction serveur : validation, anti-spam, envoi email via Resend
static/                       CSS, JS, images, _headers (sécurité), _redirects, favicon
scripts/                      Serveur local, tests, génération d'images
dist/                         Site généré (ne pas modifier à la main)
```

URLs : le français est à la racine (`/`, `/services/comptabilite-fiscalite/`…), l'anglais sous `/en/`.

## 3. Configuration publique (`src/config.mjs`)

| Clé | Rôle |
|---|---|
| `contact.*` | Email, téléphone, WhatsApp, adresse (déjà renseignés) |
| `social.facebook / instagram / tiktok` | URL des comptes officiels. **Vides** = icônes grisées « bientôt disponible », non cliquables |
| `tracking.metaPixelId` | ID du Meta Pixel (Facebook/Instagram). Chargé **uniquement après consentement** |
| `tracking.tiktokPixelId` | ID du TikTok Pixel. Chargé **uniquement après consentement** |
| `turnstileSiteKey` | Clé publique Cloudflare Turnstile (anti-robot, optionnel) |

Ces valeurs sont publiques par nature. Après modification : `npm run build` (ou redéploiement).
Dès qu'un pixel est renseigné, le bandeau cookies apparaît automatiquement (Tout refuser / Personnaliser / Tout accepter).

Évènements de conversion envoyés aux pixels (après consentement uniquement) :

| Évènement site | Meta | TikTok |
|---|---|---|
| Vue de la page Contact | `ViewContent` | `ViewContent` |
| Début du formulaire | `FormStart` (custom) | `ClickButton` |
| Envoi réussi (confirmé par le serveur) | `Lead` | `SubmitForm` |
| Clic WhatsApp | `Contact` | `Contact` |
| Clic email | `Contact` | `Contact` |

## 4. Variables d'environnement (secrets — Cloudflare uniquement)

À définir dans Cloudflare : *Workers & Pages → projet → Settings → Variables and Secrets* (type **Secret** pour les clés).

| Variable | Obligatoire | Exemple / rôle |
|---|---|---|
| `MAIL_TO` | non* | **Secret.** Adresse qui reçoit les demandes par email via Cloudflare Email (liaison `MAILER`). Doit être une adresse de destination **vérifiée** dans Email Routing (actuellement la boîte Gmail vers laquelle `dhiaouni@consulting-cdo.com` est redirigée) |
| `MAIL_SENDER` | non | Expéditeur Cloudflare Email. Par défaut : `site@consulting-cdo.com` |
| `RESEND_API_KEY` | non | Alternative à Cloudflare Email : clé API Resend (`re_…`). **Ne jamais la mettre dans le code** |
| `MAIL_FROM` | non | Avec Resend : `CDO Consulting <site@consulting-cdo.com>` — domaine vérifié dans Resend |
| `TURNSTILE_SECRET` | non | Clé secrète Turnstile (si `turnstileSiteKey` est renseignée) |
| `ALLOWED_ORIGINS` | non | Par défaut : même origine uniquement. Sinon liste, ex. `https://consulting-cdo.com,https://www.consulting-cdo.com` |
| `ACCESS_TEAM_DOMAIN` | pour /admin | Domaine d'équipe Cloudflare Access, ex. `https://cdo-consulting.cloudflareaccess.com` |
| `ACCESS_AUD` | pour /admin | « Application Audience (AUD) Tag » de l'application Access |
| `ADMIN_EMAILS` | non | Liste d'emails autorisés en plus de la règle Access, ex. `dhiaouni@consulting-cdo.com` |
| `RETENTION_DAYS` | non | Durée de conservation des demandes en base. Par défaut `1095` (3 ans) |
| `ALERT_WEBHOOK_URL` | non | Alerte quand une demande n'a pas pu être envoyée par email (Slack, Discord, Google Chat, `https://ntfy.sh/<sujet>`…). Le message contient la référence, jamais de données personnelles. Rappel quotidien s'il reste des échecs |

\* Il faut au moins l'un des deux : l'email (`MAIL_TO` avec la liaison `MAILER`, ou `RESEND_API_KEY` + `MAIL_FROM`) **ou** la base de données `DB` (créée automatiquement, voir section 5). Si `MAIL_TO` est défini, Cloudflare Email est utilisé en priorité.

La fonction ne répond « succès » que si la demande a réellement été enregistrée en base (D1) **ou** acceptée par le service d'email.
Sinon le visiteur voit un message d'échec clair, ses réponses sont conservées et WhatsApp / email lui sont proposés.

## 5. Déploiement sur Cloudflare (Worker + fichiers statiques)

Le site est déployé comme **Cloudflare Worker avec fichiers statiques** (`cdo-consulting-website`), reconstruit automatiquement à chaque push sur `main` (Workers Builds connecté à GitHub).

- `wrangler.jsonc` : nom du Worker, dossier `dist/` (pages), commande de build `npm run build`, limiteur `FORM_LIMITER` (5 envois / minute / IP).
- `worker/index.js` : seules les URL `/api/*` passent par le Worker (`/api/inquiry`, `/api/contact`) ; tout le reste est servi directement comme fichier statique, avec les en-têtes de `static/_headers`.
- Le dossier `functions/` contient les gestionnaires appelés par le Worker (il reste compatible Cloudflare Pages).
- Vérifier la config sans rien publier : `npx wrangler deploy --dry-run`.

Étapes de mise en production :
1. Acheter `consulting-cdo.com` et l'ajouter à Cloudflare.
2. Worker → *Settings → Domains & Routes* → ajouter `consulting-cdo.com` et `www.consulting-cdo.com` (redirection `www` → domaine nu).
3. Ajouter les variables de la section 4 (`RESEND_API_KEY` en **Secret**), puis redéployer.
4. Turnstile : créer un widget (*Turnstile → Add widget*, domaine `consulting-cdo.com`), mettre la clé publique dans `src/config.mjs` (`turnstileSiteKey`) et la clé secrète dans `TURNSTILE_SECRET`.
5. Vérifier : envoyer une demande test depuis le site en production et contrôler sa réception.

L'adresse temporaire `*.workers.dev` renvoie `X-Robots-Tag: noindex` pour ne pas être indexée.

### Tableau de bord des demandes (`/admin/`)

Chaque demande envoyée par les formulaires est enregistrée dans une base **Cloudflare D1** (`cdo-leads`, liaison `DB`), créée automatiquement au premier déploiement (juridiction UE demandée dans `wrangler.jsonc`) ; la table est créée par le Worker au premier usage. Le tableau de bord permet de rechercher, filtrer, changer le statut (Nouvelle, En cours, Client, Sans suite), ajouter une note interne, supprimer une demande et exporter en CSV. Une tâche quotidienne supprime les demandes sans mise à jour depuis `RETENTION_DAYS` jours (3 ans par défaut).

**En place (4 décembre 2026)** : équipe Zero Trust `cdo-consulting.cloudflareaccess.com`, application « CDO admin dashboard » (connexion par code reçu par email) sur `consulting-cdo.com/admin`, `consulting-cdo.com/api/admin` et les mêmes chemins sur l'adresse `workers.dev`. Accès autorisé : `dhiaouni.cdo@gmail.com` et `dhiaouni@consulting-cdo.com`. Pour ajouter une personne : *Zero Trust → Access → Applications → CDO admin dashboard → Policies*.

L'accès est protégé par **Cloudflare Access** (gratuit jusqu'à 50 utilisateurs), et le Worker revérifie la signature du jeton. Tant que `ACCESS_TEAM_DOMAIN` et `ACCESS_AUD` ne sont pas définis, `/admin/` reste **fermé**. Mise en place :
1. Cloudflare → *Zero Trust* (choisir un nom d'équipe, offre Free) → *Access → Applications → Add an application → Self-hosted*.
2. Domaines : ajouter `cdo-consulting-website.dhiaouni-cdo.workers.dev` avec le chemin `admin`, puis la même chose avec le chemin `api/admin` (plus tard, idem pour `consulting-cdo.com`).
3. Règle : *Allow* → *Emails* → votre adresse. Méthode de connexion : *One-time PIN* (code reçu par email).
4. Copier l'**Application Audience (AUD) Tag** → variable `ACCESS_AUD` ; le domaine d'équipe (`https://<équipe>.cloudflareaccess.com`) → `ACCESS_TEAM_DOMAIN`. Facultatif : `ADMIN_EMAILS`.
5. Ouvrir `https://…/admin/` : Cloudflare demande votre email, envoie un code, puis affiche le tableau de bord.

Chaque demande enregistrée reçoit une **référence** annuelle (`CDO-2026-0001`, `CDO-2026-0002`…) : elle est affichée au visiteur après l'envoi, figure dans l'objet de l'email, et se recherche dans le tableau de bord. Les demandes dont l'email a échoué y sont signalées.

### Surveillance
- `GET /api/health` répond `{"ok":true}` (200) quand le Worker et la base répondent, `503` sinon. Pour être prévenu d'une panne, créer une sonde gratuite (par ex. UptimeRobot, toutes les 5 min) sur `https://<domaine>/api/health`.
- Erreurs serveur visibles dans Cloudflare → Worker → *Observability* (`lead_email_failed`, `lead_store_error`).

### Mesure d'audience (facultative, sans cookie)
Cloudflare → *Analytics & Logs → Web Analytics → Add a site*, copier le jeton du script JS dans `src/config.mjs` (`cfAnalyticsToken`). Le build ajoute alors le script, l'autorise dans la CSP et le déclare dans les politiques cookies et confidentialité. Vide = aucun outil de mesure.

En local (`npm run dev`), le tableau de bord est ouvert sans authentification sur `http://localhost:8788/admin/`, avec une base SQLite locale (`.wrangler/dev-leads.sqlite`).

### Emails : boîte Outlook et notifications du site (en place)
- **Boîte aux lettres** : `dhiaouni@consulting-cdo.com` est une boîte **Microsoft 365** (Email Essentials, achetée chez GoDaddy, 3 licences, renouvellement le 4 décembre 2027). Webmail : https://outlook.office.com. Gestion des boîtes : GoDaddy → *Email & Office*.
- DNS (Cloudflare) : MX `consultingcdo-com02e.mail.protection.outlook.com`, CNAME `autodiscover` → `autodiscover.outlook.com`, CNAME `email` → `email.secureserver.net`, TXT `MS=ms21376025`, SPF `include:secureserver.net include:_spf.mx.cloudflare.net`, DMARC `p=quarantine`. Cloudflare Email Routing est **désactivé** (il remplacerait les MX Microsoft).
- **Notifications des formulaires** : envoyées par le Worker via la liaison `send_email` **`MAILER`** (`wrangler.jsonc`), de `site@consulting-cdo.com` vers `MAIL_TO` (secret : adresse de destination vérifiée dans Cloudflare Email Routing, actuellement la boîte Gmail de CDO Consulting).

### Alternative : Resend (envoi des emails)
1. Créer un compte sur resend.com, ajouter le domaine `consulting-cdo.com`.
2. Ajouter dans le DNS Cloudflare les enregistrements fournis par Resend (SPF/DKIM, sur un sous-domaine d'envoi). Ils n'affectent pas la réception de vos emails.
3. Créer une clé API « Sending access » → la mettre dans `RESEND_API_KEY`.

## 6. Coûts (budget quasi nul) — à vérifier au moment de la souscription

| Poste | Coût indicatif | Remarques |
|---|---|---|
| Hébergement Cloudflare Pages | 0 € | Offre gratuite : bande passante illimitée pour le statique, 500 déploiements/mois |
| Fonction `/api/inquiry` | 0 € | Offre gratuite Workers : 100 000 requêtes/jour |
| Envoi d'email Resend | 0 € | Offre gratuite : environ 3 000 emails/mois, 100/jour — largement suffisant |
| Turnstile (anti-robot) | 0 € | Gratuit |
| Nom de domaine `.com` | ≈ 10–15 €/an | Renouvellement annuel ; Cloudflare Registrar facture au prix coûtant |
| **Boîte mail professionnelle** | 0 à ≈ 6 €/mois/utilisateur | **Non fournie par Cloudflare Pages.** Cloudflare Email Routing (gratuit) ne fait que *rediriger* vers une boîte existante (Gmail…) sans permettre d'envoyer depuis l'adresse. Pour une vraie boîte `dhiaouni@consulting-cdo.com` : Zoho Mail, Google Workspace, Microsoft 365… |

Limites des offres gratuites : quotas journaliers (emails, requêtes), pas de support prioritaire. Au-delà, les offres payantes démarrent autour de quelques dollars par mois.

## 7. Sécurité, vie privée, accessibilité

- Aucun style en ligne : le build transforme chaque attribut `style="…"` en classe générée (ajoutée à `main.css`), ce qui permet une CSP `style-src 'self'` sans `'unsafe-inline'`. Le build échoue s'il en reste un.
- Contrastes vérifiés (AA) sur les 26 pages ; anneau de focus bicolore visible sur fond clair et foncé ; cibles tactiles ≥ 24 px.

- En-têtes de sécurité dans `static/_headers` (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- Aucun secret côté navigateur ; `npm test` vérifie l'absence de clé dans la configuration publique.
- Anti-spam : champ piège (honeypot), délai minimal de remplissage, vérification d'origine, Turnstile optionnel, validation serveur complète, échappement HTML.
- Aucune police Google ni service tiers chargé sans consentement ; boutons de partage = simples liens.
- Brouillon du formulaire conservé uniquement dans le navigateur (`sessionStorage`), effacé après envoi.
- HTML sémantique, navigation clavier (méga-menu, menu mobile avec piège de focus, Échap), contrastes AA, `prefers-reduced-motion` respecté, site utilisable sans animation.

## 8. Tests réalisés

- `npm test` : tests du formulaire de demande, du message rapide, du routage du Worker et du tableau de bord (enregistrement en base, règles de succès, jetons Access falsifiés/expirés/mauvaise audience refusés, CSRF, export CSV sans formules, suppression, purge automatique) — base D1 simulée avec SQLite.
- Historique : 19 tests de la fonction email (1, 2, 3 et 4 départements, validation, anti-spam, origine, absence de clé → échec explicite, erreur fournisseur, JSON invalide, contenu WhatsApp) + vérification statique des 27 pages (liens, ancres, titres, descriptions, canonical, hreflang, Open Graph, contenu interdit comme les références client).
- Navigateur : absence de débordement horizontal sur toutes les pages à 320, 375, 414, 768, 1024, 1280 et 1920 px ; parcours complet du formulaire sur mobile (validation, focus, défilement en haut de chaque étape sous l'en-tête, retour arrière, désélection/resélection d'un département sans perte, récapitulatif, message WhatsApp long, double clic sur Envoyer, écran de confirmation) ; menu mobile ; méga-menu ; consentement (aucun pixel avant accord).
- **Non testé ici** : envoi réel via Resend (nécessite la clé et le domaine vérifié), Safari iOS / Android sur appareils physiques — à faire après la mise en ligne.

## 9. À compléter / confirmer avant la mise en ligne

1. **Mentions légales** : forme juridique, capital, adresse complète, RNE, matricule fiscal, droit applicable (repères `[surlignés]`).
2. **Politique de confidentialité** : représentant UE (art. 27 RGPD) ou justification d'exemption, clauses contractuelles types, durées de conservation, fournisseur de messagerie.
3. **Contenus issus de la présentation, à valider par Dhia Ouni** : objectif de clôture à J+5, règles DOM en paie, comptes annuels et consolidés, déplacements du gérant en France, profil « expert financier ».
4. **Positionnement réglementaire** : la présentation indique que le gérant (présenté sur le site comme « expert financier ») « signe » les travaux ; le site le présente comme une validation interne, la responsabilité réglementaire restant au client ou à l'expert-comptable inscrit à l'Ordre. À confirmer avec un conseil.
5. **Réseaux sociaux** : renseigner les URL dans `src/config.mjs` une fois les comptes créés.
6. **Photographies** : le site utilise des illustrations SVG originales (aucune photo de stock). Des photos sous licence peuvent être ajoutées dans `static/assets/img/` et intégrées aux sections hero.
7. **Exclus volontairement** (confidentiels) : client SAAMP, honoraires, affectations d'équipe propres à un client, démarches de visa.
