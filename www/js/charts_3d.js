const VP_PIE_CHANNELS = [
  { label: 'Portali', share: 0.44, top: '#3b82f6', side: '#1d4ed8' },
  { label: 'Storie FB/IG', share: 0.28, top: '#10b981', side: '#047857' },
  { label: 'Threads/Shorts', share: 0.16, top: '#f59e0b', side: '#b45309' },
  { label: 'Sito Agenzia', share: 0.12, top: '#ef4444', side: '#b91c1c' }
];

let vpChartState = {
  mode: 'bar',
  seedStr: 'giancani',
  totalViews: 24149,
  animId: null
};

function vpChartHash(str) {
  let h = 19;
  const s = String(str || 'giancani');
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) % 2147483647;
  }
  return Math.abs(h);
}

function vpBuildDailyChartData(seedStr, totalViews) {
  const baseTotal = Math.max(5000, Number(totalViews) || 24149);
  const dailyAvg = Math.max(450, Math.round(baseTotal / 14));
  const out = [];
  const now = new Date();
  let prevClose = Math.round(dailyAvg * 0.78);

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const isoDay = d.toISOString().slice(0, 10);
    const dayHash = vpChartHash(`${seedStr}_${isoDay}`);
    const factor = 0.72 + ((dayHash % 68) / 100); // 0.72 .. 1.39 varia ogni giorno
    const trendBoost = (6 - offset) * 0.045;
    const val = Math.round(dailyAvg * (factor + trendBoost));
    const bullish = (dayHash % 5) !== 0;
    const open = prevClose;
    const close = bullish ? Math.round(val * 1.08) : Math.round(val * 0.91);
    const high = Math.round(Math.max(open, close, val) * (1.12 + ((dayHash % 14) / 100)));
    const low = Math.round(Math.min(open, close, val) * 0.84);
    prevClose = close;

    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    out.push({
      label: offset === 0 ? 'Oggi' : `${dd}/${mm}`,
      val: Math.max(open, close, val),
      open,
      close,
      high,
      low,
      bullish: close >= open
    });
  }
  return out;
}

function vpDrawGridBg(ctx, padL, padT, plotW, plotH, maxVal) {
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'right';
  for (let s = 0; s <= 4; s++) {
    const y = padT + plotH - (plotH * s) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    const lbl = Math.round((maxVal * s) / 4).toLocaleString('it-IT');
    ctx.fillText(lbl, padL - 6, y + 4);
  }
  ctx.textAlign = 'left';
}

function vpDraw3dBar(ctx, x, baseY, w, h, topCol, frontCol, sideCol) {
  if (h < 2) return;
  const dx = 9;
  const dy = 7;
  const y = baseY - h;

  ctx.fillStyle = frontCol;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y - dy);
  ctx.lineTo(x + w + dx, y - dy);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = sideCol;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + dx, y - dy);
  ctx.lineTo(x + w + dx, baseY - dy);
  ctx.lineTo(x + w, baseY);
  ctx.closePath();
  ctx.fill();
}

