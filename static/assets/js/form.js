// CDO Consulting — smart multi-step inquiry form (ES module, no dependencies)
import { STEPS, DEPARTMENTS, allFields, validateField, activeFields, buildSummary, summaryText } from "./form-schema.js";

const root = document.getElementById("inquiry");
const LANG = document.documentElement.lang === "en" ? "en" : "fr";
const FR = LANG === "fr";
const CFG = window.CDO_CONFIG || { contact: {}, tracking: {} };
const STORE = "cdo-inquiry-v1";
const FIELDS = allFields();
const WA_MAX_URL = 3800; // conservative limit for a prefilled wa.me link

const TXT = {
  step: (n, t) => (FR ? `Étape ${n} sur ${t}` : `Step ${n} of ${t}`),
  done: p => (FR ? `${p} % complété` : `${p}% complete`),
  next: FR ? "Suivant" : "Next", back: FR ? "Précédent" : "Back",
  saved: FR ? "Réponses enregistrées dans ce navigateur" : "Answers saved in this browser",
  optional: FR ? "(facultatif)" : "(optional)",
  edit: FR ? "Modifier" : "Edit",
  fixErrors: FR ? "Merci de corriger les champs signalés avant de continuer." : "Please correct the highlighted fields before continuing.",
  err: {
    required: FR ? "Ce champ est obligatoire." : "This field is required.",
    email: FR ? "Indiquez une adresse email valide (ex. nom@entreprise.fr)." : "Enter a valid email address (e.g. name@company.com).",
    phone: FR ? "Indiquez le numéro avec l’indicatif pays, ex. +33 6 12 34 56 78." : "Enter the number with the country code, e.g. +33 6 12 34 56 78.",
    url: FR ? "Indiquez une adresse de site valide, ex. https://www.entreprise.fr." : "Enter a valid website address, e.g. https://www.company.com.",
    number: FR ? "Indiquez un nombre entier." : "Enter a whole number.",
    min: FR ? "La valeur est trop petite." : "The value is too small.",
    max: FR ? "La valeur est trop grande." : "The value is too large.",
    option: FR ? "Choisissez une option dans la liste." : "Choose an option from the list.",
    minlength: FR ? "Merci de donner un peu plus de détails." : "Please give a little more detail.",
    maxlength: FR ? "Le texte est trop long." : "The text is too long.",
    departments: FR ? "Sélectionnez au moins un département." : "Select at least one department.",
    checkbox: FR ? "Sélectionnez au moins une option." : "Select at least one option.",
    consentPrivacy: FR ? "Votre accord est nécessaire pour que nous puissions traiter votre demande." : "Your consent is required for us to process your request.",
  },
};

const DEPT_ICON = { compta: "ledger", paie: "payroll", finance: "chart", consulting: "compass" };
const DEPT_DESC = {
  compta: FR ? "Tenue, révision, clôtures, éléments fiscaux" : "Bookkeeping, review, closings, tax data",
  paie: FR ? "Bulletins, DSN, charges sociales" : "Payslips, DSN, social contributions",
  finance: FR ? "Trésorerie, budget, reporting" : "Cash, budget, reporting",
  consulting: FR ? "Business plan, diagnostic financier" : "Business plan, financial diagnosis",
};
// small inline icons (same artwork as the site icon set)
const ICONS = {
  check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>', arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  ledger: '<path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3z"/><path d="M5 18a3 3 0 0 1 3-3h11"/><path d="M9 7h6M9 10.5h4"/>',
  payroll: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4"/><path d="M14.5 10h4M14.5 13h3"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M7.5 15.5l3.5-4 3 2.5 5-6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  shield: '<path d="M12 3l7.5 3v6c0 4.4-3.1 7.9-7.5 9-4.4-1.1-7.5-4.6-7.5-9V6z"/><path d="M8.8 12.2l2.3 2.3 4.2-4.4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16.2 9.5"/>',
  whatsapp: '<path fill="currentColor" stroke="none" d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2.1 22l5.36-1.4a9.8 9.8 0 0 0 4.58 1.16h.01c5.43 0 9.85-4.4 9.85-9.84A9.86 9.86 0 0 0 12.04 2zm4.5 11.89c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.17.25-.64.8-.78.96-.14.17-.29.19-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.31c-.23.25-.86.84-.86 2.04 0 1.2.88 2.37 1 2.53.12.17 1.73 2.64 4.2 3.7.58.25 1.04.4 1.4.52.59.19 1.12.16 1.55.1.47-.07 1.46-.6 1.66-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29z"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ------------------------------------------------------------------ state */
function load() {
  try { return JSON.parse(sessionStorage.getItem(STORE)) || null; } catch { return null; }
}
const saved = load();
const state = saved || { step: 0, data: {}, startedAt: Date.now(), started: false };
if (!Array.isArray(state.data.departments)) state.data.departments = [];
if (!state.data.language) state.data.language = LANG;
// Preselect a department from ?service=…  (adds to, never replaces, an existing selection)
const pre = new URLSearchParams(location.search).get("service");
if (pre && DEPARTMENTS.some(d => d.v === pre) && !state.data.departments.includes(pre)) state.data.departments.push(pre);
let submitting = false;
let turnstileToken = "";
let hp = "";

function persist() {
  try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage unavailable: keep in memory */ }
}
persist();

