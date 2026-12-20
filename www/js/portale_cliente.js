const VP_API_URL = 'https://script.google.com/macros/s/AKfycbwTAyOTWpm3mNGX-DAWbZ7XOtrog52md5-P_jUEHoEhsoXCrJGj_bLClOiDvo5FKUbpWg/exec';
const VP_SESSION_KEY = 'vp_session_v1';

let vpSession = null;
let vpSelectedPhoto = null;
let vpSelectedDataUrl = '';
let vpCooldownInterval = null;
let vpNextAllowedMs = 0;
let vpCachedLogoImg = null;
let vpCachedPhotoSrc = '';
let vpCachedPhotoImg = null;
let vpDoctorCheerTimer = null;
let vpHasUserEdited = false;
let vpComicStep = 0;
let vpSpotlightInterval = null;
let vpCelebComicInterval = null;

const vpEditorState = {
  photoZoom: 1,
  photoX: 0,
  photoY: 0,
  textZoom: 1,
  fontFamily: 'Montserrat',
  textColor: '#ffffff',
  cardColor: '#0f172a',
  accentColor: '#f59e0b',
  cardOpacity: 0.86,
  cardY: 1220,
  cardScale: 1,
  cardInFront: true,
  musicId: 1,
  customDesc: ''
};
let vpAiDescInterval = null;
let vpAiNextAllowedMs = 0;

