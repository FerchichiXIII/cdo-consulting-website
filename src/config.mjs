// ---------------------------------------------------------------------------
// CDO Consulting — central site configuration
// Everything in this file is PUBLIC (it is shipped to the browser).
// Never put API keys or secrets here: those go in Cloudflare Pages
// environment variables (see README.md → "Environment variables").
// ---------------------------------------------------------------------------

export const config = {
  siteUrl: "https://consulting-cdo.com",
  brand: "CDO Consulting",
  legalName: "CDO Consulting",

  contact: {
    email: "dhiaouni@consulting-cdo.com",
    phoneDisplay: "+216 55 571 748",
    phoneE164: "+21655571748",
    whatsapp: "21655571748", // digits only, used for https://wa.me/<number>
    manager: "Dhia Ouni",
    address: {
      locality: "La Nouvelle Soukra",
      region: "Tunis",
      country: "Tunisie",
      countryEn: "Tunisia",
      countryCode: "TN",
    },
  },

  // Official social accounts. Leave empty ("") until the accounts exist:
  // empty entries are shown as "bientôt disponible" and are NOT clickable.
  social: {
    facebook: "",
    instagram: "",
    tiktok: "",
  },

  // Advertising pixels — PUBLIC IDs only (no access tokens).
  // They are loaded ONLY after the visitor accepts "marketing" cookies.
  tracking: {
    metaPixelId: "",
    tiktokPixelId: "",
  },

  // Optional Cloudflare Web Analytics (cookieless audience measurement: no cookie, no
  // local storage, no visitor identifier). Public token from Cloudflare → Analytics &
  // Logs → Web Analytics → Add a site → "Manage site" (JS snippet token). When set, the
  // build adds the beacon script, allows it in the CSP and declares it in the cookie
  // and privacy policies. Leave "" to keep the site free of any measurement tool.
  cfAnalyticsToken: "",

  // Optional Cloudflare Turnstile anti-spam widget (public site key).
  // If set, TURNSTILE_SECRET must also be set in Cloudflare environment variables.
  turnstileSiteKey: "0x4AAAAAAGf8yVB0xsS7NCJ7",

  // Form endpoint (Cloudflare Pages Function in /functions/api/inquiry.js)
  formEndpoint: "/api/inquiry",
};
