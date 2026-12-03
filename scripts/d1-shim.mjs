// Minimal Cloudflare D1 stand-in on Node's built-in SQLite, for tests and the local preview.
// Supports the subset used by shared/leads-store.js: prepare/bind/run/all/first and batch.
import { DatabaseSync } from "node:sqlite";

export function createD1(path = ":memory:") {
  const db = new DatabaseSync(path);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
    async all() { return { success: true, results: db.prepare(sql).all(...args).map(r => ({ ...r })) }; },
    async first() { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
  });
  return {
    prepare: sql => stmt(sql),
    async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; },
    close: () => db.close(),
  };
}
