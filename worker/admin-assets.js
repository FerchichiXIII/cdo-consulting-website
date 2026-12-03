// ---------------------------------------------------------------------------
// Admin dashboard front-end (served only after authentication, see worker/admin.js).
// French-only internal tool. No external resources, no inline script (strict CSP).
// All data is inserted with textContent / escaped, never as raw HTML.
// ---------------------------------------------------------------------------

export const PAGE_HTML = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Demandes — CDO Consulting</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="stylesheet" href="/admin/app.css">
<script type="module" src="/admin/app.js"></script>
</head>
<body>
<header class="bar">
  <div class="bar__brand"><img src="/assets/img/icon-512.png" alt="" width="32" height="32"><span><strong>CDO Consulting</strong> · Demandes reçues</span></div>
  <div class="bar__user"><span id="me"></span><a class="btn btn--ghost" id="export" href="/api/admin/export.csv">Exporter (CSV)</a><a class="btn btn--ghost" href="/cdn-cgi/access/logout">Se déconnecter</a></div>
</header>
<main class="wrap">
  <div id="alert" class="alert" role="alert" hidden></div>
  <nav class="chips" id="chips" aria-label="Filtrer par statut"></nav>
  <div class="tools">
    <input type="search" id="q" placeholder="Rechercher une référence, un nom, une société, un email…" aria-label="Rechercher">
    <select id="form" aria-label="Type de formulaire"><option value="">Tous les formulaires</option></select>
    <button class="btn btn--ghost" id="refresh" type="button">Actualiser</button>
  </div>
  <div class="panes">
    <section class="list" aria-label="Liste des demandes">
      <ul id="items"></ul>
      <p id="empty" class="muted" hidden>Aucune demande pour ces critères.</p>
      <button class="btn btn--ghost more" id="more" type="button" hidden>Afficher plus</button>
    </section>
    <section class="detail" id="detail" aria-live="polite">
      <p class="muted placeholder">Sélectionnez une demande pour voir le détail.</p>
    </section>
  </div>
