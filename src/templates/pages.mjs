import { config } from "../config.mjs";
import { icon } from "./icons.mjs";
import { services, byId, L } from "../content/services.mjs";
import * as IL from "./illustrations.mjs";
import { url, abs, T, esc, page, ctaBand, breadcrumbs, breadcrumbLd, shareBar, waLink, svcNameShort, UI, ROUTES } from "./layout.mjs";
import { PHOTOS, PHOTO_CREDITS } from "../content/photos.mjs";
import { SERVICES, METHODS } from "../../shared/contact-schema.js";

// ---------------------------------------------------------------- photography
const hasPhoto = slot => !!(PHOTOS[slot] && PHOTOS[slot].file);
function photo(slot, lang, { cls = "", sizes = "100vw", eager = false, decorative = false } = {}) {
  const p = PHOTOS[slot];
  if (!p || !p.file) return `<span class="photo-fallback ${cls}" aria-hidden="true"></span>`;
  const base = `/assets/img/photos/${p.file}`;
  const alt = decorative ? "" : esc(T(lang)(p.alt));
  return `<img class="photo ${cls}" src="${base}-1080.webp" srcset="${base}-640.webp 640w, ${base}-1080.webp 1080w, ${base}-1600.webp 1600w, ${base}-2000.webp 2000w" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${alt}" loading="${eager ? "eager" : "lazy"}"${eager ? ' fetchpriority="high"' : ""} decoding="${eager ? "sync" : "async"}" style="object-position:${p.pos}">`;
}
// Hero background: the photo when available, otherwise the original navy gradient.
const heroBg = (slot, lang) => hasPhoto(slot)
  ? `<div class="hero__bg hero__bg--photo" aria-hidden="true">${photo(slot, lang, { eager: true, decorative: true })}</div>`
  : `<div class="hero__bg" aria-hidden="true"></div>`;

// ----------------------------------------------------------------------------
const EN_SVG = [["Balance équilibrée", "Balanced trial balance"], ["Rapprochement", "Reconciliation"], ["TVA · IS · Liasse", "VAT · CIT · Return"],
  ["Calendrier social", "Payroll calendar"], ["■ Variables   ■ Bulletins   ■ DSN", "■ Variables   ■ Payslips   ■ DSN"], ["Bulletin de paie", "Payslip"],
  ["Contrôle des variables", "Variables checked"], ["Cohérence DSN", "DSN consistency"], ["13 semaines", "13 weeks"], ["Réel · Prévision", "Actual · Forecast"],
  ["Budget vs réel", "Budget vs actual"], ["Marge par activité", "Margin by activity"], ["Scénarios", "Scenarios"], ["Business plan · 3 ans", "Business plan · 3 years"],
  ["+12,4 %", "+12.4%"], ["94 %", "94%"], [">Clôture<", ">Close<"]];
function loc(svg, lang) { if (lang === "fr") return svg; for (const [a, b] of EN_SVG) svg = svg.split(a).join(b); return svg; }
const illus = (name, lang, label) => {
  const fn = { accounting: IL.accountingIllus, payroll: IL.payrollIllus, finance: IL.financeIllus, consulting: IL.consultingIllus, hero: IL.heroDashboard }[name];
  return loc(fn(label), lang);
};

const PERSON = { "@type": "Person", name: "Dhia Ouni", jobTitle: "Expert financier (gérant) / Financial expert (managing director)" };
function orgLd(lang) {
  return {
    "@context": "https://schema.org", "@type": "ProfessionalService", "@id": abs("/#organization"),
    name: "CDO Consulting", legalName: config.legalName, url: abs(url("home", lang)), logo: abs("/assets/img/icon-512.png"), image: abs(`/assets/img/og-${lang}.png`),
    email: config.contact.email, telephone: config.contact.phoneE164,
    address: { "@type": "PostalAddress", addressLocality: config.contact.address.locality, addressRegion: config.contact.address.region, addressCountry: config.contact.address.countryCode },
    areaServed: [{ "@type": "Country", name: "France" }], availableLanguage: ["fr", "en"], employee: PERSON,
    sameAs: Object.values(config.social).filter(Boolean),
    knowsAbout: ["Externalisation comptable", "Paie", "Contrôle de gestion", "Business plan", "Analyse financière"],
  };
}

const sectionHead = (eyebrow, title, intro, cls = "", id = "") =>
  `<header class="section-head ${cls}">${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h2${id ? ` id="${id}"` : ""}>${title}</h2>${intro ? `<p class="section-head__intro">${intro}</p>` : ""}</header>`;

// Team model — 8 steps (shared by home + firm)
const TEAM_STEPS = [
  { i: "search", t: L("Analyse des besoins", "Needs analysis"), d: L("Échange avec la direction pour comprendre l’activité, l’organisation et les attentes.", "Discussion with management to understand the business, organisation and expectations.") },
  { i: "target", t: L("Définition du périmètre", "Scope definition"), d: L("Départements, tâches, fréquences, livrables et responsabilités sont formalisés.", "Departments, tasks, frequencies, deliverables and responsibilities are set out in writing.") },
  { i: "users", t: L("Affectation d’une équipe dédiée", "Dedicated team assigned"), d: L("Une équipe est affectée à votre entreprise et à votre mission, selon votre volume et votre complexité.", "A team is assigned to your company and engagement, according to your volume and complexity.") },
  { i: "message", t: L("Organisation des échanges", "Communication set-up"), d: L("Canaux, interlocuteurs, calendrier et modalités de transmission des documents sont fixés.", "Channels, contacts, calendar and document exchange methods are agreed.") },
  { i: "workflow", t: L("Production", "Production"), d: L("Le senior réalise les travaux selon le calendrier convenu.", "The senior carries out the work according to the agreed calendar.") },
  { i: "eye", t: L("Revue et contrôle", "Review and control"), d: L("Le contrôleur vérifie chaque livrable avant qu’il n’aille plus loin.", "The controller checks every deliverable before it goes any further.") },
  { i: "shield", t: L("Supervision CDO", "CDO supervision"), d: L("L’expert financier confirme et signe les travaux de chaque département.", "The financial expert confirms and signs off the work of every department.") },
  { i: "userCheck", t: L("Validation client", "Client approval"), d: L("Votre direction — ou le professionnel habilité, le cas échéant — valide.", "Your management — or the authorised professional, where applicable — approves.") },
];

const QUALITY_STEPS = [
  { i: "workflow", role: L("Senior", "Senior"), t: L("Production", "Production"), d: L("Réalise la mission selon la méthode et le calendrier définis.", "Carries out the work using the agreed method and calendar.") },
  { i: "eye", role: L("Contrôleur", "Controller"), t: L("Revue & contrôle", "Review & control"), d: L("Contrôle chaque livrable : complétude, exactitude, cohérence.", "Checks every deliverable: completeness, accuracy, consistency.") },
  { i: "shield", role: L("Dhia Ouni, expert financier (gérant)", "Dhia Ouni, financial expert (managing director)"), t: L("Supervision CDO", "CDO supervision"), d: L("Confirme et signe. La même signature pour les quatre départements.", "Confirms and signs off. The same signature for all four departments.") },
  { i: "userCheck", role: L("Votre direction", "Your management"), t: L("Validation client", "Client approval"), d: L("Valide les travaux avant tout dépôt ou envoi.", "Approves the work before anything is filed or sent.") },
];

function qualityPipeline(lang, cls = "") {
  const t = T(lang);
  return `<ol class="pipeline ${cls}">${QUALITY_STEPS.map((s, n) => `<li class="pipeline__step reveal" style="--i:${n}">
    <span class="pipeline__num">${n + 1}</span><span class="pipeline__icon">${icon(s.i)}</span>
    <h3>${t(s.t)}</h3><p class="pipeline__role">${t(s.role)}</p><p>${t(s.d)}</p></li>`).join("")}</ol>`;
}

function teamTimeline(lang) {
  const t = T(lang);
  return `<ol class="team-steps">${TEAM_STEPS.map((s, n) => `<li class="team-steps__item reveal" style="--i:${n}">
    <span class="team-steps__num">${String(n + 1).padStart(2, "0")}</span>
    <div><h3>${icon(s.i)} ${t(s.t)}</h3><p>${t(s.d)}</p></div></li>`).join("")}</ol>`;
}

function serviceCards(lang, cls = "") {
  const t = T(lang);
  return `<ul class="svc-cards ${cls}">${services.map((s, n) => `<li class="svc-card reveal" style="--i:${n}">
    <a href="${url("svc-" + s.id, lang)}" class="svc-card__link${cls.includes("compact") ? "" : " svc-card__link--media"}">
      ${cls.includes("compact") ? "" : `<span class="svc-card__media">${photo(s.id, lang, { sizes: "(max-width: 699px) 100vw, (max-width: 1199px) 50vw, 25vw", decorative: true })}</span>`}
      <span class="svc-card__num" aria-hidden="true">0${n + 1}</span>
      <span class="svc-card__icon">${icon(s.icon)}</span>
      <h3>${t(s.name)}</h3>
      <p>${t(s.short)}</p>
      <ul class="svc-card__tags">${s.chips.slice(0, s.cardChips || 3).map(c => `<li>${t(c)}</li>`).join("")}</ul>
      <span class="link-arrow">${lang === "fr" ? "Découvrir le département" : "Explore the department"} ${icon("arrowRight")}</span>
    </a></li>`).join("")}</ul>`;
}

// An answer is either one L() paragraph or { intro, list: [{ k, v }], outro: [L()] } for longer answers.
function faqBody(t, a) {
  if (!a.list) return `<p>${t(a)}</p>`;
  return `<p>${t(a.intro)}</p><ul class="faq__list">${a.list.map(i => `<li><strong>${t(i.k)}</strong> ${t(i.v)}</li>`).join("")}</ul>${(a.outro || []).map(o => `<p>${t(o)}</p>`).join("")}`;
}
function faqText(t, a) {
  if (!a.list) return t(a);
  return [t(a.intro), ...a.list.map(i => `${t(i.k)} ${t(i.v)}`), ...(a.outro || []).map(o => t(o))].join(" ");
}
function faq(lang, items) {
  const t = T(lang);
  return `<div class="faq">${items.map(([q, a]) => `<details class="faq__item reveal"><summary><span>${t(q)}</span>${icon("chevronDown")}</summary><div class="faq__body">${faqBody(t, a)}</div></details>`).join("")}</div>`;
}
const faqLd = (lang, items) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: T(lang)(q), acceptedAnswer: { "@type": "Answer", text: faqText(T(lang), a) } })) });

const HOME_FAQ = [
  [L("Que peut faire CDO Consulting pour notre département financier ?", "What can CDO Consulting do for our finance department?"),
   { intro: L("CDO Consulting est un assistant complet pour l’ensemble de votre département financier, sur toutes ses tâches, du quotidien comptable jusqu’aux décisions stratégiques :", "CDO Consulting is a complete assistant for your entire finance department, across all of its tasks, from day-to-day accounting to strategic decisions:"),
     list: [
       { k: L("Comptabilité et fiscalité :", "Accounting and tax:"), v: L("tenue des comptes, rapprochements bancaires, révision et clôtures selon les normes françaises (PCG) ou IFRS, préparation de la TVA et des éléments fiscaux.", "bookkeeping, bank reconciliations, review and closings under French GAAP (PCG) or IFRS, and preparation of VAT and tax data.") },
       { k: L("Paie et social :", "Payroll and HR:"), v: L("établissement des fiches de paie, préparation de la DSN, calcul des charges sociales et gestion administrative du personnel.", "payslip production, DSN preparation, social contribution calculations and HR administration.") },
       { k: L("Finance et contrôle de gestion :", "Finance and management control:"), v: L("prévisions de trésorerie, budget et suivi des écarts, tableaux de bord, soldes intermédiaires de gestion (SIG) et analyse financière verticale, horizontale et par ratios.", "cash forecasts, budget and variance tracking, dashboards, intermediate management balances (SIG) and vertical, horizontal and ratio analysis.") },
       { k: L("Consulting et stratégie :", "Consulting and strategy:"), v: L("business plans, modélisation financière et accompagnement de vos projets de croissance.", "business plans, financial modelling and support for your growth projects.") },
     ],
     outro: [
       L("Vous pouvez nous confier l’ensemble de ces missions ou seulement une partie, de façon ponctuelle ou durable. Une équipe dédiée s’intègre à votre organisation, travaille aux horaires français, et chaque livrable est contrôlé avant de vous être remis.", "You can entrust us with all of these engagements or only some of them, on a one-off or ongoing basis. A dedicated team integrates with your organisation, works French business hours, and every deliverable is checked before it reaches you."),
       L("Lorsque la réglementation française l’exige, la signature et la responsabilité finales restent celles de votre expert-comptable inscrit à l’Ordre ou de votre direction.", "Where French regulations require it, final signature and responsibility remain with your chartered accountant registered with the Ordre or with your management."),
     ] }],
  [L("Comment travaillez-vous à distance avec une entreprise française ?", "How do you work remotely with a French company?"),
   L("Notre équipe est basée à La Nouvelle Soukra (Tunis, Tunisie) et travaille aux horaires français. Les échanges passent par les canaux convenus avec vous (email, téléphone, visioconférence, espace de partage sécurisé), avec un calendrier fixé dès le démarrage. Selon la mission, l’expert financier peut se déplacer dans vos locaux en France.", "Our team is based in La Nouvelle Soukra (Tunis, Tunisia) and works French business hours. We communicate through the channels agreed with you (email, phone, video call, secure file sharing), on a calendar set from day one. Depending on the engagement, the financial expert can visit your premises in France.")],
  [L("Puis-je confier un seul département ?", "Can I outsource just one department?"),
   L("Oui. Vous pouvez choisir un, deux, trois ou les quatre départements. Les départements combinés partagent le même interlocuteur, le même calendrier de clôture et la même règle de contrôle.", "Yes. You can choose one, two, three or all four departments. Combined departments share the same point of contact, the same closing calendar and the same control rule.")],
  [L("Dans quels logiciels travaillez-vous ?", "Which software do you work in?"),
   L("Nous travaillons de préférence dans vos outils existants, avec des accès dédiés et limités à la mission. L’organisation technique est définie avec vous lors du cadrage.", "We prefer to work in your existing tools, with dedicated access limited to the engagement. The technical set-up is defined with you during scoping.")],
  [L("Comment sont établis les honoraires ?", "How are fees set?"),
   L("Chaque proposition est personnalisée : elle dépend des départements choisis, du volume, de la complexité et de la fréquence. Après étude de votre demande, Dhia Ouni vous recontacte pour préparer une proposition commerciale adaptée. Aucun tarif automatique n’est affiché sur ce site.", "Every proposal is tailored: it depends on the departments chosen, volume, complexity and frequency. After reviewing your request, Dhia Ouni contacts you to prepare a suitable commercial proposal. No automatic pricing is shown on this site.")],
  [L("Comment mes données sont-elles protégées ?", "How is my data protected?"),
   L("Accès limités aux personnes affectées à votre mission, échanges par des canaux convenus, documents organisés et traçables, engagement de confidentialité. Le traitement de vos données depuis la Tunisie est expliqué dans notre politique de confidentialité.", "Access limited to the people assigned to your engagement, agreed exchange channels, organised and traceable documents, confidentiality commitment. How your data is processed from Tunisia is explained in our privacy policy.")],
];

