import { config } from "../config.mjs";
import { icon } from "./icons.mjs";
import { services, L } from "../content/services.mjs";

// ---------------------------------------------------------------- routing
export const ROUTES = {
  home:       { fr: "/", en: "/en/" },
  services:   { fr: "/services/", en: "/en/services/" },
  firm:       { fr: "/cabinet/", en: "/en/firm/" },
  quality:    { fr: "/qualite-confidentialite/", en: "/en/quality-confidentiality/" },
  request:    { fr: "/demande/", en: "/en/request/" },
  contact:    { fr: "/contact/", en: "/en/contact/" },
  legal:      { fr: "/mentions-legales/", en: "/en/legal-notice/" },
  privacy:    { fr: "/confidentialite/", en: "/en/privacy-policy/" },
  cookies:    { fr: "/cookies/", en: "/en/cookie-policy/" },
};
for (const s of services) ROUTES["svc-" + s.id] = { fr: `/services/${s.slug.fr}/`, en: `/en/services/${s.slug.en}/` };

export const url = (key, lang) => ROUTES[key][lang];
export const abs = path => config.siteUrl + path;

// ---------------------------------------------------------------- i18n helper
export function T(lang) {
  const t = x => (x && x.__l ? x[lang] : x);
  return t;
}
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const UI = {
  skip: L("Aller au contenu", "Skip to content"),
  nav: { services: L("Services", "Services"), firm: L("Le cabinet", "The firm"), quality: L("Qualité & confidentialité", "Quality & confidentiality"), contact: L("Contact", "Contact"), allServices: L("Vue d’ensemble des services", "Services overview") },
  cta: L("Demander un accompagnement", "Request support"),
  ctaShort: L("Demande", "Request"),
  menu: L("Menu", "Menu"), close: L("Fermer", "Close"),
  langLabel: L("Langue", "Language"),
  homeCrumb: L("Accueil", "Home"),
  footerAbout: L("Partenaire opérationnel en comptabilité, paie et finance pour les entreprises et cabinets français. Équipes dédiées basées en Tunisie, alignées sur l’horaire français.", "Operational partner in accounting, payroll and finance for French businesses and accounting firms. Dedicated teams based in Tunisia, aligned with French business hours."),
  footerServices: L("Services", "Services"), footerFirm: L("Cabinet", "Firm"), footerContact: L("Contact", "Contact"),
  follow: L("Suivez-nous", "Follow us"), soon: L("bientôt disponible", "coming soon"),
  legal: L("Mentions légales", "Legal notice"), privacy: L("Confidentialité", "Privacy"), cookies: L("Cookies", "Cookies"), manageCookies: L("Gérer les cookies", "Manage cookies"),
  rights: L("Tous droits réservés.", "All rights reserved."),
  scopeLine: L("CDO Consulting n’est pas un cabinet d’expertise comptable inscrit à l’Ordre en France : nous intervenons en soutien opérationnel.", "CDO Consulting is not a chartered accounting firm registered with the French Ordre: we provide operational support."),
  whatsapp: L("Écrire sur WhatsApp", "Message on WhatsApp"),
  share: L("Partager cette page", "Share this page"), copyLink: L("Copier le lien", "Copy link"), copied: L("Lien copié", "Link copied"),
};
export { UI };

const svcNameShort = { compta: L("Comptabilité & Fiscalité", "Accounting & Tax"), paie: L("Paie & Social", "Payroll & HR Admin"), finance: L("Finance & Contrôle de gestion", "Finance & Management Control"), consulting: L("Consulting & Stratégie", "Consulting & Strategy") };
export { svcNameShort };

// ---------------------------------------------------------------- logo
let logoN = 0;
export function logo(variant = "light") {
  // Brand logo: interlocking "CDO" monogram (gold → cream), gold divider, "CDO" wordmark and "CONSULTING".
  const id = `cdo-g${++logoN}`;
  const word = variant === "light" ? "#F6EFCF" : "#10243A";
  const ring = variant === "light" ? "#F3E6B3" : "#B8933A";
  return `<svg class="logo-svg" viewBox="0 0 540 100" role="img" aria-label="CDO Consulting" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="95" y1="0" x2="180" y2="0"><stop offset="0" stop-color="#C9A23C"/><stop offset=".55" stop-color="#D9BE6A"/><stop offset="1" stop-color="${ring}"/></linearGradient></defs>
  <path d="M74.3 26.2A37 37 0 1 0 74.3 73.8" fill="none" stroke="#C9A23C" stroke-width="14"/>
  <circle cx="202" cy="50" r="37" fill="none" stroke="${ring}" stroke-width="14"/>
  <path d="M95 13H140A37 37 0 0 1 140 87H95Z" fill="none" stroke="url(#${id})" stroke-width="14" stroke-linejoin="miter"/>
  <rect x="283" y="6" width="2.4" height="88" fill="#C9A23C"/>
  <text x="316" y="64" textLength="212" lengthAdjust="spacingAndGlyphs" font-family="Cambria, Georgia, 'Times New Roman', serif" font-size="64" font-weight="700" fill="${word}">CDO</text>
  <text x="318" y="93" textLength="210" lengthAdjust="spacing" font-family="-apple-system, 'Segoe UI', Roboto, Arial, sans-serif" font-size="19" font-weight="600" fill="#C9A23C">CONSULTING</text>
</svg>`;
}