function vpRenderChartFrame(progress) {
  const canvas = document.getElementById('vpViewsChartCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const data = vpBuildDailyChartData(vpChartState.seedStr, vpChartState.totalViews);
  const mode = vpChartState.mode || 'bar';

  if (mode === 'pie') {
    const cx = W * 0.36;
    const cy = H * 0.50;
    const rx = Math.min(W * 0.27, 130);
    const ry = rx * 0.62;
    const depth = 22;
    const maxAngle = Math.PI * 2 * Math.max(0.02, progress);
    let startA = -Math.PI / 2;

    VP_PIE_CHANNELS.forEach((ch) => {
      const sliceA = ch.share * maxAngle;
      const endA = startA + sliceA;

      ctx.fillStyle = ch.side;
      ctx.beginPath();
      ctx.ellipse(cx, cy + depth, rx, ry, 0, startA, endA);
      ctx.lineTo(cx + Math.cos(endA) * rx, cy + Math.sin(endA) * ry);
      ctx.ellipse(cx, cy, rx, ry, 0, endA, startA, true);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ch.top;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.ellipse(cx, cy, rx, ry, 0, startA, endA);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      startA = endA;
    });

    let legY = 44;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    VP_PIE_CHANNELS.forEach((ch) => {
      const lx = W * 0.67;
      ctx.fillStyle = ch.top;
      ctx.fillRect(lx, legY - 11, 14, 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(`${ch.label} ${Math.round(ch.share * 100)}%`, lx + 20, legY);
      legY += 38;
    });
    return;
  }

  const padL = 56;
  const padR = 24;
  const padT = 26;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxRaw = Math.max(...data.map((d) => (mode === 'candle' ? d.high : d.val)), 100);
  const maxVal = Math.ceil(maxRaw * 1.15);

  vpDrawGridBg(ctx, padL, padT, plotW, plotH, maxVal);
  const stepX = plotW / data.length;

  if (mode === 'bar') {
    const barW = Math.min(34, stepX * 0.56);
    data.forEach((d, idx) => {
      const x = padL + idx * stepX + (stepX - barW) / 2;
      const h = (d.val / maxVal) * plotH * progress;
      const isToday = idx === data.length - 1;
      vpDraw3dBar(
        ctx,
        x,
        padT + plotH,
        barW,
        h,
        isToday ? '#34d399' : '#60a5fa',
        isToday ? '#10b981' : '#2563eb',
        isToday ? '#047857' : '#1d4ed8'
      );
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, x + barW / 2, H - 10);
      if (progress > 0.8) {
        ctx.fillStyle = isToday ? '#047857' : '#1e3a8a';
        ctx.fillText(Math.round(d.val).toLocaleString('it-IT'), x + barW / 2 + 4, padT + plotH - h - 12);
      }
    });
  } else if (mode === 'line') {
    const pts = data.map((d, idx) => ({
      x: padL + idx * stepX + stepX / 2,
      y: padT + plotH - (d.val / maxVal) * plotH,
      label: d.label,
      val: d.val
    }));
    const visCount = Math.max(1, pts.length * progress);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL - 8, 0, plotW * progress + 16, H);
    ctx.clip();

    // Sotto-nastro 3D estruso
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x + 7, p.y - 6);
      else ctx.lineTo(p.x + 7, p.y - 6);
    });
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.32)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Area riempita trasparente
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
    ctx.lineTo(pts[0].x, padT + plotH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, 'rgba(37, 99, 235, 0.28)');
    grad.addColorStop(1, 'rgba(37, 99, 235, 0.02)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Linea principale lucida
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 4;
    ctx.stroke();

    pts.forEach((p, idx) => {
      if (idx <= visCount) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = idx === pts.length - 1 ? '#10b981' : '#2563eb';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
    ctx.restore();

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    pts.forEach((p) => ctx.fillText(p.label, p.x, H - 10));
  } else if (mode === 'candle') {
    const cw = Math.min(26, stepX * 0.48);
    data.forEach((d, idx) => {
      const cx = padL + idx * stepX + stepX / 2;
      const yHigh = padT + plotH - (d.high / maxVal) * plotH * progress;
      const yLow = padT + plotH - (d.low / maxVal) * plotH * progress;
      const yOpen = padT + plotH - (d.open / maxVal) * plotH * progress;
      const yClose = padT + plotH - (d.close / maxVal) * plotH * progress;

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 3, yHigh);
      ctx.lineTo(cx + 3, yLow);
      ctx.stroke();

      const bodyTop = Math.min(yOpen, yClose);
      const bodyBot = Math.max(yOpen, yClose);
      const bh = Math.max(8, bodyBot - bodyTop);
      vpDraw3dBar(
        ctx,
        cx - cw / 2,
        bodyTop + bh,
        cw,
        bh,
        d.bullish ? '#6ee7b7' : '#fdba74',
        d.bullish ? '#10b981' : '#f97316',
        d.bullish ? '#047857' : '#c2410c'
      );

      ctx.fillStyle = '#334155';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, cx, H - 10);
    });
  }
}

function vpAnimate3dChart() {
  if (vpChartState.animId) cancelAnimationFrame(vpChartState.animId);
  const start = performance.now();
  const duration = 850;
  function step(now) {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    vpRenderChartFrame(eased);
    if (p < 1) {
      vpChartState.animId = requestAnimationFrame(step);
    } else {
      vpChartState.animId = null;
    }
  }
  vpChartState.animId = requestAnimationFrame(step);
}

function vpSetChartStyle(mode, btnEl) {
  vpChartState.mode = mode || 'bar';
  document.querySelectorAll('.vp-chart-tab').forEach((b) => b.classList.remove('active'));
  if (btnEl) {
    btnEl.classList.add('active');
  } else {
    const match = document.querySelector(`.vp-chart-tab[data-mode="${vpChartState.mode}"]`);
    if (match) match.classList.add('active');
  }
  vpAnimate3dChart();
}

function vpInitViewsChart(seedStr, totalViews) {
  vpChartState.seedStr = seedStr || 'giancani';
  vpChartState.totalViews = Number(totalViews) || 24149;
  vpSetChartStyle(vpChartState.mode || 'bar');
}