/* ------------------------------------------------------------------ helpers */
function stepFields(i) {
  const s = STEPS[i];
  if (s.groups) return DEPARTMENTS.filter(d => state.data.departments.includes(d.v)).flatMap(d => s.groups[d.v]);
  return s.fields;
}
function compactHeader() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--header-h-compact");
  return parseInt(v, 10) || (window.CDO?.headerHeight?.() ?? 70);
}
function scrollToEl(el) {
  const top = el.getBoundingClientRect().top + window.scrollY - compactHeader() - 16;
  window.scrollTo({ top: Math.max(0, top), behavior: window.CDO?.reduceMotion ? "auto" : "smooth" });
}
function track(n, d) { window.CDO?.track?.(n, d); }

/* ------------------------------------------------------------------ field rendering */
function fieldHTML(f) {
  const id = `f-${f.name}`;
  const v = state.data[f.name];
  const label = f.label[LANG];
  const reqMark = f.required ? `<span class="req" aria-hidden="true">*</span>` : `<span class="opt">${TXT.optional}</span>`;
  const help = f.help ? `<p class="field__help" id="h-${f.name}">${esc(f.help[LANG])}</p>` : "";
  const err = `<p class="field__error" id="e-${f.name}" aria-live="polite">${ic("alert")}<span></span></p>`;
  const desc = [f.help ? `h-${f.name}` : "", `e-${f.name}`].filter(Boolean).join(" ");
  const ph = f.placeholder ? ` placeholder="${esc(f.placeholder[LANG])}"` : "";
  const req = f.required ? " required aria-required=\"true\"" : "";
  const full = ["textarea", "checkbox", "radio", "departments", "consent"].includes(f.type) ? " field--full" : "";

  if (["text", "email", "tel", "url", "number"].includes(f.type)) {
    const extra = f.type === "number" ? ` inputmode="numeric" min="${f.min ?? ""}" max="${f.max ?? ""}" step="1"` : (f.max ? ` maxlength="${f.max}"` : "");
    const type = f.type === "url" ? "text" : f.type; // free-form website entry, validated by schema
    return `<div class="field${full}" data-field="${f.name}"><label for="${id}">${esc(label)}${reqMark}</label>
      <input id="${id}" name="${f.name}" type="${type}"${f.type === "url" ? ' inputmode="url"' : ""} value="${esc(v ?? "")}"${ph}${req}${extra}${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ""} aria-describedby="${desc}">${help}${err}</div>`;
  }
  if (f.type === "textarea") {
    const len = String(v ?? "").length;
    return `<div class="field${full}" data-field="${f.name}"><label for="${id}">${esc(label)}${reqMark}</label>
      <textarea id="${id}" name="${f.name}" maxlength="${f.max}"${ph}${req} aria-describedby="${desc} c-${f.name}">${esc(v ?? "")}</textarea>
      <p class="field__count" id="c-${f.name}" aria-live="off">${len} / ${f.max}</p>${help}${err}</div>`;
  }
  if (f.type === "select") {
    return `<div class="field${full}" data-field="${f.name}"><label for="${id}">${esc(label)}${reqMark}</label>
      <select id="${id}" name="${f.name}"${req} aria-describedby="${desc}"><option value="">${FR ? "Sélectionner…" : "Select…"}</option>
      ${f.options.map(o => `<option value="${esc(o.v)}"${v === o.v ? " selected" : ""}>${esc(o[LANG])}</option>`).join("")}</select>${help}${err}</div>`;
  }
  if (f.type === "radio" || f.type === "checkbox") {
    const multi = f.type === "checkbox";
    const vals = multi ? (Array.isArray(v) ? v : []) : [v];
    return `<fieldset class="field${full}" data-field="${f.name}" aria-describedby="${desc}"><legend>${esc(label)}${reqMark}</legend>
      <div class="choices">${f.options.map((o, i) => `<label class="choice choice--${f.type}"><input type="${f.type}" name="${f.name}" value="${esc(o.v)}"${vals.includes(o.v) ? " checked" : ""}${i === 0 && f.required && !multi ? " required" : ""}>
      <span class="choice__mark">${ic("check")}</span><span>${esc(o[LANG])}</span></label>`).join("")}</div>${help}${err}</fieldset>`;
  }
  if (f.type === "departments") {
    const vals = Array.isArray(v) ? v : [];
    return `<fieldset class="field field--full" data-field="${f.name}" aria-describedby="${desc}"><legend>${esc(label)}${reqMark}</legend>
      <div class="dept-choices">${f.options.map(o => `<label class="choice dept-choice"><input type="checkbox" name="${f.name}" value="${o.v}"${vals.includes(o.v) ? " checked" : ""}>
        <span class="dept-choice__icon">${ic(DEPT_ICON[o.v])}</span><span><strong>${esc(o[LANG])}</strong><small>${DEPT_DESC[o.v]}</small></span>
        <span class="choice__mark">${ic("check")}</span></label>`).join("")}</div>
      <p class="field__help">${FR ? "Vous pouvez en choisir un, deux, trois ou les quatre." : "You can choose one, two, three or all four."}</p>${err}</fieldset>`;
  }
  if (f.type === "consent") {
    const privacy = CFG.routes ? CFG.routes.privacy[LANG] : "#";
    return `<div class="field field--full" data-field="${f.name}"><div class="consent-box">
      <label class="choice"><input type="checkbox" id="${id}" name="${f.name}"${v === true ? " checked" : ""} required aria-describedby="${desc}">
      <span class="choice__mark">${ic("check")}</span><span>${esc(label)} <span class="req" aria-hidden="true">*</span></span></label>
      <p>${FR ? "Vous pouvez à tout moment accéder à vos données, les rectifier ou demander leur suppression." : "You can access, correct or request deletion of your data at any time."} <a href="${privacy}" target="_blank" rel="noopener">${FR ? "Politique de confidentialité" : "Privacy policy"}</a></p>
      </div>${err}</div>`;
  }
  return "";
}