// ---------------------------------------------------------------- social
export function socialLinks(lang, cls = "") {
  const t = T(lang);
  const items = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]];
  return `<ul class="social ${cls}">${items.map(([k, n]) => {
    const href = config.social[k];
    return href
      ? `<li><a class="social__link" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${n} (${lang === "fr" ? "nouvel onglet" : "new tab"})" data-track="social_${k}">${icon(k)}</a></li>`
      : `<li><span class="social__link is-soon" role="img" aria-label="${n} — ${t(UI.soon)}" title="${n} — ${t(UI.soon)}">${icon(k)}</span></li>`;
  }).join("")}</ul>`;
}

export function waLink(text) {
  return `https://wa.me/${config.contact.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;
}

// ---------------------------------------------------------------- header
function header(lang, page) {
  const t = T(lang);
  const other = lang === "fr" ? "en" : "fr";
  const altHref = page.alt ? page.alt[other] : url("home", other);
  const mega = services.map(s => `<li><a class="mega__item" href="${url("svc-" + s.id, lang)}">
      <span class="mega__icon">${icon(s.icon)}</span>
      <span><strong>${t(s.name)}</strong><small>${t(s.short)}</small></span></a></li>`).join("");
  const isActive = k => (page.navKey === k ? ' aria-current="page"' : "");
  return `<header class="site-header" data-header>
  <div class="container site-header__inner">
    <a class="brand" href="${url("home", lang)}" aria-label="CDO Consulting — ${t(UI.homeCrumb)}">${logo("light")}</a>
    <nav class="nav" aria-label="${lang === "fr" ? "Navigation principale" : "Main navigation"}">
      <ul class="nav__list">
        <li class="nav__item has-mega">
          <button class="nav__link nav__toggle" type="button" aria-expanded="false" aria-controls="mega-services"${page.navKey === "services" ? ' data-current="true"' : ""}>${t(UI.nav.services)} ${icon("chevronDown", "nav__chev")}</button>
          <div class="mega" id="mega-services" hidden>
            <div class="mega__inner">
              <ul class="mega__grid">${mega}</ul>
              <div class="mega__aside">
                <p class="mega__kicker">${lang === "fr" ? "Une seule équipe, quatre métiers" : "One team, four disciplines"}</p>
                <p>${lang === "fr" ? "Combinez librement les départements : un interlocuteur unique et la même exigence de contrôle." : "Combine departments freely: a single point of contact and the same control standards."}</p>
                <a class="link-arrow" href="${url("services", lang)}">${t(UI.nav.allServices)} ${icon("arrowRight")}</a>
              </div>
            </div>
          </div>
        </li>
        <li class="nav__item"><a class="nav__link" href="${url("firm", lang)}"${isActive("firm")}>${t(UI.nav.firm)}</a></li>
        <li class="nav__item"><a class="nav__link" href="${url("quality", lang)}"${isActive("quality")}>${t(UI.nav.quality)}</a></li>
        <li class="nav__item"><a class="nav__link" href="${url("contact", lang)}"${isActive("contact")}>${t(UI.nav.contact)}</a></li>
      </ul>
    </nav>
    <div class="site-header__actions">
      <a class="lang-switch" href="${altHref}" hreflang="${other}" lang="${other}" data-lang-switch aria-label="${other === "en" ? "English version" : "Version française"}">
        <span${lang === "fr" ? ' class="is-on"' : ""}>FR</span><span aria-hidden="true">/</span><span${lang === "en" ? ' class="is-on"' : ""}>EN</span></a>
      <a class="btn btn--gold btn--sm header-cta" href="${url("request", lang)}">${t(UI.cta)}</a>
      <button class="burger" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="${t(UI.menu)}">${icon("menu", "burger__open")}${icon("close", "burger__close")}</button>
    </div>
  </div>
</header>
  <div class="mobile-menu" id="mobile-menu" hidden>
    <div class="mobile-menu__panel" role="dialog" aria-modal="true" aria-label="${t(UI.menu)}">
      <nav aria-label="${lang === "fr" ? "Navigation mobile" : "Mobile navigation"}">
        <p class="mobile-menu__label">${t(UI.nav.services)}</p>
        <ul class="mobile-menu__services">${services.map(s => `<li><a href="${url("svc-" + s.id, lang)}">${icon(s.icon)}<span>${t(s.name)}</span></a></li>`).join("")}
          <li><a href="${url("services", lang)}">${icon("layers")}<span>${t(UI.nav.allServices)}</span></a></li></ul>
        <ul class="mobile-menu__main">
          <li><a href="${url("home", lang)}">${t(UI.homeCrumb)}</a></li>
          <li><a href="${url("firm", lang)}">${t(UI.nav.firm)}</a></li>
          <li><a href="${url("quality", lang)}">${t(UI.nav.quality)}</a></li>
          <li><a href="${url("contact", lang)}">${t(UI.nav.contact)}</a></li>
        </ul>
      </nav>
      <div class="mobile-menu__foot">
        <a class="btn btn--gold btn--block" href="${url("request", lang)}">${t(UI.cta)}</a>
        <a class="btn btn--ghost-light btn--block" href="${waLink()}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_click">${icon("whatsapp")} ${t(UI.whatsapp)}</a>
        <div class="mobile-menu__row">
          <a class="lang-switch" href="${altHref}" hreflang="${other}" lang="${other}" data-lang-switch><span${lang === "fr" ? ' class="is-on"' : ""}>Français</span><span aria-hidden="true">/</span><span${lang === "en" ? ' class="is-on"' : ""}>English</span></a>
          ${socialLinks(lang, "social--sm")}
        </div>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- footer
function footer(lang) {
  const t = T(lang);
  const c = config.contact;
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
  <div class="container site-footer__grid">
    <div class="site-footer__brand">
      <a href="${url("home", lang)}" class="brand">${logo("light")}</a>
      <p>${t(UI.footerAbout)}</p>
      <p class="site-footer__follow">${t(UI.follow)}</p>
      ${socialLinks(lang)}
    </div>
    <div>
      <h2 class="site-footer__title">${t(UI.footerServices)}</h2>
      <ul class="site-footer__links">${services.map(s => `<li><a href="${url("svc-" + s.id, lang)}">${t(s.name)}</a></li>`).join("")}
        <li><a href="${url("services", lang)}">${t(UI.nav.allServices)}</a></li></ul>
    </div>
    <div>
      <h2 class="site-footer__title">${t(UI.footerFirm)}</h2>
      <ul class="site-footer__links">
        <li><a href="${url("firm", lang)}">${t(UI.nav.firm)}</a></li>
        <li><a href="${url("firm", lang)}#equipe-dediee">${lang === "fr" ? "Équipe dédiée" : "Dedicated team"}</a></li>
        <li><a href="${url("quality", lang)}">${t(UI.nav.quality)}</a></li>
        <li><a href="${url("request", lang)}">${t(UI.cta)}</a></li>
      </ul>
    </div>
    <div>
      <h2 class="site-footer__title">${t(UI.footerContact)}</h2>
      <ul class="site-footer__contact">
        <li>${icon("mail")}<a href="mailto:${c.email}" data-track="email_click">${c.email}</a></li>
        <li>${icon("phone")}<a href="tel:${c.phoneE164}">${c.phoneDisplay}</a></li>
        <li>${icon("whatsapp")}<a href="${waLink()}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_click">WhatsApp</a></li>
        <li>${icon("pin")}<span>${c.address.locality}, ${c.address.region}, ${lang === "fr" ? c.address.country : c.address.countryEn}</span></li>
      </ul>
    </div>
  </div>
  <div class="container site-footer__bottom">
    <p>© ${year} CDO Consulting — ${config.legalName}. ${t(UI.rights)}</p>
    <p class="site-footer__scope">${t(UI.scopeLine)}</p>
    <ul class="site-footer__legal">
      <li><a href="${url("legal", lang)}">${t(UI.legal)}</a></li>
      <li><a href="${url("privacy", lang)}">${t(UI.privacy)}</a></li>
      <li><a href="${url("cookies", lang)}">${t(UI.cookies)}</a></li>
      <li><button type="button" class="linklike" data-consent-open>${t(UI.manageCookies)}</button></li>
    </ul>
  </div>
</footer>
<a class="wa-float" href="${waLink()}" target="_blank" rel="noopener noreferrer" aria-label="${t(UI.whatsapp)}" data-track="whatsapp_click">${icon("whatsapp")}</a>`;
}

