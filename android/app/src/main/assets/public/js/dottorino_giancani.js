/* ============================================================================
 * 👨‍⚕️ DOTTORINO IMMOBILIARE GIANCANI + ONBOARDING PRIMA VOLTA + CAPPELLINO NATALE
 * — Immobiliare Giancani
 * ============================================================================ */
(function () {
  'use strict';

  const STORAGE_FIRST_SEEN = 'vendi_giancani_onboarding_v2_done';

  const POSES = {
    welcome: { img: './assets/dottorino/benvenuto.jpg', anim: 'dott-anim-welcome', badge: '👋' },
    party: { img: './assets/dottorino/festa.jpg', anim: 'dott-anim-party', badge: '🤞' },
    sad: { img: './assets/dottorino/triste.jpg', anim: 'dott-anim-sad', badge: '👉' },
    wait: { img: './assets/dottorino/attesa.jpg', anim: 'dott-anim-wait', badge: '☕' }
  };

  function isChristmasSeason() {
    const now = new Date();
    const m = now.getMonth() + 1; // 1..12
    const d = now.getDate();
    return (m === 12 && d >= 1) || (m === 1 && d <= 6);
  }

  function santaHatSvg() {
    if (!isChristmasSeason()) return '';
    return (
      '<svg class="dott-santa-hat" viewBox="0 0 120 80" aria-hidden="true">' +
      '<path d="M18 58 C24 22, 62 6, 98 22 C84 26, 86 42, 92 52 C74 44, 42 46, 18 58 Z" fill="#b91c1c" stroke="#7f1d1d" stroke-width="2.2"/>' +
      '<circle cx="101" cy="27" r="10.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.8"/>' +
      '<rect x="11" y="51" width="84" height="17" rx="8.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.8"/>' +
      '</svg>'
    );
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function moodFxHtml(mood) {
    if (mood === 'party') {
      return '<div class="dott-fx">' +
        '<span class="dott-confetti-dot"></span><span class="dott-confetti-dot"></span>' +
        '<span class="dott-confetti-dot"></span><span class="dott-confetti-dot"></span>' +
        '<span class="dott-confetti-dot"></span><span class="dott-sparkle">✨</span>' +
        '</div>';
    }
    if (mood === 'sad') {
      return '<div class="dott-fx"><span class="dott-tear">💧</span></div>';
    }
    if (mood === 'wait') {
      return '<div class="dott-fx"><span class="dott-steam">〰️</span></div>';
    }
    return '<div class="dott-fx"><span class="dott-sparkle">✨</span></div>';
  }

  /** Reazione simpatica quando il cliente tocca il Dottorino */
  window.igDottorinoTap = function (el, mood) {
    if (!el) return;
    el.classList.remove('dott-tap-pop');
    void el.offsetWidth;
    el.classList.add('dott-tap-pop');
    if (mood === 'party' && typeof window.vpPlayHappyMusic === 'function') {
      window.vpPlayHappyMusic();
    }
    const msgs = {
      party: '🎉 Dottorino Immobiliare Giancani: «Evviva, incrociamo le dita 🤞!»',
      sad: '😢 Dottorino Immobiliare Giancani: «Appena completi i documenti facciamo festa!»',
      wait: '☕ Dottorino Immobiliare Giancani: «Un caffè e poi ripartiamo con le storie!»',
      welcome: '👋 Dottorino Immobiliare Giancani: «Sono qui per aiutarti a vendere al meglio!»'
    };
    if (typeof mostraToast === 'function') mostraToast(msgs[mood] || msgs.welcome);
  };

  /** Restituisce l'HTML dell'avatar animato del Dottorino Immobiliare Giancani */
  window.igDottorinoAvatarHtml = function (mood, sizePx) {
    const key = POSES[mood] ? mood : 'welcome';
    const p = POSES[key];
    const sz = Number(sizePx) || 74;
    return (
      `<div class="dott-wrap ${p.anim}" style="width:${sz}px;height:${sz}px;" onclick="igDottorinoTap(this,'${key}')" title="Tocca il Dottorino Immobiliare Giancani">` +
      santaHatSvg() +
      moodFxHtml(key) +
      `<div class="dott-img-frame"><img src="${p.img}" alt="Dottorino Immobiliare Giancani" class="dott-img" loading="eager"></div>` +
      `<span class="dott-mood-badge">${p.badge}</span>` +
      `</div>`
    );
  };

  /** Restituisce una card parlante completa con il Dottorino Immobiliare Giancani */
  window.igDottorinoCardHtml = function (mood, title, bodyHtml, sizePx) {
    const cls = mood === 'party' ? 'is-party' : mood === 'sad' ? 'is-sad' : mood === 'wait' ? 'is-wait' : '';
    const nataleTag = isChristmasSeason() ? ' • Buone Feste' : '';
    return (
      `<div class="dott-card ${cls}">` +
      window.igDottorinoAvatarHtml(mood, sizePx || 74) +
      `<div style="flex:1;min-width:0;">` +
      `<div class="dott-name-tag">Dottorino Immobiliare Giancani${nataleTag}</div>` +
      `<div class="dott-title">${title}</div>` +
      `<div class="dott-sub">${bodyHtml}</div>` +
      `</div></div>`
    );
  };

  /** Aggiorna il cruscotto intuitivo in Home con stato live */
  window.igAggiornaCruscottoHome = function () {
    const heroSlot = document.getElementById('igHomeDottorinoSlot');
    const kpiDocs = document.getElementById('igHomeKpiDocs');
    const kpiVisite = document.getElementById('igHomeKpiVisite');
    const kpiStato = document.getElementById('igHomeKpiStato');

    let docsPronti = 0;
    let docsTot = 6;
    let mancanti = [];
    try {
      if (typeof getDocsState === 'function') {
        const list = getDocsState();
        docsTot = list.length || 6;
        docsPronti = list.filter((d) => d.presente).length;
        mancanti = list.filter((d) => !d.presente).map((d) => d.nome);
      }
    } catch (_) {}

    const logged = Boolean(localStorage.getItem('vendi_giancani_session_v1'));
    if (kpiDocs) kpiDocs.textContent = `${docsPronti} / ${docsTot}`;
    if (kpiVisite) kpiVisite.textContent = localStorage.getItem('vp_last_visit_notif_id') ? 'Attive' : 'In corso';
    if (kpiStato) kpiStato.textContent = logged ? 'Connesso' : 'Accedi';

    if (heroSlot) {
      if (docsPronti === docsTot && docsTot > 0) {
        heroSlot.innerHTML = window.igDottorinoCardHtml(
          'party',
          'Evviva! La tua casa è pronta al 100%',
          'Tutti i documenti sono in regola: puoi pubblicare storie e seguire le visite in tempo reale.',
          78
        );
      } else if (logged && mancanti.length > 0) {
        heroSlot.innerHTML = window.igDottorinoCardHtml(
          'sad',
          'Manca ancora qualche documento',
          `Ci siamo quasi! Manca: <strong>${esc(mancanti.slice(0, 2).join(', '))}</strong>${mancanti.length > 2 ? ` (+${mancanti.length - 2})` : ''}. Tocca "Documenti" per vedere i dettagli.`,
          78
        );
      } else {
        heroSlot.innerHTML = window.igDottorinoCardHtml(
          'welcome',
          'Benvenuto! Sono il Dottorino Immobiliare Giancani',
          'Ti guido passo passo nella vendita di casa tua: documenti, visite, storie social e statistiche, tutto in un posto semplice.',
          78
        );
      }
    }
  };

  /** Onboarding guidato per chi apre l'app la prima volta */
  window.igApriGuidaPrimaVolta = function (force) {
    if (!force && localStorage.getItem(STORAGE_FIRST_SEEN) === '1') return;
    const existing = document.getElementById('igFirstTimeOverlay');
    if (existing) existing.remove();

    const ov = document.createElement('div');
    ov.id = 'igFirstTimeOverlay';
    ov.className = 'ig-first-overlay';
    ov.innerHTML =
      `<div class="ig-first-card">` +
      `<div style="display:flex;justify-content:center;margin-bottom:12px;">${window.igDottorinoAvatarHtml('welcome', 102)}</div>` +
      `<span class="ig-first-badge">Dottorino Immobiliare Giancani${isChristmasSeason() ? ' • Natale' : ''}</span>` +
      `<h2>Ciao! Come posso aiutarti oggi?</h2>` +
      `<p>Scegli da dove iniziare: penserò io a portarti subito nella sezione giusta, senza perderti tra i menu.</p>` +
      `<div class="ig-first-actions">` +
      `<button type="button" class="btn-accent-brand" id="igBtnFirstExisting">🔑 Ho già un immobile con voi — Accedi</button>` +
      `<button type="button" class="btn-primary" id="igBtnFirstNew">🏡 Voglio vendere o valutare casa</button>` +
      `<button type="button" class="btn-outline" id="igBtnFirstSkip">Esplora liberamente l'app</button>` +
      `</div>` +
      `<p style="font-size:11px;margin:12px 0 0;color:#7b8492;font-weight:700;">— Immobiliare Giancani</p>` +
      `</div>`;
    document.body.appendChild(ov);

    const closeAndSave = (targetTab) => {
      localStorage.setItem(STORAGE_FIRST_SEEN, '1');
      ov.remove();
      if (targetTab && typeof switchTabById === 'function') switchTabById(targetTab);
    };
    document.getElementById('igBtnFirstExisting')?.addEventListener('click', () => closeAndSave('tab-cliente'));
    document.getElementById('igBtnFirstNew')?.addEventListener('click', () => closeAndSave('tab-fascicolo'));
    document.getElementById('igBtnFirstSkip')?.addEventListener('click', () => closeAndSave(null));
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.igAggiornaCruscottoHome();
    setTimeout(() => window.igApriGuidaPrimaVolta(false), 350);
  });
})();