/* ------------------------------------------------------------------ step rendering */
function progressHTML() {
  const total = STEPS.length, n = state.step + 1;
  const pct = Math.round((state.step / (total - 1)) * 100);
  return `<div class="fprogress">
    <div class="fprogress__top"><span class="fprogress__count">${TXT.step(n, total)}</span><span class="fprogress__pct">${TXT.done(pct)}</span></div>
    <div class="fprogress__bar" role="progressbar" aria-label="${FR ? "Progression du formulaire" : "Form progress"}" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${n}" aria-valuetext="${TXT.step(n, total)}"><span data-p="${Math.max(4, pct)}"></span></div>
    <ol class="fprogress__steps">${STEPS.map((s, i) => `<li class="${i < state.step ? "is-done" : ""} ${i === state.step ? "is-current" : ""}"${i === state.step ? ' aria-current="step"' : ""}>${esc(s.title[LANG])}</li>`).join("")}</ol>
  </div>`;
}

function bodyHTML() {
  const s = STEPS[state.step];
  if (s.groups) {
    // Every department block is rendered; non-selected ones are hidden but their answers stay in state.
    return `<div class="fgrid">${DEPARTMENTS.map(d => `<section class="dept-block" data-dept="${d.v}"${state.data.departments.includes(d.v) ? "" : " hidden"} aria-labelledby="dh-${d.v}">
      <div class="dept-block__head"><span>${ic(DEPT_ICON[d.v])}</span><h3 id="dh-${d.v}">${esc(d[LANG])}</h3></div>
      <div class="dept-block__body">${state.data.departments.includes(d.v) ? s.groups[d.v].map(fieldHTML).join("") : ""}</div></section>`).join("")}</div>`;
  }
  if (s.id === "review") return reviewHTML();
  return `<div class="fgrid">${s.fields.map(fieldHTML).join("")}</div>`;
}

