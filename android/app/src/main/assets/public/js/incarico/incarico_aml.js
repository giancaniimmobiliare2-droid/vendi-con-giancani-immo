(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const opt = (vals) => vals.map((o) => Array.isArray(o) ? `<option value="${o[0]}">${o[1]}</option>` : `<option value="${o}">${o}</option>`).join('');

  window.incRenderSettoreAml = function () {
    const host = $('incStep4Body');
    if (!host) return;
    host.innerHTML = `<div class="inc-card inc-aml-card">
      <div class="inc-aml-head">
        <div><h3>🛡️ Valutazione Rischio AML — Solo Ufficio</h3><p class="inc-sub">Sezione interna antiriciclaggio non visibile al cliente.</p></div>
        <div id="inc_badgeAml" class="inc-aml-badge"><span id="inc_labelProfiloAml">MEDIO</span></div>
      </div>
      <div class="inc-grid-2">
        <div><label class="inc-lbl">Natura Giuridica</label><select id="inc_aml_natura_giuridica">${opt(['Persona fisica/Ditta Individuale (Basso)', 'Società di persone (Medio)', 'Società di capitali (Medio)', 'Ente no profit / Associazione (Alto)', 'Trust / Family Office (Alto)'])}</select></div>
        <div><label class="inc-lbl">Settore Attività</label><input id="inc_aml_settore_attivita" type="text" placeholder="es. Impiegato, Pensionato..."></div>
        <div><label class="inc-lbl">Persona Politicamente Esposta (PEP)</label><select id="inc_aml_pep">${opt([['no', 'NO'], ['si', 'SÌ']])}</select></div>
        <div><label class="inc-lbl">Scopo Operazione</label><select id="inc_aml_scopo_operazione" onchange="incToggleScopoAltro()">${opt([['abitazione_principale', 'Uso abitazione principale'], ['abitazione_secondaria', 'Uso abitazione secondaria'], ['investimento', 'Investimento'], ['altro', 'Altro']])}</select></div>
      </div>
      <div id="inc_boxScopoAltro" style="display:none;margin-top:8px;"><label class="inc-lbl">Specificare Altro Scopo</label><input id="inc_aml_scopo_altro" type="text" placeholder="Descrivi scopo..."></div>
      <div class="inc-grid-2" style="margin-top:8px;">
        <div><label class="inc-lbl">Area Geografica</label><select id="inc_aml_area_geo">${opt(['Italia (Basso)', 'Paese UE (Medio)', 'Paese Extra UE (Alto)'])}</select></div>
        <div><label class="inc-lbl">Comportamento Cliente</label><select id="inc_aml_comportamento">${opt(['Nella norma / Collaborativo (Basso)', 'Anomalo / Reticente (Alto)'])}</select></div>
        <div><label class="inc-lbl">Origine Fondi</label><select id="inc_aml_origine_fondi">${opt(['Finanziamento/Mutuo (Basso)', 'Patrimonio personale (Medio)', 'Provenienza da terzo soggetto (Alto)', 'Eredità / Donazione (Basso)'])}</select></div>
        <div><label class="inc-lbl">Frequenza Operazione</label><select id="inc_aml_frequenza">${opt(['Occasionale (Basso)', 'Continuativa (Medio)'])}</select></div>
        <div><label class="inc-lbl">Congruità Valore</label><select id="inc_aml_congruita">${opt(['Congrua rispetto al mercato (Basso)', 'Incongrua rispetto al mercato (Medio)'])}</select></div>
        <div><label class="inc-lbl">Profilo Rischio Finale</label><select id="inc_aml_profilo_finale" onchange="incAggiornaBadgeAml()">${opt([['BASSO', 'BASSO'], ['MEDIO', 'MEDIO'], ['ALTO', 'ALTO']])}</select></div>
      </div>
      <label class="inc-lbl" style="margin-top:8px;">Motivazione Profilazione</label>
      <textarea id="inc_aml_note_motivazione" rows="2" placeholder="Note motivazione profilo rischio..."></textarea>
      <div class="inc-nav">
        <button type="button" class="inc-btn-sec" onclick="incGoStep(3)">← Indietro</button>
        <button type="button" class="inc-btn" onclick="incGoStep(5)">Avanti → Firma &amp; Bozze</button>
      </div>
    </div>`;
    if ($('inc_aml_profilo_finale')) $('inc_aml_profilo_finale').value = 'MEDIO';
    window.incAggiornaBadgeAml();
  };

  window.incToggleScopoAltro = function () {
    const sel = $('inc_aml_scopo_operazione');
    const box = $('inc_boxScopoAltro');
    if (box) box.style.display = sel && sel.value === 'altro' ? 'block' : 'none';
  };

  window.incAggiornaBadgeAml = function () {
    const val = ($('inc_aml_profilo_finale') && $('inc_aml_profilo_finale').value) || 'MEDIO';
    const b = $('inc_badgeAml'), l = $('inc_labelProfiloAml');
    if (l) l.textContent = val;
    if (!b) return;
    if (val === 'BASSO') { b.style.background = '#dcfce7'; b.style.color = '#166534'; }
    else if (val === 'ALTO') { b.style.background = '#fee2e2'; b.style.color = '#991b1b'; }
    else { b.style.background = '#dbeafe'; b.style.color = '#1e40af'; }
  };

  if (document.readyState !== 'loading') window.incRenderSettoreAml();
  else document.addEventListener('DOMContentLoaded', window.incRenderSettoreAml);
})();
// — Immobiliare Giancani