function vpHexToRgba(hex, alpha) {
  const clean = String(hex || '#0f172a').replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0.05, Math.min(1, Number(alpha) || 0.86)).toFixed(2)})`;
  }
  return hex;
}

function vpEscape(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function vpPostApi(payload) {
  const res = await fetch(VP_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const text = await res.text();
  return JSON.parse(text);
}

function vpPopulateStylesSelect() {
  const sel = document.getElementById('vpStileSelect');
  if (sel && typeof VP_STORY_STYLES !== 'undefined') {
    sel.innerHTML = '';
    VP_STORY_STYLES.forEach((st) => {
      const opt = document.createElement('option');
      opt.value = st.id;
      opt.textContent = st.nome;
      sel.appendChild(opt);
    });
  }

  const fontSel = document.getElementById('vpFontSelect');
  if (fontSel && typeof VP_FONTS !== 'undefined' && Array.isArray(VP_FONTS)) {
    fontSel.innerHTML = '';
    VP_FONTS.forEach((f) => {
      const opt = document.createElement('option');
      opt.value = f.family;
      opt.textContent = `Aa • ${f.nome}`;
      fontSel.appendChild(opt);
    });
    fontSel.value = vpEditorState.fontFamily;
  }

  const palRow = document.getElementById('vpPaletteChips');
  if (palRow && typeof VP_PALETTES !== 'undefined' && Array.isArray(VP_PALETTES)) {
    palRow.innerHTML = VP_PALETTES.map((p, idx) => (
      `<button type="button" class="vp-palette-chip" onclick="vpApplyPalette(${idx})">` +
      `<span class="vp-palette-dot" style="background:${p.cardBg};"></span>` +
      `<span>${vpEscape(p.nome)}</span></button>`
    )).join('');
  }

  const musSel = document.getElementById('vpMusicSelect');
  if (musSel && typeof VP_MUSIC_TRACKS !== 'undefined' && Array.isArray(VP_MUSIC_TRACKS)) {
    musSel.innerHTML = '';
    VP_MUSIC_TRACKS.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `🎵 ${m.nome}`;
      musSel.appendChild(opt);
    });
    musSel.value = String(vpEditorState.musicId || 1);
  }

  vpSyncEditorToInputs();
}

function vpSyncEditorToInputs() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  setVal('vpPhotoZoom', Math.round(vpEditorState.photoZoom * 100));
  setVal('vpTextZoom', Math.round(vpEditorState.textZoom * 100));
  setVal('vpFontSelect', vpEditorState.fontFamily);
  setVal('vpFontColor', vpEditorState.textColor);
  setVal('vpCardColor', vpEditorState.cardColor);
  setVal('vpAccentColor', vpEditorState.accentColor);
  setVal('vpCardY', vpEditorState.cardY);
  setVal('vpCardScale', Math.round(vpEditorState.cardScale * 100));
  setVal('vpCardOpacity', Math.round(vpEditorState.cardOpacity * 100));
  setTxt('lblPhotoZoom', `${Math.round(vpEditorState.photoZoom * 100)}%`);
  setTxt('lblTextZoom', `${Math.round(vpEditorState.textZoom * 100)}%`);
  setTxt('lblCardY', `${Math.round(vpEditorState.cardY)}`);
  setTxt('lblCardScale', `${Math.round(vpEditorState.cardScale * 100)}%`);
  setTxt('lblCardOpacity', `${Math.round(vpEditorState.cardOpacity * 100)}%`);
  const btnLayer = document.getElementById('vpBtnLayerOrder');
  if (btnLayer) btnLayer.textContent = vpEditorState.cardInFront ? '🔼 Livello: Avanti' : '🔽 Livello: Indietro';
}

function vpShowDoctorCheer() {
  const box = document.getElementById('vpEditorDoctorToast');
  if (!box) return;
  const comics = (typeof VP_DOCTOR_COMICS !== 'undefined' && VP_DOCTOR_COMICS.length)
    ? VP_DOCTOR_COMICS
    : [{ expr: 0, text: '«È bellissimo!» 😍' }];
  const cur = comics[vpComicStep % comics.length];
  vpComicStep += 1;
  const docSvg = typeof vpGetHappyDoctorSvg === 'function' ? vpGetHappyDoctorSvg(cur.expr) : '<span>👨‍⚕️</span>';
  box.innerHTML = `${docSvg}<span>${cur.text}</span>`;
  box.style.display = 'flex';
}

function vpScheduleDoctorCheer() {
  if (!vpHasUserEdited) return;
  if (vpDoctorCheerTimer) clearTimeout(vpDoctorCheerTimer);
  vpDoctorCheerTimer = setTimeout(() => {
    vpShowDoctorCheer();
  }, 950);
}

function vpFinishEditingEffect() {
  vpHasUserEdited = true;
  vpRedrawSelectedStory();
  vpShowDoctorCheer();
  mostraToast('👨‍⚕️ Il Dottorino dice: «È bellissimo!»');
}

function vpSyncEditorFromInputs() {
  vpHasUserEdited = true;
  const getVal = (id, fallback) => { const el = document.getElementById(id); return el ? el.value : fallback; };
  vpEditorState.photoZoom = Math.max(0.6, Math.min(2.5, Number(getVal('vpPhotoZoom', 100)) / 100));
  vpEditorState.textZoom = Math.max(0.7, Math.min(1.55, Number(getVal('vpTextZoom', 100)) / 100));
  vpEditorState.fontFamily = getVal('vpFontSelect', 'Montserrat');
  vpEditorState.textColor = getVal('vpFontColor', '#ffffff');
  vpEditorState.cardColor = getVal('vpCardColor', '#0f172a');
  vpEditorState.accentColor = getVal('vpAccentColor', '#f59e0b');
  vpEditorState.cardY = Number(getVal('vpCardY', 1220));
  vpEditorState.cardScale = Math.max(0.78, Math.min(1.12, Number(getVal('vpCardScale', 100)) / 100));
  vpEditorState.cardOpacity = Math.max(0.15, Math.min(1, Number(getVal('vpCardOpacity', 86)) / 100));
  vpSyncEditorToInputs();
  vpRedrawSelectedStory();
  vpScheduleDoctorCheer();
}

function vpPanPhoto(dx, dy) {
  vpHasUserEdited = true;
  vpEditorState.photoX = Math.max(-520, Math.min(520, vpEditorState.photoX + dx));
  vpEditorState.photoY = Math.max(-520, Math.min(520, vpEditorState.photoY + dy));
  vpRedrawSelectedStory();
  vpScheduleDoctorCheer();
}

function vpResetPhoto() {
  vpEditorState.photoX = 0;
  vpEditorState.photoY = 0;
  vpEditorState.photoZoom = 1;
  vpSyncEditorToInputs();
  vpHasUserEdited = true;
  vpRedrawSelectedStory();
  vpScheduleDoctorCheer();
}

function vpOnStyleChange() {
  const selId = document.getElementById('vpStileSelect')?.value;
  const styles = (typeof VP_STORY_STYLES !== 'undefined' && Array.isArray(VP_STORY_STYLES)) ? VP_STORY_STYLES : [];
  const style = styles.find((s) => String(s.id) === String(selId));
  if (style) {
    vpEditorState.cardY = style.layout === 'top_card' ? 230 : (style.layout === 'split' ? 1290 : 1220);
    if (style.textColor) vpEditorState.textColor = style.textColor;
    if (style.accentColor) vpEditorState.accentColor = style.accentColor;
    if (/^#[0-9a-fA-F]{6}$/.test(style.bgColor || '')) vpEditorState.cardColor = style.bgColor;
    vpSyncEditorToInputs();
  }
  vpHasUserEdited = true;
  vpRedrawSelectedStory();
  vpScheduleDoctorCheer();
}

function vpStepStyle(delta) {
  const sel = document.getElementById('vpStileSelect');
  if (!sel || !sel.options.length) return;
  const len = sel.options.length;
  sel.selectedIndex = (sel.selectedIndex + delta + len) % len;
  vpOnStyleChange();
}

function vpApplyPalette(idx) {
  if (typeof VP_PALETTES === 'undefined' || !VP_PALETTES[idx]) return;
  vpHasUserEdited = true;
  const p = VP_PALETTES[idx];
  vpEditorState.cardColor = p.cardBg;
  vpEditorState.textColor = p.textColor;
  vpEditorState.accentColor = p.accentColor;
  vpSyncEditorToInputs();
  vpRedrawSelectedStory();
  vpScheduleDoctorCheer();
  mostraToast(`Palette "${p.nome}" applicata`);
}

function vpToggleLayerOrder() {
  vpHasUserEdited = true;
  vpEditorState.cardInFront = !vpEditorState.cardInFront;
  vpSyncEditorToInputs();
  vpRedrawSelectedStory();
  vpScheduleDoctorCheer();
}

function vpGetSelectedMusic() {
  const sel = document.getElementById('vpMusicSelect');
  const tracks = (typeof VP_MUSIC_TRACKS !== 'undefined' && Array.isArray(VP_MUSIC_TRACKS)) ? VP_MUSIC_TRACKS : [];
  const val = sel ? sel.value : vpEditorState.musicId;
  return tracks.find((t) => String(t.id) === String(val)) || tracks[0] || null;
}

function vpOnMusicSelect() {
  const track = vpGetSelectedMusic();
  if (!track) return;
  vpEditorState.musicId = track.id;
  const audio = document.getElementById('vpEditorAudio');
  const btn = document.getElementById('vpBtnPlayMusic');
  if (audio && !audio.paused) {
    audio.src = track.file;
    audio.play().catch(() => {});
    if (btn) btn.textContent = '⏹️ Ferma';
  }
}

function vpToggleEditorMusic() {
  const audio = document.getElementById('vpEditorAudio');
  const btn = document.getElementById('vpBtnPlayMusic');
  const track = vpGetSelectedMusic();
  if (!audio || !track) return;
  if (audio.paused) {
    if (!audio.src || audio.src.indexOf(track.file.replace('./', '')) === -1) {
      audio.src = track.file;
    }
    audio.loop = true;
    audio.play().then(() => {
      if (btn) btn.textContent = '⏹️ Ferma';
      mostraToast(`Riproduzione: ${track.nome}`);
    }).catch(() => mostraToast('Tocca di nuovo per avviare audio'));
  } else {
    audio.pause();
    if (btn) btn.textContent = '▶️ Ascolta';
  }
}

function vpAttachCanvasDrag() {
  const canvas = document.getElementById('vpStoryCanvas');
  if (!canvas || canvas.dataset.dragBound) return;
  canvas.dataset.dragBound = '1';
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const scaleRatio = 1080 / Math.max(1, canvas.clientWidth);
    const dx = (e.clientX - lastX) * scaleRatio;
    const dy = (e.clientY - lastY) * scaleRatio;
    lastX = e.clientX;
    lastY = e.clientY;
    vpPanPhoto(dx, dy);
  });
  const endDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
}

function vpFormatCountdown(ms) {
  const totSec = Math.max(0, Math.ceil(ms / 1000));
  const h = String(Math.floor(totSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totSec % 3600) / 60)).padStart(2, '0');
  const s = String(totSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function vpStartTimer(cooldown) {
  if (vpCooldownInterval) clearInterval(vpCooldownInterval);
  if (vpAiDescInterval) clearInterval(vpAiDescInterval);
  if (vpSpotlightInterval) clearInterval(vpSpotlightInterval);
  if (vpCelebComicInterval) clearInterval(vpCelebComicInterval);
  const banner = document.getElementById('vpCooldownBanner');
  const btn = document.getElementById('btnVpPubblica');
  const rem = Number((cooldown && cooldown.remainingMs) || 0);
  vpNextAllowedMs = rem > 0 ? (Date.now() + rem) : 0;

  function tick() {
    const left = vpNextAllowedMs ? Math.max(0, vpNextAllowedMs - Date.now()) : 0;
    if (banner && typeof window.vpRenderCooldownDoctor === 'function') {
      window.vpRenderCooldownDoctor(banner, left, vpNextAllowedMs, vpFormatCountdown);
    } else if (banner) {
      banner.className = left > 0 ? 'vp-cooldown-banner locked' : 'vp-cooldown-banner';
      banner.textContent = left > 0 ? `⏳ Pausa 4 ore — Prossima storia tra ${vpFormatCountdown(left)}` : '🟢 Puoi pubblicare ora 1 storia!';
    }
    if (btn) {
      btn.disabled = left > 0;
      btn.style.opacity = left > 0 ? '0.55' : '1';
    }
    if (left <= 0 && vpCooldownInterval) {
      clearInterval(vpCooldownInterval);
      vpCooldownInterval = null;
    }
  }

  tick();
  if (rem > 0) {
    if (typeof window.vpScheduleCooldownNotifications === 'function') {
      window.vpScheduleCooldownNotifications(vpNextAllowedMs);
    }
    vpCooldownInterval = setInterval(tick, 1000);
  }
}

function vpStartPortalSpotlight() {
  if (vpSpotlightInterval) clearInterval(vpSpotlightInterval);
  const pills = document.querySelectorAll('#vpPortaliGrid .vp-portal-pill');
  if (!pills.length) return;
  let idx = 0;
  pills.forEach((el) => el.classList.remove('vp-portal-spotlight'));
  pills[0].classList.add('vp-portal-spotlight');
  vpSpotlightInterval = setInterval(() => {
    const curPills = document.querySelectorAll('#vpPortaliGrid .vp-portal-pill');
    if (!curPills.length) return;
    curPills.forEach((el) => el.classList.remove('vp-portal-spotlight'));
    idx = (idx + 1) % curPills.length;
    curPills[idx].classList.add('vp-portal-spotlight');
  }, 1800);
}

let vpLastBrowserUrl = '';

function vpOpenInAppBrowser(url, title) {
  if (!url) return false;
  vpLastBrowserUrl = url;
  // I social e i portali esterni bloccano l'iframe su Android WebView (X-Frame-Options/CSP):
  // apriamo direttamente nel browser di sistema / app nativa con link reale + fallback window.open
  const isGasInternal = url.indexOf('script.google.com') !== -1;
  if (!isGasInternal) {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (_) {
      window.open(url, '_blank', 'noopener');
    }
    if (typeof mostraToast === 'function') mostraToast('🌐 Apertura ' + (title || 'pagina') + '...');
    return false;
  }
  const modal = document.getElementById('vpInAppBrowserModal');
  const frame = document.getElementById('vpInAppBrowserFrame');
  const titleEl = document.getElementById('vpBrowserTitle');
  const hostEl = document.getElementById('vpBrowserHost');
  const extEl = document.getElementById('vpBrowserExtLink');
  const propEl = document.getElementById('vpBrowserPropName');
  const imm = (vpSession && vpSession.data && vpSession.data.immobile) ? vpSession.data.immobile : {};
  if (!modal || !frame) {
    window.open(url, '_blank', 'noopener');
    return false;
  }
  if (titleEl) titleEl.textContent = title || 'Vetrina Immobiliare Giancani';
  try {
    if (hostEl) hostEl.textContent = new URL(url).hostname;
  } catch (e) {
    if (hostEl) hostEl.textContent = url;
  }
  if (extEl) extEl.href = url;
  if (propEl) propEl.textContent = imm.indirizzo || imm.id || 'il tuo immobile';
  frame.src = url;
  modal.style.display = 'flex';
  return false;
}

function vpCloseInAppBrowser() {
  const modal = document.getElementById('vpInAppBrowserModal');
  const frame = document.getElementById('vpInAppBrowserFrame');
  if (modal) modal.style.display = 'none';
  if (frame) frame.src = 'about:blank';
}

function vpReloadInAppBrowser() {
  const frame = document.getElementById('vpInAppBrowserFrame');
  if (frame && vpLastBrowserUrl) {
    frame.src = vpLastBrowserUrl;
    mostraToast('Ricaricamento pagina...');
  }
}

function vpCopyPropertyForSearch() {
  const imm = (vpSession && vpSession.data && vpSession.data.immobile) ? vpSession.data.immobile : {};
  const txt = imm.indirizzo || imm.id || 'Immobiliare Giancani';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => mostraToast(`Copiato "${txt}" per la ricerca!`));
  } else {
    mostraToast(`Cerca: ${txt}`);
  }
}

function vpToggleViewsInfo() {
  const panel = document.getElementById('vpCounterInfoPanel');
  if (!panel) return;
  if (panel.style.display === 'block') {
    panel.style.display = 'none';
    return;
  }
  if (typeof vpAnimate3dChart === 'function') vpAnimate3dChart();
  const imm = (vpSession && vpSession.data && vpSession.data.immobile) ? vpSession.data.immobile : {};
  const msgWa = encodeURIComponent(`Salve Immobiliare Giancani, vorrei vedere o avere informazioni sulle pubblicazioni e visualizzazioni del mio immobile ${imm.indirizzo || ''} (Rif: ${imm.id || ''}).`);
  const portaliHtml = (typeof VP_PORTALI_UFFICIALI !== 'undefined' && Array.isArray(VP_PORTALI_UFFICIALI))
    ? VP_PORTALI_UFFICIALI.map((p) => (
      `<button type="button" class="btn-outline" style="padding:7px 10px; font-size:12px;" onclick="vpOpenInAppBrowser('${vpEscape(p.url)}', '${vpEscape(p.nome)}')">🌐 ${vpEscape(p.nome)}</button>`
    )).join('')
    : '';
  panel.innerHTML =
    `<strong style="display:block; margin-bottom:6px; color:#0f172a;">📲 Vedi le Schede Live o Chiedi Informazioni:</strong>` +
    `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">${portaliHtml}</div>` +
    `<div style="display:flex; flex-wrap:wrap; gap:8px;">` +
    `<a class="btn-wa" style="padding:9px 12px; font-size:12.5px;" href="https://wa.me/393201667156?text=${msgWa}" target="_blank" rel="noopener">💬 Prendi Informazioni su WhatsApp</a>` +
    `<a class="btn-outline" style="padding:9px 12px; font-size:12.5px;" href="tel:+393201667156">📞 Chiama 320 166 7156</a>` +
    `</div>`;
  panel.style.display = 'block';
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function vpRenderPortaliAndCounter(imm) {
  const grid = document.getElementById('vpPortaliGrid');
  const cntEl = document.getElementById('vpPortaliCount');
  if (grid && typeof VP_PORTALI_UFFICIALI !== 'undefined' && Array.isArray(VP_PORTALI_UFFICIALI)) {
    if (cntEl) cntEl.textContent = String(VP_PORTALI_UFFICIALI.length);
    grid.innerHTML = VP_PORTALI_UFFICIALI.map((p) => {
      let extraLinks = '';
      if (p.profiloUrl) {
        extraLinks += `<button type="button" style="background:none;border:0;padding:0;font-size:10.5px; color:#0e7490; font-weight:700; display:inline-block; margin-top:3px; cursor:pointer;" onclick="event.stopPropagation(); vpOpenInAppBrowser('${vpEscape(p.profiloUrl)}', '${vpEscape(p.nome)} — Profilo')">👤 Profilo agenzia</button>`;
      }
      if (p.enUrl) {
        extraLinks += `<button type="button" style="background:none;border:0;padding:0;font-size:10.5px; color:#0e7490; font-weight:700; display:inline-block; margin-top:3px; cursor:pointer;" onclick="event.stopPropagation(); vpOpenInAppBrowser('${vpEscape(p.enUrl)}', '${vpEscape(p.nome)} — EN')">🇬🇧 Versione Inglese</button>`;
      }
      const logo = typeof window.vpBrandLogoHtml === 'function' ? window.vpBrandLogoHtml(p, 26) : '';
      return (
        `<div class="vp-portal-pill" role="button" tabindex="0" onclick="vpOpenInAppBrowser('${vpEscape(p.url)}', '${vpEscape(p.nome)}')">` +
        `<div style="display:flex; align-items:center; gap:8px; cursor:pointer;">` +
        logo +
        `<div style="min-width:0; flex:1;"><strong>${vpEscape(p.nome)}</strong><span>${vpEscape(p.paese)} • ${vpEscape(p.tipo || 'Scheda Live')}</span></div>` +
        `</div>${extraLinks}</div>`
      );
    }).join('');
  }
  if (typeof window.initPortaliSocialDirectory === 'function') {
    window.initPortaliSocialDirectory('vpPortaliSocialDirectory');
  }

  if (typeof vpCalcolaVisualizzazioniStimate === 'function' && typeof vpAnimateCounter === 'function') {
    const pCount = Number((imm && imm.pubCount) || 0);
    const pBonus = Number((imm && imm.pubBonusViews) || 0);
    const val = vpCalcolaVisualizzazioniStimate(imm && imm.firstPubIso, (imm && imm.id) || 'giancani', pCount, pBonus);
    vpAnimateCounter('vpViewsCounter', val);
    if (typeof vpInitViewsChart === 'function') {
      vpInitViewsChart((imm && imm.id) || 'giancani', val);
    }
    const subEl = document.getElementById('vpViewsSub');
    if (subEl) {
      subEl.textContent = '👆 Tocca qui per vedere le schede live o prendere informazioni — Immobiliare Giancani';
    }
  }
  vpStartPortalSpotlight();
}