function render(focusTitle) {
  const s = STEPS[state.step];
  const last = state.step === STEPS.length - 1;
  root.innerHTML = `${progressHTML()}
  <form class="fstep" novalidate data-step="${s.id}" aria-labelledby="step-title">
    <h2 class="fstep__title" id="step-title" tabindex="-1">${esc(s.title[LANG])}</h2>
    <p class="fstep__intro">${esc(s.intro[LANG])}</p>
    <div class="notice notice--error ferrors" role="alert" hidden>${ic("alert")}<p>${TXT.fixErrors}</p></div>
    <div class="hp-field" aria-hidden="true"><label for="f-hp">${FR ? "Ne pas remplir" : "Do not fill"}</label><input id="f-hp" name="company_website_confirm" tabindex="-1" autocomplete="off" value="${esc(hp)}"></div>
    ${bodyHTML()}
  </form>
  <div class="fnav">
    ${state.step > 0 ? `<button type="button" class="btn btn--outline" data-back>${ic("arrowLeft")} ${TXT.back}</button>` : ""}
    <span class="fnav__spacer"></span>
    <span class="fnav__saved">${ic("checkCircle")} ${TXT.saved}</span>
    ${last ? "" : `<button type="button" class="btn btn--primary" data-next>${TXT.next} ${ic("arrowRight")}</button>`}
  </div>`;
  // Progress width set through the CSSOM (allowed by the CSP, unlike style="" attributes).
  root.querySelectorAll("[data-p]").forEach(el => el.style.setProperty("--p", el.dataset.p + "%"));
  bindStep();
  if (s.id === "review") setupReview();
  if (focusTitle) {
    scrollToEl(root);
    root.querySelector("#step-title").focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ binding */
function readInput(el) {
  const f = FIELDS[el.name];
  if (!f) return;
  if (f.type === "checkbox" || f.type === "departments") {
    state.data[f.name] = Array.from(root.querySelectorAll(`input[name="${f.name}"]:checked`)).map(i => i.value);
  } else if (f.type === "consent") {
    state.data[f.name] = el.checked;
  } else if (f.type === "number") {
    state.data[f.name] = el.value === "" ? "" : Number(el.value);
  } else {
    state.data[f.name] = el.value;
  }
  if (!state.started) { state.started = true; track("form_start"); }
  persist();
  // clear an existing error as soon as the field becomes valid
  const wrap = root.querySelector(`[data-field="${f.name}"]`);
  if (wrap?.classList.contains("has-error") && !validateField(f, state.data[f.name])) setError(f.name, null);
}

function bindStep() {
  const form = root.querySelector("form");
  form.addEventListener("input", e => {
    if (e.target.name === "company_website_confirm") { hp = e.target.value; return; }
    readInput(e.target);
    if (e.target.tagName === "TEXTAREA") {
      const c = root.querySelector(`#c-${e.target.name}`);
      if (c) c.textContent = `${e.target.value.length} / ${e.target.maxLength}`;
    }
  });
  form.addEventListener("change", e => {
    if (e.target.name === "company_website_confirm") return;
    readInput(e.target);
    if (e.target.name === "departments") persist(); // dept answers are kept even when deselected
  });
  form.addEventListener("focusout", e => {
    const f = FIELDS[e.target.name];
    if (f && ["text", "email", "tel", "url", "number", "textarea"].includes(f.type) && String(state.data[f.name] ?? "") !== "") {
      setError(f.name, validateField(f, state.data[f.name]));
    }
  });
  form.addEventListener("submit", e => { e.preventDefault(); next(); });
  form.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox" && e.target.type !== "radio") { e.preventDefault(); next(); }
  });
  root.querySelector("[data-next]")?.addEventListener("click", next);
  root.querySelector("[data-back]")?.addEventListener("click", back);
}

