/* CDO Consulting — site behaviour (header, menus, reveal, consent, tracking). No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  doc.classList.add("js");

  var CFG = window.CDO_CONFIG || { tracking: {} };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------ header */
  var header = document.querySelector("[data-header]");
  function headerHeight() { return header ? header.getBoundingClientRect().height : 0; }
  window.CDO = window.CDO || {};
  window.CDO.headerHeight = headerHeight;
  window.CDO.reduceMotion = reduceMotion;

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 24 || document.body.classList.contains("menu-open"));
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------ mega menu */
  var megaBtn = document.querySelector(".nav__toggle");
  var mega = document.getElementById("mega-services");
  var megaItem = megaBtn && megaBtn.closest(".has-mega");
  var hoverTimer;
  function setMega(open) {
    if (!megaBtn || !mega) return;
    megaBtn.setAttribute("aria-expanded", String(open));
    mega.hidden = !open;
  }
  if (megaBtn && mega) {
    megaBtn.addEventListener("click", function () { setMega(megaBtn.getAttribute("aria-expanded") !== "true"); });
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    megaItem.addEventListener("mouseenter", function () { if (fine.matches) { clearTimeout(hoverTimer); setMega(true); } });
    megaItem.addEventListener("mouseleave", function () { if (fine.matches) { hoverTimer = setTimeout(function () { setMega(false); }, 180); } });
    document.addEventListener("click", function (e) { if (!megaItem.contains(e.target)) setMega(false); });
    megaItem.addEventListener("focusout", function (e) { if (!megaItem.contains(e.relatedTarget)) setMega(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && megaBtn.getAttribute("aria-expanded") === "true") { setMega(false); megaBtn.focus(); }
    });
  }

  /* ------------------------------------------------------------ mobile menu */
  var burger = document.querySelector(".burger");
  var mobile = document.getElementById("mobile-menu");
  function focusables(root) {
    return Array.prototype.filter.call(root.querySelectorAll("a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])"), function (el) { return el.offsetParent !== null; });
  }
  function setMenu(open, restoreFocus) {
    if (!burger || !mobile) return;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? (document.documentElement.lang === "fr" ? "Fermer le menu" : "Close menu") : "Menu");
    mobile.hidden = !open;
    document.body.classList.toggle("menu-open", open);
    onScroll();
    if (open) { var f = focusables(mobile); if (f[0]) f[0].focus({ preventScroll: true }); }
    else if (restoreFocus) burger.focus();
  }
  if (burger && mobile) {
    burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
    mobile.addEventListener("click", function (e) {
      if (e.target === mobile) setMenu(false, true);           // backdrop
      if (e.target.closest("a")) setMenu(false);               // close after navigation
    });
    document.addEventListener("keydown", function (e) {
      if (mobile.hidden) return;
      if (e.key === "Escape") setMenu(false, true);
      if (e.key === "Tab") {                                     // focus trap (panel + burger)
        var f = [burger].concat(focusables(mobile));
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.matchMedia("(min-width: 1024px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });
  }

  /* ------------------------------------------------------------ language switch keeps query + hash */
  document.querySelectorAll("[data-lang-switch]").forEach(function (a) {
    a.addEventListener("click", function () {
      var q = location.search;
      if (q && /service=/.test(q)) a.href = a.getAttribute("href").split("?")[0] + q;
    });
  });

  /* ------------------------------------------------------------ reveal on scroll */
  var canAnimate = !reduceMotion && "IntersectionObserver" in window;
  if (canAnimate) {
    // Section headings and large photos get their own reveal styles (no template changes needed).
    document.querySelectorAll(".section-head").forEach(function (el) { if (!el.closest(".reveal")) el.classList.add("reveal", "reveal--head"); });
    document.querySelectorAll(".feature-split__media, .duo__item, .svc-row__visual--photo").forEach(function (el) {
      if (!el.closest(".reveal")) el.classList.add("reveal", "reveal--wipe");
    });
  }
  var reveals = document.querySelectorAll(".reveal");
  // Once revealed, drop the reveal classes so hover effects and their timing are not overridden.
  function settle(el) {
    var delay = parseFloat(getComputedStyle(el).getPropertyValue("--i")) || 0;
    setTimeout(function () { el.classList.remove("reveal", "reveal--head", "reveal--wipe", "is-visible"); }, 1300 + delay * 70);
  }
  if (canAnimate) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); settle(en.target); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ------------------------------------------------------------ motion layer */
  // Scroll progress bar + gentle parallax on the hero photo.
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  var heroPhoto = reduceMotion ? null : document.querySelector(".hero__bg--photo .photo");
  var mTick = false;
  function onMotion() {
    if (mTick) return;
    mTick = true;
    requestAnimationFrame(function () {
      var max = doc.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
      if (heroPhoto && window.scrollY < window.innerHeight * 1.3) heroPhoto.style.translate = "0 " + (window.scrollY * 0.28).toFixed(1) + "px";
      mTick = false;
    });
  }
  window.addEventListener("scroll", onMotion, { passive: true });
  window.addEventListener("resize", onMotion);
  onMotion();

  // Count-up for plain numeric figures.
  var counters = document.querySelectorAll(".statement__facts strong, [data-count]");
  if (canAnimate && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target, txt = el.textContent.trim();
        if (!/^\d{1,4}$/.test(txt)) return;
        var end = parseInt(txt, 10), t0 = null;
        el.style.fontVariantNumeric = "tabular-nums";
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0) / 1100);
          el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(step);
        }
        el.textContent = "0";
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  // 3D tilt + cursor spotlight on cards (mouse / trackpad only).
  if (!reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".svc-card__link, .audience__card, .explore__card > a, .deliverable, .related a, .contact-card").forEach(function (el) {
      el.classList.add("is-tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        el.style.setProperty("--rx", ((0.5 - y) * 5).toFixed(2) + "deg");
        el.style.setProperty("--ry", ((x - 0.5) * 6).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", function () { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); });
    });
  }

  /* ------------------------------------------------------------ copy link */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy-link]");
    if (!b) return;
    var link = b.getAttribute("data-copy-link");
    var done = function () { b.setAttribute("aria-label", b.getAttribute("data-copied")); b.classList.add("is-copied"); };
    if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () { window.prompt("", link); });
    else window.prompt("", link);
  });

  /* ============================================================ CONSENT + PIXELS */
  var CONSENT_KEY = "cdo-consent";
  var CONSENT_VERSION = 1;
  var SIX_MONTHS = 1000 * 60 * 60 * 24 * 182;
  var hasPixels = !!(CFG.tracking && (CFG.tracking.metaPixelId || CFG.tracking.tiktokPixelId));

  function readConsent() {
    try {
      var c = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null");
      if (!c || c.v !== CONSENT_VERSION || Date.now() - c.t > SIX_MONTHS) return null;
      return c;
    } catch (e) { return null; }
  }
  function saveConsent(marketing) {
    var c = { v: CONSENT_VERSION, t: Date.now(), marketing: !!marketing };
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) { /* private mode */ }
    return c;
  }

  var banner = document.querySelector("[data-consent-banner]");
  var modal = document.querySelector("[data-consent-modal]");
  var mkBox = document.querySelector("[data-consent-marketing]");
  var statusEl = document.querySelector("[data-consent-status]");
  var lastFocus = null;

  function showBanner(show) {
    if (!banner) return;
    banner.hidden = !show;
    document.body.classList.toggle("consent-visible", show);
  }
  function openModal() {
    if (!modal) return;
    var c = readConsent();
    mkBox.checked = !!(c && c.marketing);
    if (statusEl) {
      var fr = document.documentElement.lang === "fr";
      statusEl.textContent = hasPixels ? "" : (fr ? "Aucun traceur publicitaire n’est actuellement configuré sur ce site." : "No advertising tracker is currently configured on this site.");
    }
    lastFocus = document.activeElement;
    modal.hidden = false;
    modal.querySelector(".modal__dialog").focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function apply(c) {
    showBanner(false);
    closeModal();
    if (c.marketing) loadPixels();
    else if (window.__cdoPixelsLoaded) location.reload(); // revoking: reload to drop loaded scripts
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-consent-accept]")) apply(saveConsent(true));
    else if (e.target.closest("[data-consent-reject]")) apply(saveConsent(false));
    else if (e.target.closest("[data-consent-save]")) apply(saveConsent(mkBox.checked));
    else if (e.target.closest("[data-consent-open]")) { e.preventDefault(); openModal(); }
    else if (e.target.closest("[data-consent-close]")) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && !modal.hidden) closeModal();
    if (e.key === "Tab" && modal && !modal.hidden) {
      var f = focusables(modal); var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  var current = readConsent();
  if (current) { if (current.marketing) loadPixels(); }
  else if (hasPixels) showBanner(true);   // banner only needed when a non-essential tracker exists

  function loadScript(src) {
    var s = document.createElement("script");
    s.async = true; s.src = src;
    document.head.appendChild(s);
  }
  function loadPixels() {
    if (window.__cdoPixelsLoaded || !hasPixels) return;
    window.__cdoPixelsLoaded = true;
    var t = CFG.tracking;
    if (t.metaPixelId) {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      loadScript("https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", t.metaPixelId);
      window.fbq("track", "PageView");
    }
    if (t.tiktokPixelId) {
      var ttq = window.ttq = window.ttq || [];
      ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
      ttq.setAndDefer = function (o, m) { o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function (id) { var e = ttq._i[id] || []; for (var k = 0; k < ttq.methods.length; k++) ttq.setAndDefer(e, ttq.methods[k]); return e; };
      ttq.load = function (id) {
        var u = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {}; ttq._i[id] = []; ttq._i[id]._u = u; ttq._t = ttq._t || {}; ttq._t[id] = +new Date(); ttq._o = ttq._o || {}; ttq._o[id] = {};
        loadScript(u + "?sdkid=" + encodeURIComponent(id) + "&lib=ttq");
      };
      ttq.load(t.tiktokPixelId);
      ttq.page();
    }
    // flush events queued before consent
    (window.__cdoQueue || []).forEach(function (ev) { sendToPixels(ev[0], ev[1]); });
    window.__cdoQueue = [];
  }

  /* ------------------------------------------------------------ conversion tracking */
  var MAP = {
    contact_view:        { meta: ["track", "ViewContent", { content_name: "contact" }], tt: ["ViewContent", { content_name: "contact" }] },
    form_start:          { meta: ["trackCustom", "FormStart"], tt: ["ClickButton", { content_name: "form_start" }] },
    form_submit_success: { meta: ["track", "Lead"], tt: ["SubmitForm"] },
    whatsapp_click:      { meta: ["track", "Contact", { method: "whatsapp" }], tt: ["Contact", { content_name: "whatsapp" }] },
    email_click:         { meta: ["track", "Contact", { method: "email" }], tt: ["Contact", { content_name: "email" }] },
  };
  function sendToPixels(name, data) {
    var m = MAP[name]; if (!m) return;
    try {
      if (window.fbq && CFG.tracking.metaPixelId) window.fbq(m.meta[0], m.meta[1], Object.assign({}, m.meta[2] || {}, data || {}));
      if (window.ttq && CFG.tracking.tiktokPixelId) window.ttq.track(m.tt[0], Object.assign({}, m.tt[1] || {}, data || {}));
    } catch (e) { /* never break the page for analytics */ }
  }
  // Public API: CDO.track(name, data). Events are only sent if marketing consent was given.
  window.CDO.track = function (name, data) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "cdo_" + name, data: data || {} });   // local only, no third party
    var c = readConsent();
    if (!c || !c.marketing) return;
    if (window.__cdoPixelsLoaded) sendToPixels(name, data);
    else (window.__cdoQueue = window.__cdoQueue || []).push([name, data]);
  };
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-track]");
    if (a) window.CDO.track(a.getAttribute("data-track"));
  });
  if (document.body.getAttribute("data-page") === "contact") window.CDO.track("contact_view");
})();
