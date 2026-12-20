(function () {
  'use strict';
  const COMUNI = { FAVARA: 'D514', AGRIGENTO: 'A089', CANICATTI: 'B602', RACALMUTO: 'H148', GROTTE: 'E209', COMITINI: 'C928', PALERMO: 'G273', CATANIA: 'C351', ROMA: 'H501', MILANO: 'F205', NAPOLI: 'F839', TORINO: 'L219' };
  const DISPARI = { A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18, N: 20, O: 11, P: 3, Q: 6, R: 9, S: 11, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23, 0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21 };
  const esc = (s) => String(s || '').replace(/"/g, '&quot;');

  window.incRenderSettoreVenditori = function () {
    const body = document.getElementById('incStep3Body');
    if (!body) return;
    body.innerHTML = `<div class="inc-card">
      <div class="inc-row-head"><h3>👤 Venditori / Proprietari</h3><button type="button" class="inc-btn-sm" onclick="incAggiungiVenditore()">+ Aggiungi</button></div>
      <div id="inc_listaVenditori"></div>
      <input type="file" id="inc_inputFotocamera" accept="image/*" capture="environment" style="display:none">
      <input type="file" id="inc_inputGalleria" accept="image/*" style="display:none">
      <div class="inc-nav"><button type="button" class="inc-btn-sec" onclick="incGoStep(2)">← Indietro</button><button type="button" class="inc-btn" onclick="incGoStep(5)">Avanti → Firma &amp; Invia</button></div>
    </div>`;
    const lista = document.getElementById('inc_listaVenditori');
    if (lista && lista.children.length === 0) window.incAggiungiVenditore();
  };

  window.incAggiungiVenditore = function (d) {
    d = d || {};
    const lista = document.getElementById('inc_listaVenditori');
    if (!lista) return;
    const idx = lista.children.length;
    const id = 'vend_' + Date.now() + '_' + idx;
    let pref = '+39', num = String(d.telefono || '').trim();
    for (const p of ['+39', '+49', '+32', '+33', '+34', '+44', '+41', '+43']) {
      if (num.startsWith(p)) { pref = p; num = num.slice(p.length); break; }
    }
    const card = document.createElement('div');
    card.id = id;
    card.className = 'inc-vend-card';
    card.setAttribute('data-autenticato', d.autenticato ? 'true' : 'false');
    card.innerHTML = `<div class="inc-row-head"><strong>Proprietario ${idx + 1}</strong><button type="button" class="inc-btn-del" onclick="incEliminaVenditore('${id}')">✕ Rimuovi</button></div>
      <div class="inc-grid-2"><button type="button" class="inc-btn-sec" onclick="incAvviaFoto('${id}',${idx},'camera')">📷 Fotocamera</button><button type="button" class="inc-btn-sec" onclick="incAvviaFoto('${id}',${idx},'galleria')">🖼️ Galleria</button></div>
      <div id="inc_previewDoc_${id}" style="display:none;margin-top:6px;"><img id="inc_imgDoc_${id}" alt="Documento" style="max-height:110px;border-radius:8px;"></div>
      <div id="inc_spinner_${id}" style="display:none;font-size:11px;color:#1d4ed8;font-weight:700;">⏳ Lettura documento con DarIA Vision...</div>
      <div class="inc-flex-row"><input class="vend-nome" type="text" placeholder="COGNOME E NOME" value="${esc(d.nome)}"><button type="button" class="inc-btn-sm" onclick="incCercaContatto('${id}')">🔍 Rubrica</button></div>
      <div class="inc-grid-3"><input class="vend-nascita" type="text" placeholder="GG/MM/AAAA" value="${esc(d.dataNascita)}"><input class="vend-luogo" type="text" placeholder="Comune Nascita" value="${esc(d.luogoNascita)}"><select class="vend-sesso"><option value="M">M</option><option value="F">F</option></select></div>
      <div class="inc-flex-row"><input class="vend-cf" type="text" placeholder="CODICE FISCALE" value="${esc(d.cf)}"><button type="button" class="inc-btn-sm" onclick="incCalcolaCF('${id}')">🧮 CF</button></div>
      <input class="vend-residenza" type="text" placeholder="RESIDENZA COMPLETA" value="${esc(d.residenza)}">
      <div class="inc-flex-row"><select class="vend-prefisso">${['+39', '+49', '+32', '+33', '+34', '+44', '+41', '+43'].map((p) => `<option value="${p}"${p === pref ? ' selected' : ''}>${p}</option>`).join('')}</select><input class="vend-tel" type="tel" placeholder="Cellulare WhatsApp" value="${esc(num)}"></div>
      <div class="inc-flex-row"><input class="vend-quota" type="text" placeholder="Quota % (es. 50%)" value="${esc(d.quota)}"><button type="button" class="inc-btn-sm" onclick="incRicalcolaQuote()">Auto %</button></div>
      <div class="inc-otp-box"><button type="button" class="inc-btn-sm" onclick="incInviaOtp('${id}')">📲 Invia OTP</button><input class="input-otp" type="text" maxlength="4" placeholder="OTP"><button type="button" class="inc-btn-sm" onclick="incVerificaOtp('${id}')">OK</button><span class="spia-otp" style="display:${d.autenticato ? 'inline' : 'none'};color:#059669;font-weight:800;">✅ OK</span></div>
      <div class="blocco-canvas-venditore"><span id="statusFirma_${id}" style="font-size:11px;font-weight:800;color:${d.giaFirmato ? '#059669' : '#dc2626'};">${d.giaFirmato ? '✅ Già Firmato' : '✍️ Da Firmare'}</span><button type="button" class="inc-btn-sm" onclick="incApriFirmaFullscreen('${id}')">${d.giaFirmato ? 'Rifirma ✍️' : 'Firma in-App ✍️'}</button></div>`;
    lista.appendChild(card);
    window.incRicalcolaQuote();
  };

  window.incEliminaVenditore = (id) => { const el = document.getElementById(id); if (el) el.remove(); window.incRicalcolaQuote(); };
  window.incGetTelefonoVenditore = (card) => {
    const p = card.querySelector('.vend-prefisso')?.value || '';
    const t = (card.querySelector('.vend-tel')?.value || '').trim();
    return p && !t.startsWith('+') ? p + t : t;
  };
  window.incRicalcolaQuote = () => {
    const cards = document.querySelectorAll('#inc_listaVenditori .inc-vend-card');
    if (!cards.length) return;
    const q = (100 / cards.length).toFixed(2).replace('.', ',') + '%';
    cards.forEach((c) => { const i = c.querySelector('.vend-quota'); if (i && !i.dataset.manuale) i.value = q; });
  };

  window.incAvviaFoto = (id, idx, tipo) => {
    const inp = document.getElementById(tipo === 'camera' ? 'inc_inputFotocamera' : 'inc_inputGalleria');
    if (!inp) return;
    inp.onchange = (e) => window.incCaricaFotoDoc(e, id, idx);
    inp.click();
  };

  window.incCaricaFotoDoc = (e, id, idx) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = async () => {
      const b64 = r.result;
      const img = document.getElementById('inc_imgDoc_' + id);
      const pv = document.getElementById('inc_previewDoc_' + id);
      const sp = document.getElementById('inc_spinner_' + id);
      if (img) img.src = b64;
      if (pv) pv.style.display = 'block';
      if (sp) sp.style.display = 'block';
      try {
        const res = await incRpcCall('processaFotoCartaIdentitaIncarico', b64, idx);
        if (sp) sp.style.display = 'none';
        if (res && res.successo) {
          window.incState.fotoDocs[id] = res.fileId;
          const card = document.getElementById(id);
          if (card && res.ocrSuccesso) {
            if (res.nome) card.querySelector('.vend-nome').value = res.nome;
            if (res.dataNascita) card.querySelector('.vend-nascita').value = res.dataNascita;
            if (res.luogoNascita) card.querySelector('.vend-luogo').value = res.luogoNascita;
            if (res.cf) card.querySelector('.vend-cf').value = res.cf;
            if (res.residenza) card.querySelector('.vend-residenza').value = res.residenza;
          }
        } else { alert((res && res.messaggio) || 'Errore lettura documento'); }
      } catch (err) { if (sp) sp.style.display = 'none'; alert('Errore foto: ' + err.message); }
    };
    r.readAsDataURL(file);
    e.target.value = '';
  };

  window.incCercaContatto = async (id) => {
    const card = document.getElementById(id);
    const q = (card?.querySelector('.vend-nome')?.value || '').trim();
    if (!q) return alert('Scrivi almeno un nome o cognome da cercare');
    try {
      const res = await incRpcCall('cercaContattoInRubricaGoogle', q);
      if (res && res.successo && res.contatto) {
        const c = res.contatto;
        if (c.nome) card.querySelector('.vend-nome').value = c.nome;
        if (c.telefono) card.querySelector('.vend-tel').value = String(c.telefono).replace(/^\+39/, '');
        if (typeof mostraToast === 'function') mostraToast('Contatto trovato in rubrica');
      } else { alert('Nessun contatto trovato in rubrica'); }
    } catch (err) { alert('Rubrica: ' + err.message); }
  };

  window.incInviaOtp = async (id) => {
    const card = document.getElementById(id);
    const nome = (card?.querySelector('.vend-nome')?.value || '').trim().toUpperCase();
    let tel = window.incGetTelefonoVenditore(card).replace(/\D/g, '');
    if (!nome || tel.length < 9) return alert('Inserisci nome e cellulare validi prima di inviare OTP.');
    if (tel.length === 10 && !tel.startsWith('39')) tel = '39' + tel;
    try {
      const res = await incRpcCall('inviaOtpIncaricoReale', tel, nome);
      alert(res && res.successo ? 'OTP inviato su WhatsApp al numero indicato!' : ((res && res.messaggio) || 'Errore invio OTP'));
    } catch (err) { alert('Errore OTP: ' + err.message); }
  };

  window.incVerificaOtp = async (id) => {
    const card = document.getElementById(id);
    const tel = window.incGetTelefonoVenditore(card).replace(/\D/g, '');
    const otp = (card?.querySelector('.input-otp')?.value || '').trim();
    if (otp.length !== 4) return alert('Inserisci OTP a 4 cifre.');
    try {
      const res = await incRpcCall('verificaOTPIncarico', tel, otp);
      if (res && res.successo) {
        card.setAttribute('data-autenticato', 'true');
        const spia = card.querySelector('.spia-otp');
        if (spia) spia.style.display = 'inline';
        card.querySelector('.input-otp').disabled = true;
      } else { alert((res && res.messaggio) || 'OTP non valido'); }
    } catch (err) { alert('Verifica OTP: ' + err.message); }
  };

  window.incCalcolaCF = (id) => {
    const card = document.getElementById(id);
    const nom = (card?.querySelector('.vend-nome')?.value || '').trim().toUpperCase();
    const data = (card?.querySelector('.vend-nascita')?.value || '').trim();
    const luogo = (card?.querySelector('.vend-luogo')?.value || '').trim().toUpperCase();
    const sesso = card?.querySelector('.vend-sesso')?.value || 'M';
    const sp = data.split('/');
    if (!nom || sp.length !== 3 || !luogo) return alert('Inserisci Cognome Nome, Data GG/MM/AAAA e Comune di nascita.');
    const lt = (s, n) => { const c = s.replace(/[^BCDFGHJKLMNPQRSTVWXYZ]/g, ''), v = s.replace(/[^AEIOU]/g, ''); return n && c.length >= 4 ? c[0] + c[2] + c[3] : (c + v + 'XXX').slice(0, 3); };
    const parti = nom.split(/\s+/), cog = parti[0] || '', nme = parti.slice(1).join('') || 'X';
    const mesi = 'ABCDEHLMPRST', gg = String(parseInt(sp[0], 10) + (sesso === 'F' ? 40 : 0)).padStart(2, '0');
    const cf15 = lt(cog, false) + lt(nme, true) + sp[2].slice(2, 4) + (mesi[parseInt(sp[1], 10) - 1] || 'A') + gg + (COMUNI[luogo] || 'XXXX');
    let sum = 0;
    for (let i = 0; i < 15; i += 1) sum += (i % 2 === 0 ? DISPARI[cf15[i]] : (isNaN(cf15[i]) ? cf15.charCodeAt(i) - 65 : Number(cf15[i]))) || 0;
    card.querySelector('.vend-cf').value = cf15 + String.fromCharCode(65 + (sum % 26));
  };

  if (document.readyState !== 'loading') window.incRenderSettoreVenditori();
  else document.addEventListener('DOMContentLoaded', window.incRenderSettoreVenditori);
})();
// — Immobiliare Giancani