// =============================================================================
// HOME
// =============================================================================
export function home(lang, v) {
  const t = T(lang); const fr = lang === "fr";
  const diffs = [
    ["users", L("Équipes dédiées", "Dedicated teams"), L("Une équipe affectée à votre entreprise et à votre mission.", "A team assigned to your company and engagement.")],
    ["shield", L("Contrôle à chaque étape", "Checks at every step"), L("Senior, contrôleur, expert financier, puis votre validation.", "Senior, controller, financial expert, then your approval.")],
    ["clock", L("Aligné sur l’horaire français", "Aligned with French hours"), L("Une équipe disponible quand vous travaillez.", "A team available when you are at work.")],
    ["lock", L("Confidentialité", "Confidentiality"), L("Accès contrôlés et échanges sécurisés.", "Controlled access and secure exchanges.")],
    ["workflow", L("Production structurée", "Structured production"), L("Calendriers, check-lists et livrables définis.", "Calendars, checklists and defined deliverables.")],
    ["message", L("Communication directe", "Direct communication"), L("Un interlocuteur unique, sans intermédiaire.", "A single point of contact, no middlemen.")],
    ["refresh", L("Engagement flexible", "Flexible engagement"), L("Récurrent, ponctuel ou renfort de période haute.", "Recurring, one-off or peak-period support.")],
    ["handshake", L("Proposition sur mesure", "Tailored proposal"), L("Étudiée personnellement par l’expert financier.", "Reviewed personally by the financial expert.")],
  ];
  const audiences = [
    ["building", L("TPE et PME", "Small and medium businesses"), L("Externalisez la comptabilité, la paie ou le contrôle de gestion et concentrez-vous sur votre activité, avec des chiffres fiables chaque mois.", "Outsource accounting, payroll or management control and focus on your business, with reliable figures every month."), "compta"],
    ["briefcase", L("Cabinets d’expertise comptable", "Accounting firms"), L("Renforcez votre capacité de production avec une équipe qui prépare, contrôle et documente les dossiers. Vous gardez la validation et la relation client.", "Increase your production capacity with a team that prepares, checks and documents files. You keep the sign-off and the client relationship."), "compta"],
    ["compass", L("Dirigeants et entrepreneurs", "Business owners and entrepreneurs"), L("Business plan, prévisions de trésorerie, diagnostic financier : appuyez vos décisions et vos discussions avec les financeurs sur des chiffres solides.", "Business plans, cash forecasts, financial diagnosis: base your decisions and discussions with funders on solid figures."), "consulting"],
  ];
  const features = [
    ["compta", L("Comptabilité & Fiscalité", "Accounting & Tax"), L("Des comptes à jour, des clôtures maîtrisées", "Up-to-date books, closings under control")],
    ["paie", L("Paie & Social", "Payroll & HR"), L("Une paie juste et à l’heure, chaque mois", "Accurate payroll, on time, every month")],
    ["finance", L("Finance & Contrôle de gestion", "Finance & Management Control"), L("Des indicateurs clairs pour piloter", "Clear indicators to steer your business")],
    ["consulting", L("Consulting & Stratégie", "Consulting & Strategy"), L("Des projets chiffrés pour décider et convaincre", "Costed projects to decide and convince")],
  ];
  const explore = [
    ["quality", "quality", L("Qualité", "Quality"), L("Comment nous contrôlons chaque livrable", "How we check every deliverable"), L("Production, revue, supervision, validation : le circuit qui sécurise vos chiffres.", "Production, review, supervision, approval: the circuit that secures your figures.")],
    ["remote", "firm", L("Organisation", "Organisation"), L("Travailler avec une équipe dédiée à distance", "Working with a dedicated remote team"), L("Horaires français, calendrier partagé, interlocuteur unique : notre façon de travailler.", "French hours, shared calendar, single point of contact: how we work.")],
    ["contact", "request", L("Premier pas", "First step"), L("Préparer votre demande en quelques minutes", "Prepare your request in a few minutes"), L("Sept étapes courtes pour décrire votre besoin et recevoir une proposition sur mesure.", "Seven short steps to describe your needs and receive a tailored proposal.")],
  ];
  const body = `
<section class="hero hero--home hero--photo" aria-labelledby="hero-title">
  ${heroBg("hero", lang)}
  <div class="container hero__home">
    <div class="hero__copy">
      <p class="eyebrow eyebrow--gold">${fr ? "Comptabilité · Paie · Finance · Conseil — pour les entreprises françaises" : "Accounting · Payroll · Finance · Advisory — for French businesses"}</p>
      <h1 id="hero-title">${fr ? "Des chiffres fiables.<br>Des décisions <em>éclairées</em>." : "Reliable figures.<br>Confident <em>decisions</em>."}</h1>
      <p class="hero__lead">${fr ? "CDO Consulting prend en charge la comptabilité, la paie, le contrôle de gestion et le conseil financier de votre entreprise, avec une équipe dédiée et un contrôle à chaque étape." : "CDO Consulting takes care of your company’s accounting, payroll, management control and financial advisory, with a dedicated team and checks at every step."}</p>
      <div class="hero__actions">
        <a class="btn btn--gold btn--lg" href="${url("request", lang)}">${t(UI.cta)} ${icon("arrowRight")}</a>
        <a class="btn btn--ghost-light btn--lg" href="${url("services", lang)}">${fr ? "Découvrir nos services" : "Explore our services"}</a>
      </div>
    </div>
    <ul class="hero-feature" aria-label="${fr ? "Nos départements" : "Our departments"}">${features.map(([id, k, v2]) => `<li><a href="${url("svc-" + id, lang)}"><span class="hero-feature__k">${t(k)}</span><span class="hero-feature__v">${t(v2)}</span>${icon("arrowRight")}</a></li>`).join("")}</ul>
  </div>
</section>

${(() => {
  const words = fr
    ? ["Clôtures PCG & IFRS", "Tenue comptable", "Déclarations de TVA", "Fichier FEC", "Fiches de paie", "DSN", "Tableaux de bord", "SIG & analyse par ratios", "Budget & trésorerie", "Business plan", "Diagnostic financier"]
    : ["French GAAP & IFRS closings", "Bookkeeping", "VAT returns", "FEC file", "Payslips", "DSN filings", "Dashboards", "SIG & ratio analysis", "Budget & cash", "Business plans", "Financial diagnosis"];
  const list = hidden => `<ul class="ticker__list"${hidden ? ' aria-hidden="true"' : ""}>${words.map(w => `<li>${w}</li>`).join("")}</ul>`;
  return `<section class="ticker" aria-label="${fr ? "Nos domaines d’expertise" : "Our areas of expertise"}"><div class="ticker__track">${list(false)}${list(true)}</div></section>`;
})()}

<section class="section section--white statement" aria-labelledby="home-statement">
  <div class="container statement__grid">
    <div class="reveal">
      <p class="eyebrow">${fr ? "Notre conviction" : "Our conviction"}</p>
      <h2 id="home-statement" class="statement__title">${fr ? "Externaliser vos fonctions financières, <span>sans jamais en perdre la maîtrise.</span>" : "Outsource your finance functions, <span>without ever losing control.</span>"}</h2>
    </div>
    <div class="statement__body reveal">
      <p>${fr ? "Chaque entreprise mérite une fonction financière solide : des comptes justes, une paie sans erreur, des indicateurs à jour et un regard expert sur ses projets. CDO Consulting réunit ces compétences au sein d’une même organisation, pour vous offrir la rigueur d’un service financier complet et la souplesse d’un partenaire externe." : "Every company deserves a strong finance function: accurate books, error-free payroll, up-to-date indicators and an expert view on its projects. CDO Consulting brings these skills together in one organisation, giving you the rigour of a complete finance department with the flexibility of an external partner."}</p>
      <ul class="statement__facts">
        <li><strong>4</strong><span>${fr ? "départements complémentaires" : "complementary departments"}</span></li>
        <li><strong>4</strong><span>${fr ? "étapes de contrôle avant tout envoi" : "control steps before anything is sent"}</span></li>
        <li><strong>1</strong><span>${fr ? "interlocuteur unique" : "single point of contact"}</span></li>
        <li><strong>FR · EN</strong><span>${fr ? "échanges en français ou en anglais" : "work in French or English"}</span></li>
      </ul>
    </div>
  </div>
</section>

<section class="section section--light" aria-labelledby="home-services">
  <div class="container">
    ${sectionHead(fr ? "Nos départements" : "Our departments", fr ? "Quatre métiers, un seul interlocuteur" : "Four disciplines, one point of contact", fr ? "Comptabilité, paie, finance et conseil : choisissez les départements dont vous avez besoin. Chacun dispose de son équipe et applique la même règle de contrôle." : "Accounting, payroll, finance and consulting: choose the departments you need. Each has its own team and applies the same control rule.", "", "home-services")}
    ${serviceCards(lang)}
  </div>
</section>

<section class="section section--white" aria-labelledby="home-team">
  <div class="container feature-split">
    <figure class="feature-split__media reveal">${photo("firm", lang, { sizes: "(max-width: 899px) 100vw, 50vw" })}
      <figcaption>${fr ? "Une équipe dédiée, organisée autour de votre entreprise" : "A dedicated team, organised around your company"}</figcaption></figure>
    <div class="feature-split__copy">
      ${sectionHead(fr ? "Le modèle d’équipe dédiée" : "The dedicated team model", fr ? "Une équipe qui connaît votre entreprise" : "A team that knows your business", fr ? "Votre équipe est composée selon votre activité, vos volumes et les services retenus. Dans chaque département, un senior réalise la mission et un contrôleur vérifie chaque livrable, sous la supervision de l’expert financier." : "Your team is built around your business, your volumes and the services you choose. In each department, a senior carries out the work and a controller checks every deliverable, supervised by the financial expert.", "", "home-team")}
      <ul class="checklist">
        <li>${icon("check")} ${fr ? "Les mêmes interlocuteurs, mois après mois" : "The same people, month after month"}</li>
        <li>${icon("check")} ${fr ? "Un calendrier de production partagé dès le démarrage" : "A production calendar shared from day one"}</li>
        <li>${icon("check")} ${fr ? "Une montée en charge possible lors de vos périodes hautes" : "Extra capacity available during your peak periods"}</li>
      </ul>
      <a class="btn btn--primary" href="${url("firm", lang)}#equipe-dediee">${fr ? "Découvrir notre organisation" : "Discover our organisation"} ${icon("arrowRight")}</a>
    </div>
  </div>
</section>

<section class="section section--navy section--pattern" aria-labelledby="home-why">
  <div class="container">
    ${sectionHead(fr ? "Pourquoi CDO Consulting" : "Why CDO Consulting", fr ? "Une organisation pensée pour la fiabilité" : "An organisation built for reliability", fr ? "Externaliser ne doit pas signifier perdre le contrôle. Notre organisation repose sur des rôles clairs, des calendriers partagés et une validation à chaque étape." : "Outsourcing should not mean losing control. Our organisation relies on clear roles, shared calendars and sign-off at every step.", "section-head--light", "home-why")}
    <ul class="diff-grid">${diffs.map(([i, a, b], n) => `<li class="diff reveal" style="--i:${n}"><span class="diff__icon">${icon(i)}</span><h3>${t(a)}</h3><p>${t(b)}</p></li>`).join("")}</ul>
  </div>
</section>

<section class="section section--warm" aria-labelledby="home-steps">
  <div class="container split split--team">
    <div class="split__aside">
      ${sectionHead(fr ? "Démarrage" : "Getting started", fr ? "De votre premier message à votre équipe opérationnelle" : "From your first message to your team at work", fr ? "Un démarrage structuré, en huit étapes, pour que votre équipe soit opérationnelle rapidement et sans mauvaise surprise." : "A structured start, in eight steps, so your team is up and running quickly with no surprises.", "", "home-steps")}
      <a class="btn btn--primary" href="${url("request", lang)}">${t(UI.cta)} ${icon("arrowRight")}</a>
    </div>
    ${teamTimeline(lang)}
  </div>
</section>

<section class="section section--blue" aria-labelledby="home-quality">
  <div class="container">
    ${sectionHead(fr ? "Qualité" : "Quality", fr ? "Un contrôle à chaque étape" : "Checks at every step", fr ? "Rien n’est déposé ni envoyé sans ces quatre étapes. La signature de l’expert financier est la même pour les quatre départements." : "Nothing is filed or sent without these four steps. The financial expert’s signature is the same for all four departments.", "section-head--light section-head--center", "home-quality")}
    ${qualityPipeline(lang)}
    <p class="center mt-l"><a class="link-arrow link-arrow--light" href="${url("quality", lang)}">${fr ? "Qualité et confidentialité en détail" : "Quality and confidentiality in detail"} ${icon("arrowRight")}</a></p>
  </div>
</section>

<section class="section section--white" aria-labelledby="home-audience">
  <div class="container">
    ${sectionHead(fr ? "Pour qui" : "Who we work with", fr ? "Un accompagnement adapté à votre situation" : "Support adapted to your situation", "", "", "home-audience")}
    <ul class="audience">${audiences.map(([i, a, b, s], n) => `<li class="audience__card reveal" style="--i:${n}"><span class="audience__icon">${icon(i)}</span><h3>${t(a)}</h3><p>${t(b)}</p>
      <a class="link-arrow" href="${url("request", lang)}?service=${s}">${fr ? "Discuter de votre besoin" : "Discuss your needs"} ${icon("arrowRight")}</a></li>`).join("")}</ul>
  </div>
</section>

<section class="section section--navy" aria-labelledby="home-remote">
  <div class="container split split--center">
    <div class="duo reveal">
      <figure class="duo__item">${photo("tunis", lang, { sizes: "(max-width: 899px) 50vw, 25vw" })}<figcaption><strong>Tunis</strong>${fr ? "Votre équipe dédiée" : "Your dedicated team"}</figcaption></figure>
      <span class="duo__link" aria-hidden="true">${icon("arrowRight")}</span>
      <figure class="duo__item">${photo("paris", lang, { sizes: "(max-width: 899px) 50vw, 25vw" })}<figcaption><strong>France</strong>${fr ? "Votre entreprise" : "Your company"}</figcaption></figure>
    </div>
    <div>
      ${sectionHead(fr ? "Collaboration à distance" : "Remote collaboration", fr ? "Depuis Tunis, au rythme de votre entreprise" : "From Tunis, at your company’s pace", fr ? "Notre équipe accompagne les entreprises françaises à distance, avec la même rigueur et la même disponibilité qu’une équipe interne." : "Our team supports French businesses remotely, with the same rigour and availability as an in-house team.", "section-head--light", "home-remote")}
      <ul class="checklist checklist--light">
        <li>${icon("check")} ${fr ? "Horaires de travail alignés sur la France" : "Working hours aligned with France"}</li>
        <li>${icon("check")} ${fr ? "Échanges en français, canaux et calendrier convenus à l’avance" : "Work in French, with channels and calendar agreed in advance"}</li>
        <li>${icon("check")} ${fr ? "Accès dédiés et limités à votre mission" : "Dedicated access limited to your engagement"}</li>
        <li>${icon("check")} ${fr ? "Déplacements de l’expert financier en France selon les besoins de la mission" : "Visits by the financial expert to France as the engagement requires"}</li>
      </ul>
    </div>
  </div>
</section>

<section class="section section--light" aria-labelledby="home-explore">
  <div class="container">
    ${sectionHead(fr ? "À explorer" : "Explore", fr ? "Mieux nous connaître" : "Get to know us", "", "", "home-explore")}
    <ul class="explore">${explore.map(([ph, key, k, h, d], n) => `<li class="explore__card reveal" style="--i:${n}"><a href="${url(key, lang)}">
      <span class="explore__media">${photo(ph, lang, { sizes: "(max-width: 899px) 100vw, 33vw", decorative: true })}</span>
      <span class="explore__body"><span class="explore__k">${t(k)}</span><span class="explore__h">${t(h)}</span><span class="explore__d">${t(d)}</span><span class="link-arrow">${fr ? "Lire la suite" : "Read more"} ${icon("arrowRight")}</span></span>
    </a></li>`).join("")}</ul>
  </div>
</section>

<section class="section section--white" aria-labelledby="home-position">
  <div class="container position-note reveal">
    <span class="position-note__icon">${icon("scale")}</span>
    <div>
      <h2 id="home-position">${fr ? "Notre positionnement, en toute transparence" : "Our positioning, transparently"}</h2>
      <p>${fr ? "CDO Consulting est un partenaire opérationnel d’externalisation : production comptable, assistance à la paie, préparation des éléments fiscaux et sociaux, reporting et contrôle de gestion. Nous ne sommes pas un cabinet d’expertise comptable inscrit à l’Ordre en France et ne réalisons pas les missions réservées aux professionnels habilités. Lorsque c’est requis, la validation finale et la responsabilité professionnelle restent celles de votre expert-comptable ou de votre direction." : "CDO Consulting is an operational outsourcing partner: accounting production, payroll support, preparation of tax and social data, reporting and management control. We are not a chartered accounting firm registered with the French Ordre and we do not perform engagements reserved to authorised professionals. Where required, final validation and professional responsibility remain with your chartered accountant or your management."}</p>
    </div>
  </div>
</section>

<section class="section section--light" aria-labelledby="home-faq">
  <div class="container narrow">
    ${sectionHead(fr ? "Questions fréquentes" : "Frequently asked questions", fr ? "Vos questions, nos réponses" : "Your questions answered", "", "section-head--center", "home-faq")}
    ${faq(lang, HOME_FAQ)}
  </div>
</section>
${ctaBand(lang, { id: "home" })}`;
  return page(lang, {
    key: "home", v, path: url("home", lang), alt: ROUTES.home, navKey: "home", bodyClass: "is-home",
    title: fr ? "Comptabilité, paie et contrôle de gestion | CDO Consulting" : "Accounting, payroll & management control | CDO Consulting",
    description: fr ? "Comptabilité, paie, contrôle de gestion et conseil pour TPE, PME et cabinets français. Équipes dédiées en Tunisie, alignées sur l’horaire français." : "Accounting, payroll, management control and consulting for French SMEs and accounting firms. Dedicated teams in Tunisia, aligned with French hours.",
    ld: [orgLd(lang), { "@context": "https://schema.org", "@type": "WebSite", name: "CDO Consulting", url: abs(url("home", lang)), inLanguage: lang }, faqLd(lang, HOME_FAQ)],
    body,
  });
}

// =============================================================================
// SERVICES OVERVIEW
// =============================================================================
export function servicesPage(lang, v) {
  const t = T(lang); const fr = lang === "fr";
  const crumbs = [{ name: t(UI.nav.services), href: url("services", lang) }];
  const rows = services.map((s, n) => `
  <article class="svc-row ${n % 2 ? "svc-row--rev" : ""} reveal" aria-labelledby="row-${s.id}">
    ${hasPhoto(s.id) ? `<div class="svc-row__visual svc-row__visual--photo">${photo(s.id, lang, { sizes: "(max-width: 899px) 100vw, 50vw" })}</div>` : `<div class="svc-row__visual">${illus(s.illus, lang, (fr ? "Illustration : " : "Illustration: ") + t(s.name))}</div>`}
    <div class="svc-row__copy">
      <p class="eyebrow">${fr ? "Département" : "Department"} 0${n + 1}</p>
      <h2 id="row-${s.id}">${t(s.name)}</h2>
      <p class="lead">${t(s.heroLead)}</p>
      <ul class="checklist">${s.categories.slice(0, 4).map(c => `<li>${icon("check")} ${t(c.t)}</li>`).join("")}</ul>
      <div class="btn-row">
        <a class="btn btn--primary" href="${url("svc-" + s.id, lang)}">${fr ? "Voir le détail" : "See details"} ${icon("arrowRight")}</a>
        <a class="btn btn--outline" href="${url("request", lang)}?service=${s.id}">${fr ? "Demander ce service" : "Request this service"}</a>
      </div>
    </div>
  </article>`).join("");
  const modes = [
    ["refresh", L("Mission récurrente", "Recurring engagement"), L("Production mensuelle ou hebdomadaire selon un calendrier fixe : comptabilité, paie, reporting.", "Monthly or weekly production on a fixed calendar: accounting, payroll, reporting.")],
    ["flag", L("Mission ponctuelle", "One-off assignment"), L("Un projet défini : business plan, diagnostic financier, rattrapage comptable, budget annuel.", "A defined project: business plan, financial diagnosis, catch-up bookkeeping, annual budget.")],
    ["layers", L("Renfort de production", "Production support"), L("Une capacité supplémentaire pour les cabinets ou les directions financières en période haute.", "Extra capacity for accounting firms or finance teams in peak periods.")],
  ];
  const body = `
<section class="hero ${hasPhoto("texture") ? "hero--photo " : ""}hero--page" aria-labelledby="page-title">
  ${heroBg("texture", lang)}
  <div class="container">
    ${breadcrumbs(lang, crumbs)}
    <div class="hero__page-grid">
      <div><p class="eyebrow eyebrow--gold">${fr ? "Nos services" : "Our services"}</p>
      <h1 id="page-title">${fr ? "Comptabilité, paie, finance et conseil, sous une même signature" : "Accounting, payroll, finance and consulting under one signature"}</h1>
      <p class="hero__lead">${fr ? "Quatre départements complémentaires, chacun avec son équipe, et une règle commune : chaque livrable est réalisé, contrôlé, confirmé par l’expert financier puis validé par vous." : "Four complementary departments, each with its own team, and one shared rule: every deliverable is produced, checked, confirmed by the financial expert and then approved by you."}</p></div>
      <nav class="jump" aria-label="${fr ? "Accès direct aux départements" : "Jump to department"}">${services.map(s => `<a href="${url("svc-" + s.id, lang)}">${icon(s.icon)}<span>${t(s.name)}</span>${icon("arrowRight")}</a>`).join("")}</nav>
    </div>
  </div>
</section>
<section class="section section--light"><div class="container svc-rows">${rows}</div></section>
<section class="section section--navy section--pattern" aria-labelledby="combine">
  <div class="container split split--center">
    <div>${sectionHead(fr ? "Combiner les départements" : "Combining departments", fr ? "Une seule équipe, une seule clôture, une seule signature" : "One team, one close, one signature", fr ? "Lorsque vous confiez plusieurs départements à CDO Consulting, les travaux s’enchaînent naturellement : les écritures de paie alimentent la clôture comptable, qui alimente le tableau de bord mensuel, qui éclaire vos décisions stratégiques." : "When you entrust several departments to CDO Consulting, the work flows naturally: payroll entries feed the accounting close, which feeds the monthly dashboard, which informs your strategic decisions.", "section-head--light", "combine")}</div>
    <ol class="chain reveal">${["paie", "compta", "finance", "consulting"].map((id, n) => `<li><span class="chain__icon">${icon(byId[id].icon)}</span><span>${t(byId[id].name)}</span></li>`).join("")}</ol>
  </div>
</section>
<section class="section section--warm" aria-labelledby="modes">
  <div class="container">
    ${sectionHead(fr ? "Modes d’intervention" : "Engagement models", fr ? "Un engagement adapté à votre besoin" : "An engagement that fits your needs", "", "section-head--center", "modes")}
    <ul class="mode-grid">${modes.map(([i, a, b], n) => `<li class="mode reveal" style="--i:${n}"><span class="mode__icon">${icon(i)}</span><h3>${t(a)}</h3><p>${t(b)}</p></li>`).join("")}</ul>
  </div>
</section>
${ctaBand(lang, { id: "services" })}`;
  return page(lang, {
    key: "services", v, path: url("services", lang), alt: ROUTES.services, navKey: "services",
    title: fr ? "Nos services : comptabilité, paie, finance | CDO Consulting" : "Our services: accounting, payroll, finance | CDO Consulting",
    description: fr ? "Externalisation comptable, paie, contrôle de gestion et consulting financier pour entreprises et cabinets français. Quatre départements, une signature." : "Outsourced accounting, payroll support, management control and financial consulting for French businesses and firms. Four departments, one signature.",
    ld: [breadcrumbLd(lang, crumbs)],
    body,
  });
}

