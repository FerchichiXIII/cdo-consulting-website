// ---------------------------------------------------------------------------
// Inquiry form schema — single source of truth used by:
//   • the browser form  (/assets/js/form-schema.js, copied at build time)
//   • the Cloudflare Pages Function (/functions/api/inquiry.js)
// Labels are bilingual: { fr, en }.
// ---------------------------------------------------------------------------

const o = (v, fr, en) => ({ v, fr, en: en ?? fr });
const yesNo = [o("oui", "Oui", "Yes"), o("non", "Non", "No"), o("a-discuter", "À discuter", "To be discussed")];
const recurrence = [o("recurrent", "Récurrent", "Recurring"), o("ponctuel", "Ponctuel", "One-off"), o("a-definir", "À définir", "To be defined")];

export const DEPARTMENTS = [
  o("compta", "Comptabilité & Fiscalité", "Accounting & Tax"),
  o("paie", "Paie & Social", "Payroll & HR Administration"),
  o("finance", "Finance & Contrôle de gestion", "Finance & Management Control"),
  o("consulting", "Consulting & Stratégie", "Consulting & Strategy"),
];

export const STEPS = [
  {
    id: "contact",
    title: { fr: "Vos coordonnées", en: "Your contact details" },
    intro: {
      fr: "Indiquez comment nous pouvons vous joindre. Ces informations servent uniquement à répondre à votre demande.",
      en: "Tell us how to reach you. This information is used only to answer your request.",
    },
    fields: [
      { name: "fullName", type: "text", required: true, max: 120, autocomplete: "name", label: { fr: "Nom et prénom", en: "Full name" } },
      { name: "company", type: "text", required: true, max: 160, autocomplete: "organization", label: { fr: "Société", en: "Company" } },
      { name: "email", type: "email", required: true, max: 160, autocomplete: "email", label: { fr: "Email professionnel", en: "Business email" }, placeholder: { fr: "prenom.nom@entreprise.fr", en: "firstname.lastname@company.com" } },
      { name: "phone", type: "tel", required: true, max: 30, autocomplete: "tel", label: { fr: "Téléphone (avec indicatif pays)", en: "Phone (with country code)" }, placeholder: { fr: "+33 6 12 34 56 78", en: "+33 6 12 34 56 78" }, help: { fr: "Commencez par l’indicatif, par exemple +33 pour la France.", en: "Start with the country code, e.g. +33 for France." } },
      { name: "country", type: "select", required: true, label: { fr: "Pays", en: "Country" }, options: [
        o("FR", "France"), o("BE", "Belgique", "Belgium"), o("CH", "Suisse", "Switzerland"), o("LU", "Luxembourg"), o("MC", "Monaco"),
        o("CA", "Canada"), o("TN", "Tunisie", "Tunisia"), o("other", "Autre pays", "Other country") ] },
      { name: "website", type: "url", required: false, max: 200, autocomplete: "url", label: { fr: "Site internet", en: "Website" }, placeholder: { fr: "https://", en: "https://" } },
    ],
  },
  {
    id: "company",
    title: { fr: "Votre entreprise", en: "Your company" },
    intro: {
      fr: "Quelques éléments sur votre structure nous aident à comprendre votre contexte et à proposer une organisation adaptée.",
      en: "A few details about your organisation help us understand your context and propose a suitable set-up.",
    },
    fields: [
      { name: "legalForm", type: "select", required: true, label: { fr: "Forme juridique", en: "Legal structure" }, options: [
        o("SAS", "SAS"), o("SASU", "SASU"), o("SARL", "SARL"), o("EURL", "EURL"), o("SA", "SA"), o("SCI", "SCI"),
        o("EI", "Entreprise individuelle / micro-entreprise", "Sole trader / micro-enterprise"),
        o("liberal", "Profession libérale", "Liberal profession"), o("association", "Association"),
        o("cabinet", "Cabinet d’expertise comptable", "Accounting firm"), o("other", "Autre", "Other") ] },
      { name: "sector", type: "select", required: true, label: { fr: "Secteur d’activité", en: "Business sector" }, options: [
        o("commerce", "Commerce / distribution", "Retail / distribution"), o("industrie", "Industrie / production", "Manufacturing"),
        o("btp", "BTP / construction", "Construction"), o("services", "Services aux entreprises", "Business services"),
        o("hcr", "Hôtellerie / restauration", "Hospitality / food service"), o("sante", "Santé / médico-social", "Healthcare"),
        o("immobilier", "Immobilier", "Real estate"), o("transport", "Transport / logistique", "Transport / logistics"),
        o("numerique", "Numérique / tech", "Digital / tech"), o("liberal", "Professions libérales", "Liberal professions"),
        o("cabinet", "Expertise comptable", "Accounting firm"), o("other", "Autre", "Other") ] },
      { name: "companySize", type: "radio", required: true, label: { fr: "Taille de l’entreprise", en: "Company size" }, options: [
        o("0", "Sans salarié", "No employees"), o("1-9", "1 à 9 salariés (TPE)", "1–9 employees"), o("10-49", "10 à 49 salariés", "10–49 employees"),
        o("50-249", "50 à 249 salariés", "50–249 employees"), o("250+", "250 salariés et plus", "250+ employees") ] },
      { name: "employeeCount", type: "number", required: false, min: 0, max: 100000, label: { fr: "Effectif approximatif", en: "Approximate headcount" } },
      { name: "currentSoftware", type: "text", required: false, max: 160, label: { fr: "Logiciels comptables ou de paie actuels", en: "Current accounting or payroll software" }, placeholder: { fr: "Ex. Sage, Cegid, Pennylane, Silae…", en: "e.g. Sage, Cegid, Pennylane, Silae…" } },
    ],
  },
  {
    id: "services",
    title: { fr: "Services souhaités", en: "Services required" },
    intro: {
      fr: "Sélectionnez un ou plusieurs départements. Vous pourrez revenir modifier ce choix à tout moment : vos réponses sont conservées.",
      en: "Select one or more departments. You can come back and change this choice at any time: your answers are kept.",
    },
    fields: [
      { name: "departments", type: "departments", required: true, label: { fr: "Départements concernés", en: "Departments concerned" }, options: DEPARTMENTS },
    ],
  },
  {
    id: "details",
    title: { fr: "Précisions par département", en: "Department details" },
    intro: {
      fr: "Quelques questions ciblées pour chaque département choisi. Une estimation suffit : nous affinerons ensemble lors de l’échange.",
      en: "A few targeted questions for each selected department. An estimate is enough: we will refine it together when we talk.",
    },
    groups: {
      compta: [
        { name: "comptaSupport", type: "checkbox", required: true, label: { fr: "Type d’accompagnement comptable", en: "Type of accounting support" }, options: [
          o("tenue", "Tenue et saisie courante", "Day-to-day bookkeeping"), o("lettrage", "Lettrage et rapprochements", "Matching and reconciliations"),
          o("tiers", "Suivi clients / fournisseurs", "Receivables / payables follow-up"), o("revision", "Révision et clôture", "Review and closing"),
          o("fiscal", "Préparation des éléments fiscaux", "Tax preparation support"), o("renfort", "Renfort de production pour cabinet", "Production support for an accounting firm") ] },
        { name: "comptaVolume", type: "select", required: true, label: { fr: "Volume mensuel de pièces (approx.)", en: "Monthly document volume (approx.)" }, options: [
          o("<50", "Moins de 50", "Fewer than 50"), o("50-200", "50 à 200", "50 to 200"), o("200-500", "200 à 500", "200 to 500"),
          o("500-1000", "500 à 1 000", "500 to 1,000"), o(">1000", "Plus de 1 000", "More than 1,000"), o("nsp", "Je ne sais pas", "I don’t know") ] },
        { name: "comptaSoftware", type: "text", required: false, max: 120, label: { fr: "Logiciel comptable", en: "Accounting software" }, placeholder: { fr: "Ex. Sage, Cegid, ACD, Quadra, Pennylane…", en: "e.g. Sage, Cegid, ACD, Quadra, Pennylane…" } },
        { name: "comptaVat", type: "radio", required: true, label: { fr: "Besoin d’aide à la préparation de la TVA ?", en: "Need help preparing VAT returns?" }, options: yesNo },
        { name: "comptaRecurrence", type: "radio", required: true, label: { fr: "Nature du besoin", en: "Nature of the requirement" }, options: recurrence },
      ],
      paie: [
        { name: "paieEmployees", type: "number", required: true, min: 1, max: 100000, label: { fr: "Nombre de salariés concernés", en: "Number of employees concerned" } },
        { name: "paieSoftware", type: "text", required: false, max: 120, label: { fr: "Logiciel de paie", en: "Payroll software" }, placeholder: { fr: "Ex. Silae, Sage Paie, Cegid, PayFit…", en: "e.g. Silae, Sage Paie, Cegid, PayFit…" } },
        { name: "paieMonthly", type: "radio", required: true, label: { fr: "Préparation mensuelle de la paie ?", en: "Monthly payroll preparation?" }, options: yesNo },
        { name: "paieDsn", type: "radio", required: true, label: { fr: "Préparation des éléments de DSN ?", en: "Preparation of DSN data?" }, options: yesNo },
        { name: "paieRecurrence", type: "radio", required: true, label: { fr: "Nature du besoin", en: "Nature of the requirement" }, options: recurrence },
      ],
      finance: [
        { name: "financeNeeds", type: "checkbox", required: true, label: { fr: "Besoins en finance et contrôle de gestion", en: "Finance and management control needs" }, options: [
          o("reporting", "Reporting mensuel", "Monthly reporting"), o("budget", "Préparation budgétaire", "Budget preparation"),
          o("suivi", "Suivi budgétaire et écarts", "Budget monitoring and variances"), o("tresorerie", "Prévisions de trésorerie", "Cash-flow forecasting"),
          o("dashboards", "Tableaux de bord financiers", "Financial dashboards"), o("financement", "Financement et relations bancaires", "Financing and banking relationships") ] },
        { name: "financeTools", type: "text", required: false, max: 120, label: { fr: "Outils actuels", en: "Current tools" }, placeholder: { fr: "Ex. Excel, Power BI, ERP…", en: "e.g. Excel, Power BI, ERP…" } },
      ],
      consulting: [
        { name: "consultType", type: "checkbox", required: true, label: { fr: "Nature du projet", en: "Type of project" }, options: [
          o("diagnostic", "Diagnostic financier", "Financial diagnosis"), o("bp", "Business plan", "Business plan"),
          o("faisabilite", "Étude de faisabilité", "Feasibility study"), o("process", "Amélioration des processus", "Process improvement"),
          o("dd", "Diagnostic financier", "Financial diagnosis"), o("croissance", "Accompagnement d’un projet de croissance", "Growth project support") ] },
        { name: "consultObjective", type: "textarea", required: true, min: 10, max: 1500, label: { fr: "Objectif du projet", en: "Project objective" }, placeholder: { fr: "Ex. préparer une levée de fonds, valider la rentabilité d’une nouvelle activité…", en: "e.g. prepare a fundraising, validate the profitability of a new activity…" } },
        { name: "consultTimeline", type: "select", required: true, label: { fr: "Délai envisagé", en: "Expected timeline" }, options: [
          o("<1m", "Moins d’un mois", "Less than a month"), o("1-3m", "1 à 3 mois", "1 to 3 months"), o("3-6m", "3 à 6 mois", "3 to 6 months"),
          o(">6m", "Plus de 6 mois", "More than 6 months"), o("tbd", "À définir", "To be defined") ] },
        { name: "consultStatus", type: "radio", required: true, label: { fr: "Avancement du projet", en: "Project status" }, options: [
          o("idee", "Idée / réflexion", "Idea / early thinking"), o("preparation", "En préparation", "In preparation"),
          o("encours", "Projet en cours", "Under way"), o("optimisation", "Entreprise existante à optimiser", "Existing business to optimise") ] },
      ],
    },
  },
  {
    id: "engagement",
    title: { fr: "Votre projet d’accompagnement", en: "Your engagement" },
    intro: {
      fr: "Décrivez votre besoin avec vos mots, et dites-nous comment vous préférez être recontacté.",
      en: "Describe your needs in your own words and tell us how you prefer to be contacted.",
    },
    fields: [
      { name: "description", type: "textarea", required: true, min: 20, max: 3000, label: { fr: "Description du besoin", en: "Description of your needs" }, placeholder: { fr: "Contexte, difficultés actuelles, attentes, organisation existante…", en: "Context, current difficulties, expectations, existing organisation…" }, help: { fr: "Merci de ne pas inclure de données sensibles (santé, numéros de sécurité sociale, coordonnées bancaires…).", en: "Please do not include sensitive data (health data, social security numbers, bank details…)." } },
      { name: "startDate", type: "select", required: true, label: { fr: "Démarrage souhaité", en: "Desired start" }, options: [
        o("asap", "Dès que possible", "As soon as possible"), o("1m", "Sous un mois", "Within a month"), o("3m", "Sous trois mois", "Within three months"), o("later", "Plus tard / à définir", "Later / to be defined") ] },
      { name: "engagementType", type: "radio", required: true, label: { fr: "Type d’engagement", en: "Engagement type" }, options: [
        o("recurrent", "Mission récurrente", "Recurring engagement"), o("ponctuel", "Mission ponctuelle", "One-off assignment"),
        o("renfort", "Renfort temporaire", "Temporary support"), o("tbd", "À définir ensemble", "To be defined together") ] },
      { name: "contactMethod", type: "radio", required: true, label: { fr: "Moyen de contact préféré", en: "Preferred contact method" }, options: [
        o("email", "Email"), o("phone", "Téléphone", "Phone"), o("whatsapp", "WhatsApp"), o("visio", "Visioconférence", "Video call") ] },
      { name: "language", type: "radio", required: true, label: { fr: "Langue préférée", en: "Preferred language" }, options: [ o("fr", "Français", "French"), o("en", "Anglais", "English") ] },
    ],
  },
  {
    id: "consent",
    title: { fr: "Confidentialité et consentement", en: "Privacy and consent" },
    intro: {
      fr: "Vos données sont traitées uniquement pour étudier votre demande et vous recontacter. Elles ne sont ni revendues ni utilisées à d’autres fins.",
      en: "Your data is processed only to review your request and contact you. It is never sold or used for other purposes.",
    },
    fields: [
      { name: "consentPrivacy", type: "consent", required: true, label: {
        fr: "J’accepte que CDO Consulting traite les informations saisies afin d’étudier ma demande et de me recontacter, dans les conditions décrites dans la politique de confidentialité, y compris leur traitement depuis la Tunisie.",
        en: "I agree that CDO Consulting may process the information entered in order to review my request and contact me, under the conditions described in the privacy policy, including processing from Tunisia." } },
    ],
  },
  {
    id: "review",
    title: { fr: "Vérification et envoi", en: "Review and send" },
    intro: {
      fr: "Relisez le récapitulatif, puis choisissez comment transmettre votre demande. Dhia Ouni, expert financier (gérant), l’étudie personnellement.",
      en: "Check the summary, then choose how to send your request. Dhia Ouni, financial expert (managing director), reviews it personally.",
    },
    fields: [],
  },
];

