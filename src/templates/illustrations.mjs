// Original SVG illustrations in the CDO palette. Abstract financial visuals —
// no people, no real client data. Every number shown is illustrative.
const NAVY = "#10243A", BLUE = "#18344E", GOLD = "#C7A66A", GREY = "#657487", LIGHT = "#F5F6F7";

const wrap = (id, vb, body, label) =>
  `<svg class="illus" viewBox="${vb}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><defs>
  <linearGradient id="${id}-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F3D5B"/><stop offset="1" stop-color="#16304A"/></linearGradient>
  <linearGradient id="${id}-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E2C893"/><stop offset="1" stop-color="${GOLD}"/></linearGradient>
  <linearGradient id="${id}-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD}" stop-opacity=".35"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></linearGradient>
  <filter id="${id}-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#050F1A" flood-opacity=".45"/></filter>
  </defs>${body}</svg>`;

const card = (id, x, y, w, h, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="url(#${id}-card)" stroke="rgba(199,166,106,.25)" filter="url(#${id}-sh)" ${extra}/>`;
const line = (x, y, w, o = 0.35, c = "#fff") => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="${c}" opacity="${o}"/>`;
const tick = (x, y, c = GOLD) =>
  `<circle cx="${x}" cy="${y}" r="9" fill="${c}" opacity=".18"/><path d="M${x - 4} ${y}l3 3 5-6" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

export function heroDashboard(label) {
  const id = "hd";
  const bars = [52, 70, 61, 84, 76, 98, 90, 112].map((h, i) =>
    `<rect class="bar" style="--d:${i * 70}ms" x="${70 + i * 30}" y="${290 - h}" width="16" height="${h}" rx="4" fill="${i === 7 ? `url(#${id}-gold)` : "#3A5A7C"}"/>`).join("");
  return wrap(id, "0 0 560 470", `
  <g class="float-a">${card(id, 40, 70, 330, 250)}
    ${line(66, 96, 90, .55)}${line(66, 112, 56, .25)}
    <text x="286" y="110" text-anchor="end" font-family="Georgia,serif" font-size="20" fill="${GOLD}">+12,4 %</text>
    <line x1="62" y1="290" x2="350" y2="290" stroke="#fff" stroke-opacity=".15"/>
    ${bars}
    <path class="draw" d="M78 236 C120 220 140 228 170 205 S240 196 270 170 S320 150 330 140" stroke="${GOLD}" stroke-width="2.5" fill="none"/>
  </g>
  <g class="float-b">${card(id, 300, 30, 220, 150)}
    ${line(322, 54, 70, .5)}
    <circle cx="372" cy="122" r="34" fill="none" stroke="#3A5A7C" stroke-width="12"/>
    <circle class="draw" cx="372" cy="122" r="34" fill="none" stroke="${GOLD}" stroke-width="12" stroke-dasharray="150 214" transform="rotate(-90 372 122)"/>
    ${line(424, 100, 70, .45)}${line(424, 118, 50, .25)}${line(424, 136, 62, .25)}
  </g>
  <g class="float-c">${card(id, 250, 290, 270, 150)}
    ${line(274, 314, 84, .5)}
    ${[0, 1, 2].map(i => `${tick(286, 352 + i * 28)}${line(304, 349 + i * 28, 130 - i * 22, .3)}<rect x="456" y="345" width="40" height="12" rx="6" fill="${GOLD}" opacity="${i === 2 ? .25 : .7}" transform="translate(0 ${i * 28})"/>`).join("")}
  </g>
  <g class="float-a" opacity=".9"><rect x="10" y="345" width="200" height="96" rx="14" fill="${LIGHT}" filter="url(#${id}-sh)"/>
    <text x="30" y="378" font-family="Georgia,serif" font-size="13" fill="${GREY}">Clôture</text>
    <text x="30" y="414" font-family="Georgia,serif" font-size="30" fill="${NAVY}">J+5</text>
    <path d="M120 410 l18 -22 18 12 22 -28" stroke="${GOLD}" stroke-width="3" fill="none" stroke-linecap="round"/></g>
  `, label);
}

