async function incRpcCall(fnName, ...args) {
  const url = (typeof MASTER_WEBAPP_URL !== 'undefined' ? MASTER_WEBAPP_URL : 'https://script.google.com/macros/s/AKfycbwEeH82YCSoOc-KRZx6pSQa_k3Kb5i252_Ajljlo20IOBinGiqA1E0ZE_2gKljHpLu3/exec');
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'fv_rpc', fn: fnName, args: args })
  });
  const text = await resp.text();
  const data = JSON.parse(text);
  if (!data.ok) throw new Error(data.error || 'Errore server incarico');
  return data.result;
}

window.incState = {
  step: 1,
  totalSteps: 6,
  role: 'client',
  idIncarico: null,
  origine: 'CLIENTE',
  statoWorkflow: '',
  bozzaId: null,
  venditoriCount: 0,
  catastoCount: 0,
  firme: {},
  fotoDocs: {},
  modalitaFirma: 'presenza',
  initialized: false
};

window.incSetLoading = function (bool, msg) {
  const el = document.getElementById('incLoader');
  if (!el) return;
  el.style.display = bool ? 'flex' : 'none';
  const m = el.querySelector('.inc-loader-msg');
  if (m) m.textContent = msg || '';
};

window.incGoStep = function (step) {
  let s = Math.max(1, Math.min(6, step));
  // Sicurezza ruoli: AML (step 4) è compilato solo dall'Agente Immobiliare
  if (window.incState.role === 'client' && s === 4) {
    s = step > window.incState.step ? 5 : 3;
  }
  window.incState.step = s;
  document.querySelectorAll('.inc-step-pane[data-step]').forEach(p => {
    p.classList.toggle('active', parseInt(p.dataset.step, 10) === s);
  });
  document.querySelectorAll('.inc-step-chip[data-step]').forEach(c => {
    c.classList.toggle('active', parseInt(c.dataset.step, 10) === s);
  });
  if (typeof window.incUpdateDoctorCoach === 'function') {
    const customMsg = window.incState.origine === 'AGENTE' && s <= 2
      ? 'Incarico predisposto dall\'Agente: verifica i dati dell\'immobile e procedi alla firma!'
      : '';
    window.incUpdateDoctorCoach(s, customMsg);
  }
  if (s === 6 && typeof window.incAggiornaRiepilogoSubmit === 'function') {
    window.incAggiornaRiepilogoSubmit();
  }
  window.incSetLoading(false, '');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.initIncaricoApp = function () {
  const imm = (window.vpSession && window.vpSession.data && window.vpSession.data.immobile) || null;
  const banner = document.getElementById('incPrefillBanner');
  if (banner) banner.style.display = imm ? 'block' : 'none';
  if (!window.incState.initialized) {
    window.incState.initialized = true;
    const root = document.getElementById('incRootContainer');
    if (root) {
      ['incRenderSettoreDati', 'incRenderSettoreVenditori', 'incRenderSettoreAml', 'incRenderSettoreFirma', 'incRenderSettoreSubmit'].forEach(fn => {
        if (typeof window[fn] === 'function') {
          try { window[fn](root); } catch (e) { console.error(fn, e); }
        }
      });
    }
    const d = document.getElementById('inc_dataIncarico');
    if (d && !d.value) d.value = new Date().toISOString().slice(0, 10);
    const pref = document.getElementById('incPrefillBtn');
    if (pref) {
      pref.onclick = () => {
        const curImm = (window.vpSession && window.vpSession.data && window.vpSession.data.immobile) || null;
        if (!curImm) return;
        const setV = (id, v) => { const t = document.getElementById(id); if (t && v != null) t.value = v; };
        setV('inc_indirizzo', curImm.indirizzo || '');
        const mqVal = String(curImm.superficie || '').replace(/\b(m²|mq\.?|MQ\.?|m2)\b/gi, 'metri quadri');
        setV('inc_superficie', mqVal);
        const prNum = String(curImm.prezzo || '').replace(/[^\d]/g, '');
        setV('inc_prezzoVendita', prNum);
        if (typeof window.incAggiornaCalcoloProvv === 'function') window.incAggiornaCalcoloProvv();
        if (typeof mostraToast === 'function') mostraToast('Dati immobile importati nell\'incarico');
      };
    }
    setInterval(() => { if (typeof window.incSalvaBozza === 'function' && document.getElementById('tab-incarico')?.classList.contains('active')) window.incSalvaBozza(false); }, 30000);
  }
  if (typeof window.incRefreshHub === 'function') window.incRefreshHub();
  window.incGoStep(1);
};

window.incOpenNativeTab = function () {
  if (typeof switchTabById === 'function') switchTabById('tab-incarico');
  window.initIncaricoApp();
};

// — Immobiliare Giancani
