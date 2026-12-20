(function () {
  'use strict';
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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

  window.incHubLista = [];

  function statoLabel(st) {
    const map = {
      DA_FIRMARE_CLIENTE: '✍️ Pronto da Visionare e Firmare (Preparato dall\'Agente)',
      IN_VERIFICA_AGENTE: '🛡️ Incarico in Verifica Agente (AML e Prezzo)',
      IN_ATTESA_CONTROFIRMA_AGENTE: '⏳ Firme Proprietari Complete — Attesa Firma Agente',
      RICHIESTA_MODIFICHE: '✏️ Richiesta Integrazione dall\'Agente',
      COMPLETATO_PDF_FIRMATO: '✅ Firmato da Entrambi — PDF Definitivo Pronto!'
    };
    return map[st] || st;
  }

  function renderHub(box) {
    const lista = window.incHubLista || [];
    const daFirmare = lista.filter((i) => i.stato === 'DA_FIRMARE_CLIENTE' || i.stato === 'RICHIESTA_MODIFICHE');
    const inCorso = lista.filter((i) => i.stato === 'IN_VERIFICA_AGENTE' || i.stato === 'IN_ATTESA_CONTROFIRMA_AGENTE');
    const firmati = lista.filter((i) => i.stato === 'COMPLETATO_PDF_FIRMATO' && i.pdfUrl);

    let html = '<div class="inc-card inc-hub-wrap"><div class="inc-row-head"><h3>📋 I Tuoi Incarichi &amp; Doppia Firma</h3>' +
      '<button type="button" class="inc-btn-sm" onclick="incRefreshHub()">🔄 Aggiorna</button></div>';

    if (!lista.length) {
      html += '<p class="inc-sub">Nessun incarico attivo collegato a questo profilo: scegli sotto se firmarne uno inviato dall\'agente o prepararne uno nuovo da zero.</p>';
    }

    if (daFirmare.length) {
      html += '<div class="inc-hub-sec"><strong>1️⃣ Incarichi da Visionare / Firmare</strong>';
      daFirmare.forEach((it) => {
        const fs = it.firmeStats || { firmati: 0, totale: 1 };
        html += `<div class="inc-hub-item">
          <div><strong>${esc(it.tipologia)} — ${esc(it.viaIndirizzo)}</strong> (€ ${esc(it.prezzo)})</div>
          <div class="inc-badge-stato">${esc(statoLabel(it.stato))} • Firme: ${fs.firmati}/${fs.totale}</div>
          ${it.noteVerifica ? `<div class="inc-note-ag">📌 Nota Agente: ${esc(it.noteVerifica)}</div>` : ''}
          <button type="button" class="inc-btn-sm" onclick="incApriPraticaHub('${esc(it.idIncarico)}')">👁️ Visiona Tutto &amp; Firma</button>
          <button type="button" class="inc-btn-sec" style="padding:6px 10px;font-size:11.5px;margin-top:4px;margin-left:4px;" onclick="incInviaLinkCoOwnerHub('${esc(it.idIncarico)}')">📲 Invia Link Firma WhatsApp</button>
        </div>`;
      });
      html += '</div>';
    }

    if (inCorso.length) {
      html += '<div class="inc-hub-sec"><strong>⏳ Pratiche in Verifica / Attesa Controfirma Agente</strong>';
      inCorso.forEach((it) => {
        const fs = it.firmeStats || { firmati: 0, totale: 1 };
        html += `<div class="inc-hub-item">
          <div><strong>${esc(it.tipologia)} — ${esc(it.viaIndirizzo)}</strong> (€ ${esc(it.prezzo)})</div>
          <div class="inc-badge-stato">${esc(statoLabel(it.stato))} • Firme: ${fs.firmati}/${fs.totale}</div>
          <button type="button" class="inc-btn-sec" style="padding:6px 10px;font-size:11.5px;margin-top:4px;" onclick="incApriPraticaHub('${esc(it.idIncarico)}')">✍️ Apri / Aggiungi Firma Comproprietario</button>
          <button type="button" class="inc-btn-sec" style="padding:6px 10px;font-size:11.5px;margin-top:4px;margin-left:4px;" onclick="incInviaLinkCoOwnerHub('${esc(it.idIncarico)}')">📲 Link Firma WhatsApp</button>
        </div>`;
      });
      html += '</div>';
    }

    if (firmati.length) {
      html += '<div class="inc-hub-sec"><strong>📂 I Miei Incarichi Firmati (PDF Definitivo)</strong>';
      firmati.forEach((it) => {
        html += `<div class="inc-hub-item inc-hub-done">
          <div><strong>${esc(it.tipologia)} — ${esc(it.viaIndirizzo)}</strong> (€ ${esc(it.prezzo)})</div>
          <div class="inc-badge-stato">${esc(statoLabel(it.stato))}</div>
          <button type="button" class="inc-btn" style="margin-top:6px;" onclick="incApriPdfHub('${esc(it.pdfUrl)}')">📄 Apri PDF Firmato nell'App</button>
        </div>`;
      });
      html += '</div>';
    }

    html += '<button type="button" class="inc-btn-sec" style="width:100%;margin-top:8px;" onclick="incNuovoIncarico()">➕ 2️⃣ Prepara Nuovo Incarico per Verifica Agente</button></div>';
    box.innerHTML = html;
  }

  window.incInviaLinkCoOwnerHub = async function (idIncarico) {
    const sess = getAuthSession();
    if (!sess || typeof VP_API_URL === 'undefined') return alert('Effettua prima il login.');
    try {
      const resp = await fetch(VP_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'venditore_incarico_invia_link_co',
          username: sess.username,
          password: sess.password,
          sessionToken: sess.sessionToken,
          idImmobile: sess.idImmobile,
          idIncarico: idIncarico
        })
      });
      const data = await resp.json();
      if (!data || !data.ok || !Array.isArray(data.links) || !data.links.length) {
        return alert((data && data.error) || 'Nessun link disponibile.');
      }
      if (data.links.length === 1) {
        window.open(data.links[0].waUrl, '_blank', 'noopener');
        return;
      }
      const scelta = prompt('Quale comproprietario vuoi invitare su WhatsApp?\n' + data.links.map((l, idx) => `${idx + 1}) ${l.nome}`).join('\n'), '1');
      const ix = (parseInt(scelta, 10) || 1) - 1;
      const picked = data.links[ix] || data.links[0];
      if (picked && picked.waUrl) window.open(picked.waUrl, '_blank', 'noopener');
    } catch (e) {
      alert('Errore generazione link firma: ' + e.message);
    }
  };

  window.incApriPraticaHub = function (idIncarico) {
    const rec = (window.incHubLista || []).find((x) => x.idIncarico === idIncarico);
    if (!rec || typeof window.incCaricaDatiNellEditor !== 'function') return;
    window.incCaricaDatiNellEditor(rec);
    if (typeof window.incGoStep === 'function') window.incGoStep(1);
    if (typeof mostraToast === 'function') mostraToast('Pratica ' + idIncarico + ' caricata nell\'app');
  };

  window.incApriPdfHub = function (url) {
    if (!url) return;
    if (typeof window.vpOpenInAppBrowser === 'function') window.vpOpenInAppBrowser(url, 'Incarico Firmato PDF');
    else window.open(url, '_blank');
  };

  window.incRefreshHub = async function () {
    const box = document.getElementById('inc_clientHubBox');
    if (!box) return;
    const sess = getAuthSession();
    if (!sess || typeof VP_API_URL === 'undefined') {
      box.innerHTML = '<div class="inc-card"><p class="inc-sub">🔐 Effettua il login in <strong>"Il Mio Immobile"</strong> per vedere gli incarichi inviati dall\'agente o i tuoi PDF firmati.</p></div>';
      return;
    }
    try {
      const resp = await fetch(VP_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'venditore_incarichi_lista',
          username: sess.username,
          password: sess.password,
          sessionToken: sess.sessionToken,
          idImmobile: sess.idImmobile
        })
      });
      const data = await resp.json();
      if (data && data.ok) {
        window.incHubLista = data.incarichi || [];
        renderHub(box);
      } else {
        box.innerHTML = `<div class="inc-card"><p class="inc-sub">⚠️ ${esc((data && data.error) || 'Nessun incarico disponibile.')}</p></div>`;
      }
    } catch (e) {
      box.innerHTML = '<div class="inc-card"><p class="inc-sub">⚠️ Impossibile aggiornare elenco incarichi offline.</p></div>';
    }
  };
})();
// — Immobiliare Giancani