export function accountingIllus(label) {
  const id = "ac";
  const rows = [0, 1, 2, 3, 4, 5].map(i => `<g opacity="${1 - i * .08}">${line(70, 150 + i * 34, 120, .35)}${line(230, 150 + i * 34, 60, .25)}${line(320, 150 + i * 34, 60, .25)}</g>`).join("");
  return wrap(id, "0 0 520 440", `
  <g class="float-a">${card(id, 40, 60, 380, 320)}
    ${line(70, 90, 140, .6)}${line(70, 108, 80, .25)}
    <line x1="60" y1="130" x2="400" y2="130" stroke="${GOLD}" stroke-opacity=".5"/>
    ${rows}
    <line x1="60" y1="350" x2="400" y2="350" stroke="#fff" stroke-opacity=".2"/>
    <text x="70" y="372" font-family="Georgia,serif" font-size="14" fill="${GOLD}">Balance équilibrée</text>
    ${tick(380, 366)}
  </g>
  <g class="float-b">${card(id, 330, 20, 170, 150)}
    <text x="352" y="56" font-family="Georgia,serif" font-size="13" fill="#B9C3CF">Rapprochement</text>
    <circle cx="390" cy="112" r="26" fill="none" stroke="${GOLD}" stroke-width="2.5"/>
    <circle cx="430" cy="112" r="26" fill="none" stroke="#7F9BB8" stroke-width="2.5"/>
    <path d="M410 96 v32" stroke="${GOLD}" stroke-width="2" stroke-dasharray="3 4"/>
  </g>
  <g class="float-c"><rect x="300" y="300" width="200" height="110" rx="14" fill="${LIGHT}" filter="url(#${id}-sh)"/>
    <text x="320" y="330" font-family="Georgia,serif" font-size="13" fill="${GREY}">TVA · IS · Liasse</text>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="${320 + i * 34}" y="348" width="26" height="40" rx="5" fill="${i < 3 ? NAVY : "#D9DEE5"}"/>`).join("")}
    <path d="M326 368l5 5 9-10M360 368l5 5 9-10M394 368l5 5 9-10" stroke="${GOLD}" stroke-width="2" fill="none"/>
  </g>`, label);
}

export function payrollIllus(label) {
  const id = "pa";
  const days = Array.from({ length: 28 }, (_, i) => {
    const x = 70 + (i % 7) * 38, y = 170 + Math.floor(i / 7) * 38;
    const hl = i === 20 ? `url(#${id}-gold)` : (i === 24 ? "#7F9BB8" : "#2B4B6B");
    return `<rect x="${x}" y="${y}" width="30" height="30" rx="6" fill="${hl}" opacity="${i === 20 || i === 24 ? 1 : .7}"/>`;
  }).join("");
  return wrap(id, "0 0 520 440", `
  <g class="float-a">${card(id, 40, 70, 330, 310)}
    ${line(70, 100, 120, .6)}${line(70, 118, 70, .25)}
    <text x="340" y="112" text-anchor="end" font-family="Georgia,serif" font-size="14" fill="${GOLD}">Calendrier social</text>
    ${days}
    <text x="70" y="352" font-family="Georgia,serif" font-size="12" fill="#B9C3CF">■ Variables   ■ Bulletins   ■ DSN</text>
  </g>
  <g class="float-b"><rect x="300" y="30" width="190" height="250" rx="12" fill="#FFFFFF" filter="url(#${id}-sh)"/>
    <rect x="300" y="30" width="190" height="44" rx="12" fill="${NAVY}"/><rect x="300" y="60" width="190" height="14" fill="${NAVY}"/>
    <text x="318" y="58" font-family="Georgia,serif" font-size="14" fill="${GOLD}">Bulletin de paie</text>
    ${[0, 1, 2, 3, 4, 5].map(i => `${line(318, 96 + i * 22, 90, .18, NAVY)}${line(428, 96 + i * 22, 44, .28, NAVY)}`).join("")}
    <line x1="318" y1="236" x2="472" y2="236" stroke="${GOLD}"/>
    ${line(318, 250, 60, .5, NAVY)}<rect x="420" y="246" width="52" height="14" rx="4" fill="${GOLD}"/>
  </g>
  <g class="float-c"><rect x="250" y="320" width="230" height="90" rx="14" fill="${LIGHT}" filter="url(#${id}-sh)"/>
    ${tick(276, 350, NAVY)}<text x="294" y="355" font-family="Georgia,serif" font-size="13" fill="${NAVY}">Contrôle des variables</text>
    ${tick(276, 382, NAVY)}<text x="294" y="387" font-family="Georgia,serif" font-size="13" fill="${NAVY}">Cohérence DSN</text>
  </g>`, label);
}

