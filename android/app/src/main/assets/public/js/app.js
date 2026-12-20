const MASTER_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbwEeH82YCSoOc-KRZx6pSQa_k3Kb5i252_Ajljlo20IOBinGiqA1E0ZE_2gKljHpLu3/exec';
const LIVE_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbwTAyOTWpm3mNGX-DAWbZ7XOtrog52md5-P_jUEHoEhsoXCrJGj_bLClOiDvo5FKUbpWg/exec';
const DIRETTA_VERT_URL = 'https://tv-immobiliare-giancani.pages.dev/venditoriVistaVerticale';
const DIRETTA_ORIZ_URL = 'https://tv-immobiliare-giancani.pages.dev/venditori';
const WHATSAPP_NUM = '393201667156';
const STORAGE_DOCS_KEY = 'vendi_giancani_docs_v1';

const DOCUMENTI_ESSENZIALI = [
  { id: 'atto_provenienza', nome: 'Atto di Provenienza', desc: 'Rogito, donazione o successione' },
  { id: 'visura_catastale', nome: 'Visura Catastale', desc: 'Visura storica aggiornata' },
  { id: 'planimetria', nome: 'Planimetria Catastale', desc: 'Conforme allo stato reale dei luoghi' },
  { id: 'conformita', nome: 'Conformità Urbanistica', desc: 'Concessione / Sanatoria / Agibilità' },
  { id: 'ape', nome: 'APE (Classe Energetica)', desc: 'Attestato di Prestazione Energetica' },
  { id: 'identita', nome: 'Documenti Proprietari', desc: 'Carta identità, CF e stato civile' }
];

let lastReportUrl = MASTER_WEBAPP_URL + '?page=venditore';
let lastDirettaUrl = DIRETTA_VERT_URL;
let toastTimer = null;

function mostraToast(msg) {
  const el = document.getElementById('toastMsg');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function cambiaTab(btn) {
  if (!btn) return;
  const tabId = btn.getAttribute('data-tab');
  switchTabById(tabId);
}

function switchTabById(tabId) {
  if (!tabId) return;
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === tabId);
  });
  document.querySelectorAll('.bottom-nav button').forEach((navBtn) => {
    navBtn.classList.toggle('active', navBtn.getAttribute('data-tab') === tabId);
  });
  if (tabId === 'tab-diretta') {
    const frame = document.getElementById('direttaFrame');
    if (frame && !frame.getAttribute('src')) {
      frame.src = lastDirettaUrl;
    }
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function mostraAnteprimaReport(url, label) {
  lastReportUrl = url;
  const box = document.getElementById('reportPreviewBox');
  const frame = document.getElementById('reportFrame');
  const lbl = document.getElementById('reportStatusLbl');
  if (box) box.style.display = 'block';
  if (lbl) lbl.textContent = label;
  if (frame) frame.src = url;
  localStorage.setItem('vendi_giancani_last_report', url);
}

function apriReportVenditore() {
  const inp = document.getElementById('inpTicket');
  const ticket = inp ? inp.value.trim() : '';
  const url = ticket
    ? `${MASTER_WEBAPP_URL}?report=${encodeURIComponent(ticket)}`
    : `${MASTER_WEBAPP_URL}?page=venditore`;
  mostraAnteprimaReport(url, ticket ? `Report Ticket: ${ticket}` : 'Area Riservata Proprietari');
  mostraToast('Caricamento Report Proprietari...');
}

function apriReportTrasparenza() {
  const inp = document.getElementById('inpTicket');
  const ticket = inp ? inp.value.trim() : '';
  const url = ticket
    ? `${LIVE_WEBAPP_URL}?page=report&id=${encodeURIComponent(ticket)}`
    : `${LIVE_WEBAPP_URL}?page=report`;
  mostraAnteprimaReport(url, 'Report Trasparenza Diretta');
  mostraToast('Caricamento Report Trasparenza...');
}

function apriEsternoReport() {
  window.open(lastReportUrl, '_blank', 'noopener');
}

const DEPOSITI_LOGHI = [
  { key: 'whatsapp', icon: '💬', title: 'Depositato su WhatsApp' },
  { key: 'drive', icon: '📁', title: 'Depositato su Google Drive' },
  { key: 'email', icon: '📧', title: 'Depositato via Email' },
  { key: 'google_foto', icon: '🖼️', title: 'Depositato su Google Foto' },
  { key: 'altro', icon: '📦', title: 'Depositato su Altro' },
  { key: 'carta', icon: '📄', title: 'Depositato in Carta' }
];

let remoteDocsList = null;

async function syncChecklistDocsDaSheet(clienteIdOpt, telOrNomeOpt) {
  try {
    const q = telOrNomeOpt
      || document.getElementById('inpTicket')?.value?.trim()
      || document.getElementById('inpPropNome')?.value?.trim()
      || localStorage.getItem('vendi_giancani_cliente_ref')
      || '';
    if (!clienteIdOpt && !q) return;
    if (q) localStorage.setItem('vendi_giancani_cliente_ref', q);
    const r = await fetch(MASTER_WEBAPP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'fv_rpc', fn: 'leggiChecklistDocumentiCliente', args: [clienteIdOpt || '', q] })
    });
    const j = await r.json();
    if (j?.result?.successo && Array.isArray(j.result.docs)) {
      remoteDocsList = j.result.docs;
      localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(remoteDocsList));
      renderChecklistDocs();
    }
  } catch (_) {}
}