</main>
</body>
</html>`;

export const APP_CSS = `
:root{--navy:#10243A;--navy2:#1B3550;--gold:#C7A66A;--ink:#10243A;--mute:#657487;--line:#E3E6EA;--bg:#F5F6F7;--ok:#1E7B4F;--warn:#A15C00;--bad:#B3261E}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink);background:var(--bg)}
a{color:var(--navy2)}
.bar{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:12px 24px;background:var(--navy);color:#fff}
.bar__brand{display:flex;align-items:center;gap:10px}
.bar__brand img{border-radius:6px;background:#fff}
.bar__user{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;opacity:.95}
.bar .btn--ghost{color:#fff;border-color:rgba(255,255,255,.35)}
.wrap{max-width:1280px;margin:0 auto;padding:20px 24px 48px}
.btn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:8px;border:1px solid var(--navy);background:var(--navy);color:#fff;font:inherit;font-size:14px;cursor:pointer;text-decoration:none}
.btn:hover{background:var(--navy2)}
.btn--ghost{background:transparent;color:var(--navy);border-color:var(--line)}
.btn--ghost:hover{background:rgba(16,36,58,.06)}
.btn--danger{background:transparent;color:var(--bad);border-color:#E7B4B0}
.btn--danger:hover{background:#FCEDEC}
.btn[disabled]{opacity:.55;cursor:default}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-size:14px;cursor:pointer;color:var(--ink)}
.chip b{margin-left:6px;color:var(--mute);font-weight:600}
.chip[aria-pressed=true]{background:var(--navy);border-color:var(--navy);color:#fff}
.chip[aria-pressed=true] b{color:var(--gold)}
.tools{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.tools input,.tools select,.detail select,.detail textarea{font:inherit;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--ink)}
.tools input{flex:1 1 320px}
.panes{display:grid;grid-template-columns:minmax(300px,420px) 1fr;gap:20px;align-items:start}
@media (max-width:900px){.panes{grid-template-columns:1fr}}
.list ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.item{display:block;width:100%;text-align:left;background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 14px;cursor:pointer;font:inherit;color:inherit}
.item:hover{border-color:#C9D0D8}
.item[aria-current=true]{border-color:var(--navy);box-shadow:inset 3px 0 0 var(--gold)}
.item__top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.item__name{font-weight:600}
.item__date{font-size:12px;color:var(--mute);white-space:nowrap}
.item__ref{font:600 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:#8A6D3B;letter-spacing:.03em;margin-top:2px}
.detail .ref{margin:0 0 6px;font:600 12px ui-monospace,SFMono-Regular,Menlo,monospace;color:#8A6D3B;letter-spacing:.04em}
.item__sub{font-size:13px;color:var(--mute);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.tag{font-size:12px;padding:2px 8px;border-radius:999px;background:#EEF1F4;color:var(--navy2)}
.tag--new{background:#FFF4DE;color:#7A5200}
.tag--in_progress{background:#E3EEFA;color:#1D4E89}
.tag--won{background:#E2F3EA;color:var(--ok)}
.tag--closed{background:#EEF0F2;color:var(--mute)}
.tag--failed{background:#FCEDEC;color:var(--bad)}
.more{margin-top:12px;width:100%;justify-content:center}
.detail{background:#fff;border:1px solid var(--line);border-radius:12px;padding:22px 24px;min-height:200px;position:sticky;top:16px}
@media (max-width:900px){.detail{position:static}}
.detail h2{margin:0 0 4px;font:600 22px/1.25 Georgia,serif}
.detail .meta{color:var(--mute);font-size:13px;margin-bottom:16px}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 18px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px 20px;margin-bottom:18px}
@media (max-width:600px){.grid2{grid-template-columns:1fr}}
.kv dt{font-size:12px;color:var(--mute);text-transform:uppercase;letter-spacing:.04em}
.kv dd{margin:2px 0 0;word-break:break-word}
.follow{border-top:1px solid var(--line);padding-top:16px;margin-top:4px;display:grid;gap:10px}
.follow label{font-size:13px;font-weight:600}
.follow textarea{min-height:90px;resize:vertical;width:100%}
.follow .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.saved{font-size:13px;color:var(--ok)}
pre.summary{white-space:pre-wrap;word-break:break-word;background:var(--bg);border-radius:8px;padding:14px 16px;font:13px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;margin:18px 0 0;max-height:60vh;overflow:auto}
.muted{color:var(--mute)}
.alert{background:#FCEDEC;color:var(--bad);border:1px solid #E7B4B0;border-radius:8px;padding:10px 14px;margin-bottom:14px}
.alert--info{background:#E3EEFA;color:#1D4E89;border-color:#BCD3EE}
body.msg{display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px}
body.msg main{max-width:520px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:32px}
body.msg h1{font:600 22px Georgia,serif;margin-top:0}
`;

// The dashboard script. Written as a real function (so it is syntax-checked) and served as text.
function adminApp() {
  const $ = s => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    for (const k of kids) if (k != null) n.append(k);
    return n;
  };
  const state = { status: "", form: "", q: "", items: [], offset: 0, more: false, current: null, statuses: [], forms: [] };
  const labelOf = (list, v) => (list.find(x => x.v === v) || {}).fr || v;
  const fmt = iso => new Date(iso).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const EMAIL_STATUS = { sent: "Email de notification envoyé", failed: "Email de notification en échec", not_sent: "Pas d’email de notification (envoi non configuré)" };

  function alertMsg(text, kind) {
    const a = $("#alert");
    a.hidden = !text;
    a.className = "alert" + (kind === "info" ? " alert--info" : "");
    a.textContent = text || "";
  }

  async function api(path, opts = {}) {
    const res = await fetch(path, { credentials: "same-origin", ...opts, headers: { accept: "application/json", ...(opts.body ? { "content-type": "application/json" } : {}), ...(opts.headers || {}) } });
    const out = await res.json().catch(() => ({}));
    if (res.status === 401) { alertMsg("Votre session a expiré. Rechargez la page pour vous reconnecter."); throw new Error("unauthorized"); }
    if (!res.ok || !out.ok) {
      const msg = { db_missing: "La base de données n’est pas encore reliée au site (liaison D1 « DB » manquante).", not_found: "Cette demande n’existe plus." }[out.code] || "Une erreur est survenue (" + (out.code || res.status) + ").";
      throw Object.assign(new Error(msg), { code: out.code });
    }
    return out;
  }

  function renderChips(counts) {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const chips = $("#chips");
    chips.replaceChildren();
    const add = (v, label, n) => {
      const b = el("button", { type: "button", className: "chip" }, label, el("b", { textContent: String(n) }));
      b.setAttribute("aria-pressed", String(state.status === v));
      b.addEventListener("click", () => { state.status = v; load(); });
      chips.append(b);
    };
    add("", "Toutes", total);
    for (const s of state.statuses) add(s.v, s.fr, counts[s.v] || 0);
  }

  function renderList() {
    const ul = $("#items");
    ul.replaceChildren();
    for (const it of state.items) {
      const btn = el("button", { type: "button", className: "item" },
        el("div", { className: "item__top" }, el("span", { className: "item__name", textContent: it.name || "(sans nom)" }), el("span", { className: "item__date", textContent: fmt(it.created_at) })),
        it.ref ? el("div", { className: "item__ref", textContent: it.ref }) : null,
        el("div", { className: "item__sub", textContent: [it.company, it.email, it.services].filter(Boolean).join(" · ") }),
        el("div", { className: "tags" },
          el("span", { className: "tag tag--" + it.status, textContent: labelOf(state.statuses, it.status) }),
          el("span", { className: "tag", textContent: labelOf(state.forms, it.form) }),
          it.email_status === "failed" ? el("span", { className: "tag tag--failed", textContent: "Email en échec" }) : null));
      btn.setAttribute("aria-current", String(state.current === it.id));
      btn.setAttribute("aria-label", (it.name || "(sans nom)") + ", " + labelOf(state.statuses, it.status) + ", reçue le " + fmt(it.created_at));
      btn.addEventListener("click", () => { location.hash = it.id; });
      ul.append(el("li", {}, btn));
    }
    $("#empty").hidden = state.items.length > 0;
    $("#more").hidden = !state.more;
  }

  async function load(append = false) {
    if (!append) state.offset = 0;
    const qs = new URLSearchParams({ status: state.status, form: state.form, q: state.q, offset: String(state.offset), limit: "50" });
    try {
      const out = await api("/api/admin/leads?" + qs);
      state.items = append ? state.items.concat(out.items) : out.items;
      state.more = out.more;
      renderChips(out.counts);
      renderList();
      alertMsg(out.emailFailedNew ? out.emailFailedNew + (out.emailFailedNew > 1 ? " nouvelles demandes n’ont" : " nouvelle demande n’a") + " pas pu vous être envoyée(s) par email : elles sont marquées « Email en échec » ci-dessous." : "", "info");
    } catch (e) { if (e.message !== "unauthorized") alertMsg(e.message); }
  }

  function kv(label, value, href) {
    if (!value) return null;
    return el("div", { className: "kv" }, el("dt", { textContent: label }), el("dd", {}, href ? el("a", { href, textContent: value }) : value));
  }

  async function openLead(id) {
    state.current = id || null;
    renderList();
    const box = $("#detail");
    if (!id) { box.replaceChildren(el("p", { className: "muted placeholder", textContent: "Sélectionnez une demande pour voir le détail." })); return; }
    let lead;
    try { lead = (await api("/api/admin/leads/" + encodeURIComponent(id))).lead; }
    catch (e) { box.replaceChildren(el("p", { className: "muted", textContent: e.message })); return; }

    const phoneDigits = (lead.phone || "").replace(/[^\d+]/g, "");
    const wa = phoneDigits.replace(/^\+/, "").replace(/^00/, "");
    const actions = el("div", { className: "actions" },
      lead.email ? el("a", { className: "btn", href: "mailto:" + lead.email + "?subject=" + encodeURIComponent("Votre demande" + (lead.ref ? " " + lead.ref : "") + " — CDO Consulting"), textContent: "Répondre par email" }) : null,
      wa.length >= 8 ? el("a", { className: "btn btn--ghost", href: "https://wa.me/" + wa, target: "_blank", rel: "noopener noreferrer", textContent: "WhatsApp" }) : null,
      phoneDigits.length >= 8 ? el("a", { className: "btn btn--ghost", href: "tel:" + phoneDigits, textContent: "Appeler" }) : null);

    const sel = el("select", { id: "st" });
    for (const s of state.statuses) sel.append(el("option", { value: s.v, textContent: s.fr, selected: s.v === lead.status }));
    const note = el("textarea", { id: "nt", value: lead.note || "", maxLength: 5000, placeholder: "Note interne (visible uniquement dans ce tableau de bord)" });
    const saved = el("span", { className: "saved", role: "status" });
    const save = el("button", { type: "button", className: "btn", textContent: "Enregistrer" });
    const del = el("button", { type: "button", className: "btn btn--danger", textContent: "Supprimer définitivement" });

    save.addEventListener("click", async () => {
      save.disabled = true; saved.textContent = "";
      try {
        await api("/api/admin/leads/" + lead.id, { method: "PATCH", body: JSON.stringify({ status: sel.value, note: note.value }) });
        saved.textContent = "Enregistré.";
        load();
      } catch (e) { alertMsg(e.message); }
      save.disabled = false;
    });
    del.addEventListener("click", async () => {
      if (!confirm("Supprimer définitivement la demande de « " + (lead.name || "") + " » ? Cette action est irréversible.")) return;
      try {
        await api("/api/admin/leads/" + lead.id, { method: "DELETE" });
        history.replaceState(null, "", location.pathname);
        openLead(null);
        load();
        alertMsg("Demande supprimée.", "info");
      } catch (e) { alertMsg(e.message); }
    });

    box.replaceChildren(
      lead.ref ? el("p", { className: "ref", textContent: lead.ref }) : null,
      el("h2", { textContent: lead.name || "(sans nom)" }),
      el("div", { className: "meta", textContent: labelOf(state.forms, lead.form) + " · reçue le " + fmt(lead.created_at) + " · site en " + (lead.site_lang === "en" ? "anglais" : "français") + (lead.page ? " · " + lead.page : "") }),
      actions,
      el("dl", { className: "grid2" },
        kv("Société", lead.company), kv("Email", lead.email, lead.email ? "mailto:" + lead.email : ""), kv("Téléphone", lead.phone),
        kv("Services", lead.services), kv("Réponse souhaitée", { email: "Par email", whatsapp: "Par WhatsApp", phone: "Par téléphone" }[lead.contact_method] || lead.contact_method),
        kv("Notification", EMAIL_STATUS[lead.email_status] || lead.email_status)),
      el("div", { className: "follow" },
        el("label", { htmlFor: "st", textContent: "Statut du suivi" }), sel,
        el("label", { htmlFor: "nt", textContent: "Note interne" }), note,
        el("div", { className: "row" }, save, saved), el("div", { className: "row" }, del)),
      el("pre", { className: "summary", textContent: lead.summary || "" }));
  }

  let t;
  $("#q").addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; load(); }, 250); });
  $("#form").addEventListener("change", e => { state.form = e.target.value; load(); });
  $("#refresh").addEventListener("click", () => load());
  $("#more").addEventListener("click", () => { state.offset += 50; load(true); });
  addEventListener("hashchange", () => openLead(location.hash.slice(1)));

  (async () => {
    try {
      const me = await api("/api/admin/me");
      $("#me").textContent = me.email;
      state.statuses = me.statuses; state.forms = me.forms;
      for (const f of me.forms) $("#form").append(el("option", { value: f.v, textContent: f.fr }));
      if (!me.db) { alertMsg("La base de données n’est pas encore reliée au site (liaison D1 « DB » manquante) : aucune demande ne peut être enregistrée ni affichée."); return; }
      await load();
      if (location.hash.length > 1) openLead(location.hash.slice(1));
    } catch (e) { if (e.message !== "unauthorized") alertMsg(e.message); }
  })();
}

export const APP_JS = `(${adminApp.toString()})();\n`;