// =============================================================================
// SERVICE DETAIL
// =============================================================================
function processBlock(lang, s) {
  const t = T(lang);
  const steps = s.process.steps;
  return `<ol class="process process--${s.variant}">${steps.map((st, n) => `<li class="process__step reveal" style="--i:${n}">
    <span class="process__when">${t(st.when)}</span>
    <span class="process__dot" aria-hidden="true">${n + 1}</span>
    <div class="process__body"><h3>${t(st.t)}</h3><p>${t(st.d)}</p></div>
    ${s.variant === "phases" ? `<span class="process__bar" style="--start:${n * 22}%;--len:${[30, 42, 34, 26][n]}%" aria-hidden="true"></span>` : ""}
  </li>`).join("")}</ol>`;
}

const GLOSSARY = {
  compta: { title: L("L’environnement comptable et fiscal français", "The French accounting and tax environment"), items: [
    ["PCG", L("Plan Comptable Général, référentiel de la comptabilité française.", "Plan Comptable Général, the French accounting framework.")],
    ["TVA", L("Préparation des éléments selon votre régime : réel normal, simplifié…", "Data prepared according to your VAT regime: standard, simplified…")],
    ["IS", L("Impôt sur les sociétés : acomptes, solde et éléments de liasse.", "Corporate income tax: instalments, balance and return data.")],
    ["BIC / BNC", L("Catégories de bénéfices selon la nature de l’activité.", "Profit categories depending on the type of activity.")],
    ["FEC", L("Fichier des écritures comptables, cohérent avec la comptabilité tenue.", "Accounting entries file, consistent with the books kept.")],
    [L("Liasse fiscale", "Liasse fiscale"), L("Préparation des éléments destinés au professionnel responsable.", "Preparing data for the responsible professional.")],
    [L("Dossier de révision", "Review file"), L("Justification organisée des comptes, prête pour la revue.", "Organised account support, ready for review.")],
    [L("Dossier de clôture", "Closing file"), L("Ensemble des pièces et analyses de fin d’exercice.", "All year-end documents and analyses.")],
  ] },
  paie: { title: L("L’environnement paie français", "The French payroll environment"), items: [
    [L("Bulletins de paie", "Payslips"), L("Conformes à votre convention collective et à vos paramétrages.", "In line with your collective agreement and settings.")],
    ["DSN", L("Déclaration Sociale Nominative mensuelle et signalements d’événements.", "Monthly Déclaration Sociale Nominative and event reports.")],
    ["URSSAF", L("Préparation des éléments de cotisations.", "Preparing contribution data.")],
    [L("Cotisations sociales", "Social contributions"), L("Charges patronales et salariales, plafonds et exonérations.", "Employer and employee contributions, ceilings and exemptions.")],
    [L("Prélèvement à la source", "Withholding tax"), L("Application des taux transmis par l’administration.", "Applying the rates provided by the tax authorities.")],
    [L("Congés payés", "Paid leave"), L("Acquisition, prise et indemnisation suivies.", "Accrual, use and pay tracked.")],
    [L("Règles DOM", "Overseas rules"), L("Spécificités applicables dans les départements d’outre-mer.", "Rules specific to French overseas departments.")],
    [L("Administration du personnel", "HR administration"), L("Dossiers, entrées, sorties et échéances.", "Files, hires, leavers and deadlines.")],
  ] },
};

function specialBlock(lang, s) {
  const t = T(lang); const fr = lang === "fr";
  if (GLOSSARY[s.id]) {
    const g = GLOSSARY[s.id];
    return `<section class="section section--white" aria-labelledby="glossary-${s.id}"><div class="container">
      ${sectionHead(fr ? "Cadre de travail" : "Framework", t(g.title), "", "", "glossary-" + s.id)}
      <dl class="glossary">${g.items.map(([k, d], n) => `<div class="glossary__item reveal" style="--i:${n}"><dt>${t(k)}</dt><dd>${t(d)}</dd></div>`).join("")}</dl>
    </div></section>`;
  }
  if (s.id === "finance") {
    const kpis = [[L("Chiffre d’affaires", "Revenue"), "+6,2 %", "+6.2%", "up"], [L("Marge brute", "Gross margin"), "38,4 %", "38.4%", "up"], [L("Trésorerie à S+13", "Cash at W+13"), "▲", "▲", "up"], [L("Écart budget", "Budget variance"), "−1,8 %", "−1.8%", "down"]];
    return `<section class="section section--white" aria-labelledby="sample-dash"><div class="container split split--center">
      <div>${sectionHead(fr ? "À quoi ressemble un livrable" : "What a deliverable looks like", fr ? "Votre tableau de bord mensuel" : "Your monthly dashboard", fr ? "Une page de synthèse lisible en cinq minutes : indicateurs clés, écarts au budget, résultat par activité et par site, trésorerie prévisionnelle, et nos commentaires sur les points d’attention." : "A one-page summary you can read in five minutes: key indicators, budget variances, results by activity and site, forecast cash, and our comments on key points.", "", "sample-dash")}
      <p class="note">${icon("info")} ${fr ? "Exemple illustratif : les chiffres affichés sont fictifs." : "Illustrative example: the figures shown are fictitious."}</p></div>
      <div class="dash reveal" aria-hidden="true">
        <div class="dash__head"><span>${fr ? "Tableau de bord" : "Dashboard"}</span><span class="dash__pill">${fr ? "Mois M" : "Month M"}</span></div>
        <div class="dash__kpis">${kpis.map(([l, a, b, d]) => `<div class="dash__kpi"><span>${t(l)}</span><strong class="is-${d}">${fr ? a : b}</strong></div>`).join("")}</div>
        <div class="dash__chart">${Array.from({ length: 12 }, (_, i) => `<span style="--h:${[42, 50, 46, 58, 62, 55, 66, 72, 69, 78, 74, 84][i]}%"></span>`).join("")}</div>
        <div class="dash__rows">${[[L("Activité A", "Activity A"), 72], [L("Activité B", "Activity B"), 54], [L("Site 2", "Site 2"), 38]].map(([l, w]) => `<div><span>${t(l)}</span><i style="--w:${w}%"></i></div>`).join("")}</div>
      </div>
    </div></section>`;
  }
  if (s.id === "consulting") {
    const qs = [L("Mon projet est-il rentable, et à partir de quand ?", "Is my project profitable, and from when?"), L("De combien ai-je besoin, et comment le financer ?", "How much do I need, and how should I finance it?"), L("Que se passe-t-il si le chiffre d’affaires est inférieur de 20 % ?", "What happens if revenue is 20% lower?"), L("Quels sont les risques de l’entreprise que je souhaite acquérir ?", "What are the risks of the business I want to acquire?"), L("Ma croissance suit-elle le plan prévu ?", "Is my growth on plan?"), L("Comment présenter mon projet à une banque ?", "How should I present my project to a bank?")];
    return `<section class="section section--white" aria-labelledby="questions"><div class="container">
      ${sectionHead(fr ? "Les bonnes questions" : "The right questions", fr ? "Les questions auxquelles nous vous aidons à répondre" : "Questions we help you answer", "", "section-head--center", "questions")}
      <ul class="questions">${qs.map((q, n) => `<li class="reveal" style="--i:${n}"><span>?</span>${t(q)}</li>`).join("")}</ul>
    </div></section>`;
  }
  return "";
}

export function servicePage(lang, s, v) {
  const t = T(lang); const fr = lang === "fr";
  const name = t(s.name);
  const crumbs = [{ name: t(UI.nav.services), href: url("services", lang) }, { name, href: url("svc-" + s.id, lang) }];
  const req = `${url("request", lang)}?service=${s.id}`;
  const idx = services.indexOf(s) + 1;

  const sIntro = `<section class="section section--white" aria-labelledby="intro-${s.id}">
  <div class="container split split--intro">
    <div>
      ${sectionHead(fr ? "Le département" : "The department", fr ? `Ce que fait le département ${name}` : `What the ${name} department does`, "", "", "intro-" + s.id)}
      ${s.purpose.map(p => `<p class="lead-p">${t(p)}</p>`).join("")}
    </div>
    <aside class="aside-card reveal">
      <h3>${fr ? "Pour qui ?" : "Who is it for?"}</h3>
      <ul class="checklist">${s.forWhom.map(w => `<li>${icon("check")} ${t(w)}</li>`).join("")}</ul>
      <a class="btn btn--primary btn--block" href="${req}">${fr ? "Discuter de votre besoin" : "Discuss your needs"}</a>
    </aside>
  </div>
</section>`;

  const sProblems = `<section class="section section--navy section--pattern" aria-labelledby="pb-${s.id}">
  <div class="container">
    ${sectionHead(fr ? "Vos enjeux" : "Your challenges", fr ? "Les situations que nous vous aidons à résoudre" : "Situations we help you resolve", "", "section-head--light", "pb-" + s.id)}
    <ul class="problems">${s.problems.map((p, n) => `<li class="problem reveal" style="--i:${n}"><span class="problem__icon">${icon(p.icon)}</span><h3>${t(p.t)}</h3><p>${t(p.d)}</p></li>`).join("")}</ul>
  </div>
</section>`;

  const sTasks = `<section class="section section--light" aria-labelledby="tasks-${s.id}">
  <div class="container">
    ${sectionHead(fr ? "Missions détaillées" : "Detailed tasks", fr ? "Ce que notre équipe prend en charge" : "What our team takes care of", fr ? "Le périmètre exact est défini avec vous dans la lettre de mission : vous retenez les tâches utiles à votre organisation." : "The exact scope is agreed with you in the engagement letter: you choose the tasks that fit your organisation.", "", "tasks-" + s.id)}
    <div class="task-grid task-grid--${s.categories.length}">${s.categories.map((c, n) => `<article class="task-cat reveal" style="--i:${n}">
      <header><span class="task-cat__icon">${icon(c.icon)}</span><h3>${t(c.t)}</h3></header>
      <ul>${c.items.map(it => `<li>${icon("check")}<span>${t(it)}</span></li>`).join("")}</ul></article>`).join("")}</div>
  </div>
</section>`;

  const sProcess = `<section class="section section--blue" aria-labelledby="proc-${s.id}">
  <div class="container">
    ${sectionHead(fr ? "Méthode" : "Method", t(s.process.title), t(s.process.intro), "section-head--light", "proc-" + s.id)}
    ${processBlock(lang, s)}
  </div>
</section>`;

  const sDocs = `<section class="section section--warm" aria-labelledby="docs-${s.id}">
  <div class="container split split--docs">
    <div>
      ${sectionHead(fr ? "Ce dont nous avons besoin" : "What we need from you", fr ? "Documents et informations à transmettre" : "Documents and information to provide", fr ? "La liste précise est établie lors du cadrage, selon votre activité et le périmètre retenu." : "The exact list is drawn up during scoping, depending on your business and the agreed scope.", "", "docs-" + s.id)}
      <ul class="doc-list">${s.documents.map(d => `<li>${icon("doc")}<span>${t(d)}</span></li>`).join("")}</ul>
    </div>
    <div class="freq reveal">
      <h3>${icon("calendar")} ${fr ? "Fréquence d’intervention" : "Service frequency"}</h3>
      <table><caption class="sr-only">${fr ? "Fréquence d’intervention" : "Service frequency"}</caption><tbody>${s.frequency.map(f => `<tr><th scope="row">${t(f.when)}</th><td>${t(f.what)}</td></tr>`).join("")}</tbody></table>
      <p class="freq__note">${fr ? "Rythme indicatif, ajusté à votre organisation." : "Indicative rhythm, adjusted to your organisation."}</p>
    </div>
  </div>
</section>`;

  const sDeliv = `<section class="section section--white" aria-labelledby="deliv-${s.id}">
  <div class="container">
    ${sectionHead(fr ? "Livrables" : "Deliverables", fr ? "Ce que vous recevez" : "What you receive", "", "section-head--center", "deliv-" + s.id)}
    <ul class="deliverables">${s.deliverables.map((d, n) => `<li class="deliverable reveal" style="--i:${n}"><span class="deliverable__fold" aria-hidden="true"></span><span class="deliverable__icon">${icon(d.icon)}</span><h3>${t(d.t)}</h3><p>${t(d.d)}</p></li>`).join("")}</ul>
  </div>
</section>`;

  const sTeam = `<section class="section section--light" aria-labelledby="team-${s.id}">
  <div class="container split split--center">
    <div>
      ${sectionHead(fr ? "Équipe dédiée" : "Dedicated team", fr ? "Votre équipe pour ce département" : "Your team for this department", fr ? "Une équipe est affectée à votre entreprise et à votre mission. Sa composition dépend de votre volume, de la complexité et du niveau d’accompagnement attendu." : "A team is assigned to your company and engagement. Its composition depends on your volume, complexity and expected level of support.", "", "team-" + s.id)}
      <ul class="roles">
        <li class="reveal"><span class="roles__icon">${icon("workflow")}</span><div><h3>${fr ? "Le senior" : "The senior"}</h3><p>${fr ? "Réalise la mission au quotidien et reste votre interlocuteur opérationnel." : "Carries out the work day to day and is your operational contact."}</p></div></li>
        <li class="reveal"><span class="roles__icon">${icon("eye")}</span><div><h3>${fr ? "Le contrôleur" : "The controller"}</h3><p>${fr ? "Contrôle chaque livrable avant transmission." : "Checks every deliverable before it is sent."}</p></div></li>
        <li class="reveal"><span class="roles__icon roles__icon--gold">${icon("shield")}</span><div><h3>Dhia Ouni, ${fr ? "expert financier (gérant)" : "financial expert (managing director)"}</h3><p>${fr ? "Confirme et signe les travaux ; interlocuteur pour les sujets de fond." : "Confirms and signs off the work; your contact for key matters."}</p></div></li>
        <li class="reveal"><span class="roles__icon">${icon("userCheck")}</span><div><h3>${fr ? "Votre interlocuteur" : "Your contact"}</h3><p>${fr ? "Transmet les informations et valide les livrables pour votre entreprise." : "Provides information and approves deliverables for your company."}</p></div></li>
      </ul>
    </div>
    <div class="collab reveal">
      <h3>${fr ? "Comment nous collaborons" : "How we work together"}</h3>
      <ul class="collab__list">
        <li>${icon("calendar")}<span>${fr ? "Calendrier partagé des transmissions, contrôles et livraisons" : "Shared calendar for submissions, checks and deliveries"}</span></li>
        <li>${icon("message")}<span>${fr ? "Canaux convenus : email, téléphone, visioconférence, WhatsApp" : "Agreed channels: email, phone, video call, WhatsApp"}</span></li>
        <li>${icon("folder")}<span>${fr ? "Espace documentaire organisé et partagé" : "Organised, shared document space"}</span></li>
        <li>${icon("clock")}<span>${fr ? "Disponibilité aux horaires français" : "Available during French business hours"}</span></li>
        <li>${icon("chart")}<span>${fr ? "Point régulier sur l’avancement et les points d’attention" : "Regular update on progress and key points"}</span></li>
      </ul>
    </div>
  </div>
</section>`;

  const sQuality = `<section class="section section--navy" aria-labelledby="qc-${s.id}">
  <div class="container split split--center">
    <div>
      ${sectionHead(fr ? "Contrôle qualité" : "Quality control", fr ? "Les points de contrôle de ce département" : "This department’s control points", fr ? "Ils s’ajoutent au circuit commun : production, revue, supervision de l’expert financier, validation client." : "They come on top of the common circuit: production, review, supervision by the financial expert, client approval.", "section-head--light", "qc-" + s.id)}
      <ul class="checklist checklist--light">${s.quality.map(q => `<li>${icon("checkCircle")} ${t(q)}</li>`).join("")}</ul>
    </div>
    <ol class="mini-pipeline reveal">${QUALITY_STEPS.map((q, n) => `<li><span>${n + 1}</span><div><strong>${t(q.t)}</strong><small>${t(q.role)}</small></div></li>`).join("")}</ol>
  </div>
</section>`;

  const sScope = s.scope ? `<section class="section section--white" aria-labelledby="scope-${s.id}">
  <div class="container">
    ${sectionHead(fr ? "Périmètre" : "Scope", fr ? "Qui fait quoi" : "Who does what", t(s.scopeNote), "", "scope-" + s.id)}
    <div class="scope">
      <div class="scope__col scope__col--we reveal"><h3>${icon("checkCircle")} ${fr ? "Pris en charge par CDO Consulting" : "Handled by CDO Consulting"}</h3><ul>${s.scope.we.map(x => `<li>${t(x)}</li>`).join("")}</ul></div>
      <div class="scope__col reveal"><h3>${icon("scale")} ${fr ? "Reste du ressort du client ou du professionnel habilité" : "Remains with the client or the authorised professional"}</h3><ul>${s.scope.them.map(x => `<li>${t(x)}</li>`).join("")}</ul></div>
    </div>
  </div>
</section>` : "";

  const sRelated = `<section class="section section--light" aria-labelledby="rel-${s.id}">
  <div class="container">
    ${sectionHead(fr ? "Départements complémentaires" : "Related departments", fr ? "Aller plus loin" : "Go further", fr ? "Les départements se combinent librement, avec le même interlocuteur." : "Departments combine freely, with the same point of contact.", "", "rel-" + s.id)}
    <ul class="related">${s.related.map(id => { const r = byId[id]; return `<li class="reveal"><a href="${url("svc-" + id, lang)}"><span class="related__icon">${icon(r.icon)}</span><span><strong>${t(r.name)}</strong><small>${t(r.short)}</small></span>${icon("arrowRight")}</a></li>`; }).join("")}
    <li class="reveal"><a href="${url("quality", lang)}"><span class="related__icon">${icon("shield")}</span><span><strong>${t(UI.nav.quality)}</strong><small>${fr ? "Notre méthode de contrôle et de protection des données." : "Our control method and data protection."}</small></span>${icon("arrowRight")}</a></li></ul>
    ${shareBar(lang, url("svc-" + s.id, lang), name + " — CDO Consulting")}
  </div>
</section>`;

  // Different section order per department so pages are not clones
  const order = {
    compta: [sIntro, sProblems, sTasks, sProcess, specialBlock(lang, s), sDocs, sDeliv, sTeam, sQuality, sScope, sRelated],
    paie: [sIntro, sTasks, sProblems, sProcess, sDeliv, specialBlock(lang, s), sDocs, sQuality, sTeam, sScope, sRelated],
    finance: [sIntro, sProblems, specialBlock(lang, s), sTasks, sProcess, sDeliv, sDocs, sTeam, sQuality, sRelated],
    consulting: [sIntro, specialBlock(lang, s), sProblems, sTasks, sProcess, sDeliv, sDocs, sTeam, sQuality, sRelated],
  }[s.id];

  const body = `
<section class="hero ${hasPhoto(s.id) ? "hero--photo " : ""}hero--service hero--${s.id}" aria-labelledby="page-title">
  ${heroBg(s.id, lang)}
  <div class="container">
    ${breadcrumbs(lang, crumbs)}
    <div class="hero__grid">
      <div class="hero__copy">
        <p class="eyebrow eyebrow--gold"><span class="hero__badge">${icon(s.icon)}</span> ${fr ? "Département" : "Department"} 0${idx} · ${name}</p>
        <h1 id="page-title">${t(s.heroTitle)}</h1>
        <p class="hero__lead">${t(s.heroLead)}</p>
        <div class="hero__actions">
          <a class="btn btn--gold btn--lg" href="${req}">${fr ? "Demander un accompagnement" : "Request support"} ${icon("arrowRight")}</a>
          <a class="btn btn--ghost-light btn--lg" href="#tasks-${s.id}">${fr ? "Voir les missions" : "See the tasks"}</a>
        </div>
        <ul class="chips">${s.chips.map(c => `<li>${t(c)}</li>`).join("")}</ul>
      </div>
      ${hasPhoto(s.id) ? "" : `<div class="hero__visual">${illus(s.illus, lang, (fr ? "Illustration : " : "Illustration: ") + name)}</div>`}
    </div>
  </div>
</section>
${order.join("\n")}
${ctaBand(lang, { id: s.id, service: s.id, title: fr ? `Un besoin en ${name.toLowerCase()} ?` : `Need support with ${name.toLowerCase()}?`, ctaLabel: fr ? "Demander une étude personnalisée" : "Request a tailored proposal" })}`;

  return page(lang, {
    key: "svc-" + s.id, v, path: url("svc-" + s.id, lang), alt: ROUTES["svc-" + s.id], navKey: "services", bodyClass: "is-service",
    title: `${t(s.seoTitle)} | CDO Consulting`,
    description: t(s.seoDesc),
    ld: [breadcrumbLd(lang, crumbs), {
      "@context": "https://schema.org", "@type": "Service", name, serviceType: name, description: t(s.seoDesc),
      provider: { "@id": abs("/#organization") }, areaServed: { "@type": "Country", name: "France" }, url: abs(url("svc-" + s.id, lang)),
    }],
    body,
  });
}

