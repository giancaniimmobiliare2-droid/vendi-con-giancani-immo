/* ============================================================================
 * 📍 VETRINA PORTALI AGENZIA & COLLOCAZIONE ANNUNCIO CLIENTE
 * — Immobiliare Giancani
 * ============================================================================ */
(function () {
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normMq(s) {
    return String(s || '120 metri quadri').replace(/\b(m²|mq\.?|MQ\.?|m2)\b/gi, 'metri quadri');
  }

  function mapPortalAgencyUrl(portalName, fallbackUrl) {
    const p = String(portalName || '').toLowerCase();
    if (p.includes('listanza') || p.includes('trovit')) {
      return 'https://international.listanza.com/it-it/su/listing/su_31546';
    }
    if (p.includes('onora')) {
      return 'https://onoracapital.com/developers/a4cc34e3-fb2e-4b5a-a03b-ce8273c1a42f';
    }
    if (p.includes('immokv') || p.includes('openimmo')) {
      return 'https://www.immokv.de/makler/immobilienanbieter-900531';
    }
    if (p.includes('propertylist') || p.includes('kyero')) {
      return 'https://immobiliare-giancani.estate-agency.co/';
    }
    if (p.includes('globimmo')) {
      return 'https://www.globimmo.net/it/agency/1171176/search';
    }
    if (p.includes('agentiz')) {
      const m = String(fallbackUrl || '').match(/https?:\/\/[^/]+/);
      return m ? `${m[0]}/it/u/wd5m` : 'https://it.agentiz.com/it/u/wd5m';
    }
    if (p.includes('google')) {
      return 'https://www.google.com/maps/place//data=!4m2!3m1!1s0x131084f55a1e2815:0x18e8b3b06ffc5274?sa=X&ved=1t:8290&hl=it&ictx=111';
    }
    const raw = String(fallbackUrl || '').trim();
    if (!raw || raw.toLowerCase().includes('.xml')) {
      return 'https://www.immobiliaregiancani.it/';
    }
    return raw;
  }

  function matchSellerPlacements(rows, imm) {
    const list = Array.isArray(rows) ? rows : [];
    const tokens = String((imm && (imm.indirizzo || imm.id)) || '')
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù]+/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['corso', 'piano', 'stato', 'favara', 'agrigento'].includes(w));

    let matched = [];
    if (tokens.length) {
      matched = list.filter((r) => {
        const hay = `${r.id_immobile || ''} ${r.titolo || ''}`.toLowerCase();
        return tokens.some((tok) => hay.includes(tok));
      });
    }
    if (!matched.length && list.length) {
      const firstId = list[0].id_immobile;
      matched = list.filter((r) => r.id_immobile === firstId);
    }

    const seen = new Set();
    const clean = [];
    const baseTitle = (imm && imm.indirizzo) || (matched[0] && matched[0].titolo) || 'Il Tuo Immobile';
    const basePrice = (imm && imm.prezzo) || '';
    const baseMq = normMq((imm && imm.superficie) || '');

    // Inserisce sempre in testa le pagine agenzia verificate
    if (typeof VP_PORTALI_UFFICIALI !== 'undefined' && Array.isArray(VP_PORTALI_UFFICIALI)) {
      VP_PORTALI_UFFICIALI.forEach((vp) => {
        const key = String(vp.nome || '').toLowerCase();
        seen.add(key);
        clean.push({
          portale: vp.nome,
          paese: vp.paese || 'Internazionale',
          titolo: baseTitle,
          prezzo: basePrice,
          superficie: baseMq,
          url: vp.url,
          stato: 'Online'
        });
      });
    }

    matched.forEach((r) => {
      const pName = String(r.portale || '').trim();
      if (!pName) return;
      const key = pName.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      clean.push({
        portale: pName,
        paese: r.paese_portale || 'Internazionale',
        titolo: baseTitle,
        prezzo: basePrice,
        superficie: baseMq || normMq(r.superficie),
        url: mapPortalAgencyUrl(pName, r.link_portale || r.link_scheda_immobile),
        stato: r.stato_portale || 'Pubblicato'
      });
    });

    return clean;
  }

  window.initXmlPortaliViewer = async function (containerId, imm) {
    const root = document.getElementById(containerId);
    if (!root) return;

    const addr = (imm && imm.indirizzo) || 'Il Tuo Immobile';
    const price = (imm && imm.prezzo) || '';
    const mq = normMq((imm && imm.superficie) || '');

    root.innerHTML =
      '<div style="background:#f8fafc;border:1.5px solid #bfdbfe;border-radius:14px;padding:12px;margin:10px 0 14px;">' +
        '<div style="margin-bottom:8px;">' +
          '<strong style="font-size:14px;color:#0f172a;display:block;">📍 Dove è Collocato il Tuo Annuncio</strong>' +
          '<span style="font-size:12px;color:#475569;">Tocca un portale per aprire la pagina di <strong>Immobiliare Giancani</strong> direttamente qui nell\'app e trovare il tuo immobile.</span>' +
        '</div>' +
        '<div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;padding:9px 10px;margin-bottom:10px;font-size:12px;color:#0f172a;">' +
          '<strong>🏠 ' + esc(addr) + '</strong>' +
          (price || mq ? '<div style="color:#047857;font-weight:700;margin-top:2px;">' + esc([price, mq].filter(Boolean).join(' • ')) + '</div>' : '') +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;" id="' + containerId + '_filters">' +
          '<button type="button" data-area="all" class="btn-xs" style="background:#2563eb;color:#ffffff;border-color:#1d4ed8;">🌍 Tutti i Portali</button>' +
          '<button type="button" data-area="italia" class="btn-xs">🇮🇹 Italia</button>' +
          '<button type="button" data-area="europa" class="btn-xs">🇪🇺 Europa</button>' +
        '</div>' +
        '<input id="' + containerId + '_search" type="text" placeholder="🔍 Cerca portale o paese..." style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12.5px;margin-bottom:8px;background:#ffffff;color:#0f172a;">' +
        '<div id="' + containerId + '_cards" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px;max-height:290px;overflow-y:auto;">Caricamento portali...</div>' +
      '</div>';

    let rows = [];
    try {
      const resp = await fetch('./data/annunci_portali_sheet.json?t=' + Date.now());
      if (resp.ok) {
        const json = await resp.json();
        rows = Array.isArray(json.rows) ? json.rows : [];
      }
    } catch (_) {}

    const allCards = matchSellerPlacements(rows, imm);
    const cardsBox = document.getElementById(containerId + '_cards');
    const searchEl = document.getElementById(containerId + '_search');
    const filterBtns = Array.from(root.querySelectorAll('[data-area]'));
    let activeArea = 'all';

    function renderCards() {
      if (!cardsBox) return;
      const q = (searchEl?.value || '').trim().toLowerCase();
      const filtered = allCards.filter((item) => {
        const pLower = `${item.paese} ${item.portale}`.toLowerCase();
        if (activeArea === 'italia' && !pLower.includes('italia') && !pLower.includes('google')) return false;
        if (activeArea === 'europa' && (pLower.includes('italia') && !pLower.includes('europa'))) return false;
        if (!q) return true;
        return `${item.portale} ${item.paese} ${item.titolo}`.toLowerCase().includes(q);
      });

      if (!filtered.length) {
        cardsBox.innerHTML = '<div class="muted" style="grid-column:1/-1;">Nessun portale trovato per questo filtro.</div>';
        return;
      }

      cardsBox.innerHTML = filtered.slice(0, 48).map((c) => (
        '<div role="button" tabindex="0" onclick="vpOpenInAppBrowser(\'' + esc(c.url) + '\', \'' + esc(c.portale) + '\')" ' +
          'style="background:#ffffff;border:1.5px solid #cbd5e1;border-radius:12px;padding:10px;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:6px;box-shadow:0 2px 6px rgba(15,23,42,0.05);">' +
          '<div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">' +
              '<strong style="font-size:12.5px;color:#0f172a;">🌐 ' + esc(c.portale) + '</strong>' +
              '<span style="font-size:10px;font-weight:800;color:#065f46;background:#dcfce7;padding:2px 7px;border-radius:999px;">' + esc(c.stato) + '</span>' +
            '</div>' +
            '<div style="font-size:11px;color:#64748b;margin-top:2px;">' + esc(c.paese) + '</div>' +
            '<div style="font-size:11.5px;color:#334155;margin-top:4px;font-weight:600;">📌 ' + esc(c.titolo) + '</div>' +
          '</div>' +
          '<div style="font-size:11.5px;font-weight:800;color:#1d4ed8;">🔍 Apri Vetrina Agenzia nell\'App →</div>' +
        '</div>'
      )).join('');
    }

    filterBtns.forEach((b) => {
      b.addEventListener('click', () => {
        activeArea = b.dataset.area || 'all';
        filterBtns.forEach((x) => {
          const on = x === b;
          x.style.background = on ? '#2563eb' : '#eff6ff';
          x.style.color = on ? '#ffffff' : '#1e3a8a';
          x.style.borderColor = on ? '#1d4ed8' : '#93c5fd';
        });
        renderCards();
      });
    });

    if (searchEl) searchEl.addEventListener('input', renderCards);
    renderCards();
  };
})();
