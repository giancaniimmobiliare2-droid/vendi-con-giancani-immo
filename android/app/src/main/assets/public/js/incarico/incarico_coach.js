(function () {
  'use strict';

  const STEPS_COACH = {
    1: { expr: 0, title: 'Ottimo inizio!', text: 'Inserisci o controlla i dati dell\'immobile: ogni dettaglio chiaro accelera la vendita!' },
    2: { expr: 2, title: 'Condizioni trasparenti!', text: 'Provvigione 3% + IVA (minimo garantito 2.500 € + IVA). Continua così!' },
    3: { expr: 1, title: 'Quasi al traguardo!', text: 'Se siete più comproprietari, ognuno verifica OTP WhatsApp e firma la sua quota!' },
    5: { expr: 2, title: 'Manca solo la firma!', text: 'Firma digitale sullo schermo o inviabile ai co-intestatari: ancora un passo!' },
    6: { expr: 3, title: 'Ultimo controllo!', text: 'Verifica il riepilogo e invia: poi partono i festeggiamenti con Immobiliare Giancani!' }
  };

  window.incUpdateDoctorCoach = function (step, customMsg) {
    const host = document.getElementById('inc_doctorCoachBar');
    if (!host) return;
    const cfg = STEPS_COACH[step] || STEPS_COACH[1];
    const svg = typeof window.vpGetHappyDoctorSvg === 'function' ? window.vpGetHappyDoctorSvg(cfg.expr) : '🩺';
    const testo = customMsg || cfg.text;
    host.innerHTML = `<div class="inc-coach-card">
      <div class="inc-coach-avatar">${svg}</div>
      <div class="inc-coach-bubble"><strong>${cfg.title}</strong><span>${testo}</span></div>
    </div>`;
  };

  window.incFesteggiaFineIncarico = function (titolo, sottotitolo, pdfUrl) {
    let ov = document.getElementById('inc_celebOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'inc_celebOverlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.8);display:flex;align-items:center;justify-content:center;padding:16px;';
      document.body.appendChild(ov);
    }
    const svg = typeof window.vpGetHappyDoctorSvg === 'function' ? window.vpGetHappyDoctorSvg(3) : '🎉';
    ov.style.display = 'flex';
    ov.innerHTML = `<div style="position:relative;overflow:hidden;background:#ffffff;border-radius:18px;padding:24px 20px;max-width:420px;width:100%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.4);">
      <canvas id="inc_celebCanvas" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;"></canvas>
      <div style="position:relative;z-index:2;">
        <div style="max-width:110px;margin:0 auto 6px;">${svg}</div>
        <h2 style="margin:6px 0;color:#0f172a;font-size:19px;">${titolo || 'Incarico Completato! 🎉'}</h2>
        <p style="margin:0 0 16px;color:#334155;font-size:13.5px;line-height:1.45;">${sottotitolo || 'Ottimo lavoro! Ora è tutto nelle mani sicure di Immobiliare Giancani.'}</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          ${pdfUrl ? '<button type="button" id="inc_celebPdfBtn" class="inc-btn">📄 Apri PDF nell\'App</button>' : ''}
          <button type="button" id="inc_celebClose" class="inc-btn-sec">Chiudi e Festeggia ✨</button>
        </div>
        <div style="margin-top:12px;font-size:11.5px;font-weight:800;color:#1d4ed8;">— Immobiliare Giancani</div>
      </div>
    </div>`;
    if (pdfUrl) {
      const bPdf = document.getElementById('inc_celebPdfBtn');
      if (bPdf) bPdf.onclick = () => (typeof window.vpOpenInAppBrowser === 'function' ? window.vpOpenInAppBrowser(pdfUrl, 'Incarico Firmato PDF') : window.open(pdfUrl, '_blank'));
    }
    const bClose = document.getElementById('inc_celebClose');
    if (bClose) bClose.onclick = () => {
      ov.style.display = 'none';
      if (typeof window.vpStopHappyMusic === 'function') window.vpStopHappyMusic();
    };
    try { if (typeof window.vpStartFireworks === 'function') window.vpStartFireworks('inc_celebCanvas'); } catch (_) {}
    try { if (typeof window.vpPlayHappyMusic === 'function') window.vpPlayHappyMusic(); } catch (_) {}
  };
})();
// — Immobiliare Giancani
