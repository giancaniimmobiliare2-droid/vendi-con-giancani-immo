(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const opt = (v, l) => `<option value="${v}">${l || v}</option>`;
  const lbl = (t) => `<label class="inc-lbl">${t}</label>`;
  const inp = (id, t, v, ph) => `<input id="${id}" type="${t || 'text'}" value="${v || ''}" placeholder="${ph || ''}">`;
  const sel = (id, arr, d) => `<select id="${id}">${arr.map((o) => opt(o[0], o[1])).join('')}</select>`;

  window.incRenderSettoreDati = function () {
    const s1 = $('incStep1Body');
    if (s1) s1.innerHTML = `<div class="inc-card"><h3>Parametri Agenzia &amp; Dati Immobile</h3><div class="inc-grid-2">
      ${lbl('Agente')}<select id="inc_agente">${opt('Immobiliare Giancani')}${opt('Andrea Giancani')}</select>
      ${lbl('Luogo Firma')}<input id="inc_luogoFirma" type="text" value="Favara (AG)">
      ${lbl('Data Incarico')}<input id="inc_dataIncarico" type="date">
      ${lbl('Tipo Incarico')}<select id="inc_tipoIncarico">${opt('ESCLUSIVA')}${opt('NON ESCLUSIVA')}</select>
      ${lbl('Tipo Immobile')}<select id="inc_tipoImmobile" onchange="incToggleBoxApe()">${['Appartamento','Villa','Villetta','Attico','Terreno','Locale Commerciale','Box/Garage'].map((o) => opt(o)).join('')}</select>
      ${lbl('Immobile Affittato?')}<select id="inc_affittato">${opt('no')}${opt('si')}</select>
      ${lbl('Indirizzo')}<input id="inc_indirizzo" type="text">
      ${lbl('Superficie (metri quadri)')}<input id="inc_superficie" type="text" placeholder="es. 140 metri quadri">
      ${lbl('Dati Urbanistici/Catastali')}<textarea id="inc_urbanisticaCatastale"></textarea>
      ${lbl('Condizioni Condominiali')}<textarea id="inc_condizioniCondominiali"></textarea>
      <div id="inc_boxApeAgente">${lbl('Classe Energetica APE')}<select id="inc_classeEnergeticaApe">${['A4','A3','A2','A1','B','C','D','E','F','G','N/D'].map((o) => opt(o)).join('')}</select></div>
      ${lbl('Mutuo Residuo')}<input id="inc_mutuoResiduo" type="text">
      ${lbl('Data Rogito Prevista')}<input id="inc_dataRogitoPrevista" type="date">
    </div><button type="button" class="inc-btn" onclick="incGoStep(2)">Avanti -&gt; Patti &amp; Catasto</button></div>`;

    const s2 = $('incStep2Body');
    if (s2) s2.innerHTML = `<div class="inc-card"><h3>Patti Economici, Provvigioni, Catasto e Note</h3><div class="inc-grid-2">
      ${lbl('Prezzo di Vendita (euro)')}<input id="inc_prezzoVendita" type="number" oninput="incAggiornaCalcoloProvv()">
      ${lbl('Prezzo Minimo (euro)')}<input id="inc_prezzoMinimo" type="number">
      ${lbl('Durata Incarico (mesi)')}<select id="inc_durataMesi">${opt(3)}${opt(6)}${opt(12)}${opt(24,'24 (default)')}</select>
    </div>
    <div id="inc_boxCalcoloProvv" class="inc-card inc-provv">
      <div class="inc-grid-2">
        <span class="inc-lbl">Tipo Provvigione</span><span id="inc_lblTipoProvv">—</span>
        <span class="inc-lbl">Imponibile</span><span id="inc_lblImponibileProvv">—</span>
        <span class="inc-lbl">IVA (22%)</span><span id="inc_lblIvaProvv">—</span>
        <span class="inc-lbl">Totale Provvigione</span><span id="inc_lblTotaleProvv">—</span>
      </div>
    </div>
    <div class="inc-grid-2">${lbl('Tipo Catasto')}<select id="inc_catasto_tipo">${opt('FABBRICATI')}${opt('TERRENI')}</select></div>
    <button type="button" class="inc-btn" onclick="incAggiungiRigaCatasto()">+ Riga Catasto</button>
    <div id="inc_listaCatasto"></div>
    ${lbl('Note Libere')}<textarea id="inc_noteLibere"></textarea>
    <div class="inc-nav"><button type="button" class="inc-btn" onclick="incGoStep(1)">Indietro</button>
    <button type="button" class="inc-btn" onclick="incGoStep(3)">Avanti</button></div></div>`;
    window.incAggiungiRigaCatasto();
  };

  window.incToggleBoxApe = function () {
    const t = $('inc_tipoImmobile') ? $('inc_tipoImmobile').value : '';
    const b = $('inc_boxApeAgente');
    if (b) b.style.display = (t === 'Terreno' || t === 'Box/Garage') ? 'none' : '';
  };

  window.incAggiornaCalcoloProvv = function () {
    const raw = $('inc_prezzoVendita') ? $('inc_prezzoVendita').value : '0';
    const p = parseFloat(String(raw).replace(/\./g, '').replace(',', '.')) || 0;
    const t = $('inc_lblTipoProvv'), i = $('inc_lblImponibileProvv'), v = $('inc_lblIvaProvv'), tt = $('inc_lblTotaleProvv');
    if (!t) return;
    if (p <= 0) {
      t.textContent = '—'; i.textContent = '—'; v.textContent = '—'; tt.textContent = '—';
      return;
    }
    let tipo, imp;
    const provv3 = Math.round(p * 0.03 * 100) / 100;
    if (provv3 <= 2500) { tipo = 'Minimo Garantito'; imp = 2500; } else { tipo = '3% sul prezzo'; imp = provv3; }
    const iva = Math.round(imp * 0.22 * 100) / 100;
    const tot = Math.round((imp + iva) * 100) / 100;
    t.textContent = tipo;
    i.textContent = imp.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    v.textContent = iva.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    tt.textContent = tot.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  };

  window.incAggiungiRigaCatasto = function (dati) {
    const c = $('inc_listaCatasto');
    if (!c) return;
    dati = dati || {};
    const row = document.createElement('div');
    row.className = 'inc-card inc-rigaCatasto';
    row.innerHTML = `<div class="inc-grid-2">
      <input class="cat-foglio" type="text" placeholder="Foglio" value="${dati.foglio || ''}">
      <input class="cat-particella" type="text" placeholder="Particella" value="${dati.particella || ''}">
      <input class="cat-sub" type="text" placeholder="Subalterno" value="${dati.sub || ''}">
      <input class="cat-categoria" type="text" placeholder="Categoria" value="${dati.categoria || ''}">
      <input class="cat-consistenza" type="text" placeholder="Consistenza (metri quadri)" value="${dati.consistenza || ''}">
      <input class="cat-descrizione" type="text" placeholder="Descrizione" value="${dati.descrizione || ''}">
    </div><button type="button" class="inc-btn inc-rm" onclick="this.closest('.inc-rigaCatasto').remove()">Rimuovi riga</button>`;
    c.appendChild(row);
  };

  if (document.readyState !== 'loading') window.incRenderSettoreDati();
  else document.addEventListener('DOMContentLoaded', window.incRenderSettoreDati);
})();
// — Immobiliare Giancani