// ---------------------------------------------------------------- consent UI
function consentUI(lang) {
  const fr = lang === "fr";
  return `<div class="consent" data-consent-banner hidden role="region" aria-label="${fr ? "Gestion des cookies" : "Cookie preferences"}">
  <div class="consent__inner">
    <div class="consent__text">
      <p class="consent__title">${fr ? "Vos choix en matière de cookies" : "Your cookie choices"}</p>
      <p>${fr ? "Nous utilisons uniquement des cookies nécessaires au fonctionnement du site. Avec votre accord, des traceurs publicitaires (Meta, TikTok) peuvent mesurer l’efficacité de nos campagnes. Vous pouvez changer d’avis à tout moment." : "We only use cookies required for the site to work. With your consent, advertising trackers (Meta, TikTok) may measure the effectiveness of our campaigns. You can change your mind at any time."}
      <a href="${url("cookies", lang)}">${fr ? "En savoir plus" : "Learn more"}</a></p>
    </div>
    <div class="consent__actions">
      <button type="button" class="btn btn--outline-light btn--sm" data-consent-reject>${fr ? "Tout refuser" : "Reject all"}</button>
      <button type="button" class="btn btn--outline-light btn--sm" data-consent-open>${fr ? "Personnaliser" : "Customise"}</button>
      <button type="button" class="btn btn--gold btn--sm" data-consent-accept>${fr ? "Tout accepter" : "Accept all"}</button>
    </div>
  </div>
</div>
<div class="modal" data-consent-modal hidden>
  <div class="modal__backdrop" data-consent-close></div>
  <div class="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="consent-title" tabindex="-1">
    <button type="button" class="modal__close" data-consent-close aria-label="${fr ? "Fermer" : "Close"}">${icon("close")}</button>
    <h2 id="consent-title">${fr ? "Préférences de cookies" : "Cookie preferences"}</h2>
    <div class="consent-opt">
      <div><p class="consent-opt__title">${fr ? "Strictement nécessaires" : "Strictly necessary"}</p>
      <p>${fr ? "Mémorisation de vos choix de cookies et du brouillon de formulaire (dans votre navigateur). Toujours actifs." : "Remembering your cookie choices and form draft (in your browser). Always active."}</p></div>
      <span class="consent-opt__always">${fr ? "Toujours actifs" : "Always on"}</span>
    </div>
    <div class="consent-opt">
      <div><p class="consent-opt__title" id="mk-label">${fr ? "Publicité et mesure des campagnes" : "Advertising and campaign measurement"}</p>
      <p>${fr ? "Meta Pixel (Facebook, Instagram) et TikTok Pixel : mesure des visites issues de nos publicités et des demandes envoyées." : "Meta Pixel (Facebook, Instagram) and TikTok Pixel: measuring visits from our ads and requests sent."}
      <span class="consent-opt__status" data-consent-status></span></p></div>
      <label class="switch"><input type="checkbox" data-consent-marketing aria-labelledby="mk-label"><span class="switch__track" aria-hidden="true"></span></label>
    </div>
    <div class="modal__actions">
      <button type="button" class="btn btn--outline btn--sm" data-consent-reject>${fr ? "Tout refuser" : "Reject all"}</button>
      <button type="button" class="btn btn--primary btn--sm" data-consent-save>${fr ? "Enregistrer mes choix" : "Save my choices"}</button>
    </div>
  </div>
</div>`;
}