// All field definitions keyed by name
export function allFields() {
  const out = {};
  for (const s of STEPS) {
    for (const f of s.fields || []) out[f.name] = { ...f, step: s.id };
    if (s.groups) for (const [dep, fs] of Object.entries(s.groups)) for (const f of fs) out[f.name] = { ...f, step: s.id, dept: dep };
  }
  return out;
}

const EMAIL_RE = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i;
const PHONE_RE = /^\+[0-9][0-9 ()./-]{6,22}$/;

// Validate one field value. Returns an error key or null.
export function validateField(f, value) {
  const empty = value == null || value === "" || (Array.isArray(value) && value.length === 0) || value === false;
  if (empty) return f.required ? "required" : null;
  switch (f.type) {
    case "email": if (!EMAIL_RE.test(String(value).trim())) return "email"; break;
    case "tel": if (!PHONE_RE.test(String(value).trim())) return "phone"; break;
    case "url": if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(String(value).trim()) && !/^[^\s.]+\.[^\s]{2,}$/i.test(String(value).trim())) return "url"; break;
    case "number": {
      const n = Number(value);
      if (!Number.isFinite(n) || !Number.isInteger(n)) return "number";
      if (f.min != null && n < f.min) return "min";
      if (f.max != null && n > f.max) return "max";
      break;
    }
    case "select": case "radio":
      if (!f.options.some(op => op.v === value)) return "option"; break;
    case "checkbox": case "departments":
      if (!Array.isArray(value) || value.some(v => !f.options.some(op => op.v === v))) return "option"; break;
    case "consent": if (value !== true) return "required"; break;
  }
  if (typeof value === "string") {
    const len = value.trim().length;
    if (f.min && f.type === "textarea" && len < f.min) return "minlength";
    if (f.max && len > f.max) return "maxlength";
  }
  return null;
}

