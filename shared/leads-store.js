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
  `CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, n INTEGER NOT NULL)`,
];
// Columns added after the first release: added once, when missing (checked with PRAGMA table_info).
const UPGRADES = [{ column: "ref", sql: `ALTER TABLE leads ADD COLUMN ref TEXT NOT NULL DEFAULT ''` }];

const ready = new WeakMap();
export function ensureSchema(db) {
  if (!ready.has(db)) {
    const p = db.batch(SCHEMA.map(s => db.prepare(s)))
      .then(async () => {
        const cols = ((await db.prepare("PRAGMA table_info(leads)").all()).results || []).map(c => c.name);
        for (const u of UPGRADES) {
          if (cols.includes(u.column)) continue;
          try { await db.prepare(u.sql).run(); }
          catch (err) { if (!/duplicate column/i.test(String(err && err.message))) throw err; } // added concurrently
        }
      })
      .catch(err => { ready.delete(db); throw err; });
    ready.set(db, p);
  }
  return ready.get(db);
}

const now = () => new Date().toISOString();
const cut = (s, n) => String(s ?? "").slice(0, n);

// Human-friendly reference, numbered per year: CDO-2026-0001, CDO-2026-0002…
async function nextRef(db, year) {
  const row = await db.prepare("INSERT INTO counters (name, n) VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET n = n + 1 RETURNING n").bind(`lead-${year}`).first();
  return `CDO-${year}-${String(row.n).padStart(4, "0")}`;
}

// lead: { form, name, company, email, phone, services, contactMethod, siteLang, page, summary, data, emailStatus }
// Returns { id, ref }.
export async function saveLead(db, lead) {
  await ensureSchema(db);
  const id = crypto.randomUUID();
  const t = now();
  const ref = await nextRef(db, t.slice(0, 4));
  await db.prepare(`INSERT INTO leads (id, ref, created_at, updated_at, form, status, name, company, email, phone, services, contact_method, site_lang, page, summary, data, email_status)
    VALUES (?, ?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, ref, t, t, lead.form, cut(lead.name, 200), cut(lead.company, 200), cut(lead.email, 200), cut(lead.phone, 60),
      cut(lead.services, 400), cut(lead.contactMethod, 40), lead.siteLang === "en" ? "en" : "fr", cut(lead.page, 200),
      cut(lead.summary, 20000), JSON.stringify(lead.data || {}).slice(0, 60000), cut(lead.emailStatus || "not_sent", 20))
    .run();
  return { id, ref };
}

export async function setEmailStatus(db, id, status) {
  await db.prepare("UPDATE leads SET email_status = ? WHERE id = ?").bind(cut(status, 20), String(id)).run();
}

const LIST_COLS = "id, ref, created_at, updated_at, form, status, name, company, email, phone, services, contact_method, site_lang, email_status";

export async function listLeads(db, { status = "", form = "", q = "", limit = 100, offset = 0 } = {}) {
  await ensureSchema(db);
  const where = [], args = [];
  if (STATUSES.some(s => s.v === status)) { where.push("status = ?"); args.push(status); }
  if (FORMS.some(f => f.v === form)) { where.push("form = ?"); args.push(form); }
  const term = String(q || "").trim().slice(0, 100);
  if (term) {
    where.push("(ref LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR company LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\')");
    const like = `%${term.replace(/[\\%_]/g, c => "\\" + c)}%`;
    args.push(like, like, like, like, like, like);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const lim = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const off = Math.max(Number(offset) || 0, 0);
  const rows = await db.prepare(`SELECT ${LIST_COLS} FROM leads ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...args, lim + 1, off).all();
  const items = rows.results || [];
  const counts = await db.prepare("SELECT status, COUNT(*) AS n FROM leads GROUP BY status").all();
  const failed = await db.prepare("SELECT COUNT(*) AS n FROM leads WHERE email_status = 'failed' AND status = 'new'").first();
  return { items: items.slice(0, lim), more: items.length > lim, counts: Object.fromEntries((counts.results || []).map(r => [r.status, r.n])), emailFailedNew: (failed && failed.n) || 0 };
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
  const cols = ["ref", "created_at", "form", "status", "name", "company", "email", "phone", "services", "contact_method", "site_lang", "email_status", "note", "summary"];
  const cell = v => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "﻿" + [cols.join(";"), ...rows.map(r => cols.map(c => cell(r[c])).join(";"))].join("\r\n");
}
