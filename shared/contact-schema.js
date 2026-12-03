// ---------------------------------------------------------------------------
// Quick contact form schema (contact page) — single source of truth used by:
//   • the browser form  (/assets/js/contact-schema.js, copied at build time)
//   • the Cloudflare Pages Function (/functions/api/contact.js)
// ---------------------------------------------------------------------------

const o = (v, fr, en) => ({ v, fr, en });

export const SERVICES = [
  o("compta", "Comptabilité & Fiscalité", "Accounting & Tax"),
  o("paie", "Paie & Social", "Payroll & HR Administration"),
  o("finance", "Finance & Contrôle de gestion", "Finance & Management Control"),
  o("consulting", "Consulting & Stratégie", "Consulting & Strategy"),
  o("autre", "Je ne sais pas encore / autre", "Not sure yet / other"),
];

export const METHODS = [
  o("email", "Par email", "By email"),
  o("whatsapp", "Par WhatsApp", "By WhatsApp"),
];

export const CONTACT_FIELDS = {
  firstName: { type: "text", required: true, max: 80 },
  lastName: { type: "text", required: true, max: 80 },
  services: { type: "checkbox", required: true, options: SERVICES }, // one or more
  description: { type: "textarea", required: true, min: 20, max: 2000 },
  contactMethod: { type: "radio", required: true, options: METHODS },
  email: { type: "email", required: false, max: 160 }, // required only when contactMethod = email
  consentPrivacy: { type: "consent", required: true },
};

const EMAIL_RE = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i;

// Returns an error key or null.
export function validateContactField(name, value, data = {}) {
  const f = CONTACT_FIELDS[name];
  if (!f) return null;
  const required = f.required || (name === "email" && data.contactMethod === "email");
  const empty = value == null || value === "" || value === false || (typeof value === "string" && !value.trim()) || (Array.isArray(value) && !value.length);
  if (empty) return required ? ({ consent: "consentPrivacy", checkbox: "services" }[f.type] || "required") : null;
  if (f.type === "consent") return value === true ? null : "consentPrivacy";
  if (f.type === "checkbox") {
    if (!Array.isArray(value) || !value.length) return "services";
    return value.every(v => f.options.some(op => op.v === v)) && new Set(value).size === value.length ? null : "option";
  }
  if (typeof value !== "string") return "required";
  const v = value.trim();
  if (f.options && !f.options.some(op => op.v === v)) return "option";
  if (f.type === "email" && !EMAIL_RE.test(v)) return "email";
  if (f.min && v.length < f.min) return "minlength";
  if (f.max && v.length > f.max) return "maxlength";
  return null;
}

export function validateContact(data) {
  const errors = {};
  for (const name of Object.keys(CONTACT_FIELDS)) {
    const e = validateContactField(name, data[name], data);
    if (e) errors[name] = e;
  }
  return errors;
}

export const labelOf = (list, v, lang = "fr") => (list.find(x => x.v === v) || {})[lang] || v;
export const servicesLabel = (vals, lang = "fr") => (Array.isArray(vals) ? vals : [vals]).map(v => labelOf(SERVICES, v, lang)).join(", ");

// Plain-text message (used for the email body and the WhatsApp prefill)
export function contactText(d, lang = "fr") {
  const fr = lang === "fr";
  const lines = [
    fr ? "Bonjour CDO Consulting," : "Hello CDO Consulting,",
    "",
    `${fr ? "Prénom" : "First name"} : ${d.firstName}`,
    `${fr ? "Nom" : "Last name"} : ${d.lastName}`,
    `${fr ? "Service(s) souhaité(s)" : "Service(s) needed"} : ${servicesLabel(d.services, lang)}`,
    `${fr ? "Réponse souhaitée" : "Preferred reply"} : ${labelOf(METHODS, d.contactMethod, lang)}`,
  ];
  if (d.email) lines.push(`Email : ${d.email}`);
  lines.push("", `${fr ? "Description" : "Description"} :`, d.description);
  return lines.join("\n");
}
