(function () {
  'use strict';
  window.vpRenderSocialPublications = function (socialData, imm) {
    var d = socialData || {};
    var card = document.getElementById('vpSocialPubsCard');
    var body = document.getElementById('vpSocialPubsBody');
    if (!card || !body) return;
    card.style.display = 'block';
    var esc = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
    var channels = [
      { k: 'fb', n: 'Facebook' },
      { k: 'ig', n: 'Instagram' },
      { k: 'threads', n: 'Threads' },
      { k: 'yt', n: 'YouTube' },
      { k: 'tiktok', n: 'TikTok' }
    ];
    var latest = d.latestStates || {};
    var statusRow = channels.map(function (c) {
      var st = latest[c.k];
      var ok = st && (String(st).toLowerCase().indexOf('pubblicat') !== -1 || st === 'ok');
      var label = ok ? 'Pubblicato ✅' : (st ? String(st).slice(0, 22) : 'Non inviato —');
      var cls = ok ? 'ok' : (st ? 'wait' : 'none');
      return '<span class="vp-sp-badge ' + cls + '">' + esc(c.n) + ': ' + label + '</span>';
    }).join('');
    var hist = (d.history || []).slice(0, 10);
    var rows = hist.map(function (item, i) {
      var isBot = item.origin === 'bot' || item.origin === 'Bot Agenzia';
      var origin = isBot ? '🤖 Bot Agenzia' : '👤 Cliente';
      var chans = item.channels || item.canali || '';
      var style = item.style || item.stile || '';
      var states = item.states || {};
      var badges = channels.map(function (c) {
        var s = states[c.k];
        var ok = s && (String(s).toLowerCase().indexOf('pubblicat') !== -1 || s === 'ok');
        var cls = ok ? 'ok' : (s ? 'wait' : 'none');
        return '<span class="vp-sp-mini ' + cls + '" title="' + esc(c.n) + '">' + esc(c.k.toUpperCase()) + '</span>';
      }).join('');
      var linkBtn = item.link ? '<button class="vp-sp-open" data-link="' + esc(item.link) + '">Apri</button>' : '';
      return '<div class="vp-sp-row">' +
        '<span class="vp-sp-date">' + esc(item.date || item.data || '') + '</span>' +
        '<span class="vp-sp-origin">' + origin + '</span>' +
        '<span class="vp-sp-chans">' + esc(chans) + (style ? ' · ' + esc(style) : '') + '</span>' +
        '<span class="vp-sp-states">' + badges + '</span>' +
        linkBtn +
        '</div>';
    }).join('');
    body.innerHTML =
      '<div class="vp-sp-kpi-grid">' +
      '<div class="vp-sp-kpi"><span class="vp-sp-kpi-val">' + esc(d.total || 0) + '</span><span class="vp-sp-kpi-lbl">Totale Pubblicazioni</span></div>' +
      '<div class="vp-sp-kpi"><span class="vp-sp-kpi-val">' + esc(d.fromClient || 0) + '</span><span class="vp-sp-kpi-lbl">Inviate da Te</span></div>' +
      '<div class="vp-sp-kpi"><span class="vp-sp-kpi-val">' + esc(d.fromBot || 0) + '</span><span class="vp-sp-kpi-lbl">Dal Bot Automatico</span></div>' +
      '</div>' +
      '<div class="vp-sp-status-row">' + statusRow + '</div>' +
      '<div class="vp-sp-history">' + (rows || '<div class="vp-sp-empty">Nessuna pubblicazione recente.</div>') + '</div>';
    body.querySelectorAll('.vp-sp-open').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (window.vpOpenInAppBrowser) window.vpOpenInAppBrowser(btn.getAttribute('data-link'), 'Pubblicazione Social');
      });
    });
  };
  // — Immobiliare Giancani
})();
