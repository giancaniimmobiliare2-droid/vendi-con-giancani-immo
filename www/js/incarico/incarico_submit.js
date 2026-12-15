(function () {
  'use strict';
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  window.incRenderSettoreSubmit = function () {
    const body = document.getElementById('incStep6Body');
    if (!body) return;
    body.innerHTML = `<div class="inc-card" id="inc_submitCard">
      <h3>📄 Riepilogo &amp; Registrazione Incarico</h3>
      <div id="inc_riepilogoBox" class="inc-riepilogo-box">Compila i passaggi precedenti per vedere il riepilogo.</div>
      <button type="button" id="inc_btnSubmitFinal" class="inc-btn" onclick="incInviaContratto()">Registra Incarico — Firma &amp; PDF 📄</button>
      <div class="inc-nav"><button type="button" class="inc-btn-sec" onclick="incGoStep(5)">← Indietro</button></div>
    </div>
    <div id="inc_successo" class="inc-card" style="display:none;text-align:center;">
      <h3 style="color:#047857;">✅ Incarico Registrato nell'App!</h3>
      <img id="inc_qrContratto" alt="QR Contratto" style="max-width:140px;margin:10px auto;display:block;border-radius:10px;border:1px solid #cbd5e1;">
      <div id="inc_boxLinkFirma" style="display:none;text-align:left;margin:10px 0;"><strong style="font-size:12px;">📲 Link Firma Remota Venditori:</strong><div id="inc_listaLinkFirma"></div></div>
      <div class="inc-grid-2" style="margin-top:10px;">
        <button type="button" id="inc_lnkStampa" class="inc-btn">📄 Apri PDF nell'App</button>
        <a id="inc_btnCondividiWaFinal" href="#" target="_blank" rel="noopener" class="inc-btn-sec" style="text-decoration:none;text-align:center;">💬 Invia WhatsApp</a>
      </div>
      <button type="button" class="inc-btn-sec" style="width:100%;margin-top:10px;" onclick="incNuovoIncarico()">➕ Nuovo Incarico</button>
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
    box.innerHTML =
      `<div><strong>🏠 Immobile:</strong> ${esc(d.tipoImmobile)} — ${esc(d.indirizzo || 'Indirizzo non inserito')}</div>` +
      `<div><strong>📐 Superficie:</strong> ${esc(sup)}</div>` +
      `<div><strong>💰 Prezzo:</strong> € ${esc(d.prezzoVendita || '0')} • <strong>Provvigione:</strong> ${esc(provv)}</div>` +
      `<div><strong>👤 Proprietari:</strong> ${d.venditori.length} (OTP OK: ${otpOk}/${d.venditori.length}, Firme: ${firmati}/${d.venditori.length})</div>` +
      `<div><strong>🗂️ Catasto:</strong> ${d.catasto.length} righe • <strong>Firma:</strong> ${esc(d.tipoFirma.toUpperCase())}</div>`;
  };

  window.incInviaContratto = async function () {
    if (typeof window.incRaccogliDatiForm !== 'function') return;
    const pacchetto = window.incRaccogliDatiForm();
    if (!pacchetto.venditori.length || !pacchetto.venditori[0].nome) return alert('Inserisci almeno un proprietario nello Step 3.');
    if (!pacchetto.catasto.length) return alert('Inserisci almeno una riga catastale nello Step 2.');
    if (pacchetto.tipoFirma !== 'cartacea' && pacchetto.venditori.some((v) => !v.autenticato)) {
      return alert('Tutti i venditori devono completare la verifica OTP WhatsApp nello Step 3.');
    }
    const card = document.getElementById('inc_submitCard'), succ = document.getElementById('inc_successo');
    if (card) card.style.display = 'none';
    window.incSetLoading(true, 'Registrazione Incarico e generazione PDF in corso...');
    try {
      const fn = pacchetto.tipoFirma === 'remota' ? 'generaLinkFirmaRemotaIncarico' : 'salvaDatiIncarico';
      const res = await incRpcCall(fn, pacchetto);
      window.incSetLoading(false, '');
      if (!res || !res.successo) {
        if (card) card.style.display = 'block';
        return alert((res && res.messaggio) || 'Errore durante la registrazione.');
      }
      if (window.incState.bozzaId) incRpcCall('completaBozzaIncarico', window.incState.bozzaId).catch(() => null);
      if (pacchetto.tipoFirma === 'remota') {
        const box = document.getElementById('inc_boxLinkFirma'), lista = document.getElementById('inc_listaLinkFirma');
        if (box) box.style.display = 'block';
        if (lista) {
          lista.innerHTML = pacchetto.venditori.map((v, i) => {
            const url = `${res.urlBase}?page=firma_incarico&token=${encodeURIComponent(res.token)}&cli=${i}`;
            return `<div style="margin-top:6px;"><button type="button" class="inc-btn-sm" onclick="vpOpenInAppBrowser('${url}', 'Firma ${esc(v.nome)}')">✍️ Firma ${esc(v.nome)}</button></div>`;
          }).join('');
        }
      } else if (res.urlPdf) {
        const qr = document.getElementById('inc_qrContratto'), lnk = document.getElementById('inc_lnkStampa'), wa = document.getElementById('inc_btnCondividiWaFinal');
        if (qr) qr.src = 'https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=' + encodeURIComponent(res.urlPdf);
        if (lnk) lnk.onclick = () => (typeof vpOpenInAppBrowser === 'function' ? vpOpenInAppBrowser(res.urlPdf, 'Incarico di Vendita PDF') : window.open(res.urlPdf, '_blank'));
        let tel0 = (pacchetto.venditori[0].telefono || '').replace(/\D/g, '');
        if (tel0.length === 10 && !tel0.startsWith('39')) tel0 = '39' + tel0;
        if (wa) wa.href = `https://wa.me/${tel0}?text=${encodeURIComponent('IMMOBILIARE GIANCANI\n📄 Il tuo incarico firmato:\n' + res.urlPdf)}`;
      }
      if (succ) succ.style.display = 'block';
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
    window.incState.firme = {};
    window.incState.fotoDocs = {};
    window.incState.bozzaId = null;
    window.incGoStep(1);
  };

  if (document.readyState !== 'loading') window.incRenderSettoreSubmit();
  else document.addEventListener('DOMContentLoaded', window.incRenderSettoreSubmit);
})();
// — Immobiliare Giancani