export function financeIllus(label) {
  const id = "fi";
  const weeks = [40, 55, 48, 62, 70, 58, 66, 80, 74, 88, 82, 96, 104];
  const bars = weeks.map((h, i) => `<rect class="bar" style="--d:${i * 50}ms" x="${66 + i * 22}" y="${300 - h * 1.4}" width="14" height="${h * 1.4}" rx="3" fill="${i > 8 ? "#7F9BB8" : "#3A5A7C"}" ${i > 8 ? 'opacity=".55" stroke="#9FB4CA" stroke-dasharray="3 3"' : ""}/>`).join("");
  return wrap(id, "0 0 520 440", `
  <g class="float-a">${card(id, 40, 60, 360, 290)}
    ${line(66, 88, 150, .6)}
    <text x="374" y="98" text-anchor="end" font-family="Georgia,serif" font-size="13" fill="${GOLD}">13 semaines</text>
    <line x1="60" y1="300" x2="380" y2="300" stroke="#fff" stroke-opacity=".18"/>
    <path d="M60 220 H380" stroke="${GOLD}" stroke-opacity=".6" stroke-dasharray="5 6"/>
    ${bars}
    <text x="66" y="330" font-family="Georgia,serif" font-size="12" fill="#B9C3CF">Réel · Prévision</text>
  </g>
  <g class="float-b">${card(id, 330, 30, 170, 170)}
    <text x="350" y="62" font-family="Georgia,serif" font-size="13" fill="#B9C3CF">Budget vs réel</text>
    <path d="M360 160 A55 55 0 0 1 470 160" stroke="#3A5A7C" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path class="draw" d="M360 160 A55 55 0 0 1 452 122" stroke="${GOLD}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <text x="415" y="156" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#fff">94 %</text>
  </g>
  <g class="float-c"><rect x="260" y="290" width="230" height="120" rx="14" fill="${LIGHT}" filter="url(#${id}-sh)"/>
    <text x="280" y="320" font-family="Georgia,serif" font-size="13" fill="${GREY}">Marge par activité</text>
    ${[["A", 120], ["B", 86], ["C", 150]].map(([k, w], i) => `<text x="280" y="${350 + i * 22}" font-family="Georgia,serif" font-size="12" fill="${NAVY}">${k}</text><rect x="298" y="${340 + i * 22}" width="${w}" height="12" rx="6" fill="${i === 2 ? GOLD : NAVY}" opacity="${i === 2 ? 1 : .8}"/>`).join("")}
  </g>`, label);
}

export function consultingIllus(label) {
  const id = "co";
  return wrap(id, "0 0 520 440", `
  <g class="float-a">${card(id, 40, 70, 360, 290)}
    ${line(66, 98, 130, .6)}
    <text x="374" y="108" text-anchor="end" font-family="Georgia,serif" font-size="13" fill="${GOLD}">Scénarios</text>
    <line x1="66" y1="320" x2="380" y2="320" stroke="#fff" stroke-opacity=".18"/>
    <path d="M70 290 C140 280 180 260 220 240" stroke="#fff" stroke-width="2.5" fill="none"/>
    <path d="M220 240 L370 150 L370 290 Z" fill="url(#${id}-area)"/>
    <path class="draw" d="M220 240 C280 210 320 180 370 150" stroke="${GOLD}" stroke-width="2.5" fill="none"/>
    <path d="M220 240 C280 230 320 220 370 210" stroke="#9FB4CA" stroke-width="2" fill="none" stroke-dasharray="5 5"/>
    <path d="M220 240 C280 250 320 268 370 285" stroke="#7F9BB8" stroke-width="2" fill="none" stroke-dasharray="2 5"/>
    <circle cx="220" cy="240" r="6" fill="${GOLD}"/>
  </g>
  <g class="float-b">${card(id, 320, 20, 180, 160)}
    <circle cx="410" cy="100" r="48" fill="none" stroke="#3A5A7C" stroke-width="2"/>
    <circle cx="410" cy="100" r="30" fill="none" stroke="#3A5A7C" stroke-width="2"/>
    <path d="M425 80 l-8 26 -26 8 8 -26z" fill="${GOLD}"/>
    <circle cx="410" cy="100" r="3" fill="${NAVY}"/>
  </g>
  <g class="float-c"><rect x="240" y="300" width="250" height="110" rx="14" fill="${LIGHT}" filter="url(#${id}-sh)"/>
    <text x="262" y="330" font-family="Georgia,serif" font-size="13" fill="${GREY}">Business plan · 3 ans</text>
    ${[0, 1, 2].map(i => `<rect x="${262 + i * 72}" y="${390 - (30 + i * 14)}" width="54" height="${30 + i * 14}" rx="5" fill="${i === 2 ? GOLD : NAVY}"/><text x="${289 + i * 72}" y="402" text-anchor="middle" font-family="Georgia,serif" font-size="10" fill="${GREY}">N+${i + 1}</text>`).join("")}
  </g>`, label);
}

