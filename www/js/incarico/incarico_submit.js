(function () {
  'use strict';
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function getAuthSession() {
    if (window.vpSession && (window.vpSession.username || window.vpSession.sessionToken)) {
      const imm = (window.vpSession.data && window.vpSession.data.immobile) || {};
      return {
        username: window.vpSession.username || '',
        password: window.vpSession.password || '',
        sessionToken: window.vpSession.sessionToken || '',
        idImmobile: imm.id || imm.idImmobile || ''
      };
    }
    try {
      const saved = JSON.parse(localStorage.getItem('vp_session_v1') || 'null');
      if (saved && saved.username) return saved;
    } catch (_) {}
    return null;
  }

  window.incRenderSettoreSubmit = function () {
    const body = document.getElementById('incStep6Body');
    if (!body) return;
    body.innerHTML = `<div class="inc-card" id="inc_submitCard">
      <h3>📄 Riepilogo &amp; Invio Incarico</h3>
      <div id="inc_riepilogoBox" class="inc-riepilogo-box">Compila i passaggi precedenti per vedere il riepilogo.</div>
      <button type="button" id="inc_btnSubmitFinal" class="inc-btn" onclick="incInviaContratto()">Invia Incarico &amp; Firme 🚀</button>
      <div class="inc-nav"><button type="button" class="inc-btn-sec" onclick="incGoStep(5)">← Indietro</button></div>
    </div>
    <div id="inc_successo" class="inc-card" style="display:none;text-align:center;">
      <h3 id="inc_succTitle" style="color:#047857;">✅ Incarico Inviato con Successo!</h3>
      <p id="inc_succDesc" style="font-size:12.5px;color:#334155;margin:6px 0 10px;"></p>
      <img id="inc_qrContratto" alt="QR Contratto" style="display:none;max-width:140px;margin:10px auto;border-radius:10px;border:1px solid #cbd5e1;">
      <div class="inc-grid-2" style="margin-top:10px;">
        <button type="button" id="inc_lnkStampa" class="inc-btn" style="display:none;">📄 Apri PDF nell'App</button>
        <a id="inc_btnCondividiWaFinal" href="#" target="_blank" rel="noopener" class="inc-btn-sec" style="text-decoration:none;text-align:center;">💬 Avvisa Agenzia</a>
      </div>
      <button type="button" class="inc-btn-sec" style="width:100%;margin-top:10px;" onclick="incNuovoIncarico()">➕ Torna all'Elenco Incarichi</button>
    </div>`;
  };

  window.incAggiornaRiepilogoSubmit = function () {
    const box = document.getElementById('inc_riepilogoBox');
    if (!box || typeof window.incRaccogliDatiForm !== 'function') return;
    const d = window.incRaccogliDatiForm();
    const provv = document.getElementById('inc_lblTotaleProvv')?.textContent || '—';
    const sup = String(d.superficie || 'Non indicata').replace(/\b(m²|mq\.?|MQ\.?|m2)\b/gi, 'metri quadri');
    const firmati = d.venditori.filter((v) => Boolean(v.firma)).length;
    const otpOk = d.venditori.filter((v) => v.autenticato).length;
    const flussoTxt = window.incState.origine === 'AGENTE'
      ? 'Flusso 1 — Incarico preparato dall\'Agente (doppia firma finale con Agente)'
      : 'Flusso 2 — Compilato da te, inviato in verifica all\'Agente Immobiliare (AML + Controfirma)';
    box.innerHTML =
      `<div style="margin-bottom:4px;color:#1e3a8a;"><strong>🔐 Modalità:</strong> ${esc(flussoTxt)}</div>` +
      `<div><strong>🏠 Immobile:</strong> ${esc(d.tipoImmobile)} — ${esc(d.indirizzo || 'Indirizzo non inserito')}</div>` +
      `<div><strong>📐 Superficie:</strong> ${esc(sup)}</div>` +
      `<div><strong>💰 Prezzo:</strong> € ${esc(d.prezzoVendita || '0')} • <strong>Provvigione (min 2.500€+IVA):</strong> ${esc(provv)}</div>` +
      `<div><strong>👤 Proprietari:</strong> ${d.venditori.length} (OTP OK: ${otpOk}/${d.venditori.length}, Firme raccolte: ${firmati}/${d.venditori.length})</div>` +
      `<div><strong>🗂️ Catasto:</strong> ${d.catasto.length} righe • <strong>Firma:</strong> ${esc(d.tipoFirma.toUpperCase())}</div>`;
  };

  window.incInviaContratto = async function () {
    if (typeof window.incRaccogliDatiForm !== 'function') return;
    const pacchetto = window.incRaccogliDatiForm();
    if (!pacchetto.venditori.length || !pacchetto.venditori[0].nome) return alert('Inserisci almeno un proprietario nello Step 3.');
    if (!pacchetto.catasto.length) return alert('Inserisci almeno una riga catastale nello Step 2.');
    const session = getAuthSession();
    if (!session || typeof VP_API_URL === 'undefined') {
      return alert('Effettua prima il login nella sezione "Il Mio Immobile" per collegare l\'incarico al tuo profilo.');
    }

    const card = document.getElementById('inc_submitCard'), succ = document.getElementById('inc_successo');
    if (card) card.style.display = 'none';
    window.incSetLoading(true, 'Invio sicuro ad Immobiliare Giancani in corso...');
    try {
      const resp = await fetch(VP_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'venditore_incarico_salva',
          username: session.username,
          password: session.password,
          sessionToken: session.sessionToken,
          idImmobile: session.idImmobile,
          idIncarico: window.incState.idIncarico || '',
          dati: pacchetto
        })
      });
      const res = await resp.json();
      window.incSetLoading(false, '');
      if (!res || !res.ok) {
        if (card) card.style.display = 'block';
        return alert((res && res.error) || 'Errore durante l\'invio incarico.');
      }
      if (window.incState.bozzaId && typeof incRpcCall === 'function') {
        incRpcCall('completaBozzaIncarico', window.incState.bozzaId).catch(() => null);
      }
      const inc = res.incarico || {};
      const stats = res.stats || inc.firmeStats || { firmati: 0, totale: 1, tuttiFirmati: false };
      let title = '✅ Incarico Inviato!';
      let msg = '';
      if (inc.stato === 'IN_ATTESA_CONTROFIRMA_AGENTE') {
        title = '🎉 Tutte le Firme Proprietari Raccolte!';
        msg = `Perfetto (${stats.firmati}/${stats.totale} proprietari firmati). Ora l'Agente Immobiliare apporrà la controfirma e accettazione finale per generare il tuo PDF.`;
      } else if (inc.stato === 'DA_FIRMARE_CLIENTE') {
        title = '✍️ Firma Parziale Registrata (' + stats.firmati + '/' + stats.totale + ')';
        msg = 'La tua firma è salvata! Gli altri comproprietari possono aprire l\'app dal loro accesso o dallo stesso telefono per completare.';
      } else {
        title = '🛡️ Incarico Inviato in Verifica all\'Agente!';
        msg = 'L\'Agente Immobiliare verificherà i dati, compilerà la parte AML riservata e controfirmerà per generare il PDF definitivo.';
      }
      const tEl = document.getElementById('inc_succTitle'), dEl = document.getElementById('inc_succDesc'), wa = document.getElementById('inc_btnCondividiWaFinal');
      if (tEl) tEl.textContent = title;
      if (dEl) dEl.textContent = msg;
      if (wa) {
        wa.href = `https://wa.me/393201667156?text=${encodeURIComponent('Salve Immobiliare Giancani, ho appena completato/firmato la pratica incarico ' + (inc.idIncarico || '') + ' per ' + (pacchetto.indirizzo || '') + '. — Immobiliare Giancani')}`;
      }
      if (succ) succ.style.display = 'block';
      if (typeof window.incRefreshHub === 'function') window.incRefreshHub();
      if (typeof window.incFesteggiaFineIncarico === 'function') window.incFesteggiaFineIncarico(title, msg, inc.pdfUrl || '');
    } catch (err) {
      window.incSetLoading(false, '');
      if (card) card.style.display = 'block';
      alert('Errore invio: ' + err.message);
    }
  };

  window.incNuovoIncarico = function () {
    const card = document.getElementById('inc_submitCard'), succ = document.getElementById('inc_successo');
    if (succ) succ.style.display = 'none';
    if (card) card.style.display = 'block';
    window.incState.idIncarico = null;
    window.incState.origine = 'CLIENTE';
    window.incState.firme = {};
    window.incState.fotoDocs = {};
    window.incState.bozzaId = null;
    document.querySelectorAll('#incStep1Body input, #incStep1Body select, #incStep1Body textarea, #incStep2Body input, #incStep2Body select, #incStep2Body textarea').forEach((el) => { el.disabled = false; });
    const lockMsg = document.getElementById('inc_lockAgentBanner');
    if (lockMsg) lockMsg.style.display = 'none';
    if (typeof window.incRefreshHub === 'function') window.incRefreshHub();
    window.incGoStep(1);
  };

  if (document.readyState !== 'loading') window.incRenderSettoreSubmit();
  else document.addEventListener('DOMContentLoaded', window.incRenderSettoreSubmit);
})();
// — Immobiliare Giancani