function getDocsState() {
  try {
    if (Array.isArray(remoteDocsList)) return remoteDocsList;
    const saved = JSON.parse(localStorage.getItem(STORAGE_DOCS_KEY) || 'null');
    if (Array.isArray(saved)) return saved;
  } catch (_) {}
  return DOCUMENTI_ESSENZIALI.map((d) => ({ id: d.id, nome: d.nome, desc: d.desc, presente: false, depositi: {} }));
}

function renderChecklistDocs() {
  const wrap = document.getElementById('checklistDocs');
  const progress = document.getElementById('docsProgress');
  if (!wrap) return;
  const list = getDocsState();
  wrap.innerHTML = '';
  let count = 0;

  list.forEach((doc) => {
    const checked = Boolean(doc.presente);
    if (checked) count += 1;
    const loghiAttivi = DEPOSITI_LOGHI
      .filter((dep) => doc.depositi && doc.depositi[dep.key])
      .map((dep) => `<span title="${dep.title}" style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:#ccfbf1;border:1px solid #0f766e;font-size:15px;">${dep.icon}</span>`)
      .join('');

    const card = document.createElement('div');
    card.className = checked ? 'doc-card done' : 'doc-card';
    card.style.cursor = 'default';
    card.innerHTML =
      `<div style="font-size:18px;flex-shrink:0;">${checked ? '✅' : '⏳'}</div>` +
      `<div style="flex:1;"><strong>${doc.nome}</strong><span>${doc.desc}</span>` +
      (loghiAttivi ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">${loghiAttivi}</div>` : '') +
      `</div>`;
    wrap.appendChild(card);
  });

  if (progress) {
    progress.textContent = `${count} / ${list.length} pronti`;
  }
  if (typeof window.vpRenderDocsDoctor === 'function') {
    window.vpRenderDocsDoctor(document.getElementById('docsDoctorBox'), list);
  }
  if (typeof window.igAggiornaCruscottoHome === 'function') {
    window.igAggiornaCruscottoHome();
  }
}

function normalizzaMetriQuadri(valore) {
  const cleaned = String(valore || '')
    .replace(/\b(m²|mq\.?|MQ\.?|m2)\b/gi, 'metri quadri')
    .trim();
  if (!cleaned) return 'Da verificare in metri quadri';
  return /metri quadri/i.test(cleaned) ? cleaned : `${cleaned} metri quadri`;
}

function inviaValutazioneWhatsApp() {
  const nome = (document.getElementById('inpPropNome')?.value || '').trim() || 'Proprietario';
  const zona = (document.getElementById('inpPropZona')?.value || '').trim() || 'Favara / Agrigento';
  const tipo = (document.getElementById('inpPropTipo')?.value || 'Appartamento').trim();
  const mqRaw = document.getElementById('inpPropMq')?.value || '';
  const mqText = normalizzaMetriQuadri(mqRaw);
  const note = (document.getElementById('inpPropNote')?.value || '').trim();

  const docsPronti = getDocsState().filter((d) => d.presente).length;

  const lines = [
    'Buongiorno Immobiliare Giancani, desidero vendere / valutare un immobile:',
    `• Proprietario: ${nome}`,
    `• Tipologia: ${tipo}`,
    `• Comune / Zona: ${zona}`,
    `• Superficie: ${mqText}`,
    `• Documenti pronti: ${docsPronti} su ${DOCUMENTI_ESSENZIALI.length}`
  ];
  if (note) lines.push(`• Note: ${note}`);
  lines.push('', '— Immobiliare Giancani');

  const url = `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(url, '_blank', 'noopener');
}

function apriStanzaDaria() {
  window.open(`${MASTER_WEBAPP_URL}?page=stanza`, '_blank', 'noopener');
}

function apriIncaricoDigitale() {
  if (typeof window.incOpenNativeTab === 'function') {
    window.incOpenNativeTab();
    return;
  }
  switchTabById('tab-incarico');
}

function caricaDirettaVerticale() {
  lastDirettaUrl = DIRETTA_VERT_URL;
  const frame = document.getElementById('direttaFrame');
  if (frame) frame.src = DIRETTA_VERT_URL;
  mostraToast('Diretta Venditori Mobile 9:16 attiva');
}

function caricaDirettaOrizzontale() {
  lastDirettaUrl = DIRETTA_ORIZ_URL;
  const frame = document.getElementById('direttaFrame');
  if (frame) frame.src = DIRETTA_ORIZ_URL;
  mostraToast('Diretta Venditori 16:9 attiva');
}

function apriEsternoDiretta() {
  window.open(lastDirettaUrl, '_blank', 'noopener');
}

let pvActiveToken = '';
let pvPadSigned = false;

function initPadPrivacyVendi() {
  const cv = document.getElementById('pvAppPad');
  if (!cv || cv.dataset.ready) return;
  cv.dataset.ready = '1';
  const ctx = cv.getContext('2d');
  const resize = () => {
    const r = cv.getBoundingClientRect();
    cv.width = r.width || 320;
    cv.height = 115;
  };
  setTimeout(resize, 60);
  let dr = false;
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  };
  cv.addEventListener('pointerdown', (e) => {
    dr = true; pvPadSigned = true;
    const p = pos(e);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!dr) return;
    const p = pos(e);
    ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#0f172a';
    ctx.lineTo(p.x, p.y); ctx.stroke();
  });
  window.addEventListener('pointerup', () => { dr = false; });
}

function pulisciFirmaPrivacyVendi() {
  const cv = document.getElementById('pvAppPad');
  if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  pvPadSigned = false;
}

function chiudiModalePrivacyVendi() {
  const ov = document.getElementById('privacyVendiOverlay');
  if (ov) ov.style.display = 'none';
}

async function apriModalePrivacyVendi(token) {
  pvActiveToken = String(token || '').trim();
  const ov = document.getElementById('privacyVendiOverlay');
  if (ov) ov.style.display = 'flex';
  initPadPrivacyVendi();
  if (pvActiveToken) {
    try {
      const r = await fetch(MASTER_WEBAPP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'fv_rpc', fn: 'leggiSessionePrivacyVendi', args: [pvActiveToken] })
      });
      const j = await r.json();
      const s = j?.result?.sessione;
      if (s) {
        if (s.nome) document.getElementById('pvAppNome').value = s.nome;
        if (s.telefono) document.getElementById('pvAppTel').value = s.telefono;
        if (s.email) document.getElementById('pvAppEmail').value = s.email;
      }
    } catch (_) {}
  }
}

async function salvaPrivacyVendiDaApp() {
  const ext = document.getElementById('pvAppChkExt')?.checked;
  const can = document.getElementById('pvAppChkCanali')?.checked;
  const st = document.getElementById('pvAppStatus');
  if (!ext || !can) {
    mostraToast('Seleziona entrambe le autorizzazioni obbligatorie');
    return;
  }
  if (!pvPadSigned) {
    mostraToast('Apponga la firma digitale nel riquadro');
    return;
  }
  const btn = document.getElementById('btnPvAppSave');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvataggio...'; }
  try {
    const cv = document.getElementById('pvAppPad');
    const payload = {
      nome: document.getElementById('pvAppNome')?.value || '',
      telefono: document.getElementById('pvAppTel')?.value || '',
      email: document.getElementById('pvAppEmail')?.value || '',
      aziendeEsterne: true,
      canali: ['WhatsApp', 'Telegram', 'Google Email', 'Telefono/SMS'],
      firma: cv ? cv.toDataURL('image/png') : '',
      origine: 'App Vendi Con Giancani Immo'
    };
    const r = await fetch(MASTER_WEBAPP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'fv_rpc', fn: 'salvaAccettazionePrivacyVendi', args: [pvActiveToken, payload] })
    });
    const j = await r.json();
    if (j?.result?.successo) {
      if (st) { st.style.color = '#15803d'; st.textContent = j.result.messaggio || '✅ Consensi registrati! — Immobiliare Giancani'; }
      mostraToast('✅ Consensi Privacy salvati!');
    } else {
      throw new Error(j?.result?.messaggio || 'Errore salvataggio');
    }
  } catch (e) {
    if (st) { st.style.color = '#b91c1c'; st.textContent = '❌ ' + (e.message || e); }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✅ Conferma e Accetta'; }
  }
}

function gestisciDeepLinkPrivacy(rawUrl) {
  try {
    const u = new URL(rawUrl, window.location.href);
    const page = u.searchParams.get('page');
    const tok = u.searchParams.get('token') || '';
    if (page === 'privacy_vendi' || u.pathname.indexOf('privacy') !== -1 || u.host === 'privacy') {
      apriModalePrivacyVendi(tok);
    }
  } catch (_) {}
}

document.addEventListener('DOMContentLoaded', () => {
  renderChecklistDocs();
  syncChecklistDocsDaSheet();
  if (typeof window.vpControllaNotificaVisitaConclusa === 'function') {
    window.vpControllaNotificaVisitaConclusa(MASTER_WEBAPP_URL);
    setInterval(() => window.vpControllaNotificaVisitaConclusa(MASTER_WEBAPP_URL), 30000);
  }
  document.getElementById('inpTicket')?.addEventListener('change', () => syncChecklistDocsDaSheet());
  document.getElementById('inpPropNome')?.addEventListener('change', () => syncChecklistDocsDaSheet());
  gestisciDeepLinkPrivacy(window.location.href);
  if (window.Capacitor?.Plugins?.App?.addListener) {
    window.Capacitor.Plugins.App.addListener('appUrlOpen', (ev) => {
      if (ev?.url) gestisciDeepLinkPrivacy(ev.url);
    });
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => null);
  }
});