// ---------------------------------------------------------------- breadcrumbs
export function breadcrumbs(lang, items) {
  const t = T(lang);
  const all = [{ name: t(UI.homeCrumb), href: url("home", lang) }, ...items];
  return `<nav class="crumbs" aria-label="${lang === "fr" ? "Fil d’Ariane" : "Breadcrumb"}"><ol>${all.map((it, i) =>
    i === all.length - 1 ? `<li aria-current="page">${esc(it.name)}</li>` : `<li><a href="${it.href}">${esc(it.name)}</a></li>`).join("")}</ol></nav>`;
}
export function breadcrumbLd(lang, items) {
  const t = T(lang);
  const all = [{ name: t(UI.homeCrumb), href: url("home", lang) }, ...items];
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.href) })) };
}

// ---------------------------------------------------------------- document
export function page(lang, p) {
  const t = T(lang);
  const canonical = abs(p.path);
  const alt = p.alt || {};
  const ogImage = abs(`/assets/img/og-${lang}.png`);
  const ld = (p.ld || []).map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n");
  return `<!DOCTYPE html>
<html lang="${lang}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
${p.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${canonical}">
${alt.fr ? `<link rel="alternate" hreflang="fr" href="${abs(alt.fr)}">
<link rel="alternate" hreflang="en" href="${abs(alt.en)}">
<link rel="alternate" hreflang="x-default" href="${abs(alt.fr)}">` : ""}
<meta name="theme-color" content="#10243A">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="CDO Consulting">
<meta property="og:locale" content="${lang === "fr" ? "fr_FR" : "en_GB"}">
<meta property="og:locale:alternate" content="${lang === "fr" ? "en_GB" : "fr_FR"}">
<meta property="og:title" content="${esc(p.ogTitle || p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="CDO Consulting — ${lang === "fr" ? "La maîtrise financière au service de votre développement" : "Financial control that drives your growth"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/assets/css/main.css?v=${p.v}">
<script src="/assets/js/site-config.js?v=${p.v}" defer></script>
<script src="/assets/js/main.js?v=${p.v}" defer></script>
${p.formPage ? `<script type="module" src="/assets/js/form.js?v=${p.v}"></script>` : ""}
${p.contactForm ? `<script type="module" src="/assets/js/contact-form.js?v=${p.v}"></script>` : ""}
${ld}
</head>
<body class="${p.bodyClass || ""}" data-page="${p.key}" data-lang="${lang}">
<a class="skip-link" href="#main">${t(UI.skip)}</a>
${header(lang, p)}
<main id="main" tabindex="-1">
${p.body}
</main>
${footer(lang)}
${consentUI(lang)}
</body>
</html>`;
}

