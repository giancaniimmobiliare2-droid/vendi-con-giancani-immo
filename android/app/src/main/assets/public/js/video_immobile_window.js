(function () {
  'use strict';
  window.vpRenderYouTubeWindow = function (videos, imm) {
    var card = document.getElementById('vpVideoWindowCard');
    var body = document.getElementById('vpVideoWindowBody');
    if (!card || !body) return;
    card.style.display = 'block';
    body.innerHTML = '';
    var open = function (url, t) {
      if (typeof window.vpOpenInAppBrowser === 'function') window.vpOpenInAppBrowser(url, t);
    };
    if (Array.isArray(videos) && videos.length > 0) {
      var activeVideo = videos[0];
      var setPlayer = function (v) {
        activeVideo = v;
        var f = document.getElementById('vpYtPlayerFrame');
        var tEl = document.getElementById('vpYtPlayerTitle');
        if (f) f.src = v.embedUrl;
        if (tEl) tEl.textContent = v.titolo;
      };
      var main = videos[0];
      var wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;padding-top:56.25%;background:#000;border-radius:12px;overflow:hidden;';
      var ifr = document.createElement('iframe');
      ifr.id = 'vpYtPlayerFrame';
      ifr.src = main.embedUrl;
      ifr.title = 'Video Immobile YouTube';
      ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      ifr.setAttribute('allowfullscreen', '');
      ifr.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;border:0;';
      wrap.appendChild(ifr);
      body.appendChild(wrap);
      var h = document.createElement('h3');
      h.id = 'vpYtPlayerTitle';
      h.textContent = main.titolo;
      h.style.cssText = 'margin:12px 0 6px;font-size:15px;color:#0f172a;';
      body.appendChild(h);
      var badge = document.createElement('span');
      badge.textContent = '🎯 Video YouTube Abbinato (' + (main.tipo || 'YouTube') + ')';
      badge.style.cssText = 'display:inline-block;background:#e8f5e9;color:#2e7d32;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;';
      body.appendChild(badge);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = "🎬 Apri Video a Schermo Intero nell'App";
      btn.style.cssText = 'margin-top:10px;width:100%;padding:11px;border:0;border-radius:10px;background:#dc2626;color:#fff;font-weight:800;cursor:pointer;font-size:13px;';
      btn.onclick = function () { open(activeVideo.watchUrl, activeVideo.titolo); };
      body.appendChild(btn);
      if (videos.length > 1) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:8px;margin-top:10px;overflow-x:auto;padding-bottom:4px;';
        videos.forEach(function (v, i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = (i + 1) + '. ' + (v.titolo || 'Video');
          b.style.cssText = 'flex:0 0 auto;max-width:165px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;color:#0f172a;cursor:pointer;font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          b.onclick = function () { setPlayer(v); };
          row.appendChild(b);
        });
        body.appendChild(row);
      }
    } else {
      var box = document.createElement('div');
      box.style.cssText = 'text-align:center;padding:18px 14px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:12px;';
      var ic = document.createElement('div');
      ic.textContent = '📹';
      ic.style.cssText = 'font-size:34px;margin-bottom:8px;';
      box.appendChild(ic);
      var msg = document.createElement('p');
      msg.textContent = 'Nessun video YouTube specifico collegato al momento per questo immobile.';
      msg.style.cssText = 'margin:0 0 12px;color:#475569;font-size:13px;';
      box.appendChild(msg);
      var b1 = document.createElement('button');
      b1.type = 'button';
      b1.textContent = '📺 Visita Canale YouTube Immobiliare Giancani';
      b1.style.cssText = 'width:100%;padding:11px;margin-bottom:8px;border:0;border-radius:10px;background:#dc2626;color:#fff;font-weight:700;cursor:pointer;font-size:13px;';
      b1.onclick = function () { open('https://www.youtube.com/@immobiliaregiancani761', 'Canale YouTube Immobiliare Giancani'); };
      box.appendChild(b1);
      var b2 = document.createElement('button');
      b2.type = 'button';
      b2.textContent = '🔄 Sincronizza & Cerca Video su YouTube';
      b2.style.cssText = 'width:100%;padding:10px;border:1px solid #2563eb;border-radius:10px;background:#eff6ff;color:#1d4ed8;font-weight:700;cursor:pointer;font-size:12.5px;';
      b2.onclick = function () { if (typeof window.vpRefreshYouTubeMatch === 'function') window.vpRefreshYouTubeMatch(); };
      box.appendChild(b2);
      body.appendChild(box);
    }
  };

  window.vpRefreshYouTubeMatch = async function () {
    if (!window.vpSession || typeof window.vpPostApi !== 'function') return;
    if (typeof window.mostraToast === 'function') window.mostraToast('🔍 Ricerca video YouTube dal catalogo...');
    try {
      var res = await window.vpPostApi({
        action: 'venditore_youtube_incrocio',
        username: window.vpSession.username,
        password: window.vpSession.password,
        sessionToken: window.vpSession.sessionToken || '',
        idImmobile: (window.vpSession.data && window.vpSession.data.immobile && window.vpSession.data.immobile.id) || '',
        forceSync: true
      });
      if (res && res.ok) {
        window.vpSession.data.youtubeVideos = res.youtubeVideos || [];
        window.vpRenderYouTubeWindow(window.vpSession.data.youtubeVideos, window.vpSession.data.immobile);
        if (typeof window.mostraToast === 'function') {
          window.mostraToast((res.youtubeVideos || []).length ? '🎬 Video YouTube trovato!' : 'Nessun video corrispondente trovato.');
        }
      }
    } catch (e) {
      if (typeof window.mostraToast === 'function') window.mostraToast('Errore ricerca video: ' + e.message);
    }
  };
})();
// — Immobiliare Giancani