function vpShowFoldersScreen() {
  if (!vpSession || !vpSession.data) return;
  const list = vpSession.data.immobiliList || [];
  const fBox = document.getElementById('vpFoldersBox');
  const fGrid = document.getElementById('vpFoldersGrid');
  const area = document.getElementById('vpAreaImmobile');
  if (!fBox || !fGrid || !list.length) return;

  if (area) area.style.display = 'none';
  fBox.style.display = 'block';
  fGrid.innerHTML = list.map((it) => {
    const can = it.cooldown && it.cooldown.canPublish;
    const stato = can ? '🟢 Pronto ora' : `⏳ Pausa (${vpFormatCountdown(it.cooldown.remainingMs)})`;
    return (
      `<button type="button" class="vp-folder-card" onclick="vpSelectPropertyFolder('${vpEscape(it.id)}')">` +
      `<strong>📁 ${vpEscape(it.indirizzo)}</strong>` +
      `<span style="font-size:12px; color:#334155;">💰 ${vpEscape(it.prezzo)} • 📐 ${vpEscape(it.superficie)}</span>` +
      `<span style="font-size:11.5px; font-weight:800; color:${can ? '#059669' : '#dc2626'};">${stato}</span>` +
      `</button>`
    );
  }).join('');
}

async function vpSelectPropertyFolder(idImmobile) {
  if (!vpSession) return;
  mostraToast('Apertura cartella immobile...');
  try {
    const res = await vpPostApi({
      action: 'venditore_login',
      username: vpSession.username,
      password: vpSession.password,
      sessionToken: vpSession.sessionToken || '',
      idImmobile: idImmobile
    });
    if (res && res.ok) {
      vpSelectedPhoto = null;
      vpSelectedDataUrl = '';
      vpApplySessionUI(res, { username: vpSession.username, password: vpSession.password }, true);
    }
  } catch (e) {
    mostraToast('Errore apertura cartella: ' + e.message);
  }
}

