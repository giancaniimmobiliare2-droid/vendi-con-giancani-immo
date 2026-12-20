(function () {
  'use strict';
  const CD_TOTAL_MS = 4 * 60 * 60 * 1000;
  let notified15m = false;
  let notified0m = false;
  let lastMode = '';
  let lastCycleMs = 0;

  function svgDoctorState(mode) {
    if (typeof window.igDottorinoAvatarHtml === 'function') {
      const mood = mode === 'sad' ? 'sad' : (mode === 'sleep' || mode === 'active' || mode === 'almost') ? 'wait' : 'party';
      return window.igDottorinoAvatarHtml(mood, 72);
    }
    return '';
  }

  let lastDocsPartyFired = false;
  window.vpRenderDocsDoctor = function (containerEl, docsList) {
    if (!containerEl || !Array.isArray(docsList) || !docsList.length) {
      if (containerEl) containerEl.innerHTML = '';
      return;
    }
    const mancanti = docsList.filter((d) => !d.presente);
    if (mancanti.length === 0) {
      containerEl.innerHTML = typeof window.igDottorinoCardHtml === 'function'
        ? window.igDottorinoCardHtml('party', 'Evviva! Tutti i documenti sono in linea', 'Fascicolo completo al 100%: ottima notizia per vendere al meglio! — Immobiliare Giancani', 76)
        : '';
      if (!lastDocsPartyFired) {
        lastDocsPartyFired = true;
        if (typeof window.vpPlayHappyMusic === 'function') window.vpPlayHappyMusic();
        if (typeof window.vpStartCelebration === 'function') window.vpStartCelebration();
      }
    } else {
      lastDocsPartyFired = false;
      const nomiMancanti = mancanti.map((d) => `<strong>${d.nome}</strong>`).join(', ');
      containerEl.innerHTML = typeof window.igDottorinoCardHtml === 'function'
        ? window.igDottorinoCardHtml('sad', 'Un piccolo passo ancora — Manca questo:', `👉 ${nomiMancanti}`, 76)
        : '';
    }
  };

  function isNotifGranted() {
    if (localStorage.getItem('vp_notif_enabled') === '1') return true;
    return typeof Notification !== 'undefined' && Notification.permission === 'granted';
  }

  function fireNowNotification(title, body) {
    if (!isNotifGranted()) return;
    if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications) {
      Capacitor.Plugins.LocalNotifications.schedule({
        notifications: [{ id: 1099, title, body, schedule: { at: new Date(Date.now() + 800) } }]
      }).catch(() => null);
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try { new Notification(title, { body }); } catch (_) {}
    }
  }

  window.vpRenderCooldownDoctor = function (containerEl, leftMs, nextAllowedMs, fmtFn) {
    if (!containerEl) return;
    if (nextAllowedMs && nextAllowedMs !== lastCycleMs) {
      lastCycleMs = nextAllowedMs;
      notified15m = false;
      notified0m = false;
      lastMode = '';
    }
    const pct = leftMs > 0 ? Math.min(99, Math.max(3, Math.round(((CD_TOTAL_MS - leftMs) / CD_TOTAL_MS) * 100))) : 100;
    let mode, msg, cls, badge;
    if (leftMs === 0) {
      mode = 'party'; cls = 'party'; badge = '🎉 FESTA!';
      msg = '🎉 È ORA! Fai festa e pubblica subito la tua nuova storia!';
    } else if (leftMs <= 15 * 60 * 1000) {
      mode = 'almost'; cls = 'almost'; badge = '⏰ QUASI ORA!';
      msg = `⏰ Mettiti pronto! È quasi arrivata l'ora della pubblicazione (${fmtFn(leftMs)})!`;
    } else if (leftMs < 30 * 60 * 1000) {
      mode = 'active'; cls = 'active'; badge = '⚡ SUPER ATTIVO';
      msg = `⚡ Meno di 30 minuti! Scegli foto e stile — mancano ${fmtFn(leftMs)}`;
    } else {
      mode = 'sleep'; cls = 'sleep'; badge = '😴 RIPOSO';
      msg = `😴 Zzz... Il Dottorino riposa: prossima pubblicazione tra ${fmtFn(leftMs)}`;
    }

    const granted = isNotifGranted();
    const wrap = containerEl.querySelector('.vp-cd-wrap');
    if (!wrap || lastMode !== mode) {
      lastMode = mode;
      containerEl.innerHTML =
        `<div class="vp-cd-wrap ${cls}">` +
          `<div class="vp-cd-doc">${svgDoctorState(mode)}<span class="vp-cd-badge">${badge}</span></div>` +
          `<div class="vp-cd-main">` +
            `<div class="vp-cd-title">${msg}</div>` +
            `<div class="vp-cd-bar-track"><div class="vp-cd-bar-fill" style="width:${pct}%"></div></div>` +
            `<div class="vp-cd-foot">` +
              `<span class="vp-cd-time">${leftMs > 0 ? `⏳ ${fmtFn(leftMs)}` : '🟢 PRONTO ORA!'}</span>` +
              `<button type="button" class="vp-cd-notif-btn ${granted ? 'on' : ''}" id="vpCdNotifBtn">${granted ? '🔔 Avvisi Attivi (-15 min)' : '🔔 Attiva Avvisi (-15 min)'}</button>` +
            `</div>` +
          `</div>` +
        `</div>`;
      const btn = containerEl.querySelector('#vpCdNotifBtn');
      if (btn) btn.addEventListener('click', () => window.vpEnableDeviceNotifications(nextAllowedMs));
    } else {
      const tEl = wrap.querySelector('.vp-cd-title');
      const fEl = wrap.querySelector('.vp-cd-bar-fill');
      const tmEl = wrap.querySelector('.vp-cd-time');
      if (tEl) tEl.textContent = msg;
      if (fEl) fEl.style.width = `${pct}%`;
      if (tmEl) tmEl.textContent = leftMs > 0 ? `⏳ ${fmtFn(leftMs)}` : '🟢 PRONTO ORA!';
    }

    if (leftMs > 0 && leftMs <= 15 * 60 * 1000 && !notified15m) {
      notified15m = true;
      fireNowNotification('⏰ Mettiti pronto! — Immobiliare Giancani', 'È quasi arrivata l\'ora della pubblicazione: preparati!');
    } else if (leftMs === 0 && lastCycleMs > 0 && !notified0m) {
      notified0m = true;
      fireNowNotification('🎉 È ora di pubblicare! — Immobiliare Giancani', 'Fai festa: la tua prossima storia è pronta da pubblicare!');
    }
  };

  window.vpEnableDeviceNotifications = async function (nextAllowedMs) {
    let ok = false;
    try {
      if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications) {
        const res = await Capacitor.Plugins.LocalNotifications.requestPermissions();
        ok = res && (res.display === 'granted' || res.receive === 'granted');
      } else if (typeof Notification !== 'undefined') {
        const p = await Notification.requestPermission();
        ok = p === 'granted';
      }
    } catch (_) {}
    if (ok) {
      localStorage.setItem('vp_notif_enabled', '1');
      lastMode = '';
      await window.vpScheduleCooldownNotifications(nextAllowedMs);
      if (typeof mostraToast === 'function') mostraToast('🔔 Avvisi attivati! Ti avviseremo 15 minuti prima.');
    } else if (typeof mostraToast === 'function') {
      mostraToast('Permesso notifiche non concesso sul dispositivo.');
    }
  };

  window.vpScheduleCooldownNotifications = async function (nextAllowedMs) {
    if (!nextAllowedMs || !isNotifGranted()) return;
    if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications) {
      const L = Capacitor.Plugins.LocalNotifications;
      try { await L.cancel({ notifications: [{ id: 1015 }, { id: 1000 }] }); } catch (_) {}
      const list = [];
      const at15 = nextAllowedMs - 15 * 60 * 1000;
      if (at15 > Date.now() + 2000) {
        list.push({ id: 1015, title: '⏰ Mettiti pronto!', body: 'Mancano 15 minuti: è quasi arrivata l\'ora della pubblicazione — Immobiliare Giancani', schedule: { at: new Date(at15) } });
      }
      if (nextAllowedMs > Date.now() + 2000) {
        list.push({ id: 1000, title: '🎉 Pubblicazione Pronta!', body: 'La pausa di 4 ore è finita: pubblica ora la tua storia — Immobiliare Giancani', schedule: { at: new Date(nextAllowedMs) } });
      }
      if (list.length) {
        try { await L.schedule({ notifications: list }); } catch (_) {}
      }
    }
  };
})();
// — Immobiliare Giancani