// =============================================================================
// FIRM / ORGANISATION
// =============================================================================
export function firmPage(lang, v) {
  const t = T(lang); const fr = lang === "fr";
  const crumbs = [{ name: t(UI.nav.firm), href: url("firm", lang) }];
  const factors = [["briefcase", L("Activité", "Business activity")], ["layers", L("Volume de travail", "Workload")], ["target", L("Services retenus", "Selected services")], ["workflow", L("Complexité", "Complexity")], ["users", L("Niveau d’accompagnement", "Level of support")]];
  const body = `
<section class="hero ${hasPhoto("firm") ? "hero--photo " : ""}hero--page" aria-labelledby="page-title">
  ${heroBg("firm", lang)}
  <div class="container">
    ${breadcrumbs(lang, crumbs)}
    <div class="hero__page-grid">
      <div><p class="eyebrow eyebrow--gold">${fr ? "Le cabinet" : "The firm"}</p>
      <h1 id="page-title">${fr ? "Une signature unique, une équipe dédiée" : "One signature, a dedicated team"}</h1>
      <p class="hero__lead">${fr ? "CDO Consulting réunit comptabilité, paie, finance et conseil sous une même signature, pour accompagner les entreprises françaises depuis la Tunisie." : "CDO Consulting brings accounting, payroll, finance and consulting together under one signature, supporting French businesses from Tunisia."}</p></div>
      <ul class="hero__facts">
        <li><strong>4</strong><span>${fr ? "départements" : "departments"}</span></li>
        <li><strong>2</strong><span>${fr ? "rôles par département : senior et contrôleur" : "roles per department: senior and controller"}</span></li>
        <li><strong>1</strong><span>${fr ? "validation finale : celle de l’expert financier" : "final sign-off: the financial expert’s"}</span></li>
      </ul>
    </div>
  </div>
</section>

<section class="section section--white" aria-labelledby="about">
  <div class="container split split--intro">
    <div>
      ${sectionHead(fr ? "Qui sommes-nous" : "Who we are", fr ? "Un cabinet organisé autour de la fiabilité" : "A firm organised around reliability", "", "", "about")}
      <p class="lead-p">${fr ? "CDO Consulting accompagne les TPE, PME et cabinets d’expertise comptable dans leurs travaux comptables, de paie et financiers. Notre conviction : externaliser n’a de valeur que si le travail est fiable, livré à temps et contrôlé." : "CDO Consulting supports small and medium-sized businesses and accounting firms with their accounting, payroll and financial work. Our conviction: outsourcing only has value if the work is reliable, delivered on time and checked."}</p>
      <p class="lead-p">${fr ? "Notre équipe est basée à La Nouvelle Soukra, dans le gouvernorat de Tunis, en Tunisie. Elle travaille aux horaires français et échange en français avec vos équipes. Nous n’avons pas de bureau en France : nous intervenons à distance et, selon les besoins de la mission, l’expert financier se déplace chez nos clients." : "Our team is based in La Nouvelle Soukra, in the Tunis governorate, Tunisia. It works French business hours and communicates in French with your teams. We have no office in France: we work remotely and, as the engagement requires, the financial expert visits our clients."}</p>
    </div>
    <aside class="profile reveal" aria-labelledby="profile-name">
      <div class="profile__mono" aria-hidden="true">DO</div>
      <h3 id="profile-name">Dhia Ouni</h3>
      <p class="profile__role">${fr ? "Expert financier (gérant)" : "Financial expert (managing director)"}</p>
      <p>${fr ? "Expert en finance d’entreprise, comptabilité, contrôle de gestion et conseil. Il confirme et signe les travaux de chaque département, et étudie personnellement chaque nouvelle demande." : "Expert in corporate finance, accounting, management control and consulting. He confirms and signs off the work of every department, and personally reviews every new request."}</p>
      <a class="btn btn--outline btn--block" href="${url("contact", lang)}">${fr ? "Contacter Dhia Ouni" : "Contact Dhia Ouni"}</a>
    </aside>
  </div>
</section>

<section class="section section--navy section--pattern" aria-labelledby="org">
  <div class="container">
    ${sectionHead(fr ? "Organisation" : "Organisation", fr ? "Quatre départements, une même supervision" : "Four departments, one supervision", fr ? "Chaque département s’organise autour de deux rôles complémentaires : un senior qui réalise la mission et un contrôleur qui contrôle chaque livrable. L’expert financier confirme et signe l’ensemble." : "Each department is built around two complementary roles: a senior who carries out the work and a controller who checks every deliverable. The financial expert confirms and signs off everything.", "section-head--light section-head--center", "org")}
    <div class="org reveal">${IL.orgIllus(fr ? "Organigramme : l’expert financier supervise quatre départements, chacun avec un senior et un contrôleur" : "Org chart: the financial expert supervises four departments, each with a senior and a controller", {
      manager: "Dhia Ouni", managerRole: fr ? "Expert financier (gérant)" : "Financial expert (MD)",
      senior: fr ? "Senior · production" : "Senior · production", controller: fr ? "Contrôleur · revue" : "Controller · review",
      depts: fr ? [["Comptabilité", "& Fiscalité"], ["Paie", "& Social"], ["Finance &", "Contrôle de gestion"], ["Consulting", "& Stratégie"]] : [["Accounting", "& Tax"], ["Payroll", "& HR Admin"], ["Finance &", "Mgmt Control"], ["Consulting", "& Strategy"]],
    })}</div>
  </div>
</section>

<section class="section section--warm" id="equipe-dediee" aria-labelledby="team">
  <div class="container split split--team">
    <div class="split__aside">
      ${sectionHead(fr ? "Le modèle d’équipe dédiée" : "The dedicated team model", fr ? "De l’analyse de vos besoins à votre validation" : "From needs analysis to your approval", fr ? "Chaque client reçoit une équipe affectée à son entreprise et à sa mission. Voici comment elle est constituée et comment elle travaille." : "Every client receives a team assigned to its company and engagement. Here is how it is formed and how it works.", "", "team")}
      <div class="factors reveal">
        <p class="factors__title">${fr ? "La composition de l’équipe dépend de :" : "Team composition depends on:"}</p>
        <ul>${factors.map(([i, l]) => `<li>${icon(i)} ${t(l)}</li>`).join("")}</ul>
      </div>
    </div>
    ${teamTimeline(lang)}
  </div>
</section>

<section class="section section--white" aria-labelledby="collab">
  <div class="container">
    ${sectionHead(fr ? "Collaboration" : "Collaboration", fr ? "Comment vous travaillez avec votre équipe" : "How you work with your team", "", "section-head--center", "collab")}
    <ul class="collab-grid">
      ${[["users", L("Un interlocuteur désigné", "A designated contact"), L("Vous savez toujours à qui vous adresser, pour chaque département et pour les sujets de fond.", "You always know who to contact, for each department and for key matters.")],
        ["calendar", L("Un calendrier partagé", "A shared calendar"), L("Dates de transmission, de contrôle et de livraison fixées ensemble dès le démarrage.", "Submission, control and delivery dates agreed together from the start.")],
        ["message", L("Des canaux convenus", "Agreed channels"), L("Email, téléphone, visioconférence ou WhatsApp, selon vos préférences.", "Email, phone, video call or WhatsApp, as you prefer.")],
        ["folder", L("Des documents organisés", "Organised documents"), L("Un espace d’échange structuré : chaque pièce a sa place et son historique.", "A structured exchange space: every document has its place and history.")],
        ["clock", L("Les horaires français", "French business hours"), L("Une équipe disponible pendant vos heures de travail.", "A team available during your working hours.")],
        ["globe", L("Français et anglais", "French and English"), L("Échanges et livrables en français, ou en anglais si besoin.", "Communication and deliverables in French, or English if needed.")]]
        .map(([i, a, b], n) => `<li class="reveal" style="--i:${n}"><span class="collab-grid__icon">${icon(i)}</span><h3>${t(a)}</h3><p>${t(b)}</p></li>`).join("")}
    </ul>
  </div>
</section>

<section class="section section--light" aria-labelledby="firm-services">
  <div class="container">
    ${sectionHead(fr ? "Nos départements" : "Our departments", fr ? "Ce que nous faisons" : "What we do", "", "", "firm-services")}
    ${serviceCards(lang, "svc-cards--compact")}
  </div>
</section>
${ctaBand(lang, { id: "firm" })}`;
  return page(lang, {
    key: "firm", v, path: url("firm", lang), alt: ROUTES.firm, navKey: "firm",
    title: fr ? "Le cabinet et l’équipe dédiée — CDO Consulting" : "The firm and the dedicated team — CDO Consulting",
    description: fr ? "Quatre départements, un senior et un contrôleur par département, validation finale par l’expert financier. Équipe en Tunisie, à l’horaire français." : "Four departments, a senior and a controller in each, final sign-off by the financial expert. Team based in Tunisia, aligned with French hours.",
    ld: [breadcrumbLd(lang, crumbs), orgLd(lang)],
    body,
  });
}