function setError(name, code) {
  const wrap = root.querySelector(`[data-field="${name}"]`);
  if (!wrap) return;
  const f = FIELDS[name];
  let msg = null;
  if (code) {
    msg = TXT.err[code] || TXT.err.required;
    if (code === "required" && f.type === "departments") msg = TXT.err.departments;
    else if (code === "required" && f.type === "checkbox") msg = TXT.err.checkbox;
    else if (code === "required" && f.type === "consent") msg = TXT.err.consentPrivacy;
  }
  wrap.classList.toggle("has-error", !!code);
  wrap.querySelector(".field__error span").textContent = msg || "";
  wrap.querySelectorAll("input, select, textarea").forEach(i => { if (code) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid"); });
}

function validateStep() {
  let first = null;
  for (const f of stepFields(state.step)) {
    const code = validateField(FIELDS[f.name], state.data[f.name]);
    setError(f.name, code);
    if (code && !first) first = f.name;
  }
  const box = root.querySelector(".ferrors");
  if (box) box.hidden = !first;
  if (first) {
    const wrap = root.querySelector(`[data-field="${first}"]`);
    scrollToEl(wrap);
    const input = wrap.querySelector("input:not([type=hidden]), select, textarea");
    input?.focus({ preventScroll: true });
  }
  return !first;
}

function next() {
  if (!validateStep()) return;
  if (state.step < STEPS.length - 1) { state.step++; persist(); render(true); }
}
function back() {
  if (state.step > 0) { state.step--; persist(); render(true); }
}
function goTo(i) { state.step = i; persist(); render(true); }

/* ------------------------------------------------------------------ review + send */
function activeData() {
  const out = {};
  for (const f of activeFields(state.data)) out[f.name] = state.data[f.name] ?? (f.type === "checkbox" ? [] : "");
  out.departments = state.data.departments.slice();
  return out;
}

function reviewHTML() {
  const data = activeData();
  const secs = buildSummary(data, LANG);
  // map each summary section to the step that edits it
  const deptLabels = DEPARTMENTS.map(d => d[LANG]);
  const stepIdx = title => {
    if (deptLabels.includes(title)) return STEPS.findIndex(s => s.groups);
    return STEPS.findIndex(s => s.title[LANG] === title);
  };
  const c = CFG.contact || {};
  return `<div class="review">${secs.map(sec => `<section class="review__sec"><div class="review__head"><h3>${esc(sec.title)}</h3>
      <button type="button" class="review__edit" data-goto="${stepIdx(sec.title)}" aria-label="${TXT.edit} : ${esc(sec.title)}">${TXT.edit}</button></div>
      <dl>${sec.rows.map(r => `<dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd>`).join("")}</dl></section>`).join("")}</div>
    <div class="send">
      <div class="send__card send__card--primary">
        <h3>${ic("mail")} ${FR ? "Envoyer par email" : "Send by email"}</h3>
        <p>${FR ? `Votre demande complète est transmise à ${esc(c.email)}. Dhia Ouni vous recontacte selon le moyen choisi.` : `Your complete request is sent to ${esc(c.email)}. Dhia Ouni will contact you using your chosen method.`}</p>
        <button type="button" class="btn btn--gold btn--block" data-send>${FR ? "Envoyer ma demande" : "Send my request"} ${ic("arrowRight")}</button>
      </div>
      <div class="send__card">
        <h3>${ic("whatsapp")} WhatsApp</h3>
        <p>${FR ? "Ouvre WhatsApp avec votre récapitulatif prérempli. Rien n’est envoyé tant que vous n’appuyez pas sur « Envoyer » dans WhatsApp." : "Opens WhatsApp with your summary prefilled. Nothing is sent until you press “Send” in WhatsApp."}</p>
        <button type="button" class="btn wa-btn btn--block" data-wa>${ic("whatsapp")} ${FR ? "Préparer le message WhatsApp" : "Prepare the WhatsApp message"}</button>
        <div class="wa-long" data-wa-long hidden></div>
      </div>
    </div>
    ${CFG.turnstileSiteKey ? `<div class="turnstile-wrap" data-turnstile></div>` : ""}
    <div class="status" data-status aria-live="polite"></div>`;
}

function setupReview() {
  root.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => goTo(Number(b.dataset.goto))));
  root.querySelector("[data-send]").addEventListener("click", send);
  root.querySelector("[data-wa]").addEventListener("click", whatsapp);
  if (CFG.turnstileSiteKey) mountTurnstile();
}