// ---------------------------------------------------------------- shared blocks
export function ctaBand(lang, opts = {}) {
  const t = T(lang);
  const fr = lang === "fr";
  const req = url("request", lang) + (opts.service ? `?service=${opts.service}` : "");
  const title = opts.title || (fr ? "Parlons de votre besoin" : "Let’s talk about your needs");
  const text = opts.text || (fr ? "Décrivez votre situation en quelques minutes. Dhia Ouni, expert financier (gérant), étudie personnellement chaque demande et vous recontacte pour préparer une proposition adaptée." : "Describe your situation in a few minutes. Dhia Ouni, financial expert (managing director), personally reviews every request and contacts you to prepare a tailored proposal.");
  return `<section class="cta-band" aria-labelledby="cta-${opts.id || "band"}">
  <div class="container cta-band__inner reveal">
    <div>
      <p class="eyebrow eyebrow--gold">${fr ? "Prochaine étape" : "Next step"}</p>
      <h2 id="cta-${opts.id || "band"}">${title}</h2>
      <p>${text}</p>
    </div>
    <div class="cta-band__actions">
      <a class="btn btn--gold btn--lg" href="${req}">${opts.ctaLabel || (fr ? "Demander une étude personnalisée" : "Request a tailored proposal")} ${icon("arrowRight")}</a>
      <a class="btn btn--ghost-light" href="${waLink(fr ? "Bonjour, je souhaite discuter d’un besoin d’accompagnement avec CDO Consulting." : "Hello, I would like to discuss a support need with CDO Consulting.")}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_click">${icon("whatsapp")} ${fr ? "Contacter CDO sur WhatsApp" : "Contact CDO on WhatsApp"}</a>
      <a class="cta-band__mail" href="mailto:${config.contact.email}" data-track="email_click">${icon("mail")} ${config.contact.email}</a>
    </div>
  </div>
</section>`;
}

export function shareBar(lang, path, title) {
  const t = T(lang);
  const u = encodeURIComponent(abs(path));
  const tt = encodeURIComponent(title);
  return `<div class="share" aria-label="${t(UI.share)}">
  <span class="share__label">${icon("share")} ${t(UI.share)}</span>
  <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener noreferrer" aria-label="Facebook" data-track="share_facebook">${icon("facebook")}</a>
  <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" data-track="share_linkedin">${icon("linkedin")}</a>
  <a href="https://wa.me/?text=${tt}%20${u}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" data-track="share_whatsapp">${icon("whatsapp")}</a>
  <button type="button" data-copy-link="${abs(path)}" data-copied="${t(UI.copied)}" aria-label="${t(UI.copyLink)}">${icon("link")}</button>
</div>`;
}
