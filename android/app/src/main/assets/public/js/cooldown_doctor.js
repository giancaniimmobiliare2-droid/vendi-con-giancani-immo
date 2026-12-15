(function () {
  'use strict';
  const CD_TOTAL_MS = 4 * 60 * 60 * 1000;
  let notified15m = false;
  let notified0m = false;
  let lastMode = '';
  let lastCycleMs = 0;

  function svgDoctorState(mode) {
    let s = '<svg viewBox="0 0 84 84" class="vp-cd-svg" aria-hidden="true">';
    s += '<path d="M14 84 L14 48 Q14 32 42 32 Q70 32 70 48 L70 84 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>';
    s += '<path d="M30 34 L42 54 L54 34" fill="none" stroke="#64748b" stroke-width="2.2"/>';
    s += '<circle cx="30" cy="34" r="3" fill="#1e293b"/><circle cx="54" cy="34" r="3" fill="#1e293b"/>';
    s += '<circle cx="42" cy="22" r="16" fill="#fed7aa" stroke="#ea580c" stroke-width="1.5"/>';
    if (mode === 'sleep') {
      s += '<path d="M34 21 Q37 25 40 21" fill="none" stroke="#451a03" stroke-width="2" stroke-linecap="round"/>';
      s += '<path d="M44 21 Q47 25 50 21" fill="none" stroke="#451a03" stroke-width="2" stroke-linecap="round"/>';
      s += '<ellipse cx="42" cy="29" rx="2.6" ry="3.2" fill="#7c2d12"/>';
      s += '<text x="58" y="13" font-size="11" fill="#4f46e5" font-weight="900">Zzz</text>';
    } else if (mode === 'active') {
      s += '<circle cx="37" cy="20" r="3.6" fill="#ffffff"/><circle cx="37" cy="20" r="2.1" fill="#0f172a"/>';
      s += '<circle cx="47" cy="20" r="3.6" fill="#ffffff"/><circle cx="47" cy="20" r="2.1" fill="#0f172a"/>';
      s += '<path d="M35 27 Q42 34 49 27" fill="none" stroke="#451a03" stroke-width="2.2" stroke-linecap="round"/>';
      s += '<text x="61" y="14" font-size="13">⚡</text>';
    } else if (mode === 'almost') {
      s += '<circle cx="37" cy="20" r="3.8" fill="#ffffff"/><circle cx="37" cy="20" r="2.2" fill="#dc2626"/>';
      s += '<circle cx="47" cy="20" r="3.8" fill="#ffffff"/><circle cx="47" cy="20" r="2.2" fill="#dc2626"/>';
      s += '<path d="M35 27 Q42 35 49 27" fill="none" stroke="#991b1b" stroke-width="2.5" stroke-linecap="round"/>';
      s += '<text x="59" y="15" font-size="14">⏰</text>';
    } else {
      s += '<circle cx="37" cy="19" r="2.8" fill="#0f172a"/><circle cx="47" cy="19" r="2.8" fill="#0f172a"/>';
      s += '<path d="M34 26 Q42 36 50 26" fill="none" stroke="#047857" stroke-width="2.6" stroke-linecap="round"/>';
      s += '<circle cx="11" cy="12" r="3" fill="#ec4899"/><circle cx="73" cy="10" r="3" fill="#2563eb"/>';
      s += '<circle cx="10" cy="30" r="3" fill="#10b981"/><circle cx="74" cy="29" r="3" fill="#f59e0b"/>';
    }
    return s + '</svg>';
  }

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
