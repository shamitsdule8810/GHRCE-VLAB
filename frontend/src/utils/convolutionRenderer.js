// Pure canvas drawing for the Linear Convolution visualizer.
// No React in here on purpose — it takes a 2D context and plain data,
// so it can be tested/rendered anywhere.

export const COLORS = {
  bg: '#0b0f14',
  axis: '#4b5563',
  tick: '#8b95a3',
  x: '#5aa9e6',      // input x[k]
  h: '#f2a541',      // impulse response h[n-k]
  y: '#b774c4',      // convolution output y[n]
  prod: '#6fcf7f',   // products of overlapping samples
  text: '#cbd5e1',
};

export function getCanvasHeight(mode) {
  return mode === 'signals' ? 660 : 570;
}

const fmt = (v) => {
  const r = Math.round(v * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};

const MATH_FONT = 'italic 20px "Times New Roman", Georgia, serif';

export function renderFrame(ctx, { W, H, x, h, y, mode, step, animN, showEnv }) {
  const N = x.length, M = h.length, Ny = y.length;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);

  const L = 58, R = 30;
  const plotW = W - L - R;

  // ── geometry helpers ─────────────────────────────
  const makeAxis = (kLo, kHi) => {
    const cells = kHi - kLo + 1;
    const cellW = plotW / cells;
    return { kLo, kHi, cells, cellW, px: (k) => L + (k - kLo + 0.5) * cellW };
  };

  const makePanel = (top, height, vals) => {
    const vMax = Math.max(0, ...vals);
    const vMin = Math.min(0, ...vals);
    const span = (vMax - vMin) || 1;
    const hi = vMax + span * 0.34;
    const lo = vMin < 0 ? vMin - span * 0.34 : 0;
    const py = (v) => top + height - ((v - lo) / (hi - lo)) * height;
    return { top, height, bottom: top + height, py, zeroY: py(0) };
  };

  const drawAxes = (panel, axis, name) => {
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(L - 8, panel.zeroY);
    ctx.lineTo(L + plotW + 8, panel.zeroY);
    ctx.stroke();

    if (axis.kLo <= 0 && axis.kHi >= 0) {
      const x0 = axis.px(0);
      ctx.beginPath();
      ctx.moveTo(x0, panel.top - 4);
      ctx.lineTo(x0, panel.bottom);
      ctx.stroke();
    }

    const every = axis.cellW >= 20 ? 1 : axis.cellW >= 10 ? 2 : 5;
    ctx.font = '11px Poppins, Arial, sans-serif';
    ctx.fillStyle = COLORS.tick;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let k = axis.kLo; k <= axis.kHi; k++) {
      const px = axis.px(k);
      ctx.beginPath();
      ctx.moveTo(px, panel.zeroY - 4);
      ctx.lineTo(px, panel.zeroY + 4);
      ctx.stroke();
      if ((k - axis.kLo) % every === 0) ctx.fillText(String(k), px, panel.bottom + 9);
    }

    ctx.font = 'italic 16px "Times New Roman", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, L + plotW + 12, panel.zeroY);
  };

  const drawStem = (px, zeroY, pyVal, color, val, opts = {}) => {
    const { alpha = 1, label = true, r = 5, ring = false } = opts;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px, zeroY);
    ctx.lineTo(px, pyVal);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, pyVal, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = ring ? 2.2 : 1.4;
    ctx.strokeStyle = ring ? '#ffffff' : COLORS.bg;
    ctx.stroke();

    if (label) {
      const above = pyVal <= zeroY;
      ctx.fillStyle = color;
      ctx.font = '600 12px Poppins, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = above ? 'bottom' : 'top';
      ctx.fillText(fmt(val), px, pyVal + (above ? -(r + 4) : r + 4));
    }
    ctx.restore();
  };

  const drawEnvelope = (pts, color) => {
    if (pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.stroke();
    ctx.restore();
  };

  const mathTitle = (text, color, px, py, sub) => {
    ctx.font = MATH_FONT;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, px, py);
    if (sub) {
      const w = ctx.measureText(text).width;
      ctx.font = '12px Poppins, Arial, sans-serif';
      ctx.fillStyle = COLORS.tick;
      ctx.fillText('  ' + sub, px + w, py);
    }
  };

  // ═══════════════ MODE 1: static input / system / output ═══════════════
  if (mode === 'signals') {
    const axis = makeAxis(0, Ny - 1);
    const rows = [
      { top: 50, data: x, color: COLORS.x, title: 'x[n]', sub: 'Input signal' },
      { top: 260, data: h, color: COLORS.h, title: 'h[n]', sub: 'Impulse response (the system)' },
      { top: 470, data: y, color: COLORS.y, title: 'y[n] = x[n] * h[n]', sub: 'Convolution output' },
    ];
    rows.forEach((r) => {
      const panel = makePanel(r.top, 140, r.data);
      drawAxes(panel, axis, 'n');
      mathTitle(r.title, r.color, L, r.top - 16, r.sub);
      if (showEnv) drawEnvelope(r.data.map((v, k) => [axis.px(k), panel.py(v)]), r.color);
      r.data.forEach((v, k) =>
        drawStem(axis.px(k), panel.zeroY, panel.py(v), r.color, v, { label: axis.cellW >= 24 })
      );
    });
    return;
  }

  // ═══════════════ MODE 2: flip → slide → multiply → add ═══════════════
  const axis = makeAxis(-(M - 1), N + M - 2);
  const n = Math.max(0, step - 2);
  const settled = Math.abs(animN - n) < 0.02;

  // Step 0 — setup: x on top, h below (exactly like the reference video)
  if (step === 0) {
    const pTop = makePanel(56, 200, x);
    const pBot = makePanel(330, 200, h);
    drawAxes(pTop, axis, 'k');
    drawAxes(pBot, axis, 'k');
    mathTitle('x[k]', COLORS.x, L, pTop.top - 18);
    mathTitle('h[k]', COLORS.h, L, pBot.top - 18);
    x.forEach((v, k) => drawStem(axis.px(k), pTop.zeroY, pTop.py(v), COLORS.x, v, { label: axis.cellW >= 24 }));
    h.forEach((v, k) => drawStem(axis.px(k), pBot.zeroY, pBot.py(v), COLORS.h, v, { label: axis.cellW >= 24 }));
    return;
  }

  const pTop = makePanel(56, 200, [...x, ...h]);
  const pBot = makePanel(330, 200, y);
  drawAxes(pTop, axis, 'k');
  drawAxes(pBot, axis, 'n');

  mathTitle('x[k]', COLORS.x, L, pTop.top - 18);
  const wx = (ctx.font = MATH_FONT, ctx.measureText('x[k]').width);
  mathTitle('h[n − k]', COLORS.h, L + wx + 26, pTop.top - 18);

  ctx.font = '600 20px Georgia, "Times New Roman", serif';
  ctx.fillStyle = COLORS.y;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Convolution Output  y[n]', L + plotW / 2, pBot.top - 18);

  const kLo = Math.max(0, n - (M - 1));
  const kHi = Math.min(N - 1, n);
  const overlap = step >= 2 && settled;

  // purple overlap window
  if (overlap) {
    const x1 = axis.px(kLo) - axis.cellW / 2;
    const x2 = axis.px(kHi) + axis.cellW / 2;
    ctx.fillStyle = 'rgba(183,116,196,0.16)';
    ctx.fillRect(x1, pTop.top - 6, x2 - x1, pTop.height + 10);
    ctx.strokeStyle = 'rgba(183,116,196,0.95)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x1, pTop.top - 6, x2 - x1, pTop.height + 10);
  }

  // dashed guide: where h[0] currently sits, linking top panel to the output below
  const gx = axis.px(animN);
  ctx.save();
  ctx.strokeStyle = COLORS.h;
  ctx.globalAlpha = 0.28;
  ctx.setLineDash([4, 5]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(gx, pTop.top - 6);
  ctx.lineTo(gx, pBot.bottom);
  ctx.stroke();
  ctx.restore();

  // green product lines (behind the stems)
  if (overlap) {
    ctx.strokeStyle = COLORS.prod;
    ctx.lineWidth = 2;
    for (let k = kLo; k <= kHi; k++) {
      const px = axis.px(k);
      ctx.beginPath();
      ctx.moveTo(px, pTop.py(x[k]));
      ctx.lineTo(px, pTop.py(h[n - k]));
      ctx.stroke();
    }
  }

  // x stems
  x.forEach((v, k) => {
    const isOv = overlap && k >= kLo && k <= kHi;
    drawStem(axis.px(k), pTop.zeroY, pTop.py(v), COLORS.x, v, { label: axis.cellW >= 24 && !isOv });
  });

  // flipped + shifted h stems: h[n-k] sits at k = n - j
  for (let j = 0; j < M; j++) {
    const kpos = animN - j;
    const isOv = overlap && n - j >= 0 && n - j <= N - 1;
    const alpha = isOv ? 1 : step >= 2 ? 0.45 : 0.92;
    drawStem(axis.px(kpos), pTop.zeroY, pTop.py(h[j]), COLORS.h, h[j], {
      alpha,
      label: axis.cellW >= 24 && !isOv && settled,
    });
  }

  // product labels on top of everything
  if (overlap) {
    ctx.font = '600 12px Poppins, Arial, sans-serif';
    ctx.fillStyle = COLORS.prod;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let k = kLo; k <= kHi; k++) {
      const xv = x[k], hv = h[n - k];
      const px = axis.px(k);
      const yy = Math.min(pTop.py(xv), pTop.py(hv), pTop.zeroY) - 12;
      const txt = axis.cellW >= 62 ? `${fmt(xv)}×${fmt(hv)}=${fmt(xv * hv)}` : `${fmt(xv * hv)}`;
      ctx.fillText(txt, px, yy);
    }
  }

  // output panel: future positions as hollow markers, computed ones as stems
  const nShow = step >= 2 ? (settled ? n : n - 1) : -1;
  for (let i = nShow + 1; i < Ny; i++) {
    ctx.save();
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(axis.px(i), pBot.zeroY, 3.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (showEnv && nShow >= 1) {
    const pts = [];
    for (let i = 0; i <= nShow; i++) pts.push([axis.px(i), pBot.py(y[i])]);
    drawEnvelope(pts, COLORS.y);
  }
  for (let i = 0; i <= nShow; i++) {
    const isCur = overlap && i === n;
    drawStem(axis.px(i), pBot.zeroY, pBot.py(y[i]), COLORS.y, y[i], {
      r: isCur ? 7 : 5,
      ring: isCur,
      label: axis.cellW >= 24 || isCur,
    });
  }
}