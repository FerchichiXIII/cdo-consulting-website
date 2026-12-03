// CDO Consulting — quick contact form on the contact page (ES module, no dependencies).
// "By email"    → POST /api/contact (success shown ONLY when the server confirms Resend accepted it).
// "By WhatsApp" → opens wa.me with the message prefilled; the visitor sends it in WhatsApp.
import { validateContact, contactText } from "./contact-schema.js";

const form = document.getElementById("quick-contact");
if (form) init();

function init() {
  const FR = document.documentElement.lang !== "en";
  const LANG = FR ? "fr" : "en";
  const CFG = window.CDO_CONFIG || { contact: {} };
  const C = CFG.contact || {};
  const WA_NUM = C.whatsapp || "21628711372";
  const MAIL = C.email || "dhiaouni@consulting-cdo.com";
  const WA_MAX_URL = 3800;
  const startedAt = Date.now();
  let turnstileToken = "";
  const track = (n, d) => window.CDO?.track?.(n, d);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ERR = {
    required: FR ? "Ce champ est obligatoire." : "This field is required.",
    email: FR ? "Indiquez une adresse email valide (ex. nom@entreprise.fr)." : "Enter a valid email address (e.g. name@company.com).",
    option: FR ? "Choisissez une option dans la liste." : "Choose an option from the list.",
    services: FR ? "Cochez au moins un service." : "Tick at least one service.",
    minlength: FR ? "Merci de donner un peu plus de détails (20 caractères minimum)." : "Please give a little more detail (at least 20 characters).",
    maxlength: FR ? "Le texte est trop long." : "The text is too long.",
    consentPrivacy: FR ? "Votre accord est nécessaire pour que nous puissions traiter votre message." : "Your consent is required for us to process your message.",
  };

  const statusEl = form.querySelector(".qc-status");
  const btn = form.querySelector("[data-submit]");
  const emailField = form.querySelector('[data-show-for="email"]');
  form.hidden = false;

  if (CFG.turnstileSiteKey) {
    const box = document.createElement("div");
    box.className = "turnstile-wrap";
    form.querySelector(".qc-actions").before(box);
    const go = () => window.turnstile.render(box, { sitekey: CFG.turnstileSiteKey, language: LANG, callback: t => { turnstileToken = t; }, "expired-callback": () => { turnstileToken = ""; } });
    if (window.turnstile) go();
    else {
      window.__cdoQcTurnstileReady = go;
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__cdoQcTurnstileReady";
      s.async = true;
      document.head.appendChild(s);
    }
  }

  const method = () => (form.querySelector('input[name="contactMethod"]:checked') || {}).value || "";
  function syncMethod() {
    const m = method();
    emailField.hidden = m !== "email";
    form.querySelector("#qc-email").required = m === "email";
    btn.querySelector("[data-label-email]").hidden = m === "whatsapp";
    btn.querySelector("[data-label-whatsapp]").hidden = m !== "whatsapp";
    if (m !== "email") showError("email", null);
  }
  form.addEventListener("change", e => {
    if (e.target.name === "contactMethod") syncMethod();
    if (form.dataset.tried) validate(false);
  });
  form.addEventListener("input", () => { if (form.dataset.tried) validate(false); });
  syncMethod();

  function data() {
    const f = new FormData(form);
    const d = {
      firstName: String(f.get("firstName") || "").trim(),
      lastName: String(f.get("lastName") || "").trim(),
      services: f.getAll("services").map(String),
      description: String(f.get("description") || "").trim(),
      contactMethod: method(),
      email: String(f.get("email") || "").trim(),
      consentPrivacy: form.querySelector('[name="consentPrivacy"]').checked,
    };
    if (d.contactMethod !== "email") d.email = "";
    return d;
  }

  function showError(name, key) {
    const wrap = form.querySelector(`[data-field="${name}"]`);
    if (!wrap) return;
    wrap.classList.toggle("has-error", !!key);
    const p = wrap.querySelector(`[data-error-for="${name}"]`);
    if (p) p.textContent = key ? ERR[key] || ERR.required : "";
    const input = wrap.querySelector("input:not([type=radio]), select, textarea");
    if (input) input.setAttribute("aria-invalid", key ? "true" : "false");
  }

  function validate(focus) {
    const d = data();
    const errors = validateContact(d);
    for (const n of ["firstName", "lastName", "services", "description", "contactMethod", "email", "consentPrivacy"]) showError(n, errors[n] || null);
    const first = Object.keys(errors)[0];
    if (first && focus) {
      const el = form.querySelector(`[data-field="${first}"] input, [data-field="${first}"] select, [data-field="${first}"] textarea`);
      el?.focus();
    }
    return { d, ok: !first };
  }

  function status(kind, html) {
    statusEl.innerHTML = html ? `<div class="notice notice--${kind}" role="${kind === "error" ? "alert" : "status"}"><div>${html}</div></div>` : "";
    if (html) statusEl.focus({ preventScroll: false });
  }

  const waUrl = text => `https://wa.me/${WA_NUM}?text=${encodeURIComponent(text)}`;
  const mailto = d => `mailto:${MAIL}?subject=${encodeURIComponent(`Contact — ${d.firstName} ${d.lastName}`)}&body=${encodeURIComponent(contactText(d, LANG))}`;

  function sendWhatsApp(d) {
    let link = waUrl(contactText(d, LANG));
    let cut = false;
    if (link.length > WA_MAX_URL) {
      cut = true;
      // Never truncate silently: shorten only the description, and say so.
      const room = Math.max(200, d.description.length - (link.length - WA_MAX_URL) / 3 - 40);
      link = waUrl(contactText({ ...d, description: d.description.slice(0, room) + " […]" }, LANG));
    }
    track("whatsapp_click", { source: "contact_form" });
    const win = window.open(link, "_blank", "noopener");
    const cutNote = cut ? (FR ? "<p>Votre description était trop longue pour WhatsApp : elle a été raccourcie (marquée « […] »). Complétez-la dans WhatsApp si besoin, ou choisissez l’email.</p>" : "<p>Your description was too long for WhatsApp: it has been shortened (marked “[…]”). Complete it in WhatsApp if needed, or choose email.</p>") : "";
    status("info", FR
      ? `<p><strong>Votre message est prêt dans WhatsApp.</strong> Il ne nous parviendra qu’une fois que vous aurez appuyé sur « Envoyer » dans WhatsApp.</p><p>${win ? "WhatsApp ne s’est pas ouvert ?" : "La fenêtre a été bloquée par votre navigateur."} <a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Ouvrir WhatsApp avec mon message</a>.</p>${cutNote}`
      : `<p><strong>Your message is ready in WhatsApp.</strong> It only reaches us once you tap “Send” in WhatsApp.</p><p>${win ? "WhatsApp didn’t open?" : "Your browser blocked the window."} <a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open WhatsApp with my message</a>.</p>${cutNote}`);
  }

  async function sendEmail(d) {
    if (CFG.turnstileSiteKey && !turnstileToken) {
      status("error", `<p>${FR ? "Merci de compléter la vérification anti-robot." : "Please complete the anti-bot check."}</p>`);
      return;
    }
    const label = btn.innerHTML;
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    btn.textContent = FR ? "Envoi en cours…" : "Sending…";
    status("", "");
    let res, out = {};
    try {
      res = await fetch(form.dataset.endpoint || "/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data: d, hp: form.querySelector("#qc-website").value, elapsedMs: Date.now() - startedAt, turnstileToken, page: location.pathname, siteLang: LANG }),
      });
      out = await res.json().catch(() => ({}));
    } catch { res = null; }
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
    btn.innerHTML = label;

    if (res && res.ok && out.ok && out.id) {
      const ref = typeof out.ref === "string" ? out.ref : "";
      track("lead_submit", { source: "contact_form" });
      form.reset();
      syncMethod();
      delete form.dataset.tried;
      status("ok", FR
        ? `<p><strong>Votre message a bien été envoyé.</strong> Nous vous répondrons à l’adresse ${esc(d.email)}.</p>${ref ? `<p>Votre référence : <strong>${esc(ref)}</strong> — indiquez-la si vous nous recontactez.</p>` : ""}`
        : `<p><strong>Your message has been sent.</strong> We will reply to ${esc(d.email)}.</p>${ref ? `<p>Your reference: <strong>${esc(ref)}</strong> — please quote it if you contact us again.</p>` : ""}`);
      return;
    }
    if (window.turnstile && CFG.turnstileSiteKey) { try { window.turnstile.reset(); turnstileToken = ""; } catch { /* ignore */ } }
    const code = out.code || (res ? `http_${res.status}` : "network");
    if (code === "invalid" && out.errors) {
      for (const [n, k] of Object.entries(out.errors)) showError(n, k);
      status("error", `<p>${FR ? "Certaines informations ne sont pas valides." : "Some information is not valid."}</p>`);
      return;
    }
    const why = {
      not_configured: FR ? "L’envoi par email n’est pas encore activé sur ce site : votre message n’a pas été transmis." : "Email sending is not yet enabled on this site: your message has not been sent.",
      rate_limited: FR ? "Trop d’envois en peu de temps depuis votre connexion : votre message n’a pas été envoyé. Réessayez dans une minute." : "Too many submissions in a short time from your connection: your message has not been sent. Try again in a minute.",
      too_fast: FR ? "Votre message n’a pas été envoyé (envoi trop rapide, protection anti-spam). Patientez quelques secondes puis réessayez." : "Your message was not sent (sent too quickly, anti-spam protection). Wait a few seconds and try again.",
      captcha: FR ? "La vérification anti-robot a échoué. Merci de la refaire." : "The anti-bot check failed. Please try again.",
      network: FR ? "Connexion impossible : votre message n’a pas été envoyé." : "Connection failed: your message has not been sent.",
    }[code] || (FR ? "Une erreur est survenue : votre message n’a pas été envoyé." : "An error occurred: your message has not been sent.");
    status("error", `<p><strong>${why}</strong></p><p>${FR
      ? `Vos informations sont conservées dans le formulaire. Vous pouvez réessayer, <a href="${esc(mailto(d))}" data-track="email_click">ouvrir votre messagerie avec ce message</a> (à envoyer vous-même à ${esc(MAIL)}) ou <a href="${esc(waUrl(contactText(d, LANG)))}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_click">l’envoyer sur WhatsApp</a>.`
      : `Your details are kept in the form. You can try again, <a href="${esc(mailto(d))}" data-track="email_click">open your email app with this message</a> (to send yourself to ${esc(MAIL)}) or <a href="${esc(waUrl(contactText(d, LANG)))}" target="_blank" rel="noopener noreferrer" data-track="whatsapp_click">send it on WhatsApp</a>.`}</p>`);
  }

  form.addEventListener("submit", e => {
    e.preventDefault();
    form.dataset.tried = "1";
    const { d, ok } = validate(true);
    if (!ok) {
      status("error", `<p>${FR ? "Merci de corriger les champs signalés." : "Please correct the highlighted fields."}</p>`);
      return;
    }
    if (d.contactMethod === "whatsapp") sendWhatsApp(d);
    else sendEmail(d);
  });
}
