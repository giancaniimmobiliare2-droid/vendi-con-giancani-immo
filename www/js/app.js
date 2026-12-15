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

function getDocsState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_DOCS_KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
}

function renderChecklistDocs() {
  const wrap = document.getElementById('checklistDocs');
  const progress = document.getElementById('docsProgress');
  if (!wrap) return;
  const state = getDocsState();
  wrap.innerHTML = '';
  let count = 0;

  DOCUMENTI_ESSENZIALI.forEach((doc) => {
    const checked = Boolean(state[doc.id]);
    if (checked) count += 1;
    const card = document.createElement('label');
    card.className = checked ? 'doc-card done' : 'doc-card';
    card.innerHTML =
      `<input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleDoc('${doc.id}')">` +
      `<div><strong>${doc.nome}</strong><span>${doc.desc}</span></div>`;
    wrap.appendChild(card);
  });

  if (progress) {
    progress.textContent = `${count} / ${DOCUMENTI_ESSENZIALI.length} pronti`;
  }
}

function toggleDoc(docId) {
  const state = getDocsState();
  state[docId] = !state[docId];
  localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(state));
  renderChecklistDocs();
  mostraToast('Checklist documenti aggiornata');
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

  const state = getDocsState();
  const docsPronti = DOCUMENTI_ESSENZIALI.filter((d) => state[d.id]).length;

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

document.addEventListener('DOMContentLoaded', () => {
  renderChecklistDocs();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => null);
  }
});