function vpShowCelebration(res) {
  const card = document.getElementById('vpCelebrationCard');
  const docSlot = document.getElementById('vpDoctorSlot');
  const linksBox = document.getElementById('vpCelebLinks');
  if (!card) return;

  if (docSlot && typeof vpGetHappyDoctorSvg === 'function') {
    if (vpCelebComicInterval) clearInterval(vpCelebComicInterval);
    let cIdx = 0;
    const comics = (typeof VP_DOCTOR_COMICS !== 'undefined' && VP_DOCTOR_COMICS.length)
      ? VP_DOCTOR_COMICS
      : [{ expr: 0, text: '«È bellissimo!» 😍✨' }];
    const renderDoc = () => {
      const c = comics[cIdx % comics.length];
      docSlot.innerHTML = vpGetHappyDoctorSvg(c.expr);
      const bub = document.getElementById('vpCelebBubble');
      if (bub) bub.textContent = `👨‍⚕️ ${c.text}`;
      cIdx += 1;
    };
    renderDoc();
    vpCelebComicInterval = setInterval(renderDoc, 2600);
  }
  const links = (res && res.links) || {};
  if (linksBox) {
    linksBox.innerHTML =
      `<a href="${vpEscape(links.facebook || 'https://www.facebook.com/immobiliaregiancani.it')}" onclick="return vpOpenInAppBrowser(this.href, 'Facebook Immobiliare Giancani')">📘 Vedi Facebook</a>` +
      `<a href="${vpEscape(links.instagram || 'https://www.instagram.com/giancani_immobiliare/')}" onclick="return vpOpenInAppBrowser(this.href, 'Instagram @giancani_immobiliare')">📸 Vedi Instagram</a>` +
      `<a href="${vpEscape(links.threads || 'https://www.threads.com/@giancani_immobiliare')}" onclick="return vpOpenInAppBrowser(this.href, 'Threads @giancani_immobiliare')">🧵 Vedi Threads</a>` +
      `<a href="https://m.me/immobiliaregiancani.it" onclick="return vpOpenInAppBrowser(this.href, 'Messenger Immobiliare Giancani')">💬 Messenger</a>` +
      `<a href="https://www.immobiliaregiancani.it" onclick="return vpOpenInAppBrowser(this.href, 'Sito Immobiliare Giancani')">🏠 Sito Agenzia</a>`;
  }

  card.style.display = 'block';
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (typeof vpStartFireworks === 'function') vpStartFireworks('vpCelebCanvas');
  if (res && res.socialPublications && typeof window.vpRenderSocialPublications === 'function') {
    window.vpRenderSocialPublications(res.socialPublications, (vpSession && vpSession.data && vpSession.data.immobile) || {});
  }
  const chosenTrack = vpGetSelectedMusic();
  const edAudio = document.getElementById('vpEditorAudio');
  if (chosenTrack && edAudio) {
    edAudio.src = chosenTrack.file;
    edAudio.loop = true;
    edAudio.play().catch(() => {
      if (typeof vpPlayHappyMusic === 'function') vpPlayHappyMusic();
    });
  } else if (typeof vpPlayHappyMusic === 'function') {
    vpPlayHappyMusic();
  }
}

function vpApplySessionUI(data, creds, forceOpenProperty) {
  vpSession = {
    username: (creds && creds.username) || (data.cliente && data.cliente.username) || '',
    password: (creds && creds.password) || '',
    sessionToken: data.sessionToken || (vpSession && vpSession.sessionToken) || '',
    data: data
  };
  window.vpSession = vpSession;
  if (typeof window.incRefreshHub === 'function') { try { window.incRefreshHub(); } catch (_) {} }
  if (vpSession.password) {
    localStorage.setItem(VP_SESSION_KEY, JSON.stringify({ username: vpSession.username, password: vpSession.password }));
  }

  const secEmailEl = document.getElementById('vpSecEmail');
  if (secEmailEl && data.cliente && data.cliente.email) {
    secEmailEl.value = data.cliente.email;
  }

  const loginBox = document.getElementById('vpLoginBox');
  const foldersBox = document.getElementById('vpFoldersBox');
  const area = document.getElementById('vpAreaImmobile');
  const backFoldersBtn = document.getElementById('vpBtnBackFolders');
  if (loginBox) loginBox.style.display = 'none';

  const multiCount = (data.immobiliList || []).length;
  if (backFoldersBtn) backFoldersBtn.style.display = multiCount > 1 ? 'inline-flex' : 'none';

  if (multiCount > 1 && !forceOpenProperty) {
    vpShowFoldersScreen();
    return;
  }

  if (foldersBox) foldersBox.style.display = 'none';
  if (area) area.style.display = 'flex';

  const imm = data.immobile || {};
  const cli = data.cliente || {};
  const titleEl = document.getElementById('vpImmobileTitle');
  const badgeEl = document.getElementById('vpClienteBadge');
  const infoEl = document.getElementById('vpImmobileInfo');

  if (titleEl) titleEl.textContent = imm.indirizzo || 'Il Tuo Immobile';
  if (badgeEl) badgeEl.textContent = `${cli.nome || ''} • Rif: ${imm.id || 'N/D'}`;
  if (infoEl) {
    infoEl.innerHTML =
      `<div><strong>💰 Prezzo:</strong> ${vpEscape(imm.prezzo || 'Trattativa Riservata')} &nbsp;|&nbsp; <strong>📐 Superficie:</strong> ${vpEscape(imm.superficie || '120 metri quadri')}</div>` +
      `<div style="margin-top:6px;"><strong>📝 Descrizione Immobile:</strong><br>${vpEscape(imm.descrizioneF || 'Immobile selezionato — Immobiliare Giancani')}</div>`;
  }

  const mediaBadge = document.getElementById('vpMediaCountBadge');
  const mediaLen = (data.mediaList || []).length;
  if (mediaBadge) mediaBadge.textContent = `${mediaLen} file`;
  if (typeof vpUpdatePendingMediaNotice === 'function') {
    vpUpdatePendingMediaNotice(Number(data.pendingMediaCount || 0));
  }

  vpPopulateStylesSelect();
  vpEditorState.customDesc = imm.descrizioneAi || '';
  vpUpdateDescPreviewUi();
  vpStartAiDescTimer(data.aiDescCooldown);
  if (typeof window.vpRenderYouTubeWindow === 'function') {
    window.vpRenderYouTubeWindow(data.youtubeVideos || [], imm);
  }
  if (typeof window.vpRenderVisiteFisiche === 'function') {
    window.vpRenderVisiteFisiche(data.physicalVisits || {}, imm);
  }
  if (typeof window.vpRenderSocialPublications === 'function') {
    window.vpRenderSocialPublications(data.socialPublications || {}, imm);
  }
  vpRenderMediaGrid();
  vpStartTimer(data.cooldown);
  vpRenderPortaliAndCounter(imm);
}