function mountTurnstile() {
  const el = root.querySelector("[data-turnstile]");
  const go = () => window.turnstile.render(el, { sitekey: CFG.turnstileSiteKey, language: LANG, callback: t => { turnstileToken = t; }, "expired-callback": () => { turnstileToken = ""; } });
  if (window.turnstile) return go();
  window.__cdoTurnstileReady = go;
  const s = document.createElement("script");
  s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__cdoTurnstileReady";
  s.async = true;
  document.head.appendChild(s);
}

function waText() {
  const data = activeData();
  const head = FR ? "Bonjour CDO Consulting, voici ma demande d’accompagnement :" : "Hello CDO Consulting, here is my support request:";
  return `${head}\n\n${summaryText(data, LANG)}`;
}

function whatsapp() {
  const text = waText();
  const num = (CFG.contact && CFG.contact.whatsapp) || "21628711372";
  const full = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
  const box = root.querySelector("[data-wa-long]");
  track("whatsapp_click", { source: "form" });
  if (full.length <= WA_MAX_URL) {
    box.hidden = true;
    window.open(full, "_blank", "noopener");
    return;
  }
  // Too long for a reliable prefilled link: never truncate silently — offer copy + paste instead.
  const shortMsg = FR ? "Bonjour CDO Consulting, je vous envoie ma demande d’accompagnement (récapitulatif collé ci-dessous)." : "Hello CDO Consulting, I am sending my support request (summary pasted below).";
  box.hidden = false;
  box.innerHTML = `<div class="notice notice--warn">${ic("info")}<p>${FR ? "Votre récapitulatif est trop long pour être prérempli en entier dans WhatsApp. Copiez-le, ouvrez WhatsApp, puis collez-le dans la conversation. Vous pouvez aussi l’envoyer par email : rien ne sera perdu." : "Your summary is too long to be fully prefilled in WhatsApp. Copy it, open WhatsApp, then paste it into the chat. You can also send it by email: nothing will be lost."}</p></div>
    <label class="sr-only" for="wa-full">${FR ? "Récapitulatif complet" : "Full summary"}</label>
    <textarea id="wa-full" readonly>${esc(text)}</textarea>
    <div class="btn-row"><button type="button" class="btn btn--outline btn--sm" data-wa-copy>${ic("copy")} ${FR ? "1. Copier le récapitulatif" : "1. Copy the summary"}</button>
    <a class="btn wa-btn btn--sm" href="https://wa.me/${num}?text=${encodeURIComponent(shortMsg)}" target="_blank" rel="noopener noreferrer">${ic("whatsapp")} ${FR ? "2. Ouvrir WhatsApp" : "2. Open WhatsApp"}</a></div>`;
  box.querySelector("[data-wa-copy]").addEventListener("click", e => {
    const ta = box.querySelector("textarea");
    const ok = () => { e.currentTarget.innerHTML = `${ic("check")} ${FR ? "Copié" : "Copied"}`; };
    const btn = e.currentTarget;
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => { btn.innerHTML = `${ic("check")} ${FR ? "Copié" : "Copied"}`; }, () => { ta.select(); });
    else { ta.select(); document.execCommand && document.execCommand("copy"); ok(); }
  });
  box.querySelector("textarea").focus({ preventScroll: true });
}