// Build the list of fields that apply given the selected departments
export function activeFields(data) {
  const fields = allFields();
  const deps = Array.isArray(data.departments) ? data.departments : [];
  return Object.values(fields).filter(f => !f.dept || deps.includes(f.dept));
}

export function validateAll(data) {
  const errors = {};
  for (const f of activeFields(data)) {
    const e = validateField(f, data[f.name]);
    if (e) errors[f.name] = e;
  }
  return errors;
}

// Human-readable value for a field in a given language
export function displayValue(f, value, lang = "fr") {
  if (value == null || value === "" || (Array.isArray(value) && !value.length)) return "—";
  const lab = v => { const op = (f.options || []).find(x => x.v === v); return op ? op[lang] : String(v); };
  if (f.type === "consent") return value === true ? (lang === "fr" ? "Oui, accordé" : "Yes, given") : "—";
  if (Array.isArray(value)) return value.map(lab).join(", ");
  if (f.options) return lab(value);
  return String(value);
}

// Structured summary: [{ title, rows: [{label, value}] }]
export function buildSummary(data, lang = "fr") {
  const fields = allFields();
  const deps = Array.isArray(data.departments) ? data.departments : [];
  const sections = [];
  for (const s of STEPS) {
    if (s.id === "review") continue;
    if (s.groups) {
      for (const d of DEPARTMENTS) {
        if (!deps.includes(d.v)) continue;
        sections.push({ title: d[lang], rows: s.groups[d.v].map(f => ({ label: f.label[lang], value: displayValue(fields[f.name], data[f.name], lang) })) });
      }
    } else {
      sections.push({ title: s.title[lang], rows: s.fields.map(f => ({ label: f.label[lang].length > 60 ? (lang === "fr" ? "Consentement" : "Consent") : f.label[lang], value: displayValue(fields[f.name], data[f.name], lang) })) });
    }
  }
  return sections;
}

export function summaryText(data, lang = "fr") {
  return buildSummary(data, lang).map(sec => `*${sec.title}*\n` + sec.rows.map(r => `• ${r.label}${lang === "fr" ? " : " : ": "}${r.value}`).join("\n")).join("\n\n");
}