function vpGetActiveDescription(imm) {
  const custom = String(vpEditorState.customDesc || '').trim();
  if (custom) return custom;
  return String((imm && imm.descrizioneF) || 'Opportunità immobiliare selezionata.').trim();
}

function vpUpdateDescPreviewUi() {
  const imm = (vpSession && vpSession.data && vpSession.data.immobile) ? vpSession.data.immobile : {};
  const preview = document.getElementById('vpActiveDescPreview');
  const resetBtn = document.getElementById('btnVpResetDesc');
  const isCustom = !!String(vpEditorState.customDesc || '').trim();
  if (preview) {
    const tag = isCustom ? '🤖 Testo AI attivo:' : '📝 Testo base immobile:';
    preview.innerHTML = `<strong>${tag}</strong> ${vpEscape(vpGetActiveDescription(imm))}`;
  }
  if (resetBtn) {
    resetBtn.style.display = isCustom ? 'inline-flex' : 'none';
  }
}

function vpStartAiDescTimer(cooldown) {
  if (vpAiDescInterval) clearInterval(vpAiDescInterval);
  const timerEl = document.getElementById('vpAiDescTimer');
  const btn = document.getElementById('btnVpAiDesc');
  const rem = Number((cooldown && cooldown.remainingMs) || 0);
  vpAiNextAllowedMs = rem > 0 ? (Date.now() + rem) : 0;

  function tickAi() {
    const left = vpAiNextAllowedMs ? Math.max(0, vpAiNextAllowedMs - Date.now()) : 0;
    if (left > 0) {
      const totSec = Math.ceil(left / 1000);
      const mm = String(Math.floor(totSec / 60)).padStart(2, '0');
      const ss = String(totSec % 60).padStart(2, '0');
      if (timerEl) {
        timerEl.style.color = '#991b1b';
        timerEl.textContent = `⏳ Prossima descrizione AI tra ${mm}:${ss} (limite 1 volta ogni 15 min)`;
      }
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.55';
      }
    } else {
      if (timerEl) {
        timerEl.style.color = '#166534';
        timerEl.textContent = "🟢 Pronto: puoi generare una variante AI (senza modificare l'originale).";
      }
      if (btn) {
        btn.disabled = false;
        btn.style.opacity = '1';
      }
      if (vpAiDescInterval) {
        clearInterval(vpAiDescInterval);
        vpAiDescInterval = null;
      }
    }
  }

  tickAi();
  if (rem > 0) {
    vpAiDescInterval = setInterval(tickAi, 1000);
  }
}

async function vpRiformulaDescrizioneConAI() {
  if (!vpSession) return;
  if (vpAiNextAllowedMs && Date.now() < vpAiNextAllowedMs) {
    mostraToast('Puoi cambiare descrizione con AI 1 volta ogni 15 minuti.');
    return;
  }
  const btn = document.getElementById('btnVpAiDesc');
  if (btn) btn.disabled = true;
  mostraToast('✨ AI al lavoro per creare una nuova descrizione...');
  try {
    const res = await vpPostApi({
      action: 'venditore_ai_descrizione',
      username: vpSession.username,
      password: vpSession.password,
      sessionToken: vpSession.sessionToken || '',
      idImmobile: vpSession.data?.immobile?.id || ''
    });
    if (!res || !res.ok) {
      if (res && res.cooldown) {
        vpStartAiDescTimer({ remainingMs: res.remainingMs });
      }
      mostraToast((res && res.error) || 'AI non disponibile al momento.');
      return;
    }
    vpEditorState.customDesc = res.descrizioneAi || '';
    if (vpSession.data && vpSession.data.immobile) {
      vpSession.data.immobile.descrizioneAi = vpEditorState.customDesc;
    }
    vpUpdateDescPreviewUi();
    vpStartAiDescTimer(res.aiDescCooldown);
    vpHasUserEdited = true;
    vpRedrawSelectedStory();
    vpShowDoctorCheer();
    mostraToast('✨ Nuova descrizione AI applicata alla grafica!');
  } catch (e) {
    mostraToast('Errore connessione AI: ' + e.message);
  } finally {
    if (btn && (!vpAiNextAllowedMs || Date.now() >= vpAiNextAllowedMs)) {
      btn.disabled = false;
    }
  }
}

function vpRipristinaDescrizioneOriginale() {
  vpEditorState.customDesc = '';
  vpUpdateDescPreviewUi();
  vpRedrawSelectedStory();
  mostraToast('↩️ Ripristinata descrizione originale');
}

async function vpLogin() {
  const user = (document.getElementById('vpUser')?.value || '').trim();
  const pass = (document.getElementById('vpPass')?.value || '').trim();
  const errEl = document.getElementById('vpLoginErr');
  if (errEl) errEl.style.display = 'none';

  if (!user || !pass) {
    if (errEl) {
      errEl.textContent = 'Inserisci username e password.';
      errEl.style.display = 'block';
    }
    return;
  }

  mostraToast('Verifica credenziali immobile...');
  try {
    const res = await vpPostApi({ action: 'venditore_login', username: user, password: pass });
    if (!res || !res.ok) {
      if (errEl) {
        errEl.textContent = (res && res.error) || 'Accesso negato.';
        errEl.style.display = 'block';
      }
      return;
    }
    vpApplySessionUI(res, { username: user, password: pass });
    mostraToast('Accesso eseguito!');
  } catch (e) {
    if (errEl) {
      errEl.textContent = 'Errore di connessione: ' + e.message;
      errEl.style.display = 'block';
    }
  }
}

function vpLogout() {
  vpSession = null;
  window.vpSession = null;
  vpSelectedPhoto = null;
  vpSelectedDataUrl = '';
  localStorage.removeItem(VP_SESSION_KEY);
  if (vpCooldownInterval) clearInterval(vpCooldownInterval);
  if (vpAiDescInterval) clearInterval(vpAiDescInterval);
  if (vpSpotlightInterval) clearInterval(vpSpotlightInterval);
  if (vpCelebComicInterval) clearInterval(vpCelebComicInterval);
  if (typeof vpStopHappyMusic === 'function') vpStopHappyMusic();
  const loginBox = document.getElementById('vpLoginBox');
  const foldersBox = document.getElementById('vpFoldersBox');
  const area = document.getElementById('vpAreaImmobile');
  const celeb = document.getElementById('vpCelebrationCard');
  if (loginBox) loginBox.style.display = 'block';
  if (foldersBox) foldersBox.style.display = 'none';
  if (area) area.style.display = 'none';
  if (celeb) celeb.style.display = 'none';
  mostraToast('Disconnesso');
}

function vpRenderMediaGrid() {
  const grid = document.getElementById('vpMediaGrid');
  const mediaBadge = document.getElementById('vpMediaCountBadge');
  if (!grid || !vpSession) return;
  const list = vpSession.data.mediaList || [];
  if (mediaBadge) mediaBadge.textContent = `${list.length} file`;
  if (!list.length) {
    grid.innerHTML = '<p class="muted" style="grid-column:1/-1;">Nessuna foto o video ancora presente. Usa "Allega Foto/Video" qui sopra per caricare il primo file!</p>';
    vpDrawStoryCanvas(null);
    return;
  }

  grid.innerHTML = '';
  let firstImageIdx = -1;
  list.forEach((item, idx) => {
    if (item.type === 'image' && firstImageIdx === -1) firstImageIdx = idx;
    const card = document.createElement('div');
    card.className = 'vp-media-item' + (vpSelectedPhoto && vpSelectedPhoto.url === item.url ? ' selected' : '');
    const badge = item.type === 'video' ? '🎬 Video' : '🖼️ Foto';
    card.innerHTML =
      `<img src="${vpEscape(item.thumbUrl || item.url)}" alt="${vpEscape(item.name)}" loading="lazy">` +
      `<span>${badge} • ${vpEscape(item.name)}</span>`;
    card.onclick = () => {
      if (item.type === 'video') {
        window.open(item.url, '_blank', 'noopener');
        mostraToast('Apertura video immobile...');
      } else {
        vpSelectPhoto(idx);
      }
    };
    grid.appendChild(card);
  });

  if (!vpSelectedPhoto && firstImageIdx !== -1) {
    vpSelectPhoto(firstImageIdx);
  }
}

