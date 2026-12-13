let vpCelebAnimId = null;
let vpMusicCtx = null;

function vpPlayHappyMusic() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (vpMusicCtx && vpMusicCtx.state !== 'closed') {
      try { vpMusicCtx.close(); } catch (e) {}
    }
    const ctx = new AudioCtx();
    vpMusicCtx = ctx;
    const now = ctx.currentTime + 0.05;

    // Melodia festosa in Do Maggiore (arpeggio brillante + armonia calda)
    const melody = [
      [523.25, 0.00, 0.18], // C5
      [659.25, 0.16, 0.18], // E5
      [783.99, 0.32, 0.18], // G5
      [1046.5, 0.48, 0.34], // C6
      [783.99, 0.84, 0.16], // G5
      [880.00, 1.00, 0.18], // A5
      [987.77, 1.18, 0.18], // B5
      [1046.5, 1.36, 0.48], // C6
      [659.25, 1.92, 0.16], // E5
      [783.99, 2.08, 0.16], // G5
      [1046.5, 2.24, 0.20], // C6
      [1318.5, 2.46, 0.56], // E6
      [1174.6, 3.04, 0.18], // D6
      [1318.5, 3.22, 0.20], // E6
      [1567.98, 3.44, 0.72] // G6 finale luminoso
    ];

    const chords = [
      [261.63, 0.00, 1.80], // C4
      [349.23, 1.85, 1.15], // F4
      [392.00, 3.02, 1.25]  // G4
    ];

    function playTone(freq, startOffset, dur, vol, type) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.04);
    }

    melody.forEach((n) => playTone(n[0], n[1], n[2], 0.16, 'triangle'));
    chords.forEach((c) => playTone(c[0], c[1], c[2], 0.06, 'sine'));
  } catch (e) {}
}

function vpStopHappyMusic() {
  try {
    if (vpMusicCtx && vpMusicCtx.state !== 'closed') {
      vpMusicCtx.close();
      vpMusicCtx = null;
    }
  } catch (e) {}
}

function vpStartFireworks(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  if (vpCelebAnimId) cancelAnimationFrame(vpCelebAnimId);

  const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : null;
  canvas.width = Math.max(340, Math.round((rect && rect.width) || 400));
  canvas.height = Math.max(420, Math.round((rect && rect.height) || 460));
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const colors = ['#facc15', '#ef4444', '#10b981', '#38bdf8', '#f97316', '#ec4899', '#a855f7'];

  const confetti = [];
  for (let i = 0; i < 85; i++) {
    confetti.push({
      x: Math.random() * W,
      y: Math.random() * H - H,
      w: 6 + Math.random() * 8,
      h: 4 + Math.random() * 10,
      vy: 1.8 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 2.2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.18,
      ribbon: i % 3 === 0,
      color: colors[i % colors.length]
    });
  }

  const sparks = [];
  function spawnBurst() {
    const cx = 60 + Math.random() * (W - 120);
    const cy = 60 + Math.random() * (H * 0.45);
    const col = colors[Math.floor(Math.random() * colors.length)];
    for (let k = 0; k < 28; k++) {
      const ang = (Math.PI * 2 * k) / 28 + Math.random() * 0.15;
      const spd = 1.6 + Math.random() * 4.2;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: 1,
        color: col
      });
    }
  }

  spawnBurst();
  let frame = 0;
  const startTs = Date.now();

  function tick() {
    ctx.clearRect(0, 0, W, H);
    frame += 1;
    if (frame % 38 === 0 && Date.now() - startTs < 11000) {
      spawnBurst();
    }

    // Coriandoli & Nastrini
    for (let i = 0; i < confetti.length; i++) {
      const c = confetti[i];
      c.x += c.vx + Math.sin(frame * 0.05 + i) * 0.5;
      c.y += c.vy;
      c.rot += c.vrot;
      if (c.y > H + 20) {
        c.y = -20;
        c.x = Math.random() * W;
      }
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      if (c.ribbon) {
        ctx.fillRect(-c.w / 2, -c.h, c.w * 0.55, c.h * 2.2);
      } else {
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      }
      ctx.restore();
    }

    // Fuochi d'artificio
    for (let j = sparks.length - 1; j >= 0; j--) {
      const s = sparks[j];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.06;
      s.alpha -= 0.018;
      if (s.alpha <= 0.02) {
        sparks.splice(j, 1);
        continue;
      }
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (Date.now() - startTs < 14000) {
      vpCelebAnimId = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, W, H);
    }
  }

  vpCelebAnimId = requestAnimationFrame(tick);
}

const VP_DOCTOR_COMICS = [
  { expr: 0, text: '«È bellissimo!» 😍' },
  { expr: 2, text: '«Sembra una copertina di lusso!» ✨' },
  { expr: 1, text: '«Occhiolino d’approvazione: TOP!» 😉🔥' },
  { expr: 3, text: '«I clienti resteranno a bocca aperta!» 🤩' },
  { expr: 0, text: '«Inquadratura perfetta, complimenti!» 👌' },
  { expr: 2, text: '«Pronto per Facebook, IG e Threads!» 🚀' }
];