// =============================================================================
// QUALITY & CONFIDENTIALITY
// =============================================================================
export function qualityPage(lang, v) {
  const t = T(lang); const fr = lang === "fr";
  const crumbs = [{ name: t(UI.nav.quality), href: url("quality", lang) }];
  const raci = [
    [L("Réalisation des travaux", "Carrying out the work"), "R", "", "", ""],
    [L("Contrôle de chaque livrable", "Checking every deliverable"), "", "R", "", ""],
    [L("Confirmation et signature CDO", "CDO confirmation and sign-off"), "", "", "R", ""],
    [L("Validation avant dépôt ou envoi", "Approval before filing or sending"), "", "", "", "R"],
    [L("Transmission des informations", "Providing information"), "", "", "", "R"],
  ];
  const conf = [
    ["key", L("Accès contrôlés", "Controlled access"), L("Seules les personnes affectées à votre mission accèdent à vos informations. Les accès à vos outils sont nominatifs et limités au périmètre convenu ; ils sont retirés en fin de mission.", "Only people assigned to your engagement access your information. Access to your tools is named and limited to the agreed scope; it is removed at the end of the engagement.")],
    ["lock", L("Échanges sécurisés", "Secure exchanges"), L("Les documents transitent par les canaux convenus avec vous (espace de partage, outils de votre environnement). Nous évitons la circulation de pièces sensibles par des canaux non adaptés.", "Documents travel through the channels agreed with you (file-sharing space, tools in your environment). We avoid sending sensitive documents through unsuitable channels.")],
    ["folder", L("Organisation documentaire", "Document organisation"), L("Chaque pièce est classée selon une arborescence définie. Vous savez où se trouve chaque justificatif et qui l’a traité.", "Every document is filed in a defined structure. You know where each piece of evidence is and who processed it.")],
    ["eye", L("Traçabilité", "Traceability"), L("Les contrôles réalisés, les anomalies relevées et leur traitement sont documentés dans les dossiers de travail.", "Checks performed, anomalies found and how they were handled are documented in working files.")],
    ["handshake", L("Engagement de confidentialité", "Confidentiality commitment"), L("La confidentialité de vos informations est prévue dans la lettre de mission et s’applique à toute l’équipe.", "Confidentiality of your information is set out in the engagement letter and applies to the whole team.")],
    ["shield", L("Données personnelles (RGPD)", "Personal data (GDPR)"), L("Lorsque nous traitons des données personnelles pour votre compte (paie notamment), un accord de sous-traitance conforme à l’article 28 du RGPD encadre nos obligations.", "When we process personal data on your behalf (payroll in particular), a data processing agreement under Article 28 GDPR sets out our obligations.")],
  ];
  const body = `
<section class="hero ${hasPhoto("quality") ? "hero--photo " : ""}hero--page hero--quality" aria-labelledby="page-title">
  ${heroBg("quality", lang)}
  <div class="container">
    ${breadcrumbs(lang, crumbs)}
    <div class="hero__page-grid">
      <div><p class="eyebrow eyebrow--gold">${fr ? "Qualité & confidentialité" : "Quality & confidentiality"}</p>
      <h1 id="page-title">${fr ? "Un contrôle à chaque étape, une confidentialité à chaque échange" : "Checks at every step, confidentiality in every exchange"}</h1>
      <p class="hero__lead">${fr ? "Rien n’est déposé ni envoyé sans quatre étapes : production, revue, supervision de l’expert financier et validation par votre direction." : "Nothing is filed or sent without four steps: production, review, supervision by the financial expert and approval by your management."}</p></div>
      <div class="hero__seal reveal" aria-hidden="true">${icon("shield")}</div>
    </div>
  </div>
</section>

<section class="section section--white" aria-labelledby="circuit">
  <div class="container">
    ${sectionHead(fr ? "Le circuit de contrôle" : "The control circuit", fr ? "Production → Revue & contrôle → Supervision CDO → Validation client" : "Production → Review & control → CDO supervision → Client approval", fr ? "Le même circuit s’applique aux quatre départements." : "The same circuit applies to all four departments.", "section-head--center", "circuit")}
    ${qualityPipeline(lang, "pipeline--light")}
  </div>
</section>

<section class="section section--light" aria-labelledby="raci">
  <div class="container split split--center">
    <div>
      ${sectionHead(fr ? "Responsabilités" : "Responsibilities", fr ? "Des rôles définis, sans zone grise" : "Defined roles, no grey areas", fr ? "Chaque étape a un responsable identifié. Lorsque la réglementation l’exige, la validation finale relève du professionnel habilité." : "Every step has an identified owner. Where regulations require it, final approval rests with the authorised professional.", "", "raci")}
    </div>
    <div class="table-wrap reveal">
      <table class="raci">
        <caption class="sr-only">${fr ? "Matrice des responsabilités" : "Responsibility matrix"}</caption>
        <thead><tr><th scope="col">${fr ? "Étape" : "Step"}</th><th scope="col">Senior</th><th scope="col">${fr ? "Contrôleur" : "Controller"}</th><th scope="col">${fr ? "Expert financier" : "Financial expert"}</th><th scope="col">Client</th></tr></thead>
        <tbody>${raci.map(([l, ...c]) => `<tr><th scope="row">${t(l)}</th>${c.map(x => `<td>${x ? `<span class="raci__dot" title="${fr ? "Responsable" : "Responsible"}">${icon("check")}</span><span class="sr-only">${fr ? "Responsable" : "Responsible"}</span>` : ""}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>
  </div>
</section>

<section class="section section--blue" aria-labelledby="controls">
  <div class="container">
    ${sectionHead(fr ? "Points de contrôle" : "Control points", fr ? "Ce que nous vérifions, département par département" : "What we check, department by department", "", "section-head--light", "controls")}
    <div class="qc-grid">${services.map((s, n) => `<article class="qc-card reveal" style="--i:${n}"><header>${icon(s.icon)}<h3>${t(s.name)}</h3></header>
      <ul>${s.quality.slice(0, 4).map(q => `<li>${icon("check")}<span>${t(q)}</span></li>`).join("")}</ul>
      <a class="link-arrow link-arrow--light" href="${url("svc-" + s.id, lang)}">${fr ? "Voir le département" : "See the department"} ${icon("arrowRight")}</a></article>`).join("")}</div>
  </div>
</section>

<section class="section section--warm" aria-labelledby="confid">
  <div class="container">
    ${sectionHead(fr ? "Confidentialité" : "Confidentiality", fr ? "Vos informations, protégées et maîtrisées" : "Your information, protected and under control", "", "", "confid")}
    <ul class="conf-grid">${conf.map(([i, a, b], n) => `<li class="reveal" style="--i:${n}"><span class="conf-grid__icon">${icon(i)}</span><h3>${t(a)}</h3><p>${t(b)}</p></li>`).join("")}</ul>
  </div>
</section>

<section class="section section--white" aria-labelledby="gdpr">
  <div class="container split split--intro">
    <div>
      ${sectionHead("RGPD", fr ? "Données personnelles et transferts internationaux" : "Personal data and international transfers", "", "", "gdpr")}
      <p class="lead-p">${fr ? "Notre équipe est basée en Tunisie : si vous nous écrivez depuis la France ou un autre pays de l’Union européenne, vos données sont reçues et traitées depuis la Tunisie, hors de l’Union européenne. Notre politique de confidentialité explique ce traitement, nos prestataires techniques et vos droits ; vous pouvez aussi nous interroger sur les garanties applicables à ces transferts." : "Our team is based in Tunisia: if you write to us from France or another EU country, your data is received and processed from Tunisia, outside the European Union. Our privacy policy explains this processing, our technical providers and your rights; you can also ask us about the safeguards applicable to these transfers."}</p>
      <p class="lead-p">${fr ? "Nous appliquons le principe de minimisation : nous demandons uniquement les informations utiles à la mission, et chaque accès est encadré dans le temps et dans son périmètre." : "We apply data minimisation: we request only the information the engagement requires, and every access is defined in time and scope."}</p>
    </div>
    <aside class="aside-card aside-card--note reveal">
      <h3>${icon("shield")} ${fr ? "Une expertise certifiée RGPD" : "GDPR-certified expertise"}</h3>
      <p>${fr ? "Notre expert financier (gérant), Dhia Ouni, est certifié en protection des données personnelles (RGPD). Cette expertise guide notre organisation, nos procédures internes et les clauses contractuelles convenues avec chaque client." : "Our financial expert (managing director), Dhia Ouni, holds a GDPR (personal data protection) certification. This expertise shapes our organisation, our internal procedures and the contractual clauses agreed with each client."}</p>
      <a class="link-arrow" href="${url("privacy", lang)}">${fr ? "Politique de confidentialité" : "Privacy policy"} ${icon("arrowRight")}</a>
    </aside>
  </div>
</section>
${ctaBand(lang, { id: "quality" })}`;
  return page(lang, {
    key: "quality", v, path: url("quality", lang), alt: ROUTES.quality, navKey: "quality",
    title: fr ? "Qualité, contrôle et confidentialité — CDO Consulting" : "Quality, control and confidentiality — CDO Consulting",
    description: fr ? "Production, revue, supervision de l’expert financier, validation client : notre circuit de contrôle. Accès contrôlés, traçabilité, transparence." : "Production, review, supervision by the financial expert, client approval: our control circuit. Controlled access, traceability, transparency.",
    ld: [breadcrumbLd(lang, crumbs)],
    body,
  });
}

// =============================================================================
// REQUEST (multi-step form shell — rendered by /assets/js/form.js)
// =============================================================================
export function requestPage(lang, v) {
  const t = T(lang); const fr = lang === "fr";
  const crumbs = [{ name: fr ? "Demande d’accompagnement" : "Request support", href: url("request", lang) }];
  const c = config.contact;
  const body = `
<section class="hero ${hasPhoto("remote") ? "hero--photo " : ""}hero--page hero--compact" aria-labelledby="page-title">
  ${heroBg("remote", lang)}
  <div class="container">
    ${breadcrumbs(lang, crumbs)}
    <p class="eyebrow eyebrow--gold">${fr ? "Demande d’accompagnement" : "Support request"}</p>
    <h1 id="page-title">${fr ? "Décrivez votre besoin, nous préparons une proposition sur mesure" : "Describe your needs, we prepare a tailored proposal"}</h1>
    <p class="hero__lead">${fr ? "Sept étapes courtes, environ cinq minutes. Dhia Ouni, expert financier (gérant), étudie personnellement votre demande et vous recontacte. Aucun tarif automatique, aucun engagement." : "Seven short steps, about five minutes. Dhia Ouni, financial expert (managing director), personally reviews your request and contacts you. No automatic pricing, no commitment."}</p>
  </div>
</section>
<section class="section section--light section--form">
  <div class="container form-layout">
    <div class="form-shell" id="inquiry" data-endpoint="${config.formEndpoint}">
      <noscript><div class="notice notice--warn">${fr ? `Le formulaire nécessite JavaScript. Vous pouvez aussi nous écrire à <a href="mailto:${c.email}">${c.email}</a> ou nous appeler au ${c.phoneDisplay}.` : `The form requires JavaScript. You can also email <a href="mailto:${c.email}">${c.email}</a> or call ${c.phoneDisplay}.`}</div></noscript>
      <div class="form-loading" data-form-loading>${fr ? "Chargement du formulaire…" : "Loading the form…"}</div>
    </div>
    <aside class="form-aside">
      <div class="aside-card">
        <h2 class="h3">${fr ? "Comment se passe la suite ?" : "What happens next?"}</h2>
        <ol class="next-steps">
          <li><strong>${fr ? "Étude de votre demande" : "Your request is reviewed"}</strong><span>${fr ? "par Dhia Ouni, personnellement." : "by Dhia Ouni, personally."}</span></li>
          <li><strong>${fr ? "Prise de contact" : "We get in touch"}</strong><span>${fr ? "par le moyen que vous avez choisi." : "using your preferred method."}</span></li>
          <li><strong>${fr ? "Échange approfondi" : "In-depth discussion"}</strong><span>${fr ? "pour préciser le périmètre." : "to clarify the scope."}</span></li>
          <li><strong>${fr ? "Proposition commerciale" : "Commercial proposal"}</strong><span>${fr ? "adaptée à votre organisation." : "tailored to your organisation."}</span></li>
        </ol>
      </div>
      <div class="aside-card aside-card--navy">
        <h2 class="h3">${fr ? "Vous préférez échanger directement ?" : "Prefer to talk directly?"}</h2>
        <ul class="contact-mini">
          <li>${icon("mail")}<a href="mailto:${c.email}" data-track="email_click">${c.email}</a></li>
          <li>${icon("phone")}<a href="tel:${c.phoneE164}">${c.phoneDisplay}</a></li>
          <li>${icon("whatsapp")}<a href="${waLink()}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_click">WhatsApp</a></li>
        </ul>
      </div>
      <p class="form-aside__privacy">${icon("lock")} ${fr ? "Vos réponses restent dans votre navigateur jusqu’à l’envoi." : "Your answers stay in your browser until you send them."} <a href="${url("privacy", lang)}">${fr ? "Confidentialité" : "Privacy"}</a></p>
    </aside>
  </div>
</section>`;
  return page(lang, {
    key: "request", v, path: url("request", lang), alt: ROUTES.request, navKey: "request", formPage: true, bodyClass: "is-request",
    title: fr ? "Demande d’accompagnement | CDO Consulting" : "Request a tailored proposal | CDO Consulting",
    description: fr ? "Décrivez votre besoin en comptabilité, paie, finance ou consulting. Dhia Ouni étudie personnellement chaque demande et prépare une proposition adaptée." : "Describe your accounting, payroll, finance or consulting needs. Dhia Ouni personally reviews every request and prepares a suitable proposal.",
    ld: [breadcrumbLd(lang, crumbs)],
    body,
  });
}

// =============================================================================
// CONTACT
// =============================================================================
// Quick contact form (contact page) — rendered server-side, driven by /assets/js/contact-form.js,
// validated by shared/contact-schema.js, sent by functions/api/contact.js (email) or wa.me (WhatsApp).
function quickContactForm(lang) {
  const fr = lang === "fr";
  const t = T(lang);
  const err = n => `<p class="field__error" id="qc-${n}-err" data-error-for="${n}"></p>`;
  const svcChoices = SERVICES.map(s => `<label class="choice"><input type="checkbox" name="services" value="${s.v}"><span class="choice__mark">${icon("check")}</span><span>${esc(s[lang])}</span></label>`).join("");
  const radio = METHODS.map((m, i) => `<label class="choice choice--radio"><input type="radio" name="contactMethod" value="${m.v}"${i === 0 ? " checked" : ""}><span class="choice__mark"></span><span>${icon(m.v === "email" ? "mail" : "whatsapp")} ${esc(m[lang])}</span></label>`).join("");
  return `
<section class="section section--white" id="ecrire" aria-labelledby="qc-title">
  <div class="container split split--docs qc-layout">
    <div class="qc-intro">
      ${sectionHead(fr ? "Message rapide" : "Quick message", fr ? "Décrivez votre besoin en quelques lignes" : "Describe your needs in a few lines", fr ? "Indiquez le ou les services qui vous intéressent et comment vous préférez être recontacté. Pour une proposition détaillée, utilisez plutôt le formulaire guidé." : "Tell us which service(s) you are interested in and how you would like us to get back to you. For a detailed proposal, use the guided form instead.", "", "qc-title")}
      <ul class="qc-points">
        <li>${icon("mail")}<span>${fr ? "<strong>Par email</strong> : votre message nous est transmis directement, nous vous répondons à l’adresse indiquée." : "<strong>By email</strong>: your message is sent to us directly and we reply to the address you give."}</span></li>
        <li>${icon("whatsapp")}<span>${fr ? "<strong>Par WhatsApp</strong> : WhatsApp s’ouvre avec votre message prérempli ; il vous suffit d’appuyer sur « Envoyer »." : "<strong>By WhatsApp</strong>: WhatsApp opens with your message prefilled; you just tap “Send”."}</span></li>
      </ul>
      <a class="link-arrow" href="${url("request", lang)}">${fr ? "Préférer le formulaire guidé" : "Use the guided form instead"} ${icon("arrowRight")}</a>
    </div>
    <div class="qcf-card reveal">
      <noscript><p class="qc-noscript">${fr ? `Ce formulaire nécessite JavaScript. Vous pouvez nous écrire directement à <a href="mailto:${config.contact.email}">${config.contact.email}</a> ou sur <a href="${waLink()}">WhatsApp</a>.` : `This form requires JavaScript. You can write to us directly at <a href="mailto:${config.contact.email}">${config.contact.email}</a> or on <a href="${waLink()}">WhatsApp</a>.`}</p></noscript>
      <form class="qc-form" id="quick-contact" data-endpoint="/api/contact" novalidate hidden>
        <div class="qcf-grid">
          <div class="field" data-field="firstName"><label for="qc-firstName">${fr ? "Prénom" : "First name"}</label><input id="qc-firstName" name="firstName" type="text" autocomplete="given-name" maxlength="80" required aria-describedby="qc-firstName-err">${err("firstName")}</div>
          <div class="field" data-field="lastName"><label for="qc-lastName">${fr ? "Nom" : "Last name"}</label><input id="qc-lastName" name="lastName" type="text" autocomplete="family-name" maxlength="80" required aria-describedby="qc-lastName-err">${err("lastName")}</div>
          <fieldset class="field field--full" data-field="services"><legend>${fr ? "Service(s) souhaité(s)" : "Service(s) needed"}</legend><p class="field__help" id="qc-services-help">${fr ? "Vous pouvez en cocher un ou plusieurs." : "You can tick one or more."}</p><div class="choices qc-services" aria-describedby="qc-services-help qc-services-err">${svcChoices}</div>${err("services")}</fieldset>
          <div class="field field--full" data-field="description"><label for="qc-description">${fr ? "Description de votre besoin" : "Describe your needs"}</label><textarea id="qc-description" name="description" maxlength="2000" required aria-describedby="qc-description-help qc-description-err" placeholder="${fr ? "Ex. : PME de 15 salariés, nous cherchons à externaliser la tenue comptable et la paie à partir de janvier." : "E.g. a 15-employee SME looking to outsource bookkeeping and payroll from January."}"></textarea><p class="field__help" id="qc-description-help">${fr ? "20 caractères minimum. N’indiquez pas de données sensibles (santé, numéros de sécurité sociale, coordonnées bancaires)." : "At least 20 characters. Please do not include sensitive data (health, social security numbers, bank details)."}</p>${err("description")}</div>
          <fieldset class="field field--full" data-field="contactMethod"><legend>${fr ? "Comment souhaitez-vous être recontacté ?" : "How would you like us to get back to you?"}</legend><div class="choices qc-methods">${radio}</div>${err("contactMethod")}</fieldset>
          <div class="field field--full" data-field="email" data-show-for="email"><label for="qc-email">${fr ? "Votre email" : "Your email"}</label><input id="qc-email" name="email" type="email" autocomplete="email" maxlength="160" aria-describedby="qc-email-err" placeholder="${fr ? "prenom.nom@entreprise.fr" : "firstname.lastname@company.com"}">${err("email")}</div>
          <div class="field field--full consent-box" data-field="consentPrivacy"><label class="choice"><input type="checkbox" name="consentPrivacy" aria-describedby="qc-consentPrivacy-err"><span class="choice__mark">${icon("check")}</span><span>${fr ? "J’accepte que CDO Consulting utilise ces informations pour répondre à ma demande." : "I agree that CDO Consulting may use this information to answer my request."}</span></label><p>${fr ? `Voir notre <a href="${url("privacy", lang)}">politique de confidentialité</a>.` : `See our <a href="${url("privacy", lang)}">privacy policy</a>.`}</p>${err("consentPrivacy")}</div>
        </div>
        <div class="qc-hp" aria-hidden="true"><label for="qc-website">Website</label><input id="qc-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
        <div class="qc-actions"><button type="submit" class="btn btn--primary" data-submit><span data-label-email>${fr ? "Envoyer mon message" : "Send my message"}</span><span data-label-whatsapp hidden>${fr ? "Ouvrir WhatsApp avec mon message" : "Open WhatsApp with my message"}</span> ${icon("arrowRight")}</button></div>
        <div class="qc-status" role="status" aria-live="polite" tabindex="-1"></div>
      </form>
    </div>
  </div>
</section>`;
}

export function contactPage(lang, v) {
  const t = T(lang); const fr = lang === "fr";
  const crumbs = [{ name: t(UI.nav.contact), href: url("contact", lang) }];
  const c = config.contact;
  const reasons = [
    ["handshake", L("Demander un accompagnement", "Request support"), L("Le formulaire guidé est la façon la plus rapide d’obtenir une proposition adaptée.", "The guided form is the fastest way to get a suitable proposal."), url("request", lang), L("Commencer", "Start")],
    ["phone", L("Être rappelé par notre équipe", "Get a call back"), L("Indiquez « Téléphone » comme moyen de contact préféré dans le formulaire.", "Choose “Phone” as your preferred contact method in the form."), url("request", lang), L("Demander un rappel", "Request a call back")],
    ["layers", L("Découvrir nos services", "Explore our services"), L("Quatre départements détaillés : missions, méthode, livrables et contrôle.", "Four detailed departments: tasks, method, deliverables and control."), url("services", lang), L("Voir les services", "See services")],
  ];
  const body = `
<section class="hero ${hasPhoto("contact") ? "hero--photo " : ""}hero--page" aria-labelledby="page-title">
  ${heroBg("contact", lang)}
  <div class="container">
    ${breadcrumbs(lang, crumbs)}
    <p class="eyebrow eyebrow--gold">${t(UI.nav.contact)}</p>
    <h1 id="page-title">${fr ? "Discutons de votre besoin" : "Let’s discuss your needs"}</h1>
    <p class="hero__lead">${fr ? "Une question, un projet, un besoin de renfort ? Dhia Ouni, expert financier (gérant), vous répond personnellement." : "A question, a project, a need for extra capacity? Dhia Ouni, financial expert (managing director), will answer you personally."}</p>
  </div>
</section>
<section class="section section--light">
  <div class="container">
    <ul class="contact-cards">
      <li class="contact-card reveal"><span class="contact-card__icon">${icon("mail")}</span><h2>Email</h2><p>${fr ? "Pour toute demande écrite, avec vos documents si besoin." : "For any written request, with documents if needed."}</p><a href="mailto:${c.email}" class="contact-card__value" data-track="email_click">${c.email}</a></li>
      <li class="contact-card reveal"><span class="contact-card__icon">${icon("phone")}</span><h2>${fr ? "Téléphone" : "Phone"}</h2><p>${fr ? "Aux horaires de bureau français." : "During French office hours."}</p><a href="tel:${c.phoneE164}" class="contact-card__value">${c.phoneDisplay}</a></li>
      <li class="contact-card contact-card--wa reveal"><span class="contact-card__icon">${icon("whatsapp")}</span><h2>WhatsApp</h2><p>${fr ? "Pour un premier échange rapide." : "For a quick first conversation."}</p><a href="${waLink(fr ? "Bonjour, je souhaite échanger avec CDO Consulting." : "Hello, I would like to talk to CDO Consulting.")}" target="_blank" rel="noopener noreferrer" class="contact-card__value" data-track="whatsapp_click">${fr ? "Contacter CDO sur WhatsApp" : "Contact CDO on WhatsApp"}</a></li>
      <li class="contact-card reveal"><span class="contact-card__icon">${icon("pin")}</span><h2>${fr ? "Adresse" : "Location"}</h2><p>${fr ? "Équipe basée en Tunisie, au service des entreprises françaises." : "Team based in Tunisia, serving French businesses."}</p><span class="contact-card__value">${c.address.locality}, ${c.address.region}, ${fr ? c.address.country : c.address.countryEn}</span></li>
    </ul>
  </div>
</section>
${quickContactForm(lang)}
<section class="section section--light" aria-labelledby="ways">
  <div class="container">
    ${sectionHead(fr ? "Par où commencer" : "Where to start", fr ? "Choisissez la démarche qui vous convient" : "Choose what suits you", "", "section-head--center", "ways")}
    <ul class="audience">${reasons.map(([i, a, b, h, l], n) => `<li class="audience__card reveal" style="--i:${n}"><span class="audience__icon">${icon(i)}</span><h3>${t(a)}</h3><p>${t(b)}</p><a class="link-arrow" href="${h}">${t(l)} ${icon("arrowRight")}</a></li>`).join("")}</ul>
  </div>
</section>
<section class="section section--navy section--pattern" aria-labelledby="social-h">
  <div class="container split split--center">
    <div>${sectionHead(fr ? "Réseaux sociaux" : "Social media", fr ? "Retrouvez CDO Consulting" : "Find CDO Consulting", fr ? "Nos comptes Facebook, Instagram et TikTok seront bientôt disponibles. En attendant, partagez cette page ou écrivez-nous directement." : "Our Facebook, Instagram and TikTok accounts will be available soon. In the meantime, share this page or write to us directly.", "section-head--light", "social-h")}</div>
    <div class="social-panel reveal">${shareBar(lang, url("contact", lang), "CDO Consulting")}</div>
  </div>
</section>
${ctaBand(lang, { id: "contact" })}`;
  return page(lang, {
    key: "contact", v, path: url("contact", lang), alt: ROUTES.contact, navKey: "contact", bodyClass: "is-contact", contactForm: true,
    title: fr ? "Contact — CDO Consulting | Email, téléphone, WhatsApp" : "Contact — CDO Consulting | Email, phone, WhatsApp",
    description: fr ? "Contactez CDO Consulting : dhiaouni@consulting-cdo.com, +216 55 571 748 (téléphone et WhatsApp). Équipe basée à La Nouvelle Soukra, Tunis, Tunisie." : "Contact CDO Consulting: dhiaouni@consulting-cdo.com, +216 55 571 748 (phone and WhatsApp). Team based in La Nouvelle Soukra, Tunis, Tunisia.",
    ld: [breadcrumbLd(lang, crumbs), { "@context": "https://schema.org", "@type": "ContactPage", name: "Contact", url: abs(url("contact", lang)), about: { "@id": abs("/#organization") } }],
    body,
  });
}

// =============================================================================
// LEGAL PAGES
// =============================================================================
const PH = s => `<mark class="ph">[${s}]</mark>`;

function legalShell(lang, v, key, title, desc, sections, opts = {}) {
  const t = T(lang); const fr = lang === "fr";
  const crumbs = [{ name: title, href: url(key, lang) }];
  const toc = sections.map((s, i) => `<li><a href="#s${i + 1}">${s[0]}</a></li>`).join("");
  const body = `
<section class="hero hero--page hero--compact" aria-labelledby="page-title">
  <div class="hero__bg" aria-hidden="true"></div>
  <div class="container">${breadcrumbs(lang, crumbs)}<h1 id="page-title">${title}</h1>
  <p class="hero__lead">${fr ? "Dernière mise à jour : " : "Last updated: "}${opts.updated ? `<time>${opts.updated}</time>` : PH(fr ? "date à compléter" : "date to complete")}</p></div>
</section>
<section class="section section--white">
  <div class="container legal">
    <nav class="legal__toc" aria-label="${fr ? "Sommaire" : "Contents"}"><p>${fr ? "Sommaire" : "Contents"}</p><ol>${toc}</ol></nav>
    <div class="legal__body prose">
      ${sections.some(s => s[1].includes('class="ph"')) || !opts.updated ? `<div class="notice notice--info">${icon("info")}<p>${fr ? "Les éléments entre crochets surlignés sont à compléter ou à confirmer par CDO Consulting avant la mise en ligne. Ce document ne constitue pas un avis juridique : faites-le relire par un professionnel du droit." : "Highlighted items in brackets must be completed or confirmed by CDO Consulting before going live. This document is not legal advice: have it reviewed by a legal professional."}</p></div>` : ""}
      ${sections.map((s, i) => `<section id="s${i + 1}"><h2>${opts.numbered ? `${i + 1}. ` : ""}${s[0]}</h2>${s[1]}</section>`).join("")}
    </div>
  </div>
</section>`;
  return page(lang, { key, v, path: url(key, lang), alt: ROUTES[key], navKey: key, title: `${title} — CDO Consulting`, description: desc, ld: [breadcrumbLd(lang, crumbs)], body });
}

export function legalPage(lang, v) {
  const fr = lang === "fr"; const c = config.contact;
  const S = fr ? [
    ["Éditeur du site", `<p>Le site <strong>consulting-cdo.com</strong> est édité par <strong>${LEGAL_ENTITY.name}</strong>.</p>
      <ul><li>Forme juridique : ${LEGAL_ENTITY.formFr}</li><li>Capital social : ${LEGAL_ENTITY.capital}</li><li>Siège social : ${LEGAL_ENTITY.addressFr}</li>
      <li>Matricule fiscal : ${LEGAL_ENTITY.taxId}</li>
      <li>Email : <a href="mailto:${c.email}">${c.email}</a></li><li>Téléphone et WhatsApp : ${c.phoneDisplay}</li></ul>`],
    ["Directeur de la publication", `<p>Dhia Ouni, expert financier (gérant).</p>`],
    ["Hébergement", `<p>Le site est hébergé par Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, États-Unis — <a href="https://www.cloudflare.com" target="_blank" rel="noopener noreferrer">cloudflare.com</a> (service Cloudflare Workers).</p>`],
    ["Nature de l’activité", `<p>CDO Consulting est un prestataire de services d’externalisation et de support opérationnel en comptabilité, paie, finance et conseil. CDO Consulting n’est pas une société d’expertise comptable inscrite au tableau de l’Ordre des experts-comptables en France et ne réalise pas les missions réservées aux professions réglementées françaises. Lorsque la réglementation l’exige, la validation finale et la responsabilité professionnelle relèvent du client ou du professionnel habilité qu’il a désigné.</p>`],
    ["Propriété intellectuelle", `<p>L’ensemble des contenus du site (textes, logo, illustrations, mise en page) est la propriété de CDO Consulting, sauf mention contraire. Toute reproduction sans autorisation préalable est interdite.</p>`],
    ["Responsabilité", `<p>Les informations publiées sur ce site sont fournies à titre général et ne constituent pas un conseil personnalisé. CDO Consulting s’efforce d’en assurer l’exactitude mais ne peut garantir l’absence d’erreurs.</p>`],
    ["Données personnelles et cookies", `<p>Voir la <a href="${url("privacy", lang)}">politique de confidentialité</a> et la <a href="${url("cookies", lang)}">politique de cookies</a>.</p>`],
    ["Droit applicable", `<p>Le présent site et les présentes mentions légales sont soumis au droit tunisien. Tout litige relatif à leur interprétation ou à leur exécution relève des tribunaux tunisiens compétents, sous réserve des dispositions impératives applicables, notamment celles qui protègent les consommateurs dans leur pays de résidence.</p>`],
    ...(PHOTO_CREDITS.length ? [["Crédits photographiques", `<p>Photographies publiées sous la licence Unsplash (unsplash.com/license) :</p><ul>${PHOTO_CREDITS.map(c => `<li>${esc(c.subject.fr)} — ${esc(c.author)}, Unsplash</li>`).join("")}</ul>`]] : []),
  ] : [
    ["Publisher", `<p>The website <strong>consulting-cdo.com</strong> is published by <strong>${LEGAL_ENTITY.name}</strong>.</p>
      <ul><li>Legal form: ${LEGAL_ENTITY.formEn}</li><li>Share capital: ${LEGAL_ENTITY.capital}</li><li>Registered office: ${LEGAL_ENTITY.addressEn}</li>
      <li>Tax identification number (matricule fiscal): ${LEGAL_ENTITY.taxId}</li>
      <li>Email: <a href="mailto:${c.email}">${c.email}</a></li><li>Phone and WhatsApp: ${c.phoneDisplay}</li></ul>`],
    ["Publication director", `<p>Dhia Ouni, financial expert (managing director).</p>`],
    ["Hosting", `<p>The website is hosted by Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA — <a href="https://www.cloudflare.com" target="_blank" rel="noopener noreferrer">cloudflare.com</a> (Cloudflare Workers service).</p>`],
    ["Nature of the business", `<p>CDO Consulting provides outsourcing and operational support services in accounting, payroll, finance and consulting. CDO Consulting is not a chartered accounting firm registered with the French Ordre des experts-comptables and does not perform engagements reserved to French regulated professions. Where regulations require it, final validation and professional responsibility rest with the client or the authorised professional it has appointed.</p>`],
    ["Intellectual property", `<p>All content on this site (text, logo, illustrations, layout) is the property of CDO Consulting unless stated otherwise. Any reproduction without prior permission is prohibited.</p>`],
    ["Liability", `<p>Information on this site is provided for general purposes and does not constitute personalised advice. CDO Consulting strives for accuracy but cannot guarantee the absence of errors.</p>`],
    ["Personal data and cookies", `<p>See the <a href="${url("privacy", lang)}">privacy policy</a> and the <a href="${url("cookies", lang)}">cookie policy</a>.</p>`],
    ["Governing law", `<p>This website and this legal notice are governed by Tunisian law. Any dispute relating to their interpretation or performance falls within the jurisdiction of the competent Tunisian courts, subject to applicable mandatory provisions, in particular those protecting consumers in their country of residence.</p>`],
    ...(PHOTO_CREDITS.length ? [["Photo credits", `<p>Photographs published under the Unsplash License (unsplash.com/license):</p><ul>${PHOTO_CREDITS.map(c => `<li>${esc(c.subject.en)} — ${esc(c.author)}, Unsplash</li>`).join("")}</ul>`]] : []),
  ];
  return legalShell(lang, v, "legal", fr ? "Mentions légales" : "Legal notice", fr ? "Mentions légales du site CDO Consulting : éditeur, directeur de la publication, hébergement et nature de l’activité." : "Legal notice for the CDO Consulting website: publisher, publication director, hosting and nature of the business.", S, { updated: fr ? "3 décembre 2026" : "3 December 2026" });
}

// Privacy policy. Every statement below must match the actual implementation:
// form → shared/form-schema.js, server → functions/api/inquiry.js, storage/consent → static/assets/js/{form,main}.js.
// Review this page whenever a tracker, provider or storage mechanism is added (see section 14 guard below).
const PRIVACY_UPDATED = { fr: "4 décembre 2026", en: "4 December 2026" };
const LEGAL_ENTITY = {
  name: "CDO Consulting",
  formFr: "Société unipersonnelle à responsabilité limitée (SUARL)",
  formEn: "Single-member limited liability company (SUARL, Tunisian law)",
  capital: "1 000 TND",
  taxId: "1932923D",
  addressFr: "Résidence Texas, Appartement 1.5, Bloc B, La Nouvelle Soukra, Ariana, Tunisie",
  addressEn: "Résidence Texas, Appartement 1.5, Bloc B, La Nouvelle Soukra, Ariana, Tunisia",
};
const tbl = (head, rows) => `<div class="table-wrap"><table class="data-table"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map(c => `<td>${c}</td>`).join("")}</tr>`).join("\n      ")}
      </tbody></table></div>`;

export function privacyPage(lang, v) {
  const fr = lang === "fr"; const c = config.contact; const E = LEGAL_ENTITY;
  const mail = `<a href="mailto:${c.email}">${c.email}</a>`;
  const wa = `<a href="https://wa.me/${c.whatsapp}" target="_blank" rel="noopener noreferrer">${c.phoneDisplay}</a>`;
  const cookieLink = `<a href="${url("cookies", lang)}">${fr ? "politique de cookies" : "cookie policy"}</a>`;
  const prefsBtn = `<button type="button" class="linklike" data-consent-open>${fr ? "ouvrir les préférences de cookies" : "open cookie preferences"}</button>`;
  // Guard: if a tracker gets configured, this policy no longer matches the site until reviewed.
  // Cloudflare Turnstile is described below whenever config.turnstileSiteKey is set.
  const pixels = !!(config.tracking.metaPixelId || config.tracking.tiktokPixelId);
  const review = what => PH(fr ? `${what} est configuré dans src/config.mjs : mettre à jour cette section avant publication` : `${what} is configured in src/config.mjs: update this section before publishing`);
  const pixelWarn = pixels ? `<p>${review(fr ? "Un pixel publicitaire" : "An advertising pixel")}</p>` : "";
  const tsWarn = !config.turnstileSiteKey ? "" : fr
    ? `<p><strong>Vérification anti-robots (Cloudflare Turnstile) :</strong> avant l’envoi d’un formulaire, un module de Cloudflare vérifie qu’il est utilisé par une personne et non par un robot. Il analyse des signaux techniques de votre navigateur et de votre connexion, sans vous demander d’informations personnelles. Le site reçoit seulement un jeton de vérification, qu’il fait contrôler par Cloudflare avec votre adresse IP au moment de l’envoi ; ni le jeton ni l’adresse IP ne sont conservés par le site.</p>`
    : `<p><strong>Anti-bot check (Cloudflare Turnstile):</strong> before a form is sent, a Cloudflare module checks that it is being used by a person and not a bot. It analyses technical signals from your browser and connection, without asking you for personal information. The website only receives a verification token, which it has Cloudflare check together with your IP address at the time of sending; neither the token nor the IP address is kept by the website.</p>`;
  const tsProvider = config.turnstileSiteKey ? (fr ? "vérification anti-robots des formulaires (Cloudflare Turnstile), " : "anti-bot check on the forms (Cloudflare Turnstile), ") : "";

  const S = fr ? [
    ["Introduction", `<p>CDO Consulting attache une grande importance à la protection de vos données personnelles. Cette politique explique, simplement, quelles données nous recueillons sur ce site, pourquoi nous les utilisons, avec qui elles sont partagées, combien de temps elles sont conservées et comment exercer vos droits.</p>
      <p>Elle décrit le fonctionnement réel du site : seuls les services et outils effectivement utilisés y sont mentionnés.</p>`],
    ["Identité du responsable du traitement", `<p>Le responsable du traitement de vos données est :</p>
      <ul><li><strong>${E.name}</strong></li><li>Forme juridique : ${E.formFr}</li><li>Capital social : ${E.capital}</li><li>Matricule fiscal : ${E.taxId}</li><li>Siège social : ${E.addressFr}</li></ul>
      <p>CDO Consulting est établie en Tunisie et ne dispose pas d’établissement dans l’Union européenne.</p>`],
    ["Coordonnées", `<ul><li>Email : ${mail}</li><li>WhatsApp : ${wa}</li><li>Courrier : CDO Consulting, ${E.addressFr}</li></ul>
      <p>Pour toute question sur vos données personnelles, écrivez-nous de préférence par email en indiquant « Données personnelles » dans l’objet.</p>`],
    ["Champ d’application", `<p>Cette politique s’applique au site consulting-cdo.com, en français et en anglais, et en particulier :</p>
      <ul><li>au formulaire de demande d’accompagnement (pages « Demande » et « Request ») ;</li><li>au formulaire « Message rapide » de la page Contact ;</li><li>aux échanges que vous engagez avec nous par email ou par WhatsApp depuis le site ;</li><li>aux informations que le site enregistre dans votre navigateur.</li></ul>
      <p>Elle ne couvre pas les données que nos clients nous confient dans le cadre d’une mission (comptabilité, paie, finance, conseil), qui sont régies par le contrat conclu avec chaque client, ni les sites et services tiers vers lesquels le site renvoie (WhatsApp, Facebook, LinkedIn…), qui appliquent leurs propres politiques.</p>`],
    ["Données personnelles collectées", `<p><strong>Données que vous saisissez dans le formulaire</strong>, réparti en six étapes :</p>
      <ul><li><strong>Coordonnées :</strong> nom et prénom, nom de la société, adresse email, numéro de téléphone, pays et, si vous le souhaitez, site internet.</li>
      <li><strong>Votre entreprise :</strong> forme juridique, secteur d’activité, taille de l’entreprise et, si vous le souhaitez, effectif approximatif et logiciels utilisés.</li>
      <li><strong>Services souhaités :</strong> un ou plusieurs départements parmi comptabilité, paie, finance et consulting.</li>
      <li><strong>Précisions par département</strong>, uniquement pour les départements choisis :
        <ul><li>Comptabilité : type d’accompagnement, volume mensuel de pièces, besoin lié à la TVA, nature du besoin (récurrent ou ponctuel) et, si vous le souhaitez, logiciel comptable ;</li>
        <li>Paie : nombre de salariés concernés, préparation mensuelle de la paie, préparation des éléments de DSN, nature du besoin et, si vous le souhaitez, logiciel de paie ;</li>
        <li>Finance : besoins en finance et contrôle de gestion et, si vous le souhaitez, outils actuels ;</li>
        <li>Consulting : nature du projet, objectif, délai envisagé et état d’avancement.</li></ul></li>
      <li><strong>Votre projet :</strong> description du besoin, date de démarrage souhaitée, type d’engagement, moyen de contact et langue préférés.</li>
      <li><strong>Confirmation :</strong> case à cocher obligatoire indiquant que vous avez pris connaissance de la présente politique et acceptez le traitement de votre demande. Le formulaire ne comporte aucune inscription à une newsletter ni aucun consentement à des fins publicitaires.</li></ul>
      <p><strong>Formulaire « Message rapide » (page Contact) :</strong> prénom, nom, service(s) souhaité(s), description de votre besoin, moyen de réponse choisi (email ou WhatsApp), votre adresse email si vous choisissez l’email, et la même case de confirmation. Si vous choisissez WhatsApp, ces informations ne nous sont pas transmises par le site : elles servent uniquement à préparer le message que vous envoyez vous-même dans WhatsApp.</p>
      <p>Nous ne vous demandons aucune donnée sensible (santé, opinions, etc.) ni de données nominatives sur vos salariés. Merci de ne pas en saisir dans les zones de texte libre.</p>
      <p><strong>Informations jointes à l’envoi :</strong> page du site d’où provient la demande, langue du site, date et heure de l’envoi.</p>
      <p><strong>Éléments techniques de protection :</strong> le formulaire transmet aussi le temps de remplissage et un champ invisible destiné à détecter les robots. Ces éléments servent uniquement à protéger le formulaire : ils ne figurent pas dans l’email qui nous est transmis et ne sont pas conservés par le site.</p>
      <p><strong>Données de connexion :</strong> lors de votre visite, notre hébergeur traite des données techniques (adresse IP, type de navigateur, pages demandées, date et heure) nécessaires au fonctionnement et à la sécurité du site. Le site lui-même n’enregistre pas votre adresse IP.</p>
      <p><strong>Échanges par email ou WhatsApp :</strong> si vous nous contactez par ces moyens, nous recevons le contenu de vos messages, votre adresse email ou votre numéro de téléphone et le nom associé à votre compte.</p>
      <p><strong>Stockage dans votre navigateur :</strong> voir la section 13.</p>${tsWarn}`],
    ["Comment les données sont collectées", `<ul><li><strong>Directement auprès de vous</strong>, lorsque vous remplissez le formulaire, nous écrivez par email ou nous contactez par WhatsApp.</li>
      <li><strong>Automatiquement</strong>, pour les données de connexion traitées par l’hébergeur et pour les informations enregistrées dans votre navigateur (brouillon du formulaire, préférences de cookies).</li></ul>
      <p>Tant que vous n’avez pas cliqué sur « Envoyer », vos réponses au formulaire restent dans votre navigateur : rien ne nous est transmis. Le site ne recueille pas de données vous concernant auprès de tiers et n’utilise aucun outil de mesure d’audience ou de publicité (section 14).</p>`],
    ["Finalités du traitement", `<p>Vos données sont utilisées pour :</p>
      <ul><li>répondre à votre demande ;</li><li>comprendre votre entreprise et vos besoins ;</li><li>évaluer les services adaptés à votre situation ;</li><li>préparer une proposition commerciale ;</li><li>vous recontacter par le moyen que vous avez choisi ;</li><li>gérer nos échanges et, le cas échéant, la relation commerciale qui en découle ;</li><li>protéger le formulaire contre les abus (robots, envois automatisés, requêtes malveillantes) ;</li><li>assurer le bon fonctionnement et la sécurité du site.</li></ul>
      <p>Vos données ne sont utilisées ni pour de la publicité, ni pour du profilage, ni pour l’envoi d’une newsletter.</p>`],
    ["Bases légales du traitement", `<p><strong>Loi tunisienne.</strong> CDO Consulting, établie en Tunisie, est soumise à la loi organique n° 2004-63 du 27 juillet 2004 portant sur la protection des données à caractère personnel. Votre consentement au traitement de votre demande est recueilli par la case à cocher obligatoire du formulaire. Lorsque vous nous contactez par email ou WhatsApp, vous nous transmettez vous-même vos informations afin d’obtenir une réponse.</p>
      <p><strong>Règlement général sur la protection des données (RGPD).</strong> Lorsque vous êtes situé dans l’Union européenne, le RGPD peut également s’appliquer, CDO Consulting proposant ses services à des entreprises établies en France. Les bases légales retenues sont alors les suivantes :</p>
      ${tbl(["Traitement", "Base légale (RGPD)"], [
        ["Étudier votre demande, préparer une proposition, vous recontacter", "Mesures précontractuelles prises à votre demande (article 6.1.b)"],
        ["Suivre nos échanges et conserver les demandes sans suite pendant la durée indiquée en section 15", "Intérêt légitime de CDO Consulting à assurer le suivi de ses échanges et à pouvoir y donner suite (article 6.1.f)"],
        ["Protéger le formulaire et sécuriser le site", "Intérêt légitime à prévenir les abus et à assurer la sécurité du site (article 6.1.f)"],
        ["Brouillon du formulaire et préférences de cookies dans votre navigateur", "Stockage strictement nécessaire au service que vous demandez, qui ne requiert pas de consentement"],
      ])}
      <p>La case à cocher du formulaire ne constitue donc pas, au sens du RGPD, la base légale de l’ensemble de ces traitements : elle confirme que vous avez été informé. Aucun traitement fondé sur un consentement publicitaire n’est actuellement mis en œuvre.</p>`],
    ["Envoi et traitement du formulaire", `<ol><li>Pendant la saisie, vos réponses sont vérifiées dans votre navigateur et enregistrées temporairement dans celui-ci, pour ne pas être perdues d’une étape à l’autre. Rien n’est transmis à ce stade.</li>
      <li>Lorsque vous cliquez sur « Envoyer », vos réponses sont transmises par une connexion chiffrée (HTTPS) à la fonction serveur du site, exécutée par notre hébergeur Cloudflare.</li>
      <li>Le serveur contrôle la demande (format, taille, protections anti-abus), ne retient que les champs prévus par le formulaire et vérifie à nouveau chaque réponse.</li>
      <li>Si la demande est valide, il l’enregistre dans la base de données du site, hébergée par Cloudflare, et, lorsque l’envoi d’email est activé, la transmet également par email, via le service d’envoi d’emails de Cloudflare, à l’adresse de CDO Consulting.</li>
      <li>Le site ne vous confirme l’envoi que si votre demande a effectivement été enregistrée dans la base de données ou acceptée par le service d’email. Sinon, un message d’erreur s’affiche, vos réponses restent dans votre navigateur et d’autres moyens de contact vous sont proposés.</li></ol>
      <p>Le formulaire « Message rapide » de la page Contact suit le même parcours lorsque vous choisissez l’email (étapes 2 à 5, sans brouillon enregistré dans votre navigateur). Lorsque vous choisissez WhatsApp, rien n’est envoyé au serveur du site : WhatsApp s’ouvre avec votre message prérempli (section 12).</p>
      <p>Une fois envoyée, votre demande est conservée dans la base de données du site, consultée par CDO Consulting au moyen d’un espace d’administration protégé par une authentification. Elle peut aussi exister sous la forme d’un email dans la messagerie de CDO Consulting, ainsi que dans les journaux techniques des prestataires (section 15). Aucun email de confirmation ne vous est envoyé automatiquement.</p>`],
    ["Communication par email", `<ul><li>Les demandes envoyées depuis le formulaire sont adressées à ${mail}. L’email contient l’ensemble de vos réponses, ainsi que la page d’origine, la langue du site et la date d’envoi.</li>
      <li>Votre adresse email est indiquée comme adresse de réponse, afin que nous puissions vous répondre directement.</li>
      <li>Si vous nous écrivez directement, votre message est reçu dans la messagerie professionnelle de CDO Consulting.</li>
      <li>Nous utilisons votre adresse email uniquement pour échanger avec vous au sujet de votre demande et de la relation qui peut en découler.</li></ul>`],
    ["Prestataires techniques", `<p>Le site s’appuie sur un nombre limité de prestataires, qui traitent les données uniquement pour les besoins de leur service :</p>
      ${tbl(["Prestataire", "Rôle", "Données concernées"], [
        ["Cloudflare, Inc.", "Hébergement du site, exécution de la fonction qui traite le formulaire, stockage des demandes dans la base de données du site (service Cloudflare D1), authentification de l’espace d’administration, envoi de l’email de notification de votre demande, " + tsProvider + (config.cfAnalyticsToken ? "mesure d’audience sans cookie (Cloudflare Web Analytics), " : "") + "sécurité de l’infrastructure", "Données de connexion ; contenu de votre demande"],
        ["Microsoft Corporation (Microsoft 365, souscrit via GoDaddy)", "Messagerie professionnelle de CDO Consulting (adresses @consulting-cdo.com) : réception, envoi et stockage des emails", "Emails reçus et échangés"],
        ["Google LLC (Gmail)", "Réception et stockage des emails de notification contenant les demandes envoyées depuis le site", "Contenu de votre demande, adresses email"],
        ["WhatsApp (Meta)", "Messagerie, uniquement si vous choisissez ce canal (section 12)", "Vos messages, votre numéro et le nom de votre compte"],
      ])}
      <p>Ces prestataires appliquent leurs propres conditions et documents relatifs à la protection des données. Le site ne charge aucune police, carte, vidéo ou autre contenu hébergé par un tiers, et ses images sont hébergées avec le site.</p>`],
    ["Communication par WhatsApp", `<ul><li>WhatsApp est un moyen de contact facultatif : vous pouvez toujours utiliser le formulaire ou l’email.</li>
      <li>Les liens WhatsApp du site ouvrent une conversation avec le ${c.phoneDisplay}. Rien n’est envoyé tant que vous n’envoyez pas vous-même le message dans WhatsApp.</li>
      <li>Depuis le formulaire « Message rapide » de la page Contact, choisir WhatsApp ouvre une conversation avec votre prénom, nom, service(s) souhaité(s) et description préremplis ; le message n’est envoyé que si vous appuyez vous-même sur « Envoyer ».</li>
      <li>Depuis le formulaire, vous pouvez préparer un message prérempli avec l’ensemble de vos réponses. Vérifiez-le avant de l’envoyer ; s’il est trop long, il vous est proposé de le copier puis de le coller.</li>
      <li>WhatsApp est un service de Meta : vos messages sont traités par WhatsApp selon ses propres conditions et sa politique de confidentialité. CDO Consulting reçoit votre message, votre numéro et le nom associé à votre compte.</li></ul>`],
    ["Cookies et stockage dans votre navigateur", `<p>Le site ne dépose lui-même aucun cookie. Il utilise deux éléments de stockage de votre navigateur, strictement nécessaires :</p>
      ${tbl(["Nom", "Type", "Finalité", "Durée"], [
        ["cdo-inquiry-v1", "sessionStorage", "Conserver vos réponses entre les étapes du formulaire (brouillon)", "Jusqu’à la fermeture de l’onglet ou jusqu’à un envoi réussi ; conservé si vous rechargez la page"],
        ["cdo-consent", "localStorage", "Mémoriser vos préférences en matière de cookies, si vous les enregistrez", "182 jours"],
      ])}
      <p>Ces informations restent dans votre navigateur et ne nous sont pas transmises (à l’exception des réponses que vous choisissez d’envoyer). Vous pouvez les effacer à tout moment depuis les réglages de votre navigateur.</p>
      <p>Aucun traceur publicitaire n’étant actif, aucun bandeau de consentement ne s’affiche. Vous pouvez néanmoins consulter vos préférences à tout moment : ${prefsBtn}. Pour plus de détails, consultez notre ${cookieLink}.</p>`],
    ["Mesure d’audience et publicité", `<p>Aucun outil de mesure d’audience ou de publicité n’est actif sur ce site : ni Google Analytics, ni Google Tag Manager, ni pixel Meta (Facebook / Instagram), ni pixel TikTok, ni outil d’enregistrement de session ou de carte de chaleur.</p>
      <p>Le site est conçu pour pouvoir activer ultérieurement les pixels Meta et TikTok. Ils ne fonctionneraient alors qu’après votre accord explicite, recueilli par un bandeau vous permettant d’accepter ou de refuser, et la présente politique ainsi que la ${cookieLink} seraient mises à jour au préalable.</p>
      <p>Les boutons de partage (Facebook, LinkedIn, WhatsApp) sont de simples liens : ils ne chargent aucun script tiers tant que vous ne cliquez pas.</p>${pixelWarn}`],
    ["Durées de conservation", `${tbl(["Données", "Lieu de conservation", "Durée"], [
        ["Brouillon du formulaire", "Votre navigateur (sessionStorage)", "Jusqu’à la fermeture de l’onglet ou jusqu’à un envoi réussi"],
        ["Préférences de cookies", "Votre navigateur (localStorage)", "182 jours"],
        ["Demandes envoyées par les formulaires du site", "Base de données du site (Cloudflare D1)", "3 ans à compter de la dernière mise à jour de leur suivi, puis suppression automatique"],
        ["Demandes n’ayant pas abouti à une mission (formulaire, email, WhatsApp)", "Messagerie de CDO Consulting", "3 ans à compter du dernier contact"],
        ["Demandes ayant abouti à une mission", "Messagerie et dossiers de CDO Consulting", "Durée de la relation contractuelle, puis durées de conservation imposées par la loi"],
        ["Journaux de connexion et copies techniques des emails", "Cloudflare, Microsoft, Google (Gmail)", "Selon les politiques et la configuration de ces prestataires"],
        ["Messages WhatsApp", "WhatsApp et appareils de CDO Consulting", "Durées indiquées ci-dessus, sous réserve du fonctionnement propre de WhatsApp"],
      ])}
      <p>Les durées applicables aux demandes sont des engagements de CDO Consulting : à leur échéance, les données concernées sont supprimées par CDO Consulting. Les demandes enregistrées dans la base de données du site sont en outre supprimées automatiquement à l’issue du délai indiqué ; elles peuvent être supprimées plus tôt, notamment à votre demande.</p>
      <p>Les durées de conservation propres à nos prestataires techniques et à WhatsApp relèvent de leurs politiques et ne dépendent pas de CDO Consulting.</p>`],
    ["Sécurité des données", `<p>Les mesures suivantes sont mises en œuvre sur le site :</p>
      <ul><li>connexion chiffrée (HTTPS) et en-têtes de sécurité, dont une politique de sécurité du contenu (CSP), appliqués par l’hébergement ;</li>
      <li>vérification de toutes les réponses côté serveur, en plus des contrôles effectués dans votre navigateur ;</li>
      <li>filtrage des données reçues : seuls les champs prévus sont pris en compte, et les requêtes mal formées ou trop volumineuses sont rejetées ;</li>
      <li>protections anti-abus : champ invisible destiné aux robots et délai minimal de remplissage du formulaire ;</li>
      <li>neutralisation du code HTML dans le contenu des emails générés et dans l’espace d’administration, pour empêcher toute injection ;</li>
      <li>espace d’administration des demandes accessible uniquement après authentification (Cloudflare Access) ;</li>
      <li>messages d’erreur génériques, qui ne révèlent aucune information technique ;</li>
      <li>clés d’accès aux services (envoi d’email) conservées côté serveur et jamais exposées dans le navigateur.</li></ul>
      <p>Aucune mesure de sécurité n’étant infaillible, nous vous invitons à ne transmettre que les informations utiles à l’étude de votre demande.</p>`],
    ["Partage et destinataires des données", `<p>Vos données sont accessibles uniquement :</p>
      <ul><li>aux personnes de CDO Consulting chargées de traiter votre demande ;</li><li>aux prestataires techniques décrits en section 11, dans la limite de leur service ;</li><li>à WhatsApp (Meta), si vous choisissez ce canal ;</li><li>aux autorités administratives ou judiciaires, uniquement lorsque la loi l’impose.</li></ul>
      <p>CDO Consulting ne vend ni ne loue vos données et ne les transmet à aucun partenaire à des fins commerciales ou publicitaires.</p>`],
    ["Traitement international des données", `<p>CDO Consulting est établie en Tunisie : vos demandes sont reçues et traitées depuis la Tunisie. Si vous nous écrivez depuis la France ou un autre pays, vos données sont donc transmises à une société située hors de l’Union européenne.</p>
      <p>Nos prestataires techniques (Cloudflare, Microsoft, Google et, si vous l’utilisez, WhatsApp) exploitent des infrastructures internationales et peuvent traiter des données dans d’autres pays, y compris hors de Tunisie et hors de l’Union européenne, selon leurs propres conditions. Leurs documents relatifs à la protection des données décrivent les garanties qu’ils appliquent.</p>
      <p>Vous pouvez nous demander des informations sur les garanties applicables à ces transferts en écrivant à ${mail}.</p>`],
    ["Vos droits", `<p>Vous disposez des droits suivants sur vos données :</p>
      <ul><li><strong>Accès :</strong> savoir si nous détenons des données vous concernant et en obtenir une copie.</li>
      <li><strong>Rectification :</strong> faire corriger des données inexactes ou incomplètes.</li>
      <li><strong>Suppression :</strong> demander l’effacement de vos données, lorsque la loi le permet, par exemple si elles ne sont plus nécessaires.</li>
      <li><strong>Opposition :</strong> vous opposer à un traitement lorsque la loi le prévoit, notamment s’il repose sur notre intérêt légitime.</li>
      <li><strong>Limitation :</strong> demander que l’utilisation de vos données soit temporairement suspendue, par exemple le temps de vérifier leur exactitude, lorsque cela s’applique.</li>
      <li><strong>Portabilité :</strong> recevoir les données que vous nous avez fournies dans un format courant, lorsque le RGPD s’applique et le prévoit.</li>
      <li><strong>Retrait du consentement :</strong> retirer à tout moment un consentement que vous avez donné, sans remettre en cause les traitements déjà effectués.</li></ul>
      <p>Ces droits s’exercent dans les conditions prévues par la loi tunisienne et, lorsqu’il s’applique, par le RGPD.</p>`],
    ["Comment exercer vos droits", `<ul><li>Écrivez à ${mail} en indiquant « Données personnelles » dans l’objet, ou par courrier au siège de CDO Consulting.</li>
      <li>Précisez votre demande ainsi que l’adresse email ou le numéro utilisé pour nous contacter, afin que nous puissions retrouver vos données.</li>
      <li>En cas de doute raisonnable sur votre identité, nous pourrons vous demander une information complémentaire pour la vérifier.</li>
      <li>Nous vous répondons dans les meilleurs délais et, lorsque le RGPD s’applique, au plus tard dans un délai d’un mois, prolongeable dans les cas prévus par ce règlement.</li></ul>
      <p>Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l’autorité de protection des données compétente : en Tunisie, l’Instance nationale de protection des données personnelles (INPDP) ; si vous résidez dans l’Union européenne, l’autorité de contrôle de votre pays (en France, la CNIL : <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">cnil.fr</a>).</p>`],
    ["Protection des mineurs", `<p>Le site et nos services s’adressent aux entreprises et aux professionnels. Ils ne sont pas destinés aux mineurs et nous ne recueillons pas sciemment de données les concernant. Si vous pensez qu’un mineur nous a transmis des données personnelles, contactez-nous à ${mail} : nous les supprimerons.</p>`],
    ["Modifications de cette politique", `<p>Nous pouvons modifier cette politique, notamment en cas d’évolution du site, de nos prestataires ou de la réglementation. Elle sera en particulier mise à jour avant toute activation d’un outil de mesure d’audience ou de publicité. La date de dernière mise à jour figure en haut de cette page.</p>`],
    ["Nous contacter", `<p>Pour toute question relative à cette politique ou à vos données personnelles :</p>
      <ul><li>CDO Consulting, ${E.addressFr}</li><li>Email : ${mail}</li><li>WhatsApp : ${wa}</li></ul>`],
  ] : [
    ["Introduction", `<p>CDO Consulting takes the protection of your personal data seriously. This policy explains, in plain language, what data we collect on this website, why we use it, who it is shared with, how long it is kept and how to exercise your rights.</p>
      <p>It describes how the website actually works: only the services and tools that are really used are mentioned.</p>`],
    ["Identity of the data controller", `<p>The controller of your data is:</p>
      <ul><li><strong>${E.name}</strong></li><li>Legal form: ${E.formEn}</li><li>Share capital: ${E.capital}</li><li>Tax identification number (matricule fiscal): ${E.taxId}</li><li>Registered office: ${E.addressEn}</li></ul>
      <p>CDO Consulting is established in Tunisia and has no establishment in the European Union.</p>`],
    ["Contact information", `<ul><li>Email: ${mail}</li><li>WhatsApp: ${wa}</li><li>Post: CDO Consulting, ${E.addressEn}</li></ul>
      <p>For any question about your personal data, please preferably email us with “Personal data” in the subject line.</p>`],
    ["Scope of this policy", `<p>This policy applies to the consulting-cdo.com website, in French and English, and in particular to:</p>
      <ul><li>the engagement request form (“Demande” and “Request” pages);</li><li>the “Quick message” form on the Contact page;</li><li>the conversations you start with us by email or WhatsApp from the website;</li><li>the information the website stores in your browser.</li></ul>
      <p>It does not cover data that our clients entrust to us as part of an engagement (accounting, payroll, finance, consulting), which is governed by the contract with each client, nor third-party websites and services the site links to (WhatsApp, Facebook, LinkedIn…), which apply their own policies.</p>`],
    ["Personal data collected", `<p><strong>Data you enter in the form</strong>, which has six steps:</p>
      <ul><li><strong>Contact details:</strong> full name, company name, email address, phone number, country and, if you wish, website.</li>
      <li><strong>Your company:</strong> legal form, business sector, company size and, if you wish, approximate headcount and software used.</li>
      <li><strong>Services required:</strong> one or more departments among accounting, payroll, finance and consulting.</li>
      <li><strong>Department details</strong>, only for the departments selected:
        <ul><li>Accounting: type of support, monthly document volume, VAT-related needs, nature of the need (recurring or one-off) and, if you wish, accounting software;</li>
        <li>Payroll: number of employees concerned, monthly payroll preparation, preparation of DSN data, nature of the need and, if you wish, payroll software;</li>
        <li>Finance: finance and management control needs and, if you wish, current tools;</li>
        <li>Consulting: type of project, objective, expected timeline and current status.</li></ul></li>
      <li><strong>Your project:</strong> description of your needs, desired start date, type of engagement, preferred contact method and language.</li>
      <li><strong>Confirmation:</strong> a mandatory checkbox confirming that you have read this policy and agree to your request being processed. The form includes no newsletter subscription and no consent for advertising purposes.</li></ul>
      <p><strong>“Quick message” form (Contact page):</strong> first name, last name, service(s) needed, description of your needs, chosen reply method (email or WhatsApp), your email address if you choose email, and the same confirmation checkbox. If you choose WhatsApp, the website does not send this information to us: it is only used to prepare the message that you send yourself in WhatsApp.</p>
      <p>We do not ask for any sensitive data (health, opinions, etc.) or for named data about your employees. Please do not enter any in the free-text fields.</p>
      <p><strong>Information attached on sending:</strong> the page of the site the request comes from, the site language, and the date and time of sending.</p>
      <p><strong>Technical protection elements:</strong> the form also sends the time taken to complete it and an invisible field designed to detect bots. These are used only to protect the form: they are not included in the email sent to us and are not stored by the website.</p>
      <p><strong>Connection data:</strong> when you visit, our host processes technical data (IP address, browser type, pages requested, date and time) needed for the website to work and stay secure. The website itself does not record your IP address.</p>
      <p><strong>Email or WhatsApp conversations:</strong> if you contact us through these channels, we receive the content of your messages, your email address or phone number, and the name linked to your account.</p>
      <p><strong>Storage in your browser:</strong> see section 13.</p>${tsWarn}`],
    ["How data is collected", `<ul><li><strong>Directly from you</strong>, when you fill in the form, email us or contact us on WhatsApp.</li>
      <li><strong>Automatically</strong>, for connection data processed by the host and for information stored in your browser (form draft, cookie preferences).</li></ul>
      <p>Until you click “Send”, your form answers stay in your browser: nothing is sent to us. The website does not collect data about you from third parties and uses no audience measurement or advertising tool (section 14).</p>`],
    ["Purposes of processing", `<p>Your data is used to:</p>
      <ul><li>answer your request;</li><li>understand your company and your needs;</li><li>assess which services suit your situation;</li><li>prepare a commercial proposal;</li><li>contact you through the method you chose;</li><li>manage our exchanges and, where applicable, the business relationship that follows;</li><li>protect the form from abuse (bots, automated submissions, malicious requests);</li><li>keep the website working properly and securely.</li></ul>
      <p>Your data is not used for advertising, profiling or sending a newsletter.</p>`],
    ["Legal basis for processing", `<p><strong>Tunisian law.</strong> CDO Consulting, established in Tunisia, is subject to Organic Law No. 2004-63 of 27 July 2004 on the protection of personal data. Your consent to the processing of your request is collected through the mandatory checkbox on the form. When you contact us by email or WhatsApp, you provide your information yourself in order to receive an answer.</p>
      <p><strong>General Data Protection Regulation (GDPR).</strong> If you are located in the European Union, the GDPR may also apply, as CDO Consulting offers its services to companies established in France. The legal bases are then as follows:</p>
      ${tbl(["Processing", "Legal basis (GDPR)"], [
        ["Reviewing your request, preparing a proposal, contacting you", "Steps taken at your request prior to entering into a contract (Article 6(1)(b))"],
        ["Following up our exchanges and keeping requests not followed up for the period stated in section 15", "CDO Consulting’s legitimate interest in following up its exchanges and being able to act on them (Article 6(1)(f))"],
        ["Protecting the form and securing the website", "Legitimate interest in preventing abuse and keeping the website secure (Article 6(1)(f))"],
        ["Form draft and cookie preferences in your browser", "Storage strictly necessary for the service you request, which does not require consent"],
      ])}
      <p>The form checkbox is therefore not, under the GDPR, the legal basis for all of this processing: it confirms that you have been informed. No processing based on advertising consent is currently carried out.</p>`],
    ["Form submission and processing", `<ol><li>While you fill in the form, your answers are checked in your browser and stored there temporarily so they are not lost between steps. Nothing is sent at this stage.</li>
      <li>When you click “Send”, your answers are sent over an encrypted connection (HTTPS) to the website’s server function, run by our host Cloudflare.</li>
      <li>The server checks the request (format, size, anti-abuse protections), keeps only the fields the form provides for and checks every answer again.</li>
      <li>If the request is valid, it saves it in the website’s database, hosted by Cloudflare, and, when email sending is enabled, also sends it by email, through Cloudflare’s email sending service, to CDO Consulting’s address.</li>
      <li>The website only confirms sending if your request has actually been saved in the database or accepted by the email service. Otherwise an error message is shown, your answers stay in your browser and other contact options are offered.</li></ol>
      <p>The “Quick message” form on the Contact page follows the same path when you choose email (steps 2 to 5, with no draft stored in your browser). When you choose WhatsApp, nothing is sent to the website’s server: WhatsApp opens with your message prefilled (section 12).</p>
      <p>Once sent, your request is kept in the website’s database, which CDO Consulting consults through an administration area protected by authentication. It may also exist as an email in CDO Consulting’s mailbox and in the providers’ technical logs (section 15). No confirmation email is sent to you automatically.</p>`],
    ["Email communication", `<ul><li>Requests sent from the form are delivered to ${mail}. The email contains all your answers, together with the page of origin, the site language and the date of sending.</li>
      <li>Your email address is set as the reply-to address so that we can answer you directly.</li>
      <li>If you write to us directly, your message is received in CDO Consulting’s business mailbox.</li>
      <li>We only use your email address to correspond with you about your request and any business relationship that follows.</li></ul>`],
    ["Third-party service providers", `<p>The website relies on a small number of providers, which process data only to deliver their service:</p>
      ${tbl(["Provider", "Role", "Data concerned"], [
        ["Cloudflare, Inc.", "Website hosting, running the function that processes the form, storing requests in the website’s database (Cloudflare D1 service), authentication for the administration area, sending the notification email for your request, " + tsProvider + (config.cfAnalyticsToken ? "cookieless audience measurement (Cloudflare Web Analytics), " : "") + "infrastructure security", "Connection data; content of your request"],
        ["Microsoft Corporation (Microsoft 365, subscribed through GoDaddy)", "CDO Consulting’s business mailbox (@consulting-cdo.com addresses): receiving, sending and storing emails", "Emails received and exchanged"],
        ["Google LLC (Gmail)", "Receiving and storing the notification emails containing requests sent from the website", "Content of your request, email addresses"],
        ["WhatsApp (Meta)", "Messaging, only if you choose this channel (section 12)", "Your messages, your number and your account name"],
      ])}
      <p>These providers apply their own terms and data protection documentation. The website loads no fonts, maps, videos or other content hosted by third parties, and its images are hosted with the website.</p>`],
    ["WhatsApp communication", `<ul><li>WhatsApp is an optional contact method: you can always use the form or email instead.</li>
      <li>The website’s WhatsApp links open a conversation with ${c.phoneDisplay}. Nothing is sent until you send the message yourself in WhatsApp.</li>
      <li>From the “Quick message” form on the Contact page, choosing WhatsApp opens a conversation with your first name, last name, service(s) needed and description prefilled; the message is only sent if you tap “Send” yourself.</li>
      <li>From the form, you can prepare a message pre-filled with all your answers. Check it before sending; if it is too long, you are offered to copy and paste it.</li>
      <li>WhatsApp is a Meta service: your messages are processed by WhatsApp under its own terms and privacy policy. CDO Consulting receives your message, your number and the name linked to your account.</li></ul>`],
    ["Cookies and browser storage", `<p>The website sets no cookies of its own. It uses two strictly necessary browser storage items:</p>
      ${tbl(["Name", "Type", "Purpose", "Duration"], [
        ["cdo-inquiry-v1", "sessionStorage", "Keep your answers between form steps (draft)", "Until the tab is closed or the form is successfully sent; kept if you reload the page"],
        ["cdo-consent", "localStorage", "Remember your cookie preferences, if you save them", "182 days"],
      ])}
      <p>This information stays in your browser and is not sent to us (except the answers you choose to send). You can clear it at any time in your browser settings.</p>
      <p>As no advertising tracker is active, no consent banner is displayed. You can still view your preferences at any time: ${prefsBtn}. For more details, see our ${cookieLink}.</p>`],
    ["Analytics and advertising technologies", `<p>No audience measurement or advertising tool is active on this website: no Google Analytics, no Google Tag Manager, no Meta (Facebook / Instagram) pixel, no TikTok pixel, and no session recording or heatmap tool.</p>
      <p>The website is built so that Meta and TikTok pixels could be activated later. They would then only work after your explicit agreement, collected through a banner allowing you to accept or refuse, and this policy and the ${cookieLink} would be updated beforehand.</p>
      <p>Share buttons (Facebook, LinkedIn, WhatsApp) are plain links: they load no third-party script until you click.</p>${pixelWarn}`],
    ["Data retention", `${tbl(["Data", "Where it is kept", "Duration"], [
        ["Form draft", "Your browser (sessionStorage)", "Until the tab is closed or the form is successfully sent"],
        ["Cookie preferences", "Your browser (localStorage)", "182 days"],
        ["Requests sent through the website’s forms", "Website database (Cloudflare D1)", "3 years from the last update of their follow-up, then deleted automatically"],
        ["Requests that did not lead to an engagement (form, email, WhatsApp)", "CDO Consulting’s mailbox", "3 years from the last contact"],
        ["Requests that led to an engagement", "CDO Consulting’s mailbox and files", "Duration of the contractual relationship, then the retention periods required by law"],
        ["Connection logs and technical copies of emails", "Cloudflare, Microsoft, Google (Gmail)", "According to these providers’ policies and configuration"],
        ["WhatsApp messages", "WhatsApp and CDO Consulting’s devices", "Periods stated above, subject to how WhatsApp itself operates"],
      ])}
      <p>The retention periods for requests are commitments made by CDO Consulting: when they expire, CDO Consulting deletes the data concerned. Requests saved in the website’s database are also deleted automatically when the stated period ends; they may be deleted earlier, in particular at your request.</p>
      <p>Retention by our technical providers and by WhatsApp is governed by their own policies and is outside CDO Consulting’s control.</p>`],
    ["Data security", `<p>The following measures are in place on the website:</p>
      <ul><li>encrypted connection (HTTPS) and security headers, including a Content Security Policy (CSP), applied by the hosting;</li>
      <li>server-side checking of every answer, in addition to the checks made in your browser;</li>
      <li>filtering of the data received: only the expected fields are accepted, and malformed or oversized requests are rejected;</li>
      <li>anti-abuse protection: an invisible field aimed at bots and a minimum time to complete the form;</li>
      <li>neutralisation of HTML code in the content of generated emails and in the administration area, to prevent injection;</li>
      <li>an administration area for requests that can only be reached after authentication (Cloudflare Access);</li>
      <li>generic error messages that reveal no technical information;</li>
      <li>access keys to services (email sending) kept on the server and never exposed in the browser.</li></ul>
      <p>As no security measure is infallible, we invite you to send only the information needed to review your request.</p>`],
    ["Data sharing and recipients", `<p>Your data is accessible only to:</p>
      <ul><li>the CDO Consulting staff responsible for handling your request;</li><li>the technical providers described in section 11, within the limits of their service;</li><li>WhatsApp (Meta), if you choose this channel;</li><li>administrative or judicial authorities, only where required by law.</li></ul>
      <p>CDO Consulting does not sell or rent your data and does not pass it to any partner for commercial or advertising purposes.</p>`],
    ["International data processing", `<p>CDO Consulting is established in Tunisia: your requests are received and handled from Tunisia. If you write to us from France or another country, your data is therefore sent to a company located outside the European Union.</p>
      <p>Our technical providers (Cloudflare, Microsoft, Google and, if you use it, WhatsApp) operate international infrastructure and may process data in other countries, including outside Tunisia and outside the European Union, under their own terms. Their data protection documentation describes the safeguards they apply.</p>
      <p>You can ask us for information about the safeguards applicable to these transfers by writing to ${mail}.</p>`],
    ["Your privacy rights", `<p>You have the following rights over your data:</p>
      <ul><li><strong>Access:</strong> find out whether we hold data about you and obtain a copy.</li>
      <li><strong>Rectification:</strong> have inaccurate or incomplete data corrected.</li>
      <li><strong>Deletion:</strong> ask for your data to be erased where the law allows, for example when it is no longer needed.</li>
      <li><strong>Objection:</strong> object to processing where the law provides for it, in particular when it is based on our legitimate interest.</li>
      <li><strong>Restriction:</strong> ask for the use of your data to be temporarily suspended, for example while its accuracy is checked, where applicable.</li>
      <li><strong>Portability:</strong> receive the data you provided to us in a commonly used format, where the GDPR applies and provides for it.</li>
      <li><strong>Withdrawal of consent:</strong> withdraw any consent you have given at any time, without affecting processing already carried out.</li></ul>
      <p>These rights are exercised under the conditions set by Tunisian law and, where it applies, the GDPR.</p>`],
    ["How to exercise your rights", `<ul><li>Write to ${mail} with “Personal data” in the subject line, or by post to CDO Consulting’s registered office.</li>
      <li>State your request and the email address or number you used to contact us, so that we can find your data.</li>
      <li>If we have reasonable doubts about your identity, we may ask for additional information to verify it.</li>
      <li>We answer as quickly as possible and, where the GDPR applies, within one month at the latest, which may be extended in the cases provided for by the regulation.</li></ul>
      <p>If you believe your rights have not been respected, you can contact the competent data protection authority: in Tunisia, the National Authority for the Protection of Personal Data (INPDP); if you live in the European Union, the supervisory authority of your country (in France, the CNIL: <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">cnil.fr</a>).</p>`],
    ["Children’s privacy", `<p>The website and our services are intended for companies and professionals. They are not aimed at minors, and we do not knowingly collect data about them. If you believe a minor has sent us personal data, contact us at ${mail} and we will delete it.</p>`],
    ["Changes to this policy", `<p>We may update this policy, in particular when the website, our providers or the regulations change. It will in particular be updated before any audience measurement or advertising tool is activated. The date of the last update is shown at the top of this page.</p>`],
    ["Contact details", `<p>For any question about this policy or your personal data:</p>
      <ul><li>CDO Consulting, ${E.addressEn}</li><li>Email: ${mail}</li><li>WhatsApp: ${wa}</li></ul>`],
  ];
  return legalShell(lang, v, "privacy", fr ? "Politique de confidentialité" : "Privacy Policy",
    fr ? "Comment CDO Consulting traite vos données personnelles : données collectées, finalités, bases légales, prestataires, conservation, sécurité et droits." : "How CDO Consulting processes your personal data: data collected, purposes, legal bases, providers, retention, security and rights.",
    S, { updated: PRIVACY_UPDATED[lang], numbered: true });
}