async function vpSelectPhoto(idx) {
  if (!vpSession) return;
  const list = vpSession.data.mediaList || [];
  const item = list[idx];
  if (!item || item.type !== 'image') return;
  vpSelectedPhoto = item;
  vpRenderMediaGrid();

  mostraToast('Preparazione grafica 9:16...');
  try {
    const res = await vpPostApi({
      action: 'venditore_media_base64',
      username: vpSession.username,
      password: vpSession.password,
      sessionToken: vpSession.sessionToken || '',
      idImmobile: vpSession.data?.immobile?.id || '',
      fileId: item.fileId || '',
      url: item.url || ''
    });
    if (res && res.ok && res.dataUrl) {
      vpSelectedDataUrl = res.dataUrl;
      vpDrawStoryCanvas(res.dataUrl);
      return;
    }
  } catch (e) {}

  vpSelectedDataUrl = item.url;
  vpDrawStoryCanvas(item.url);
}

function vpRedrawSelectedStory() {
  vpDrawStoryCanvas(vpSelectedDataUrl || null);
}

function vpWrapText(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function vpDrawStoryCanvas(imgSrc) {
  const canvas = document.getElementById('vpStoryCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1920;

  const selId = document.getElementById('vpStileSelect')?.value;
  const styles = (typeof VP_STORY_STYLES !== 'undefined' && Array.isArray(VP_STORY_STYLES)) ? VP_STORY_STYLES : [];
  const style = styles.find((s) => String(s.id) === String(selId)) || styles[0] || {
    nome: 'Luxury Glass',
    bgColor: '#0f172a',
    cardBg: 'rgba(15, 23, 42, 0.82)',
    accentColor: '#cfa853',
    textColor: '#ffffff',
    badgeText: 'IN VENDITA',
    layout: 'bottom_glass'
  };

  function paintFrame(photoImg, logoImg) {
    if (style.layout === 'collage_5foto_editorial') {
      const imm = (vpSession && vpSession.data && vpSession.data.immobile) ? vpSession.data.immobile : {};
      const forest = '#1c352d';
      const forestSoft = '#2f483f';
      ctx.fillStyle = '#f4f2ed';
      ctx.fillRect(0, 0, W, H);

      const zonaH = (imm.indirizzo || 'IMMOBILE ESCLUSIVO').toUpperCase().slice(0, 18);
      ctx.textAlign = 'left';
      ctx.fillStyle = forest;
      ctx.font = '900 54px "Montserrat", sans-serif';
      ctx.fillText(zonaH, 40, 88);
      ctx.fillStyle = forestSoft;
      ctx.font = '600 28px "Montserrat", sans-serif';
      ctx.fillText('Spazio, luce e panorama • Proposta esclusiva', 40, 128);

      // Logo Immobiliare Giancani in alto a destra
      if (logoImg) {
        const lw = 285;
        const lh = Math.min(100, (logoImg.height / logoImg.width) * lw);
        ctx.drawImage(logoImg, W - lw - 34, 30, lw, lh);
      }

      const drawCell = (img, x, y, cw, ch, zoomMul = 1.0) => {
        if (!img) { ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x, y, cw, ch); return; }
        const sc = Math.max(cw / img.width, ch / img.height) * zoomMul;
        const dw = img.width * sc;
        const dh = img.height * sc;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, cw, ch);
        ctx.clip();
        ctx.drawImage(img, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
        ctx.restore();
      };
      drawCell(photoImg, 30, 160, W - 60, 514, vpEditorState.photoZoom || 1);
      // Badge SI VENDE ben visibile in alto a sinistra sulla Hero
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(48, 178, 224, 62, 31);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px "Montserrat", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SI VENDE', 160, 220);
      ctx.restore();
      const cw = (W - 72) / 2;
      const ch = 272;
      drawCell(photoImg, 30, 686, cw, ch, (vpEditorState.photoZoom || 1) * 1.12);
      drawCell(photoImg, 30 + cw + 12, 686, cw, ch, (vpEditorState.photoZoom || 1) * 1.24);
      drawCell(photoImg, 30, 970, cw, ch, (vpEditorState.photoZoom || 1) * 1.18);
      drawCell(photoImg, 30 + cw + 12, 970, cw, ch, (vpEditorState.photoZoom || 1) * 1.3);

      const barY = 1264;
      ctx.fillStyle = forest;
      ctx.fillRect(0, barY, W, 168);
      const supTxt = String(imm.superficie || '120 metri quadri').replace(/\b(?:mq\.?|m²|m2)\b/gi, 'metri quadri');
      const cols = [
        [supTxt.slice(0, 18), 'SUPERFICIE'],
        [String(imm.prezzo || 'Tratt. Riservata').slice(0, 16), 'PREZZO'],
        ['IN VENDITA', 'STATO']
      ];
      [42, 410, 760].forEach((cx, i) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = cols[i][0].length > 12 ? '900 30px "Montserrat", sans-serif' : '900 38px "Montserrat", sans-serif';
        ctx.fillText(cols[i][0], cx, barY + 76);
        ctx.fillStyle = '#d1fae5';
        ctx.font = '700 20px "Montserrat", sans-serif';
        ctx.fillText(cols[i][1], cx, barY + 122);
      });

      ctx.fillStyle = forest;
      ctx.font = '900 34px "Montserrat", sans-serif';
      ctx.fillText((imm.indirizzo || 'Opportunità Immobiliare').slice(0, 34), 40, barY + 236);
      ctx.fillStyle = '#1f2937';
      ctx.font = '500 28px "Montserrat", sans-serif';
      const dLines = vpWrapText(ctx, vpGetActiveDescription(imm), W - 80, 5);
      dLines.forEach((ln, idx) => ctx.fillText(ln, 40, barY + 288 + idx * 42));
      ctx.fillStyle = forest;
      ctx.font = '900 28px "Montserrat", sans-serif';
      ctx.fillText('— Immobiliare Giancani', 40, H - 48);
      ctx.textAlign = 'right';
      ctx.font = '700 21px "Montserrat", sans-serif';
      ctx.fillText('www.immobiliaregiancani.it  •  320 166 7156', W - 40, H - 48);
      ctx.textAlign = 'left';
      return;
    }

    ctx.fillStyle = style.bgColor || '#0f172a';
    ctx.fillRect(0, 0, W, H);

    function drawPhotoLayer() {
      if (!photoImg) return;
      const boxY = style.layout === 'split' ? 220 : 0;
      const boxH = style.layout === 'split' ? 1050 : H;
      const baseScale = Math.max(W / photoImg.width, boxH / photoImg.height);
      const scale = baseScale * (vpEditorState.photoZoom || 1);
      const dw = photoImg.width * scale;
      const dh = photoImg.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, boxY, W, boxH);
      ctx.clip();
      ctx.drawImage(
        photoImg,
        (W - dw) / 2 + (vpEditorState.photoX || 0),
        boxY + (boxH - dh) / 2 + (vpEditorState.photoY || 0),
        dw,
        dh
      );
      ctx.restore();
    }

    function drawHeaderLayer() {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath();
      ctx.roundRect(50, 48, 430, 124, 24);
      ctx.fill();
      if (logoImg) {
        const lw = 380;
        const lh = (logoImg.height / logoImg.width) * lw;
        ctx.drawImage(logoImg, 75, 48 + (124 - lh) / 2, lw, lh);
      }

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(690, 62, 340, 74, 37);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 30px "${vpEditorState.fontFamily || 'Montserrat'}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(style.badgeText || 'VENDITORI LIVE', 860, 110);
      ctx.textAlign = 'left';
    }

    function drawCardLayer() {
      const imm = (vpSession && vpSession.data && vpSession.data.immobile) ? vpSession.data.immobile : {};
      const cScale = vpEditorState.cardScale || 1;
      const tZoom = vpEditorState.textZoom || 1;
      const cardW = Math.round((W - 96) * cScale);
      const cardX = Math.round((W - cardW) / 2);
      const cardH = Math.round(590 * cScale);
      const cardY = Math.max(180, Math.min(H - cardH - 30, Number(vpEditorState.cardY) || 1220));
      const padX = Math.round(42 * cScale);
      const fam = `"${vpEditorState.fontFamily || 'Montserrat'}", sans-serif`;

      ctx.save();
      ctx.fillStyle = vpHexToRgba(vpEditorState.cardColor || '#0f172a', vpEditorState.cardOpacity);
      ctx.strokeStyle = vpEditorState.accentColor || '#f59e0b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 32);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(cardX + 12, cardY + 12, cardW - 24, cardH - 24, 24);
      ctx.clip();

      ctx.fillStyle = vpEditorState.accentColor || '#f59e0b';
      ctx.font = `bold ${Math.round(33 * tZoom)}px ${fam}`;
      ctx.fillText((imm.indirizzo || 'Immobile Esclusivo').slice(0, 44), cardX + padX, cardY + Math.round(68 * cScale));

      ctx.fillStyle = vpEditorState.textColor || '#ffffff';
      ctx.font = `bold ${Math.round(44 * tZoom)}px ${fam}`;
      ctx.fillText(`${imm.prezzo || 'Trattativa Riservata'}  •  ${imm.superficie || '120 metri quadri'}`, cardX + padX, cardY + Math.round(132 * cScale));

      const descFontPx = Math.round(31 * tZoom);
      ctx.font = `${descFontPx}px ${fam}`;
      const descLines = vpWrapText(ctx, vpGetActiveDescription(imm), cardW - padX * 2, 6);
      descLines.forEach((ln, idx) => {
        ctx.fillText(ln, cardX + padX, cardY + Math.round(198 * cScale) + idx * Math.round(descFontPx * 1.42));
      });

      ctx.fillStyle = vpEditorState.accentColor || '#f59e0b';
      ctx.font = `bold ${Math.round(32 * tZoom)}px ${fam}`;
      ctx.fillText('📲 320 166 7156  •  — Immobiliare Giancani', cardX + padX, cardY + cardH - Math.round(40 * cScale));
      ctx.restore();
    }

    if (vpEditorState.cardInFront) {
      drawPhotoLayer();
      drawHeaderLayer();
      drawCardLayer();
    } else {
      drawCardLayer();
      drawPhotoLayer();
      drawHeaderLayer();
    }
  }

  const loadPhotoThenPaint = (logoImg) => {
    if (!imgSrc) {
      paintFrame(null, logoImg);
      return;
    }
    if (vpCachedPhotoImg && vpCachedPhotoSrc === imgSrc && vpCachedPhotoImg.complete) {
      paintFrame(vpCachedPhotoImg, logoImg);
      return;
    }
    const pImg = new Image();
    pImg.crossOrigin = 'anonymous';
    pImg.onload = () => {
      vpCachedPhotoSrc = imgSrc;
      vpCachedPhotoImg = pImg;
      paintFrame(pImg, logoImg);
    };
    pImg.onerror = () => paintFrame(null, logoImg);
    pImg.src = imgSrc;
  };

  if (vpCachedLogoImg && vpCachedLogoImg.complete) {
    loadPhotoThenPaint(vpCachedLogoImg);
    return;
  }
  const logoImg = new Image();
  logoImg.onload = () => {
    vpCachedLogoImg = logoImg;
    loadPhotoThenPaint(logoImg);
  };
  logoImg.src = './assets/logo_giancani.png';
}

