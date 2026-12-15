/* ============================================================================
 * 🏠 VISITE FISICHE EFFETTUATE + DOTTORINO FESTA CORIANDOLI + ESITO 5 CASELLE
 * — Immobiliare Giancani
 * ============================================================================ */
(function () {
  'use strict';

  const ESITI_VISITA = [
    { id: 1, icon: '🤔', label: 'Ci deve pensare' },
    { id: 2, icon: '😐', label: 'Valuta altre soluzioni' },
    { id: 3, icon: '😊', label: 'È piaciuto' },
    { id: 4, icon: '😍', label: 'Molto piaciuto' },
    { id: 5, icon: '🤩', label: 'È piaciuto — Forse fa proposta!' }
  ];

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function svgHappyPartyDoctor() {
    const conf = ['#ec4899', '#f59e0b', '#38bdf8', '#22c55e', '#a855f7', '#ef4444']
      .map((c, i) => {
        const a = (i / 6) * Math.PI * 2;
        const x = (48 + Math.cos(a) * 38).toFixed(1);
        const y = (48 + Math.sin(a) * 38).toFixed(1);
        return `<rect x="${x}" y="${y}" width="6" height="6" rx="1.5" fill="${c}" transform="rotate(${i * 60} ${x} ${y})"/>`;
      }).join('');
    return `<svg viewBox="0 0 96 96" class="vp-vis-doc-svg" aria-label="Dottorino festoso">${conf}
      <g>
        <path d="M28 62 Q48 75 68 62 L68 88 Q48 94 28 88 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <path d="M38 63 Q48 73 58 63" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/>
        <circle cx="48" cy="44" r="16" fill="#fed7aa" stroke="#ea580c" stroke-width="1.5"/>
        <path d="M34 33 L48 16 L62 33 Z" fill="#ec4899"/>
        <circle cx="48" cy="15" r="3.5" fill="#fbbf24"/>
        <circle cx="42" cy="43" r="2.4" fill="#0f172a"/><circle cx="54" cy="43" r="2.4" fill="#0f172a"/>
        <path d="M40 50 Q48 58 56 50" fill="none" stroke="#047857" stroke-width="2.5" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  function startVisiteConfetti(canvasEl) {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvasEl.clientWidth || 320;
    const h = canvasEl.clientHeight || 190;
    canvasEl.width = w * dpr;
    canvasEl.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#ec4899', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444'];
    const parts = Array.from({ length: 48 }, () => ({
      x: Math.random() * w, y: -Math.random() * h,
      vx: (Math.random() - 0.5) * 1.8, vy: 1.8 + Math.random() * 2.5,
      s: 4 + Math.random() * 4, r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25, c: colors[(Math.random() * colors.length) | 0]
    }));
    const start = performance.now();
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      parts.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (p.y > h) { p.y = -8; p.x = Math.random() * w; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); ctx.restore();
      });
      if (t - start < 4200) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    }
    requestAnimationFrame(frame);
  }

  window.vpRenderVisiteFisiche = function (visitsData, imm) {
    const card = document.getElementById('vpVisiteFisicheCard');
    const body = document.getElementById('vpVisiteFisicheBody');
    if (!card || !body) return;
    card.style.display = 'block';
    const d = visitsData || {};
    const total = Number(d.totalVisits || 0);
    const reali = Number(d.realVisitsCount || 0);
    const seasonLbl = d.seasonLabel || ((new Date().getMonth() >= 4 && new Date().getMonth() <= 8) ? '☀️ Estate: 2–3 visite/sett. (Lun–Ven)' : '❄️ Inverno: 1–2 visite/sett. (Lun–Ven)');
    const esitoLvl = Number(d.latestEsitoLevel || 0);

    const esitiHtml = ESITI_VISITA.map((e) => {
      const active = e.id === esitoLvl;
      return `<div class="vp-esito-box ${active ? 'active' : ''}">` +
        `<span class="vp-esito-icon">${e.icon}</span>` +
        `<span class="vp-esito-label">${e.id}. ${esc(e.label)}</span>` +
        (active ? '<span class="vp-esito-badge">ESITO</span>' : '') +
      `</div>`;
    }).join('');

    const visits = Array.isArray(d.visits) ? d.visits : [];
    const listHtml = visits.length
      ? visits.slice(0, 6).map((v) =>
          `<div class="vp-vis-item">` +
            `<span><strong>📅 ${esc(v.data || 'Recente')}</strong>${v.source === 'foglio_visita' ? ' • Foglio Visita' : ''}</span>` +
            `<span class="vp-vis-esito-tag">${esc(v.esitoText || 'Visita effettuata')}</span>` +
          `</div>`
        ).join('')
      : '<div class="muted" style="font-size:12px;">In attesa del primo sopralluogo registrato.</div>';

    body.innerHTML =
      `<div class="vp-vis-top-row">` +
        `<div class="vp-vis-big-num"><span>${total}</span><small>Visite Fisiche Effettuate${reali > 0 ? ` (${reali} da Foglio Visita)` : ''}</small></div>` +
        `<div class="vp-vis-season-pill">${esc(seasonLbl)}</div>` +
      `</div>` +
      `<div class="vp-vis-stage">` +
        `<canvas id="vpVisConfettiCanvas" class="vp-vis-confetti"></canvas>` +
        `<div class="vp-vis-stage-grid">` +
          `<div class="vp-vis-doc-col">` +
            svgHappyPartyDoctor() +
            `<div class="vp-vis-doc-bubble">${reali > 0 ? '🎉 Visita da Foglio Visita registrata!' : '🎉 Attività visite attiva sul tuo immobile!'}</div>` +
          `</div>` +
          `<div class="vp-vis-esiti-col">` +
            `<div class="vp-vis-esiti-title">📊 Esito Sopralluogo (5 Livelli)</div>` +
            esitiHtml +
            (esitoLvl === 0 ? '<div class="vp-esito-wait">⏳ Esito in aggiornamento dal Foglio Visita</div>' : '') +
          `</div>` +
        `</div>` +
      `</div>` +
      `<div class="vp-vis-list">${listHtml}</div>`;

    if (total > 0) {
      startVisiteConfetti(document.getElementById('vpVisConfettiCanvas'));
    }
  };
})();
// — Immobiliare Giancani
