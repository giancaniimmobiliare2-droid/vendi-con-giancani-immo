(function () {
  'use strict';
  const gv = (id, defVal) => { const el = document.getElementById(id); return el ? el.value : (defVal || ''); };
  const sv = (id, val) => { const el = document.getElementById(id); if (el && val != null) el.value = val; };

  window.incRenderSettoreFirma = function () {
    const b = document.getElementById('incStep5Body');
    if (b) {
      b.innerHTML = `<div class="inc-card">
        <h3>✍️ Modalità Firma &amp; Bozze</h3>
        <label class="inc-lbl">Modalità di Sottoscrizione</label>
        <select id="inc_tipoFirma" onchange="incOnTipoFirma()">
          <option value="digitale">Firma Digitale sullo Schermo</option>
          <option value="remota">Firma Remota via WhatsApp</option>
          <option value="cartacea">Stampa e Firma su Carta</option>
        </select>
        <div id="inc_statoAutoSave" class="inc-autosave-bar">💾 Salvataggio automatico pronto</div>
        <div class="inc-grid-2" style="margin-top:8px;">
          <button type="button" id="inc_btnSalvaBozza" class="inc-btn-sec" onclick="incSalvaBozza(true)">💾 Salva Bozza Ora</button>
          <button type="button" id="inc_btnCaricaBozza" class="inc-btn-sec" onclick="incMostraBozzeLocali()">📂 Riprendi Bozza</button>
        </div>
        <div class="inc-nav">
          <button type="button" class="inc-btn-sec" onclick="incGoStep(3)">← Indietro</button>
          <button type="button" id="inc_btnToSubmit" class="inc-btn" onclick="incGoStep(6)">Avanti → Riepilogo &amp; Invia</button>
        </div>
      </div>`;
    }
    if (!document.getElementById('inc_modalFirmaFullscreen')) {
      const modal = document.createElement('div');
      modal.id = 'inc_modalFirmaFullscreen';
      modal.className = 'inc-firma-modal';
      modal.style.display = 'none';
      modal.innerHTML = `<div class="inc-firma-head"><span>✍️ FIRMA DIGITALE VENDITORE</span><small>Traccia la firma qui sotto</small></div>
        <div class="inc-firma-canvas-wrap"><canvas id="inc_canvasFullscreen"></canvas></div>
        <div class="inc-firma-actions">
          <button type="button" class="inc-btn-sec" onclick="incPulisciFirma()">🧹 Pulisci</button>
          <button type="button" class="inc-btn-del" onclick="incChiudiFirmaFullscreen()">✕ Annulla</button>
          <button type="button" class="inc-btn" onclick="incSalvaFirmaFullscreen()">💾 Applica</button>
        </div>`;
      document.body.appendChild(modal);
    }
    window.incOnTipoFirma();
  };

  window.incOnTipoFirma = function () {
    const t = gv('inc_tipoFirma', 'digitale');
    document.querySelectorAll('.blocco-canvas-venditore').forEach((c) => { c.style.display = t === 'digitale' ? 'flex' : 'none'; });
    const btn = document.getElementById('inc_btnSubmitFinal');
    if (btn) btn.textContent = t === 'remota' ? 'Genera e Invia Link ai Venditori 🚀' : (t === 'cartacea' ? 'Genera e Stampa su Carta 📄' : 'Registra Incarico — Firma & PDF 📄');
  };

  window.incApriFirmaFullscreen = function (vendId) {
    window.incState.firmaVendId = vendId;
    const m = document.getElementById('inc_modalFirmaFullscreen'), cv = document.getElementById('inc_canvasFullscreen');
    if (!m || !cv) return;
    m.style.display = 'flex';
    const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
    cv.width = Math.max(280, r.width) * dpr; cv.height = Math.max(180, r.height) * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.strokeStyle = '#0f172a';
    let drawing = false, last = null;
    const pos = (e) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    cv.onpointerdown = (e) => { drawing = true; last = pos(e); if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (!drawing) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; };
    cv.onpointerup = () => { drawing = false; };
  };

  window.incPulisciFirma = () => { const cv = document.getElementById('inc_canvasFullscreen'); if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); };
  window.incChiudiFirmaFullscreen = () => { const m = document.getElementById('inc_modalFirmaFullscreen'); if (m) m.style.display = 'none'; };
  window.incSalvaFirmaFullscreen = () => {
    const cv = document.getElementById('inc_canvasFullscreen'), id = window.incState.firmaVendId;
    if (cv && id) {
      window.incState.firme[id] = cv.toDataURL('image/png');
      const st = document.getElementById('statusFirma_' + id);
      if (st) { st.textContent = '✅ Firmato in-App'; st.style.color = '#059669'; }
    }
    window.incChiudiFirmaFullscreen();
  };

  window.incRaccogliDatiForm = function () {
    const tipoFirma = gv('inc_tipoFirma', 'digitale');
    const vCards = Array.from(document.querySelectorAll('#inc_listaVenditori .inc-vend-card'));
    const venditori = vCards.map((c) => ({
      nome: (c.querySelector('.vend-nome')?.value || '').trim().toUpperCase(),
      dataNascita: (c.querySelector('.vend-nascita')?.value || '').trim(),
      luogoNascita: (c.querySelector('.vend-luogo')?.value || '').trim().toUpperCase(),
      cf: (c.querySelector('.vend-cf')?.value || '').trim().toUpperCase(),
      residenza: (c.querySelector('.vend-residenza')?.value || '').trim().toUpperCase(),
      telefono: typeof window.incGetTelefonoVenditore === 'function' ? window.incGetTelefonoVenditore(c) : '',
      quota: (c.querySelector('.vend-quota')?.value || '').trim(),
      firma: tipoFirma === 'digitale' ? (window.incState.firme[c.id] || '') : '',
      autenticato: c.getAttribute('data-autenticato') === 'true'
    }));
    const catasto = Array.from(document.querySelectorAll('#inc_listaCatasto .inc-rigaCatasto')).map((r) => ({
      foglio: (r.querySelector('.cat-foglio')?.value || '').trim(),
      particella: (r.querySelector('.cat-particella')?.value || '').trim(),
      sub: (r.querySelector('.cat-sub')?.value || '').trim(),
      categoria: (r.querySelector('.cat-categoria')?.value || '').trim().toUpperCase(),
      consistenza: (r.querySelector('.cat-consistenza')?.value || '').trim().toUpperCase(),
      descrizione: (r.querySelector('.cat-descrizione')?.value || '').trim().toUpperCase()
    }));
    const documenti = vCards.map((c) => window.incState.fotoDocs[c.id] || null);
    return {
      agente: gv('inc_agente', 'Immobiliare Giancani'), luogoFirma: gv('inc_luogoFirma', 'Favara (AG)'),
      dataIncarico: gv('inc_dataIncarico'), tipoIncarico: gv('inc_tipoIncarico', 'ESCLUSIVA'),
      tipoImmobile: gv('inc_tipoImmobile', 'Appartamento'), affittato: gv('inc_affittato', 'no'),
      indirizzo: gv('inc_indirizzo'), superficie: gv('inc_superficie'),
      urbanisticaCatastale: gv('inc_urbanisticaCatastale'), condizioniCondominiali: gv('inc_condizioniCondominiali') || 'Nulla da segnalare',
      classeEnergeticaApe: gv('inc_classeEnergeticaApe', 'N/D'), mutuoResiduo: gv('inc_mutuoResiduo'),
      dataRogitoPrevista: gv('inc_dataRogitoPrevista'),
      prezzoVendita: String(gv('inc_prezzoVendita')).replace(/\./g, '').replace(',', '.'),
      prezzoMinimo: String(gv('inc_prezzoMinimo')).replace(/\./g, '').replace(',', '.'),
      durataMesi: gv('inc_durataMesi', '24'), noteLibere: gv('inc_noteLibere'), catasto_tipo: gv('inc_catasto_tipo', 'FABBRICATI'),
      venditori, catasto, documenti, tipoFirma,
      aml_natura_giuridica: gv('inc_aml_natura_giuridica'), aml_area_geo: gv('inc_aml_area_geo'),
      aml_comportamento: gv('inc_aml_comportamento'), aml_origine_fondi: gv('inc_aml_origine_fondi'),
      aml_frequenza: gv('inc_aml_frequenza'), aml_congruita: gv('inc_aml_congruita'),
      aml_profilo_finale: gv('inc_aml_profilo_finale', 'MEDIO'), aml_note_motivazione: gv('inc_aml_note_motivazione'),
      aml_settore_attivita: gv('inc_aml_settore_attivita'), aml_pep: gv('inc_aml_pep', 'no'),
      aml_scopo_operazione: gv('inc_aml_scopo_operazione', 'abitazione_principale'), aml_scopo_altro: gv('inc_aml_scopo_altro')
    };
  };

  window.incSalvaBozza = async function (manuale) {
    const dati = window.incRaccogliDatiForm();
    try { localStorage.setItem('inc_bozza_corrente_v1', JSON.stringify(dati)); } catch (_) {}
    const st = document.getElementById('inc_statoAutoSave');
    if (st) st.textContent = '💾 Bozza locale salvata alle ' + new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    if (manuale && typeof incRpcCall === 'function') {
      try {
        const res = await incRpcCall('salvaBozzaIncarico', dati, window.incState.bozzaId);
        if (res && res.idBozza) window.incState.bozzaId = res.idBozza;
        if (typeof mostraToast === 'function') mostraToast('Bozza salvata sul cloud e su telefono');
      } catch (e) { if (typeof mostraToast === 'function') mostraToast('Bozza salvata in locale'); }
    }
  };

  window.incCaricaDatiNellEditor = function (incRec) {
    if (!incRec || typeof incRec !== 'object') return;
    const d = incRec.dati || {};
    window.incState.idIncarico = incRec.idIncarico || null;
    window.incState.origine = incRec.origine || 'CLIENTE';
    window.incState.statoWorkflow = incRec.stato || '';
    window.incState.firme = {};
    ['agente','luogoFirma','dataIncarico','tipoIncarico','tipoImmobile','affittato','indirizzo','superficie','urbanisticaCatastale','condizioniCondominiali','classeEnergeticaApe','mutuoResiduo','dataRogitoPrevista','prezzoVendita','prezzoMinimo','durataMesi','noteLibere','catasto_tipo','tipoFirma'].forEach((k) => sv('inc_' + k, d[k]));
    if (typeof window.incAggiornaCalcoloProvv === 'function') window.incAggiornaCalcoloProvv();
    if (Array.isArray(d.venditori) && d.venditori.length && typeof window.incAggiungiVenditore === 'function') {
      const lv = document.getElementById('inc_listaVenditori'); if (lv) lv.innerHTML = '';
      d.venditori.forEach((v) => window.incAggiungiVenditore(v));
    }
    if (Array.isArray(d.catasto) && d.catasto.length && typeof window.incAggiungiRigaCatasto === 'function') {
      const lc = document.getElementById('inc_listaCatasto'); if (lc) lc.innerHTML = '';
      d.catasto.forEach((c) => window.incAggiungiRigaCatasto(c));
    }
    const isLocked = incRec.origine === 'AGENTE';
    document.querySelectorAll('#incStep1Body input, #incStep1Body select, #incStep1Body textarea, #incStep2Body input, #incStep2Body select, #incStep2Body textarea').forEach((el) => {
      el.disabled = isLocked;
    });
    const lockMsg = document.getElementById('inc_lockAgentBanner');
    if (lockMsg) lockMsg.style.display = isLocked ? 'block' : 'none';
  };

  window.incMostraBozzeLocali = function () {
    const raw = localStorage.getItem('inc_bozza_corrente_v1');
    if (!raw) return alert('Nessuna bozza salvata su questo dispositivo.');
    try {
      const d = JSON.parse(raw);
      ['agente','luogoFirma','dataIncarico','tipoIncarico','tipoImmobile','affittato','indirizzo','superficie','urbanisticaCatastale','condizioniCondominiali','classeEnergeticaApe','mutuoResiduo','dataRogitoPrevista','prezzoVendita','prezzoMinimo','durataMesi','noteLibere','catasto_tipo','tipoFirma','aml_natura_giuridica','aml_area_geo','aml_comportamento','aml_origine_fondi','aml_frequenza','aml_congruita','aml_profilo_finale','aml_note_motivazione','aml_settore_attivita','aml_pep','aml_scopo_operazione','aml_scopo_altro'].forEach((k) => sv('inc_' + k, d[k]));
      if (typeof window.incAggiornaCalcoloProvv === 'function') window.incAggiornaCalcoloProvv();
      if (typeof window.incAggiornaBadgeAml === 'function') window.incAggiornaBadgeAml();
      if (Array.isArray(d.venditori) && d.venditori.length && typeof window.incAggiungiVenditore === 'function') {
        const lv = document.getElementById('inc_listaVenditori'); if (lv) lv.innerHTML = '';
        d.venditori.forEach((v) => window.incAggiungiVenditore(v));
      }
      if (Array.isArray(d.catasto) && d.catasto.length && typeof window.incAggiungiRigaCatasto === 'function') {
        const lc = document.getElementById('inc_listaCatasto'); if (lc) lc.innerHTML = '';
        d.catasto.forEach((c) => window.incAggiungiRigaCatasto(c));
      }
      if (typeof mostraToast === 'function') mostraToast('Bozza caricata nell\'editor');
    } catch (e) { alert('Errore caricamento bozza'); }
  };

  if (document.readyState !== 'loading') window.incRenderSettoreFirma();
  else document.addEventListener('DOMContentLoaded', window.incRenderSettoreFirma);
})();
// — Immobiliare Giancani