// Tunisia ↔ France remote collaboration (abstract, not a geographic map)
export function bridgeIllus(label, from = "Tunis, Tunisie", to = "Votre entreprise, France") {
  const id = "br";
  const dots = Array.from({ length: 140 }, (_, i) => {
    const x = 20 + (i % 20) * 26, y = 30 + Math.floor(i / 20) * 50;
    return `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff" opacity=".12"/>`;
  }).join("");
  return wrap(id, "0 0 540 380", `${dots}
    <path class="draw" d="M120 300 C180 80 360 60 430 110" stroke="${GOLD}" stroke-width="2.5" fill="none" stroke-dasharray="6 7"/>
    <circle cx="120" cy="300" r="22" fill="${GOLD}" opacity=".18"/><circle cx="120" cy="300" r="8" fill="${GOLD}"/>
    <circle cx="430" cy="110" r="22" fill="#fff" opacity=".12"/><circle cx="430" cy="110" r="8" fill="#fff"/>
    <rect x="60" y="322" width="160" height="34" rx="17" fill="${NAVY}" stroke="rgba(199,166,106,.5)"/>
    <text x="140" y="344" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#fff">${from}</text>
    <rect x="340" y="56" width="190" height="34" rx="17" fill="${NAVY}" stroke="rgba(255,255,255,.35)"/>
    <text x="435" y="78" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#fff">${to}</text>
    <g transform="translate(250 150)"><rect x="-44" y="-22" width="88" height="44" rx="12" fill="${BLUE}" stroke="rgba(199,166,106,.45)"/>
    <path d="M-14 -4 h10 v-6 l12 10 -12 10 v-6 h-10z" fill="${GOLD}"/></g>`, label);
}

// Org chart of the roles described in the company presentation
export function orgIllus(label, t) {
  const id = "og";
  const depts = t.depts;
  const nodes = depts.map((d, i) => {
    const x = 20 + i * 132;
    return `<g><path d="M${x + 60} 150 V120 H270" stroke="${GOLD}" stroke-opacity=".5" fill="none"/>
    <rect x="${x}" y="150" width="120" height="58" rx="10" fill="${BLUE}" stroke="rgba(199,166,106,.35)"/>
    <text x="${x + 60}" y="175" text-anchor="middle" font-family="Georgia,serif" font-size="12.5" fill="#fff">${d[0]}</text>
    <text x="${x + 60}" y="194" text-anchor="middle" font-family="Georgia,serif" font-size="12.5" fill="#fff">${d[1] || ""}</text>
    <rect x="${x + 6}" y="222" width="108" height="30" rx="8" fill="#fff" opacity=".08"/>
    <text x="${x + 60}" y="242" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="${GOLD}">${t.senior}</text>
    <rect x="${x + 6}" y="258" width="108" height="30" rx="8" fill="#fff" opacity=".08"/>
    <text x="${x + 60}" y="278" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="#C9D2E3">${t.controller}</text></g>`;
  }).join("");
  return wrap(id, "0 0 540 310", `
    <rect x="180" y="30" width="180" height="70" rx="14" fill="url(#${id}-gold)"/>
    <text x="270" y="60" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="${NAVY}">${t.manager}</text>
    <text x="270" y="82" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" fill="${NAVY}">${t.managerRole}</text>
    <path d="M270 100 V120" stroke="${GOLD}" stroke-opacity=".6"/>
    ${nodes}`, label);
}
