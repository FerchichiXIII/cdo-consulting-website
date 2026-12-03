// ---------------------------------------------------------------------------
// Photography — free Unsplash License photos, downloaded once and served from
// /assets/img/photos/ (no third-party request from visitors' browsers).
// Masters: assets-src/photos/<slot>.jpg → `npm run photos` builds <slot>-{640,1080,1600,2000}.webp
// `file: null` → a neutral navy fallback is rendered instead (no broken image).
// The people shown are stock models: never caption them as CDO staff or clients.
// ---------------------------------------------------------------------------
import { L } from "./services.mjs";

export const PHOTOS = {
  hero:       { file: "hero", w: 2400, h: 1600, pos: "72% 50%", alt: L("Immeuble de bureaux contemporain", "Contemporary office building") },
  compta:     { file: "compta", w: 2400, h: 1601, pos: "50% 50%", alt: L("Documents comptables et calculatrice sur un bureau", "Accounting documents and a calculator on a desk") },
  paie:       { file: "paie", w: 2400, h: 1600, pos: "50% 50%", alt: L("Relecture et signature de documents administratifs", "Reviewing and signing administrative documents") },
  finance:    { file: "finance", w: 2400, h: 1601, pos: "50% 50%", alt: L("Analyse de graphiques financiers sur tablette", "Analysing financial charts on a tablet") },
  consulting: { file: "consulting", w: 2400, h: 1600, pos: "55% 40%", alt: L("Atelier de stratégie devant un mur de notes", "Strategy workshop in front of a wall of notes") },
  firm:       { file: "firm", w: 2400, h: 1600, pos: "38% 78%", alt: L("Équipe en séance de travail autour d’une table", "Team working session around a table") },
  quality:    { file: "quality", w: 2400, h: 985, pos: "50% 50%", alt: L("Loupe posée sur une surface sombre", "Magnifying glass on a dark surface") },
  contact:    { file: "contact", w: 2400, h: 1600, pos: "50% 55%", alt: L("Poignée de main lors d’un rendez-vous professionnel", "Handshake at a business meeting") },
  paris:      { file: "paris", w: 2400, h: 1600, pos: "50% 50%", alt: L("Avenues de Paris et quartier de La Défense", "Paris avenues and the La Défense business district") },
  tunis:      { file: "tunis", w: 2400, h: 1600, pos: "50% 50%", alt: L("Sidi Bou Saïd, près de Tunis, au coucher du soleil", "Sidi Bou Said, near Tunis, at sunset") },
  remote:     { file: "remote", w: 2400, h: 1600, pos: "50% 50%", alt: L("Réunion en visioconférence depuis un ordinateur portable", "Video meeting on a laptop") },
  texture:    { file: "texture", w: 2400, h: 1600, pos: "50% 50%", alt: L("Détail architectural", "Architectural detail") },
};

// Unsplash credits (shown in the legal notice). Filled in when photos are added.
export const PHOTO_CREDITS = [
  { author: "Anastasia Yaroshenko", subject: L("Immeuble de bureaux (accueil)", "Office building (home)") },
  { author: "Jakub Żerdzicki", subject: L("Comptabilité & Fiscalité ; Finance & Contrôle de gestion", "Accounting & Tax; Finance & Management Control") },
  { author: "Gabrielle Henderson", subject: L("Paie & Social", "Payroll & HR") },
  { author: "Startaê Team", subject: L("Consulting & Stratégie", "Consulting & Strategy") },
  { author: "Dylan Gillis", subject: L("Le cabinet", "The firm") },
  { author: "Sasun Bughdaryan", subject: L("Qualité & confidentialité", "Quality & confidentiality") },
  { author: "Radission US", subject: L("Contact", "Contact") },
  { author: "Stefan K", subject: L("Paris", "Paris") },
  { author: "Ayoub Chebbi", subject: L("Sidi Bou Saïd, Tunisie", "Sidi Bou Said, Tunisia") },
  { author: "Compagnons", subject: L("Demande d’accompagnement", "Engagement request") },
  { author: "Parrish Freeman", subject: L("Nos services", "Our services") },
];