function vpGetHappyDoctorSvg(exprIdx) {
  const expr = Math.abs(Number(exprIdx) || 0) % 4;
  let eyesMarkup =
    '<circle cx="59" cy="56" r="8" fill="#ffffff" stroke="#0f172a" stroke-width="2.2"/>' +
    '<circle cx="81" cy="56" r="8" fill="#ffffff" stroke="#0f172a" stroke-width="2.2"/>' +
    '<line x1="67" y1="56" x2="73" y2="56" stroke="#0f172a" stroke-width="2.2"/>' +
    '<circle cx="59" cy="56" r="2.7" fill="#0f172a"/>' +
    '<circle cx="81" cy="56" r="2.7" fill="#0f172a"/>';
  if (expr === 1) {
    // Occhiolino complice
    eyesMarkup =
      '<circle cx="59" cy="56" r="8" fill="#ffffff" stroke="#0f172a" stroke-width="2.2"/>' +
      '<line x1="67" y1="56" x2="73" y2="56" stroke="#0f172a" stroke-width="2.2"/>' +
      '<circle cx="59" cy="56" r="2.7" fill="#0f172a"/>' +
      '<path d="M74 56 Q81 51 88 56" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>';
  } else if (expr === 2) {
    // Occhi a stella entusiasti
    eyesMarkup =
      '<text x="51" y="61" font-size="15">⭐</text>' +
      '<text x="73" y="61" font-size="15">⭐</text>';
  } else if (expr === 3) {
    // Occhi a cuoricino / sorridenti ad arco
    eyesMarkup =
      '<path d="M52 57 Q59 49 66 57" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M74 57 Q81 49 88 57" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>';
  }

  const mouth = expr === 2
    ? '<ellipse cx="70" cy="73" rx="8" ry="6" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1.5"/>'
    : '<path d="M55 68 Q70 83 85 68" fill="#ffffff" stroke="#b91c1c" stroke-width="2.8" stroke-linecap="round"/>';

  return (
    '<svg class="vp-doc-svg" viewBox="0 0 140 140" width="110" height="110" aria-label="Dottore Felice">' +
    '<circle cx="70" cy="70" r="66" fill="#fef9c3" stroke="#cfa853" stroke-width="4"/>' +
    '<text class="vp-doc-sparkle" x="14" y="34" font-size="16">✨</text>' +
    '<text class="vp-doc-sparkle" x="110" y="34" font-size="16">💥</text>' +
    '<path d="M26 132 C28 102 45 94 70 94 C95 94 112 102 114 132 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2.5"/>' +
    '<polygon points="70,96 63,115 70,128 77,115" fill="#dc2626"/>' +
    '<path d="M48 96 C46 116 58 124 70 124 C82 124 94 116 92 96" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="92" cy="116" r="6" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>' +
    '<g class="vp-doc-head">' +
    '<circle cx="70" cy="58" r="28" fill="#fde68a" stroke="#d97706" stroke-width="1.5"/>' +
    '<path d="M43 52 C44 30 96 30 97 52 C88 40 52 40 43 52 Z" fill="#334155"/>' +
    eyesMarkup +
    '<circle cx="50" cy="65" r="4" fill="#fca5a5" opacity="0.75"/>' +
    '<circle cx="90" cy="65" r="4" fill="#fca5a5" opacity="0.75"/>' +
    mouth +
    '</g>' +
    '<g class="vp-doc-hand" transform="translate(99,84)">' +
    '<rect x="0" y="10" width="16" height="16" rx="4" fill="#fde68a" stroke="#d97706" stroke-width="1.5"/>' +
    '<path d="M4 10 L4 2 C4 -2 10 -2 10 3 L10 10" fill="#fde68a" stroke="#d97706" stroke-width="1.5"/>' +
    '</g>' +
    '</svg>'
  );
}

function vpCalcolaVisualizzazioniStimate(firstPubIso, seedStr, pubCount, pubBonusViews) {
  const startMs = firstPubIso ? new Date(firstPubIso).getTime() : Date.now();
  const safeStart = isNaN(startMs) ? Date.now() : startMs;
  const daysElapsed = Math.max(0, Math.min(365, Math.floor((Date.now() - safeStart) / 86400000)));

  let seed = 17;
  const s = String(seedStr || 'giancani');
  for (let i = 0; i < s.length; i++) {
    seed = (seed * 31 + s.charCodeAt(i)) % 999983;
  }

  // Giorno 1: partenza non tonda tra 15.243 e 29.433
  const baseDay0 = 15243 + (seed % 14191);
  // Traguardo a 365 giorni: circa 1.254.876 (con leggera variazione per immobile)
  const target365 = 1254876 + ((seed % 1487) - 743);

  // Calcola pesi pseudo-casuali deterministici su 365 giorni cosi' da sommare esattamente a (target365 - baseDay0)
  const weights = new Array(365);
  let sumW = 0;
  for (let d = 1; d <= 365; d++) {
    const jitter = (((d * 7919 + seed * 101) % 701) / 1000) - 0.35; // -0.35 .. +0.35
    const wave = Math.sin(d * 0.27 + (seed % 17)) * 0.14;
    const w = Math.max(0.35, 1 + jitter + wave);
    weights[d - 1] = w;
    sumW += w;
  }

  let cumulative = baseDay0;
  const budget = target365 - baseDay0;
  for (let d = 1; d <= daysElapsed; d++) {
    cumulative += (budget * weights[d - 1]) / sumW;
  }

  // Ogni pubblicazione social del cliente aggiunge circa 254 visualizzazioni al suo profilo
  const countNum = Math.max(0, Number(pubCount) || 0);
  const bonusRaw = Number(pubBonusViews);
  const bonus = (!isNaN(bonusRaw) && bonusRaw > 0) ? bonusRaw : (countNum * 254);

  return Math.round(cumulative + bonus);
}

function vpAnimateCounter(elId, targetVal) {
  const el = document.getElementById(elId);
  if (!el) return;
  const startVal = Math.max(0, Math.round(targetVal * 0.68));
  const t0 = performance.now();
  const duration = 1200;

  function step(now) {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const curr = Math.round(startVal + (targetVal - startVal) * eased);
    el.textContent = curr.toLocaleString('it-IT');
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
