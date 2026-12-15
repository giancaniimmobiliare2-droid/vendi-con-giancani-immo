/* ============================================================================
 * 🎬 FINESTRA MULTI-VIDEO YOUTUBE DELL'IMMOBILE (SOLA VISUALIZZAZIONE CLIENTE)
 * — Immobiliare Giancani
 * ============================================================================ */
(function () {
  'use strict';

  let ytState = {
    videos: [],
    activeIdx: 0
  };

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  window.vpSelectYouTubeVideo = function (idx) {
    const v = ytState.videos[idx];
    if (!v) return;
    ytState.activeIdx = idx;
    const f = document.getElementById('vpYtPlayerFrame');
    if (f) {
      f.src = `https://www.youtube.com/embed/${encodeURIComponent(v.videoId)}?rel=0&modestbranding=1&playsinline=1&controls=1`;
    }
    const tit = document.getElementById('vpYtPlayerTitle');
    if (tit) tit.textContent = v.titolo || 'Video Immobile';
    document.querySelectorAll('.vp-yt-thumb-btn').forEach((b, i) => {
      b.classList.toggle('active', i === idx);
    });
  };

  window.vpOpenActiveYouTubeFull = function () {
    const v = ytState.videos[ytState.activeIdx];
    if (v && typeof window.vpOpenInAppBrowser === 'function') {
      window.vpOpenInAppBrowser(v.watchUrl, v.titolo || 'Video Immobile');
    }
  };

  window.vpRenderYouTubeWindow = function (videos) {
    const card = document.getElementById('vpVideoWindowCard');
    const body = document.getElementById('vpVideoWindowBody');
    if (!card || !body) return;
    card.style.display = 'block';
    ytState.videos = Array.isArray(videos) ? videos : [];
    ytState.activeIdx = 0;

    if (!ytState.videos.length) {
      body.innerHTML =
        `<div class="vp-yt-empty" style="text-align:center;padding:16px 12px;background:#f8fafc;border-radius:12px;">` +
          `<div style="font-size:30px;margin-bottom:6px;">📹</div>` +
          `<p class="muted" style="margin:0 0 10px;">Nessun video YouTube collegato al momento per questo immobile.</p>` +
          `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">` +
            `<button type="button" class="btn-sm" onclick="vpRefreshYouTubeMatch()">🔄 Cerca su YouTube</button>` +
            `<button type="button" class="btn-outline" style="padding:7px 11px;font-size:12px;" onclick="vpOpenInAppBrowser('https://www.youtube.com/@immobiliaregiancani761','Canale YouTube Immobiliare Giancani')">📺 Canale YouTube</button>` +
          `</div>` +
        `</div>`;
      return;
    }

    const v0 = ytState.videos[0];
    const listHtml = ytState.videos.length > 1
      ? `<div class="vp-yt-thumbs">` + ytState.videos.map((v, i) => (
          `<button type="button" class="vp-yt-thumb-btn ${i === 0 ? 'active' : ''}" onclick="vpSelectYouTubeVideo(${i})">` +
            `<img src="${v.thumbnail || ('https://i.ytimg.com/vi/' + v.videoId + '/hqdefault.jpg')}" alt="">` +
            `<span>${i + 1}. ${esc(v.titolo || 'Video')}</span>` +
          `</button>`
        )).join('') + `</div>`
      : '';

    body.innerHTML =
      `<div class="vp-yt-stage"><iframe id="vpYtPlayerFrame" title="Video Immobile YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` +
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;">` +
        `<strong id="vpYtPlayerTitle" style="font-size:13.5px;color:#0f172a;flex:1;"></strong>` +
        `<span class="vp-yt-count">${ytState.videos.length} video</span>` +
      `</div>` +
      listHtml +
      `<button type="button" class="btn-primary" style="margin-top:8px;width:100%;" onclick="vpOpenActiveYouTubeFull()">🎬 Apri Video a Schermo Intero nell'App</button>`;

    window.vpSelectYouTubeVideo(0);
  };

  window.vpRefreshYouTubeMatch = async function () {
    if (!window.vpSession || typeof window.vpPostApi !== 'function') return;
    if (typeof window.mostraToast === 'function') window.mostraToast('🔍 Ricerca video YouTube dal catalogo...');
    try {
      const res = await window.vpPostApi({
        action: 'venditore_youtube_incrocio',
        username: window.vpSession.username,
        password: window.vpSession.password,
        sessionToken: window.vpSession.sessionToken || '',
        idImmobile: window.vpSession.data?.immobile?.id || '',
        forceSync: true
      });
      if (res && res.ok) {
        window.vpSession.data.youtubeVideos = res.youtubeVideos || [];
        window.vpRenderYouTubeWindow(window.vpSession.data.youtubeVideos);
        if (typeof window.mostraToast === 'function') mostraToast(`🎬 Trovati ${(res.youtubeVideos || []).length} video!`);
      }
    } catch (e) {
      if (typeof window.mostraToast === 'function') mostraToast('Errore ricerca video: ' + e.message);
    }
  };
})();
// — Immobiliare Giancani
