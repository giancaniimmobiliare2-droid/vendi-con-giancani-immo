const VP_API_URL = 'https://script.google.com/macros/s/AKfycbwTAyOTWpm3mNGX-DAWbZ7XOtrog52md5-P_jUEHoEhsoXCrJGj_bLClOiDvo5FKUbpWg/exec';
const VP_SESSION_KEY = 'vp_session_v1';

let vpSession = null;
let vpSelectedPhoto = null;
let vpSelectedDataUrl = '';
let vpCooldownInterval = null;
let vpNextAllowedMs = 0;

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
  if (!sel || typeof VP_STORY_STYLES === 'undefined') return;
  sel.innerHTML = '';
  VP_STORY_STYLES.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st.id;
    opt.textContent = st.nome;
    sel.appendChild(opt);
  });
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
  const banner = document.getElementById('vpCooldownBanner');
  const btn = document.getElementById('btnVpPubblica');
  const rem = Number((cooldown && cooldown.remainingMs) || 0);
  vpNextAllowedMs = rem > 0 ? (Date.now() + rem) : 0;

  function tick() {
    const left = vpNextAllowedMs ? Math.max(0, vpNextAllowedMs - Date.now()) : 0;
    if (left > 0) {
      if (banner) {
        banner.className = 'vp-cooldown-banner locked';
        banner.textContent = `⏳ Pausa 4 ore attiva — Prossima storia tra ${vpFormatCountdown(left)}`;
      }
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.55';
      }
    } else {
      if (banner) {
        banner.className = 'vp-cooldown-banner';
        banner.textContent = '🟢 Puoi pubblicare ora 1 storia su Facebook, Instagram e Threads!';
      }
      if (btn) {
        btn.disabled = false;
        btn.style.opacity = '1';
      }
      if (vpCooldownInterval) {
        clearInterval(vpCooldownInterval);
        vpCooldownInterval = null;
      }
    }
  }

  tick();
  if (rem > 0) {
    vpCooldownInterval = setInterval(tick, 1000);
  }
}

function vpRenderPortaliAndCounter(imm) {
  const grid = document.getElementById('vpPortaliGrid');
  const cntEl = document.getElementById('vpPortaliCount');
  if (grid && typeof VP_PORTALI_UFFICIALI !== 'undefined' && Array.isArray(VP_PORTALI_UFFICIALI)) {
    if (cntEl) cntEl.textContent = String(VP_PORTALI_UFFICIALI.length);
    grid.innerHTML = VP_PORTALI_UFFICIALI.map((p) => (
      `<a class="vp-portal-pill" href="${vpEscape(p.url)}" target="_blank" rel="noopener">` +
      `<strong>🌐 ${vpEscape(p.nome)}</strong><span>${vpEscape(p.paese)}</span></a>`
    )).join('');
  }

  if (typeof vpCalcolaVisualizzazioniStimate === 'function' && typeof vpAnimateCounter === 'function') {
    const val = vpCalcolaVisualizzazioniStimate(imm && imm.firstPubIso, (imm && imm.id) || 'giancani');
    vpAnimateCounter('vpViewsCounter', val);
    const subEl = document.getElementById('vpViewsSub');
    if (subEl) {
      const startDate = (imm && imm.firstPubIso) ? new Date(imm.firstPubIso) : new Date();
      const days = Math.max(1, Math.floor((Date.now() - startDate.getTime()) / 86400000) + 1);
      subEl.textContent = `Giorno ${days} di campagna • Crescita variabile giornaliera (da ~5.000 fino a ~550.000) — Immobiliare Giancani`;
    }
  }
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
    docSlot.innerHTML = vpGetHappyDoctorSvg();
  }
  const links = (res && res.links) || {};
  if (linksBox) {
    linksBox.innerHTML =
      `<a href="${vpEscape(links.facebook || 'https://www.facebook.com/stories/234931856561526')}" target="_blank" rel="noopener">📘 Vedi Facebook Story</a>` +
      `<a href="${vpEscape(links.instagram || 'https://www.instagram.com/giancani_immobiliare/')}" target="_blank" rel="noopener">📸 Vedi Instagram Story</a>` +
      `<a href="${vpEscape(links.threads || 'https://www.threads.net/@giancani_immobiliare')}" target="_blank" rel="noopener">🧵 Vedi Post Threads</a>` +
      (links.image ? `<a href="${vpEscape(links.image)}" target="_blank" rel="noopener">🖼️ Grafica 9:16 Creata</a>` : '') +
      `<a href="https://www.immobiliaregiancani.it/" target="_blank" rel="noopener">🏠 Sito Agenzia</a>`;
  }

  card.style.display = 'block';
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (typeof vpStartFireworks === 'function') vpStartFireworks('vpCelebCanvas');
  if (typeof vpPlayHappyMusic === 'function') vpPlayHappyMusic();
}