function status(kind, html) {
  const el = root.querySelector("[data-status]");
  el.innerHTML = html ? `<div class="notice notice--${kind}" role="${kind === "error" ? "alert" : "status"}">${ic(kind === "error" ? "alert" : "info")}<div>${html}</div></div>` : "";
  if (html) scrollToEl(el);
}

function mailtoFallback() {
  const c = CFG.contact || {};
  const subject = FR ? "Demande d’accompagnement — CDO Consulting" : "Support request — CDO Consulting";
  const body = summaryText(activeData(), LANG).replace(/\*/g, "");
  return `mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

async function send() {
  if (submitting) return;
  // Full re-validation of every active field (in case a previous step was edited)
  const data = activeData();
  for (let i = 0; i < STEPS.length - 1; i++) {
    const bad = stepFields(i).find(f => validateField(FIELDS[f.name], state.data[f.name]));
    if (bad) { goTo(i); setTimeout(validateStep, 50); return; }
  }
  if (CFG.turnstileSiteKey && !turnstileToken) {
    status("error", FR ? "Merci de compléter la vérification anti-robot ci-dessus." : "Please complete the anti-bot check above.");
    return;
  }
  const btn = root.querySelector("[data-send]");
  const label = btn.innerHTML;
  submitting = true;
  btn.disabled = true;
  btn.setAttribute("aria-busy", "true");
  btn.innerHTML = `<span class="spinner" aria-hidden="true"></span> ${FR ? "Envoi en cours…" : "Sending…"}`;
  status("info", FR ? "Transmission de votre demande en cours, merci de patienter…" : "Sending your request, please wait…");

  let res, out = {};
  try {
    res = await fetch(root.dataset.endpoint || "/api/inquiry", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data, hp, elapsedMs: Date.now() - state.startedAt, turnstileToken, page: location.pathname, siteLang: LANG }),
    });
    out = await res.json().catch(() => ({}));
  } catch {
    res = null;
  }

  if (res && res.ok && out.ok === true && out.id) {
    track("form_submit_success", { departments: data.departments.join(",") });
    try { sessionStorage.removeItem(STORE); } catch { /* ignore */ }
    showDone(data, typeof out.ref === "string" ? out.ref : "");
    return;
  }

  submitting = false;
  btn.disabled = false;
  btn.removeAttribute("aria-busy");
  btn.innerHTML = label;
  if (window.turnstile && CFG.turnstileSiteKey) { try { window.turnstile.reset(); turnstileToken = ""; } catch { /* ignore */ } }

  const c = CFG.contact || {};
  const alt = FR
    ? `Vos réponses sont conservées. Vous pouvez réessayer, utiliser WhatsApp ci-dessus, ou <a href="${mailtoFallback()}" data-track="email_click">ouvrir votre messagerie avec le récapitulatif</a> (à envoyer vous-même à ${esc(c.email)}).`
    : `Your answers are kept. You can try again, use WhatsApp above, or <a href="${mailtoFallback()}" data-track="email_click">open your email app with the summary</a> (to send yourself to ${esc(c.email)}).`;
  const code = out.code || (res ? `http_${res.status}` : "network");
  let msg;
  if (code === "invalid" && out.errors) {
    const firstName = Object.keys(out.errors)[0];
    const idx = STEPS.findIndex(s => (s.fields || []).some(f => f.name === firstName) || (s.groups && Object.values(s.groups).flat().some(f => f.name === firstName)));
    if (idx >= 0) { goTo(idx); setTimeout(validateStep, 50); return; }
    msg = FR ? "Certaines informations ne sont pas valides." : "Some information is not valid.";
  } else if (code === "not_configured") {
    msg = FR ? "<strong>L’envoi par email n’est pas encore activé sur ce site : votre demande n’a pas été transmise.</strong>" : "<strong>Email sending is not yet enabled on this site: your request has not been sent.</strong>";
  } else if (code === "rate_limited") {
    msg = FR ? "<strong>Trop d’envois en peu de temps depuis votre connexion : votre demande n’a pas été envoyée.</strong> Réessayez dans une minute." : "<strong>Too many submissions in a short time from your connection: your request has not been sent.</strong> Try again in a minute.";
  } else if (code === "too_fast") {
    msg = FR ? "<strong>Votre demande n’a pas été envoyée</strong> (envoi trop rapide, protection anti-spam). Patientez quelques secondes puis réessayez." : "<strong>Your request was not sent</strong> (sent too quickly, anti-spam protection). Wait a few seconds and try again.";
  } else if (code === "captcha") {
    msg = FR ? "<strong>La vérification anti-robot a échoué.</strong> Merci de la refaire." : "<strong>The anti-bot check failed.</strong> Please try again.";
  } else if (code === "network") {
    msg = FR ? "<strong>Connexion impossible : votre demande n’a pas été envoyée.</strong> Vérifiez votre connexion internet." : "<strong>Connection failed: your request has not been sent.</strong> Check your internet connection.";
  } else {
    msg = FR ? "<strong>Une erreur est survenue : votre demande n’a pas été envoyée.</strong>" : "<strong>An error occurred: your request has not been sent.</strong>";
  }
  status("error", `<p>${msg}</p><p>${alt}</p>`);
}

function showDone(data, ref) {
  const deps = DEPARTMENTS.filter(d => data.departments.includes(d.v)).map(d => d[LANG]).join(", ");
  const home = CFG.routes ? CFG.routes.home[LANG] : "/";
  const svc = CFG.routes ? CFG.routes.services[LANG] : "/services/";
  root.innerHTML = `<div class="done" role="status" tabindex="-1">
    <div class="done__icon">${ic("checkCircle")}</div>
    <h2>${FR ? "Votre demande a bien été envoyée" : "Your request has been sent"}</h2>
    <p>${FR ? `Merci ${esc(data.fullName)}. Votre demande (${esc(deps)}) a été transmise à Dhia Ouni, qui l’étudie personnellement et vous recontacte rapidement, par le moyen que vous avez choisi.` : `Thank you ${esc(data.fullName)}. Your request (${esc(deps)}) has been sent to Dhia Ouni, who will review it personally and contact you shortly using your chosen method.`}</p>
    ${ref ? `<p class="done__ref">${FR ? "Votre référence" : "Your reference"} : <strong>${esc(ref)}</strong>${FR ? " — indiquez-la si vous nous recontactez." : " — please quote it if you contact us again."}</p>` : ""}
    <p>${FR ? "Aucun email de confirmation automatique n’est envoyé : en cas d’urgence, écrivez-nous sur WhatsApp." : "No automatic confirmation email is sent: if urgent, message us on WhatsApp."}</p>
    <div class="btn-row"><a class="btn btn--primary" href="${home}">${FR ? "Retour à l’accueil" : "Back to home"}</a><a class="btn btn--outline" href="${svc}">${FR ? "Découvrir nos services" : "Explore our services"}</a></div>
  </div>`;
  const d = root.querySelector(".done");
  scrollToEl(root);
  d.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ boot */
if (root) {
  // Clamp a stored step to a valid position (e.g. review without departments)
  if (state.step >= STEPS.length || state.step < 0) state.step = 0;
  render(false);
  // If the visitor came back mid-way, keep them where they were but make sure they see the step.
  if (saved && saved.step > 0) requestAnimationFrame(() => scrollToEl(root));
}
