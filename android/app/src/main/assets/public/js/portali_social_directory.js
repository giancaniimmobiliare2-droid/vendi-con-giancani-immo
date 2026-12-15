/* ============================================================================
 * 🌐 ELENCO COMPLETO PORTALI & SOCIAL IMMOBILIARE GIANCANI CON LOGHI
 * — Immobiliare Giancani
 * ============================================================================ */
(function () {
  const SOCIAL_SVGS = {
    sito: '<img src="./assets/logo_giancani.png" alt="Immobiliare Giancani" class="vp-brand-logo-img">',
    facebook:
      '<svg viewBox="0 0 36 36" class="vp-brand-logo-svg" aria-hidden="true">' +
      '<rect width="36" height="36" rx="9" fill="#1877F2"/>' +
      '<path d="M24.2 23.2l.8-5.1h-4.9v-3.3c0-1.4.7-2.8 2.9-2.8h2.2V7.6s-2-.3-4-.3c-4.1 0-6.8 2.5-6.8 7v3.8H10v5.1h4.4V36h5.7V23.2h4.1z" fill="#fff"/>' +
      '</svg>',
    instagram:
      '<svg viewBox="0 0 36 36" class="vp-brand-logo-svg" aria-hidden="true">' +
      '<defs><linearGradient id="igG" x1="0%" y1="100%" x2="100%" y2="0%">' +
      '<stop offset="0%" stop-color="#f58529"/><stop offset="50%" stop-color="#dd2a7b"/><stop offset="100%" stop-color="#515bd4"/>' +
      '</linearGradient></defs>' +
      '<rect width="36" height="36" rx="9" fill="url(#igG)"/>' +
      '<rect x="8.5" y="8.5" width="19" height="19" rx="5.5" fill="none" stroke="#fff" stroke-width="2.4"/>' +
      '<circle cx="18" cy="18" r="4.6" fill="none" stroke="#fff" stroke-width="2.4"/>' +
      '<circle cx="24" cy="12" r="1.4" fill="#fff"/>' +
      '</svg>',
    threads:
      '<svg viewBox="0 0 36 36" class="vp-brand-logo-svg" aria-hidden="true">' +
      '<rect width="36" height="36" rx="9" fill="#0f172a"/>' +
      '<path d="M23.8 16.9c-.2-4-2.5-6.3-6.1-6.3-3.9 0-6.7 2.8-6.7 7.4 0 4.8 2.9 7.6 7.1 7.6 2.8 0 4.8-1 6-2.8l-2.1-1.5c-.8 1.2-2.1 1.9-3.9 1.9-2.7 0-4.4-1.7-4.5-4.7 1.3-.9 3-1.4 4.8-1.4 2.1 0 3.7.6 4.7 1.7.3 1.4.1 2.7-.6 3.7l2.2 1.2c1.1-1.7 1.4-4 .9-6.2zm-5.9-1.7c-1.5 0-3 .4-4.2 1.1.3-2.2 1.6-3.5 3.8-3.5 2 0 3.4 1.2 3.7 3.2-1-.5-2.1-.8-3.3-.8z" fill="#fff"/>' +
      '</svg>',
    youtube:
      '<svg viewBox="0 0 36 36" class="vp-brand-logo-svg" aria-hidden="true">' +
      '<rect width="36" height="36" rx="9" fill="#FF0000"/>' +
      '<path d="M27.8 13.7a2.9 2.9 0 0 0-2-2C24 11.2 18 11.2 18 11.2s-6 0-7.8.5a2.9 2.9 0 0 0-2 2C7.7 15.5 7.7 18 7.7 18s0 2.5.5 4.3a2.9 2.9 0 0 0 2 2c1.8.5 7.8.5 7.8.5s6 0 7.8-.5a2.9 2.9 0 0 0 2-2c.5-1.8.5-4.3.5-4.3s0-2.5-.5-4.3zM15.8 21.1v-6.2L21.5 18l-5.7 3.1z" fill="#fff"/>' +
      '</svg>',
    tiktok:
      '<svg viewBox="0 0 36 36" class="vp-brand-logo-svg" aria-hidden="true">' +
      '<rect width="36" height="36" rx="9" fill="#09090b"/>' +
      '<path d="M23.7 14.3a5.5 5.5 0 0 1-3.3-1.1v6.2a5.4 5.4 0 1 1-4.7-5.4v2.8a2.7 2.7 0 1 0 1.9 2.6V8.5h2.8a3.9 3.9 0 0 0 3.3 3.2v2.6z" fill="#25F4EE" transform="translate(-0.7,-0.5)"/>' +
      '<path d="M23.7 14.3a5.5 5.5 0 0 1-3.3-1.1v6.2a5.4 5.4 0 1 1-4.7-5.4v2.8a2.7 2.7 0 1 0 1.9 2.6V8.5h2.8a3.9 3.9 0 0 0 3.3 3.2v2.6z" fill="#FE2C55" transform="translate(0.7,0.5)"/>' +
      '<path d="M23.7 14.3a5.5 5.5 0 0 1-3.3-1.1v6.2a5.4 5.4 0 1 1-4.7-5.4v2.8a2.7 2.7 0 1 0 1.9 2.6V8.5h2.8a3.9 3.9 0 0 0 3.3 3.2v2.6z" fill="#fff"/>' +
      '</svg>',
    messenger:
      '<svg viewBox="0 0 36 36" class="vp-brand-logo-svg" aria-hidden="true">' +
      '<defs><linearGradient id="msG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#00B2FF"/><stop offset="100%" stop-color="#006AFF"/></linearGradient></defs>' +
      '<rect width="36" height="36" rx="9" fill="url(#msG)"/>' +
      '<path d="M18 8C12.2 8 7.6 12.2 7.6 17.5c0 3 1.5 5.7 3.9 7.4v3.6l3.5-1.9c.9.3 2 .4 3 .4 5.8 0 10.4-4.2 10.4-9.5S23.8 8 18 8zm1.1 12.8l-2.7-2.8-5.2 2.8 5.7-6.1 2.7 2.8 5.2-2.8-5.7 6.1z" fill="#fff"/>' +
      '</svg>',
    google:
      '<svg viewBox="0 0 36 36" class="vp-brand-logo-svg" aria-hidden="true">' +
      '<rect width="36" height="36" rx="9" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>' +
      '<path d="M26.6 18.2c0-.6-.1-1.2-.2-1.8H18v3.4h4.8c-.2 1.1-.8 2.1-1.8 2.7v2.3h2.9c1.7-1.6 2.7-3.9 2.7-6.6z" fill="#4285F4"/>' +
      '<path d="M18 27c2.4 0 4.5-.8 6-2.2l-2.9-2.3c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H9.9v2.3C11.4 25 14.5 27 18 27z" fill="#34A853"/>' +
      '<path d="M12.9 19.6c-.2-.5-.3-1.1-.3-1.6s.1-1.1.3-1.6v-2.3H9.9C9.3 15.3 9 16.6 9 18s.3 2.7.9 3.9l3-2.3z" fill="#FBBC05"/>' +
      '<path d="M18 12.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6C22.5 9.8 20.4 9 18 9c-3.5 0-6.6 2-8.1 5.1l3 2.3c.7-2.2 2.7-3.8 5.1-3.8z" fill="#EA4335"/>' +
      '</svg>'
  };

  const PALETTE = ['#1d4ed8', '#047857', '#7c3aed', '#b91c1c', '#0e7490', '#c2410c', '#4338ca', '#0f766e'];

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initials(name) {
    const words = String(name || 'IG').replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return String(words[0] || 'IG').slice(0, 2).toUpperCase();
  }

  function pickColor(name) {
    let h = 0;
    const s = String(name || '');
    for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return PALETTE[h % PALETTE.length];
  }

  window.vpBrandLogoHtml = function (item, sizePx) {
    const sz = sizePx || 36;
    const iconKey = String(item.icon || '').toLowerCase();
    if (iconKey && SOCIAL_SVGS[iconKey]) {
      return '<div class="vp-brand-logo" style="width:' + sz + 'px;height:' + sz + 'px;">' + SOCIAL_SVGS[iconKey] + '</div>';
    }
    const name = item.nome || '';
    const lower = name.toLowerCase();
    if (lower.includes('immobiliare giancani')) return window.vpBrandLogoHtml({ icon: 'sito' }, sz);
    if (lower.includes('google')) return window.vpBrandLogoHtml({ icon: 'google' }, sz);
    if (lower.includes('facebook')) return window.vpBrandLogoHtml({ icon: 'facebook' }, sz);
    if (lower.includes('instagram')) return window.vpBrandLogoHtml({ icon: 'instagram' }, sz);
    if (lower.includes('threads')) return window.vpBrandLogoHtml({ icon: 'threads' }, sz);
    if (lower.includes('youtube')) return window.vpBrandLogoHtml({ icon: 'youtube' }, sz);
    if (lower.includes('messenger')) return window.vpBrandLogoHtml({ icon: 'messenger' }, sz);
    if (lower.includes('tiktok')) return window.vpBrandLogoHtml({ icon: 'tiktok' }, sz);

    let dom = item.domain || '';
    if (!dom && item.url) {
      try { dom = new URL(item.url).hostname; } catch (_) {}
    }
    const mono = esc(initials(name));
    const col = pickColor(name);
    const favUrl = dom ? 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(dom) + '&sz=64' : '';
    return (
      '<div class="vp-brand-logo vp-brand-fallback" style="width:' + sz + 'px;height:' + sz + 'px;background:' + col + ';">' +
        '<span>' + mono + '</span>' +
        (favUrl
          ? '<img src="' + esc(favUrl) + '" alt="' + esc(name) + '" loading="lazy" onload="this.style.opacity=1" onerror="this.remove()">'
          : '') +
      '</div>'
    );
  };

  window.initPortaliSocialDirectory = async function (containerId) {
    const root = document.getElementById(containerId);
    if (!root) return;

    root.innerHTML =
      '<div class="vp-dir-wrap">' +
        '<div class="vp-dir-head">' +
          '<strong>🌍 Portali &amp; Social Ufficiali con Loghi (<span id="' + containerId + '_tot">58</span> Canali)</strong>' +
          '<span>Tocca un logo per visitare la pagina di <strong>Immobiliare Giancani</strong> direttamente dentro l\'app.</span>' +
        '</div>' +
        '<div class="vp-dir-filters" id="' + containerId + '_filters">' +
          '<button type="button" data-cat="all" class="vp-dir-chip active">🌐 Tutti</button>' +
          '<button type="button" data-cat="Social" class="vp-dir-chip">📱 Social &amp; Sito</button>' +
          '<button type="button" data-cat="Italia" class="vp-dir-chip">🇮🇹 Italia</button>' +
          '<button type="button" data-cat="Europa" class="vp-dir-chip">🇪🇺 Europa</button>' +
          '<button type="button" data-cat="Mondo" class="vp-dir-chip">🌎 Mondo</button>' +
        '</div>' +
        '<input id="' + containerId + '_search" class="vp-dir-search" type="text" placeholder="🔍 Cerca portale, social o paese...">' +
        '<div id="' + containerId + '_grid" class="vp-dir-grid">Caricamento elenco portali e social...</div>' +
      '</div>';

    let items = [];
    try {
      const resp = await fetch('./data/portali_social_elenco.json?t=' + Date.now());
      if (resp.ok) {
        const json = await resp.json();
        items = [...(json.socials || []), ...(json.portali || [])];
      }
    } catch (_) {}

    const totEl = document.getElementById(containerId + '_tot');
    if (totEl && items.length) totEl.textContent = String(items.length);

    const gridEl = document.getElementById(containerId + '_grid');
    const searchEl = document.getElementById(containerId + '_search');
    const filterBtns = Array.from(root.querySelectorAll('[data-cat]'));
    let activeCat = 'all';

    function render() {
      if (!gridEl) return;
      const q = (searchEl?.value || '').trim().toLowerCase();
      const filtered = items.filter((it) => {
        if (activeCat === 'Social' && it.categoria !== 'Social' && it.categoria !== 'Sito Web') return false;
        if (activeCat !== 'all' && activeCat !== 'Social' && it.categoria !== activeCat) return false;
        if (!q) return true;
        return `${it.nome} ${it.paese} ${it.categoria} ${it.stato}`.toLowerCase().includes(q);
      });

      if (!filtered.length) {
        gridEl.innerHTML = '<div class="muted" style="grid-column:1/-1;">Nessun portale o social trovato.</div>';
        return;
      }

      gridEl.innerHTML = filtered.map((it) => (
        '<div class="vp-dir-card" role="button" tabindex="0" onclick="vpOpenInAppBrowser(\'' + esc(it.url) + '\', \'' + esc(it.nome) + '\')">' +
          window.vpBrandLogoHtml(it, 38) +
          '<div class="vp-dir-info">' +
            '<div class="vp-dir-name">' + esc(it.nome) + '</div>' +
            '<div class="vp-dir-meta">' +
              '<span>' + esc(it.paese) + '</span>' +
              '<span class="vp-dir-badge">' + esc(it.stato || 'Attivo') + '</span>' +
            '</div>' +
          '</div>' +
        '</div>'
      )).join('');
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat || 'all';
        filterBtns.forEach((x) => x.classList.toggle('active', x === btn));
        render();
      });
    });
    if (searchEl) searchEl.addEventListener('input', render);
    render();
  };
})();