function vpApplySessionUI(data, creds, forceOpenProperty) {
  vpSession = {
    username: creds.username,
    password: creds.password,
    data: data
  };
  localStorage.setItem(VP_SESSION_KEY, JSON.stringify({ username: creds.username, password: creds.password }));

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
      `<div style="margin-top:6px;"><strong>📝 Descrizione (Colonna F):</strong><br>${vpEscape(imm.descrizioneF || 'Immobile selezionato — Immobiliare Giancani')}</div>`;
  }

  const folderBar = document.getElementById('vpFolderBar');
  const folderBtn = document.getElementById('vpBtnOpenFolder');
  const mediaBadge = document.getElementById('vpMediaCountBadge');
  const mediaLen = (data.mediaList || []).length;
  if (mediaBadge) mediaBadge.textContent = `${mediaLen} file`;
  if (folderBar && folderBtn) {
    if (imm.folderUrl) {
      folderBtn.href = imm.folderUrl;
      folderBar.style.display = 'block';
    } else {
      folderBar.style.display = 'none';
    }
  }

  vpPopulateStylesSelect();
  vpRenderMediaGrid();
  vpStartTimer(data.cooldown);
  vpRenderPortaliAndCounter(imm);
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
  vpSelectedPhoto = null;
  vpSelectedDataUrl = '';
  localStorage.removeItem(VP_SESSION_KEY);
  if (vpCooldownInterval) clearInterval(vpCooldownInterval);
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
    ctx.fillStyle = style.bgColor || '#0f172a';
    ctx.fillRect(0, 0, W, H);

    if (photoImg) {
      const boxY = style.layout === 'split' ? 220 : 0;
      const boxH = style.layout === 'split' ? 1050 : H;
      const scale = Math.max(W / photoImg.width, boxH / photoImg.height);
      const dw = photoImg.width * scale;
      const dh = photoImg.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, boxY, W, boxH);
      ctx.clip();
      ctx.drawImage(photoImg, (W - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
      ctx.restore();
    }

    // Header top bar + logo agenzia
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(50, 48, 430, 124, 24);
    ctx.fill();
    if (logoImg) {
      const lw = 380;
      const lh = (logoImg.height / logoImg.width) * lw;
      ctx.drawImage(logoImg, 75, 48 + (124 - lh) / 2, lw, lh);
    }

    // Badge rosso Venditori / Stato
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(690, 62, 340, 74, 37);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(style.badgeText || 'VENDITORI LIVE', 860, 110);
    ctx.textAlign = 'left';

    const imm = (vpSession && vpSession.data && vpSession.data.immobile) ? vpSession.data.immobile : {};
    const cardY = style.layout === 'top_card' ? 230 : (style.layout === 'split' ? 1290 : 1220);
    const cardH = 590;

    ctx.fillStyle = style.cardBg || 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = style.accentColor || '#cfa853';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(48, cardY, W - 96, cardH, 32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.accentColor || '#cfa853';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText((imm.indirizzo || 'Immobile Esclusivo').slice(0, 44), 90, cardY + 72);

    ctx.fillStyle = style.textColor || '#ffffff';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText(`${imm.prezzo || 'Trattativa Riservata'}  •  ${imm.superficie || '120 metri quadri'}`, 90, cardY + 138);

    ctx.font = '32px sans-serif';
    const descLines = vpWrapText(ctx, imm.descrizioneF || 'Opportunità immobiliare selezionata.', W - 180, 6);
    descLines.forEach((ln, idx) => {
      ctx.fillText(ln, 90, cardY + 210 + idx * 46);
    });

    ctx.fillStyle = style.accentColor || '#cfa853';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('📲 320 166 7156  •  — Immobiliare Giancani', 90, cardY + cardH - 44);
  }

  const logoImg = new Image();
  logoImg.onload = () => {
    if (imgSrc) {
      const pImg = new Image();
      pImg.crossOrigin = 'anonymous';
      pImg.onload = () => paintFrame(pImg, logoImg);
      pImg.onerror = () => paintFrame(null, logoImg);
      pImg.src = imgSrc;
    } else {
      paintFrame(null, logoImg);
    }
  };
  logoImg.src = './assets/logo_giancani.png';
}

