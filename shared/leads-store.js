// ---------------------------------------------------------------------------
// Leads database (Cloudflare D1, binding "DB" — see wrangler.jsonc). Server-side only.
// Every request sent through the site's forms is saved here, so it can be followed
// up in the admin dashboard (/admin/), even when email notification is not set up.
// The table is created on first use (no manual migration step needed).
// Retention: records not updated for RETENTION_DAYS (default 3 years) are deleted
// automatically by the daily scheduled job (worker/index.js → purgeOld).
// ---------------------------------------------------------------------------

export const STATUSES = [
  { v: "new", fr: "Nouvelle" },
  { v: "in_progress", fr: "En cours" },
  { v: "won", fr: "Client" },
  { v: "closed", fr: "Sans suite" },
];
export const FORMS = [
  { v: "inquiry", fr: "Demande d’accompagnement" },
  { v: "contact", fr: "Message rapide" },
];
export const DEFAULT_RETENTION_DAYS = 1095;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    form TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    name TEXT NOT NULL DEFAULT '',
    company TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    services TEXT NOT NULL DEFAULT '',
    contact_method TEXT NOT NULL DEFAULT '',
    site_lang TEXT NOT NULL DEFAULT 'fr',
    page TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL DEFAULT '{}',
    email_status TEXT NOT NULL DEFAULT 'not_sent',
    note TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS leads_created ON leads (created_at)`,
  `CREATE INDEX IF NOT EXISTS leads_status ON leads (status)`,
];

const ready = new WeakMap();
export function ensureSchema(db) {
  if (!ready.has(db)) {
    const p = db.batch(SCHEMA.map(s => db.prepare(s))).catch(err => { ready.delete(db); throw err; });
    ready.set(db, p);
  }
  return ready.get(db);
}

const now = () => new Date().toISOString();
const cut = (s, n) => String(s ?? "").slice(0, n);

// lead: { form, name, company, email, phone, services, contactMethod, siteLang, page, summary, data, emailStatus }
export async function saveLead(db, lead) {
  await ensureSchema(db);
  const id = crypto.randomUUID();
  const t = now();
  await db.prepare(`INSERT INTO leads (id, created_at, updated_at, form, status, name, company, email, phone, services, contact_method, site_lang, page, summary, data, email_status)
    VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, t, t, lead.form, cut(lead.name, 200), cut(lead.company, 200), cut(lead.email, 200), cut(lead.phone, 60),
      cut(lead.services, 400), cut(lead.contactMethod, 40), lead.siteLang === "en" ? "en" : "fr", cut(lead.page, 200),
      cut(lead.summary, 20000), JSON.stringify(lead.data || {}).slice(0, 60000), cut(lead.emailStatus || "not_sent", 20))
    .run();
  return id;
}

const LIST_COLS = "id, created_at, updated_at, form, status, name, company, email, phone, services, contact_method, site_lang, email_status";

export async function listLeads(db, { status = "", form = "", q = "", limit = 100, offset = 0 } = {}) {
  await ensureSchema(db);
  const where = [], args = [];
  if (STATUSES.some(s => s.v === status)) { where.push("status = ?"); args.push(status); }
  if (FORMS.some(f => f.v === form)) { where.push("form = ?"); args.push(form); }
  const term = String(q || "").trim().slice(0, 100);
  if (term) {
    where.push("(name LIKE ? ESCAPE '\\' OR company LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\')");
    const like = `%${term.replace(/[\\%_]/g, c => "\\" + c)}%`;
    args.push(like, like, like, like, like);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const lim = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const off = Math.max(Number(offset) || 0, 0);
  const rows = await db.prepare(`SELECT ${LIST_COLS} FROM leads ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...args, lim + 1, off).all();
  const items = rows.results || [];
  const counts = await db.prepare("SELECT status, COUNT(*) AS n FROM leads GROUP BY status").all();
  return { items: items.slice(0, lim), more: items.length > lim, counts: Object.fromEntries((counts.results || []).map(r => [r.status, r.n])) };
}

export async function getLead(db, id) {
  await ensureSchema(db);
  return db.prepare("SELECT * FROM leads WHERE id = ?").bind(String(id)).first();
}

export async function updateLead(db, id, { status, note } = {}) {
  await ensureSchema(db);
  const sets = [], args = [];
  if (status !== undefined) {
    if (!STATUSES.some(s => s.v === status)) return { error: "bad_status" };
    sets.push("status = ?"); args.push(status);
  }
  if (note !== undefined) {
    if (typeof note !== "string") return { error: "bad_note" };
    sets.push("note = ?"); args.push(note.slice(0, 5000));
  }
  if (!sets.length) return { error: "nothing_to_update" };
  sets.push("updated_at = ?"); args.push(now());
  const r = await db.prepare(`UPDATE leads SET ${sets.join(", ")} WHERE id = ?`).bind(...args, String(id)).run();
  return { changed: (r.meta && r.meta.changes) || 0 };
}

export async function deleteLead(db, id) {
  await ensureSchema(db);
  const r = await db.prepare("DELETE FROM leads WHERE id = ?").bind(String(id)).run();
  return (r.meta && r.meta.changes) || 0;
}

export async function purgeOld(db, days = DEFAULT_RETENTION_DAYS) {
  await ensureSchema(db);
  const d = Math.max(Number(days) || DEFAULT_RETENTION_DAYS, 30);
  const limit = new Date(Date.now() - d * 86400_000).toISOString();
  const r = await db.prepare("DELETE FROM leads WHERE updated_at < ?").bind(limit).run();
  return (r.meta && r.meta.changes) || 0;
}

export async function allLeads(db) {
  await ensureSchema(db);
  const r = await db.prepare("SELECT * FROM leads ORDER BY created_at DESC").all();
  return r.results || [];
}

// CSV for spreadsheets (UTF-8 with BOM, ";" separator for French Excel).
// Cells starting with = + - @ are prefixed with ' so a spreadsheet never runs them as formulas.
export function toCsv(rows) {
  const cols = ["created_at", "form", "status", "name", "company", "email", "phone", "services", "contact_method", "site_lang", "email_status", "note", "summary"];
  const cell = v => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "﻿" + [cols.join(";"), ...rows.map(r => cols.map(c => cell(r[c])).join(";"))].join("\r\n");
}