function vpUpdatePendingMediaNotice(cnt) {
  const box = document.getElementById('vpPendingMediaNotice');
  if (!box) return;
  if (cnt > 0) {
    box.style.display = 'block';
    box.textContent = `⏳ Hai ${cnt} ${cnt === 1 ? 'foto/video' : 'foto/video'} inviati in attesa di approvazione da Immobiliare Giancani.`;
  } else {
    box.style.display = 'none';
  }
}

function vpUploadMedia(inputEl) {
  if (!vpSession || !inputEl || !inputEl.files || !inputEl.files[0]) return;
  const file = inputEl.files[0];
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'video/webm'];
  const extOk = /\.(jpe?g|png|webp|gif|mp4|mov|webm)$/i.test(file.name || '');
  if ((file.type && !allowed.includes(file.type.toLowerCase())) && !extOk) {
    mostraToast('Formato non consentito: invia solo foto (JPG/PNG/WEBP) o video (MP4/MOV).');
    inputEl.value = '';
    return;
  }
  if (file.size > 14 * 1024 * 1024) {
    mostraToast('File troppo grande (max 14 MB)');
    inputEl.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = async () => {
    mostraToast('Invio sicuro in attesa di approvazione...');
    try {
      const res = await vpPostApi({
        action: 'venditore_carica_media',
        username: vpSession.username,
        password: vpSession.password,
        sessionToken: vpSession.sessionToken || '',
        idImmobile: vpSession.data?.immobile?.id || '',
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        base64Data: reader.result
      });
      if (res && res.ok) {
        if (res.pending) {
          vpSession.data.pendingMediaCount = Number(vpSession.data.pendingMediaCount || 0) + 1;
          vpUpdatePendingMediaNotice(vpSession.data.pendingMediaCount);
          mostraToast('✅ Ricevuto! Sarà pubblicato dopo l\'approvazione dell\'agenzia.');
        } else if (res.mediaItem) {
          vpSession.data.mediaList.unshift(res.mediaItem);
          vpRenderMediaGrid();
          if (res.mediaItem.type === 'image') vpSelectPhoto(0);
          mostraToast('Media caricato nel tuo immobile!');
        }
      } else {
        mostraToast((res && res.error) || 'Errore invio file');
      }
    } catch (e) {
      mostraToast('Errore invio: ' + e.message);
    } finally {
      inputEl.value = '';
    }
  };
  reader.readAsDataURL(file);
}