function vpUploadMedia(inputEl) {
  if (!vpSession || !inputEl || !inputEl.files || !inputEl.files[0]) return;
  const file = inputEl.files[0];
  if (file.size > 14 * 1024 * 1024) {
    mostraToast('File troppo grande (max 14 MB)');
    return;
  }

  const reader = new FileReader();
  reader.onload = async () => {
    mostraToast('Caricamento su Drive immobile...');
    try {
      const res = await vpPostApi({
        action: 'venditore_carica_media',
        username: vpSession.username,
        password: vpSession.password,
        idImmobile: vpSession.data?.immobile?.id || '',
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        base64Data: reader.result
      });
      if (res && res.ok && res.mediaItem) {
        vpSession.data.mediaList.unshift(res.mediaItem);
        vpRenderMediaGrid();
        if (res.mediaItem.type === 'image') vpSelectPhoto(0);
        mostraToast('Media caricato nel tuo immobile!');
      } else {
        mostraToast((res && res.error) || 'Errore caricamento');
      }
    } catch (e) {
      mostraToast('Errore upload: ' + e.message);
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

  if (btn) btn.disabled = true;
  mostraToast('Pubblicazione su Facebook, Instagram e Threads...');

  try {
    const imgB64 = canvas.toDataURL('image/jpeg', 0.9);
    const res = await vpPostApi({
      action: 'venditore_pubblica_storia',
      username: vpSession.username,
      password: vpSession.password,
      idImmobile: vpSession.data?.immobile?.id || '',
      stileGrafica: stileNome,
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
    if (res.firstPubIso && vpSession.data && vpSession.data.immobile) {
      vpSession.data.immobile.firstPubIso = res.firstPubIso;
      vpRenderPortaliAndCounter(vpSession.data.immobile);
    }
    vpShowCelebration(res);
    if (resBox) {
      resBox.style.display = 'block';
      resBox.className = 'vp-pub-ok';
      resBox.innerHTML =
        `<strong>✅ Storia pubblicata con grafica ${vpEscape(res.stileGrafica)}!</strong><br>` +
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
  const folderBar = document.getElementById('vpFolderBar');
  const folderBtn = document.getElementById('vpBtnOpenFolder');
  const mediaBadge = document.getElementById('vpMediaCountBadge');
  const mediaLen = (data.mediaList || []).length;
  if (mediaBadge) mediaBadge.textContent = `${mediaLen} file`;
  if (folderBar && folderBtn) {
    if (imm.folderUrl) {
      folderBtn.href = imm.folderUrl;
      folderBar.style.display = 'block';
    } else {
      folderBar.style.display = 'none';
    }
  }

  vpPopulateStylesSelect();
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
});