export function cookiesPage(lang, v) {
  const fr = lang === "fr";
  const meta = !!config.tracking.metaPixelId, tiktok = !!config.tracking.tiktokPixelId, pixels = meta || tiktok;
  const ts = !!config.turnstileSiteKey;
  const cfa = !!config.cfAnalyticsToken;
  const row = (a, b, c, d) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td><td>${d}</td></tr>`;
  // Only list what is actually active (driven by src/config.mjs).
  const rows = fr ? [
    row("cdo-consent (localStorage)", "Mémoriser vos choix de cookies", "Nécessaire", "182 jours"),
    row("cdo-inquiry-v1 (sessionStorage)", "Conserver vos réponses entre les étapes du formulaire", "Nécessaire", "Fermeture de l’onglet ou envoi confirmé"),
    ts && row("Cloudflare Turnstile", "Protection anti-robots du formulaire", "Nécessaire", "Session"),
    meta && row("_fbp, _fbc (Meta Pixel)", "Mesure des visites et des demandes issues de nos publicités Facebook / Instagram", "Publicité — avec consentement", "Jusqu’à 90 jours"),
    tiktok && row("_ttp, ttclid (TikTok Pixel)", "Mesure des visites et des demandes issues de nos publicités TikTok", "Publicité — avec consentement", "Jusqu’à 13 mois"),
  ] : [
    row("cdo-consent (localStorage)", "Remember your cookie choices", "Necessary", "182 days"),
    row("cdo-inquiry-v1 (sessionStorage)", "Keep your answers between form steps", "Necessary", "Until the tab is closed or the form is successfully sent"),
    ts && row("Cloudflare Turnstile", "Anti-bot protection for the form", "Necessary", "Session"),
    meta && row("_fbp, _fbc (Meta Pixel)", "Measuring visits and requests from our Facebook / Instagram ads", "Advertising — with consent", "Up to 90 days"),
    tiktok && row("_ttp, ttclid (TikTok Pixel)", "Measuring visits and requests from our TikTok ads", "Advertising — with consent", "Up to 13 months"),
  ];
  const table = `<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">${fr ? "Nom" : "Name"}</th><th scope="col">${fr ? "Finalité" : "Purpose"}</th><th scope="col">${fr ? "Catégorie" : "Category"}</th><th scope="col">${fr ? "Durée" : "Duration"}</th></tr></thead><tbody>
      ${rows.filter(Boolean).join("\n      ")}
      </tbody></table></div>`;
  const after = fr
    ? (pixels
      ? `<p>Aucun traceur publicitaire n’est déposé tant que vous ne l’avez pas accepté : un bandeau vous permet de tout accepter, tout refuser ou personnaliser votre choix.</p>`
      : `<p>Le site utilise uniquement les deux éléments ci-dessus, strictement nécessaires et stockés dans votre navigateur : il ne dépose lui-même aucun cookie et n’utilise aucun outil ${cfa ? "" : "de mesure d’audience ni "}de publicité. C’est pourquoi aucun bandeau de consentement ne s’affiche. Si de tels outils étaient ajoutés, ils ne seraient activés qu’après votre accord, recueilli par un bandeau, et cette page serait mise à jour.</p>`)
      + (cfa ? `<p><strong>Mesure d’audience :</strong> le site utilise Cloudflare Web Analytics pour compter les pages vues et mesurer la vitesse du site. Cet outil ne dépose aucun cookie, n’utilise pas le stockage de votre navigateur et ne crée aucun identifiant permettant de vous suivre d’un site à l’autre ; les statistiques sont agrégées. Il ne nécessite donc pas votre consentement.</p>` : "")
      + `<p>Notre hébergeur, Cloudflare, peut déposer ponctuellement un cookie technique de sécurité (par exemple <code>__cf_bm</code>, durée 30 minutes) lorsqu’il doit distinguer un visiteur d’un robot. Ce cookie est strictement nécessaire à la protection du site et ne sert ni à la mesure d’audience ni à la publicité.</p>`
    : (pixels
      ? `<p>No advertising tracker is set until you have accepted it: a banner lets you accept all, reject all or customise your choice.</p>`
      : `<p>The site only uses the two items above, which are strictly necessary and stored in your browser: it sets no cookies of its own and uses no ${cfa ? "" : "audience measurement or "}advertising tool. That is why no consent banner is displayed. If such tools were added, they would only be activated after your agreement, collected through a banner, and this page would be updated.</p>`)
      + (cfa ? `<p><strong>Audience measurement:</strong> the site uses Cloudflare Web Analytics to count page views and measure site speed. This tool sets no cookie, does not use your browser’s storage and creates no identifier that could track you across sites; statistics are aggregated. It therefore does not require your consent.</p>` : "")
      + `<p>Our host, Cloudflare, may occasionally set a technical security cookie (for example <code>__cf_bm</code>, 30-minute duration) when it needs to tell a visitor apart from a bot. This cookie is strictly necessary to protect the site and is used neither for audience measurement nor for advertising.</p>`;
  const S = fr ? [
    ["Qu’est-ce qu’un cookie ?", `<p>Un cookie (ou traceur) est une information déposée ou lue sur votre terminal lors de la consultation d’un site. Certains sont nécessaires au fonctionnement du site ; les autres ne peuvent être utilisés qu’avec votre consentement.</p>`],
    ["Traceurs utilisés", table + after],
    ["Gérer vos choix", `<p>Vous pouvez consulter et modifier vos choix à tout moment : <button type="button" class="linklike" data-consent-open>ouvrir les préférences de cookies</button>. Votre choix est conservé 182 jours dans votre navigateur, puis vous sera redemandé.</p>`],
    ["Contenus tiers", `<p>Les boutons de partage (Facebook, LinkedIn, WhatsApp) et les liens WhatsApp sont de simples liens : ils ne chargent aucun script tiers tant que vous ne cliquez pas. Le site n’utilise aucune police, carte ni vidéo hébergée par un tiers.</p>`],
  ] : [
    ["What is a cookie?", `<p>A cookie (or tracker) is information stored on or read from your device when you visit a website. Some are necessary for the site to work; others may only be used with your consent.</p>`],
    ["Trackers used", table + after],
    ["Managing your choices", `<p>You can view and change your choices at any time: <button type="button" class="linklike" data-consent-open>open cookie preferences</button>. Your choice is kept in your browser for 182 days and then asked again.</p>`],
    ["Third-party content", `<p>Share buttons (Facebook, LinkedIn, WhatsApp) and WhatsApp links are plain links: they load no third-party script until you click. The site uses no fonts, maps or videos hosted by third parties.</p>`],
  ];
  return legalShell(lang, v, "cookies", fr ? "Politique de cookies" : "Cookie policy", fr ? "Cookies et traceurs utilisés sur consulting-cdo.com et gestion de votre consentement." : "Cookies and trackers used on consulting-cdo.com and how to manage your consent.", S, { updated: fr ? "3 décembre 2026" : "3 December 2026" });
}

// =============================================================================
// 404
// =============================================================================
export function notFound(v) {
  const body = `<section class="hero hero--page hero--404" aria-labelledby="page-title"><div class="hero__bg" aria-hidden="true"></div>
  <div class="container narrow center">
    <p class="eyebrow eyebrow--gold">Erreur 404 · Error 404</p>
    <h1 id="page-title">Page introuvable <span class="muted-light">· Page not found</span></h1>
    <p class="hero__lead">La page demandée n’existe pas ou a été déplacée. <span lang="en">The page you requested does not exist or has moved.</span></p>
    <div class="hero__actions hero__actions--center">
      <a class="btn btn--gold" href="/">Retour à l’accueil</a><a class="btn btn--ghost-light" href="/en/" lang="en">Back to home</a>
      <a class="btn btn--ghost-light" href="/services/">Nos services</a>
    </div>
  </div></section>`;
  return page("fr", { key: "404", v, path: "/404", navKey: "", noindex: true, title: "Page introuvable — CDO Consulting", description: "Page introuvable.", body });
}