async function vpPubblicaStoria() {
  if (!vpSession) return;
  if (vpNextAllowedMs && Date.now() < vpNextAllowedMs) {
    mostraToast('Devi attendere la fine della pausa di 4 ore.');
    return;
  }

  const canvas = document.getElementById('vpStoryCanvas');
  const btn = document.getElementById('btnVpPubblica');
  const resBox = document.getElementById('vpPublishResult');
  if (!canvas) return;

  const sel = document.getElementById('vpStileSelect');
  const stileNome = sel ? sel.options[sel.selectedIndex]?.textContent : 'Luxury Glass';
  const musicTrack = vpGetSelectedMusic();
  const musicNome = musicTrack ? musicTrack.nome : '';

  if (btn) btn.disabled = true;
  mostraToast('Pubblicazione su Facebook, Instagram e Threads...');

  try {
    const imgB64 = canvas.toDataURL('image/jpeg', 0.9);
    const res = await vpPostApi({
      action: 'venditore_pubblica_storia',
      username: vpSession.username,
      password: vpSession.password,
      sessionToken: vpSession.sessionToken || '',
      idImmobile: vpSession.data?.immobile?.id || '',
      stileGrafica: stileNome,
      musica: musicNome,
      customDescrizione: vpEditorState.customDesc || '',
      imageBase64: imgB64
    });

    if (!res || !res.ok) {
      if (res && res.cooldown) {
        vpStartTimer({ remainingMs: res.remainingMs });
      }
      mostraToast((res && res.error) || 'Pubblicazione non riuscita');
      return;
    }

    vpStartTimer(res.cooldown);
    if (vpSession.data && vpSession.data.immobile) {
      if (res.firstPubIso) vpSession.data.immobile.firstPubIso = res.firstPubIso;
      if (typeof res.pubCount === 'number') vpSession.data.immobile.pubCount = res.pubCount;
      if (typeof res.pubBonusViews === 'number') vpSession.data.immobile.pubBonusViews = res.pubBonusViews;
      vpRenderPortaliAndCounter(vpSession.data.immobile);
    }
    vpShowCelebration(res);
    if (resBox) {
      resBox.style.display = 'block';
      resBox.className = 'vp-pub-ok';
      resBox.innerHTML =
        `<strong>✅ Storia pubblicata con grafica ${vpEscape(res.stileGrafica)}!</strong><br>` +
        (res.musica ? `🎵 Musica abbinata: ${vpEscape(res.musica)}<br>` : '') +
        `📈 Profilo aggiornato: +~254 visualizzazioni stimate aggiunte!<br>` +
        `📘 Facebook: ${vpEscape(res.canali?.facebook || '')}<br>` +
        `📸 Instagram: ${vpEscape(res.canali?.instagram || '')}<br>` +
        `🧵 Threads: ${vpEscape(res.canali?.threads || '')}<br>` +
        `⏳ Prossima pubblicazione disponibile tra 4 ore.<br>— Immobiliare Giancani`;
    }
    mostraToast('🎉 Pubblicato! È andato tutto benissimo!');
  } catch (e) {
    mostraToast('Errore invio: ' + e.message);
  } finally {
    if (btn && (!vpNextAllowedMs || Date.now() >= vpNextAllowedMs)) {
      btn.disabled = false;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  vpPopulateStylesSelect();
  vpAttachCanvasDrag();
  if (typeof vpCheckOAuthCallbackInUrl === 'function') {
    vpCheckOAuthCallbackInUrl();
  }
  try {
    const saved = JSON.parse(localStorage.getItem(VP_SESSION_KEY) || 'null');
    if (saved && saved.username && saved.password) {
      const uEl = document.getElementById('vpUser');
      const pEl = document.getElementById('vpPass');
      if (uEl) uEl.value = saved.username;
      if (pEl) pEl.value = saved.password;
      vpLogin();
    }
  } catch (e) {}
  if (typeof window.vpRenderReportStatsAndNews === 'function') {
    window.vpRenderReportStatsAndNews(false);
  }
});

window.vpRenderReportStatsAndNews = async function (forceNews) {
  const logosEl = document.getElementById('vpReportLogosGrid');
  const newsEl = document.getElementById('vpMarketNewsList');
  const canvas = document.getElementById('vpReportStatsHistogram');

  const canali = [
    { nome: 'Immobiliare Giancani', icon: 'sito', val: 6420, tag: 'Sito Ufficiale', color: '#0f766e', url: 'https://www.immobiliaregiancani.it/' },
    { nome: 'Facebook', icon: 'facebook', val: 5840, tag: 'Pagina & Storie', color: '#1877f2', url: 'https://www.facebook.com/immobiliaregiancani.it' },
    { nome: 'Instagram', icon: 'instagram', val: 4920, tag: '@giancani_immobiliare', color: '#dd2a7b', url: 'https://www.instagram.com/giancani_immobiliare/' },
    { nome: 'Threads', icon: 'threads', val: 2180, tag: '@giancani_immobiliare', color: '#0f172a', url: 'https://www.threads.com/@giancani_immobiliare' },
    { nome: 'YouTube', icon: 'youtube', val: 3340, tag: '@immobiliaregiancani761', color: '#ef4444', url: 'https://www.youtube.com/@immobiliaregiancani761' },
    { nome: 'Onora Capital', icon: 'onora', val: 1490, tag: 'Europa XML LIVE', color: '#2563eb', url: 'https://onoracapital.com/developers/a4cc34e3-fb2e-4b5a-a03b-ce8273c1a42f' },
    { nome: 'ImmoKV.de', icon: 'immokv', val: 1320, tag: 'Germania LIVE', color: '#047857', url: 'https://www.immokv.de/makler/immobilienanbieter-900531' },
    { nome: 'PropertyList.es', icon: 'propertylist', val: 1180, tag: 'Spagna MLS LIVE', color: '#c2410c', url: 'https://immobiliare-giancani.estate-agency.co/' }
  ];

  if (logosEl) {
    logosEl.innerHTML = canali.map((c) => {
      const logo = typeof window.vpBrandLogoHtml === 'function' ? window.vpBrandLogoHtml({ nome: c.nome, icon: c.icon }, 32) : '🌐';
      return `<div onclick="vpOpenInAppBrowser('${c.url}','${c.nome}')" style="cursor:pointer;display:flex;align-items:center;gap:8px;background:#fff;border:1.5px solid #e2e8f0;border-radius:12px;padding:8px;">`
        + logo
        + `<div style="min-width:0;"><strong style="font-size:11.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.nome}</strong>`
        + `<span style="font-size:10px;color:#059669;font-weight:700;">${c.val.toLocaleString('it-IT')} • ${c.tag}</span></div></div>`;
    }).join('');
  }

  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const maxV = Math.max(...canali.map((x) => x.val), 100);
    const padL = 18, padR = 14, padT = 26, padB = 46;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const step = plotW / canali.length;
    const barW = Math.min(40, step * 0.62);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = padT + (plotH * g) / 4;
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(W - padR, gy); ctx.stroke();
    }

    canali.forEach((c, i) => {
      const bh = Math.round((c.val / maxV) * plotH);
      const bx = padL + i * step + (step - barW) / 2;
      const by = padT + plotH - bh;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, by, barW, bh, [6, 6, 0, 0]) : ctx.rect(bx, by, barW, bh);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(c.val), bx + barW / 2, by - 6);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.fillText(c.nome.split(' ')[0].slice(0, 8), bx + barW / 2, H - padB + 16);
    });
  }

  if (newsEl) {
    if (forceNews || !newsEl.dataset.loaded) {
      newsEl.innerHTML = '<div class="muted" style="font-size:12px;">⏳ Caricamento notizie mercato immobiliare...</div>';
      let items = [];
      try {
        const apiBase = (typeof MASTER_WEBAPP_URL !== 'undefined') ? MASTER_WEBAPP_URL : 'https://script.google.com/macros/s/AKfycbwEeH82YCSoOc-KRZx6pSQa_k3Kb5i252_Ajljlo20IOBinGiqA1E0ZE_2gKljHpLu3/exec';
        const r = await fetch(apiBase, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'fv_rpc', fn: 'leggiNotizieMercatoImmobiliare', args: [] })
        });
        const j = await r.json();
        if (j?.result?.successo && Array.isArray(j.result.news)) items = j.result.news;
      } catch (_) {}
      if (!items.length) {
        items = [
          { titolo: 'Mercato immobiliare Italia: domanda attiva per trilocali da 90–120 metri quadri', fonte: 'Osservatorio Immobiliare', data: 'Aggiornamento', link: 'https://www.immobiliaregiancani.it/' },
          { titolo: 'Mutui casa e compravendite: interesse crescente per immobili ristrutturati con classe energetica alta', fonte: 'Report Mercato', data: 'Aggiornamento', link: 'https://www.immobiliaregiancani.it/' },
          { titolo: 'Sicilia & Sud Italia: compratori esteri attivi su ville e case indipendenti oltre 130 metri quadri', fonte: 'Rete Portali 48 Nazioni', data: 'Aggiornamento', link: 'https://www.immobiliaregiancani.it/mappa-mondiale-portali.html' }
        ];
      }
      newsEl.dataset.loaded = '1';
      newsEl.innerHTML = items.map((n) =>
        `<div onclick="vpOpenInAppBrowser('${vpEscape(n.link)}','Notizia Mercato')" style="cursor:pointer;background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:9px 10px;">`
        + `<strong style="font-size:12.5px;color:#0f172a;display:block;line-height:1.35;">${vpEscape(n.titolo)}</strong>`
        + `<span style="font-size:10.5px;color:#64748b;">🗞️ ${vpEscape(n.fonte)} • ${vpEscape(n.data)} — Tocca per leggere</span>`
        + `</div>`
      ).join('');
    }
  }
};
