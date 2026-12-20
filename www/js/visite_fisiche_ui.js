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

  function ensureDanceCss() {
    if (document.getElementById('vpDoctorDanceCss')) return;
    const st = document.createElement('style');
    st.id = 'vpDoctorDanceCss';
    st.textContent = '@keyframes vpDoctorDance{0%,100%{transform:translateY(0) rotate(-4deg)}25%{transform:translateY(-8px) rotate(5deg)}50%{transform:translateY(0) rotate(-5deg)}75%{transform:translateY(-6px) rotate(4deg)}} .vp-doc-dance{animation:vpDoctorDance 0.9s ease-in-out infinite;display:inline-block;}';
    document.head.appendChild(st);
  }

  function svgHappyPartyDoctor() {
    ensureDanceCss();
    if (typeof window.igDottorinoAvatarHtml === 'function') {
      return window.igDottorinoAvatarHtml('party', 82);
    }
    return '<div class="vp-doc-dance">🤞</div>';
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

  window.vpControllaNotificaVisitaConclusa = async function (masterUrl) {
    try {
      const r = await fetch(masterUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'fv_rpc', fn: 'leggiNotificheVisiteVenditore', args: [''] })
      });
      const j = await r.json();
      const latest = j?.result?.latest;
      if (!latest || !latest.idNotifica) return;
      const lastSeen = localStorage.getItem('vp_last_visit_notif_id') || '';
      if (lastSeen !== latest.idNotifica) {
        localStorage.setItem('vp_last_visit_notif_id', latest.idNotifica);
        const msg = `🏠 Qualcuno ha appena visto la tua casa (${latest.immobili || 'Immobile'})! Incrociamo le dita 🤞🎉 — Immobiliare Giancani`;
        if (window.Capacitor?.Plugins?.LocalNotifications) {
          window.Capacitor.Plugins.LocalNotifications.schedule({
            notifications: [{ id: 2026, title: '🏡 Visita Conclusa!', body: msg, schedule: { at: new Date(Date.now() + 700) } }]
          }).catch(() => null);
        } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try { new Notification('🏡 Visita Conclusa!', { body: msg }); } catch (_) {}
        }
        const host = document.getElementById('tab-home') || document.body;
        let banner = document.getElementById('vpVisitNotifBanner');
        if (!banner && host) {
          banner = document.createElement('div');
          banner.id = 'vpVisitNotifBanner';
          banner.style.cssText = 'background:linear-gradient(135deg,#ecfdf5,#d1fae5);border:2px solid #10b981;border-radius:16px;padding:12px;margin-bottom:12px;display:flex;align-items:center;gap:12px;box-shadow:0 6px 16px rgba(16,185,129,.18);';
          host.prepend(banner);
        }
        if (banner) {
          banner.innerHTML = `<div style="width:62px;height:62px;flex-shrink:0;">${svgHappyPartyDoctor()}</div><div style="flex:1;"><strong style="color:#065f46;font-size:13.5px;">🤞🎉 Qualcuno ha visto casa tua!</strong><div style="font-size:12px;color:#047857;margin-top:3px;">${esc(latest.immobili || 'Immobile')} (${esc(latest.dataOra || '')}) — Il Dottorino balla in festa con le dita incrociate!</div></div>`;
        }
        if (typeof window.vpPlayHappyMusic === 'function') window.vpPlayHappyMusic();
      }
    } catch (_) {}
  };
})();
// — Immobiliare Giancani
