import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';
import { ScrollKnob, RealisticScope } from '../../../../components/RealOscilloscope';

// ===PURE-START===
// Everything between PURE-START and PURE-END is plain JS (no React):
// circular-convolution maths, verification, hardware signal helpers and
// the canvas drawings.

const TWO_PI = 2 * Math.PI;
const MAX_N = 32;

// Number formatter that never prints "-0.000"
function fmt(v, d = 3) {
  const r = Number(v.toFixed(d));
  return (r === 0 ? 0 : r).toFixed(d);
}
const fmtShort = (v, d = 2) => String(+v.toFixed(d));

function parseSeq(str) {
  return str.trim().split(/[\s,]+/).filter(Boolean).map(Number);
}
function padTo(a, N) {
  return Array.from({ length: N }, (_, i) => (i < a.length ? a[i] : 0));
}

// ── Linear convolution (used for comparison) ─────────
function linearConvolve(x, h) {
  const len = x.length + h.length - 1;
  const y = new Array(len).fill(0);
  for (let n = 0; n < len; n++)
    for (let k = 0; k < x.length; k++)
      if (n - k >= 0 && n - k < h.length) y[n] += x[k] * h[n - k];
  return y;
}

// ── Circular convolution: y[n] = Σ x[k]·h[(n−k) mod N] ──
// Both sequences are zero-padded to length N (N must be ≥ both lengths).
function circularConvolve(x, h, N) {
  const xp = padTo(x, N), hp = padTo(h, N);
  const y = new Array(N).fill(0);
  for (let n = 0; n < N; n++) {
    let s = 0;
    for (let k = 0; k < N; k++) s += xp[k] * hp[(((n - k) % N) + N) % N];
    y[n] = s;
  }
  return { x: xp, h: hp, y, N };
}

// The N products that add up to y[n]
function circTerms(xp, hp, n) {
  const N = xp.length;
  return xp.map((xk, k) => {
    const idx = (((n - k) % N) + N) % N;
    return { k, xk, idx, hv: hp[idx], p: xk * hp[idx] };
  });
}

// Circulant matrix: row n, column k → h[(n−k) mod N]   (so y = C · x)
function circulant(hp) {
  const N = hp.length;
  return Array.from({ length: N }, (_, n) =>
    Array.from({ length: N }, (_, k) => hp[(((n - k) % N) + N) % N]));
}

// Time-aliasing: fold a linear result back onto N points
function foldLinear(lin, N) {
  const out = new Array(N).fill(0);
  lin.forEach((v, i) => { out[i % N] += v; });
  return out;
}

// Complex DFT / IDFT (used only for the independent check)
function cdft(re, im, inverse) {
  const N = re.length;
  const sgn = inverse ? 1 : -1;
  const outRe = new Array(N).fill(0), outIm = new Array(N).fill(0);
  for (let k = 0; k < N; k++) {
    let a = 0, b = 0;
    for (let n = 0; n < N; n++) {
      const ang = (sgn * TWO_PI * k * n) / N;
      const c = Math.cos(ang), s = Math.sin(ang);
      a += re[n] * c - im[n] * s;
      b += re[n] * s + im[n] * c;
    }
    outRe[k] = inverse ? a / N : a;
    outIm[k] = inverse ? b / N : b;
  }
  return { re: outRe, im: outIm };
}

// Three independent checks that the circular-convolution result is right
function verifyCirc(x, h, N, y) {
  const xp = padTo(x, N), hp = padTo(h, N);
  const zeros = new Array(N).fill(0);
  const X = cdft(xp, zeros, false), H = cdft(hp, zeros, false);
  const Yre = X.re.map((a, i) => a * H.re[i] - X.im[i] * H.im[i]);
  const Yim = X.re.map((a, i) => a * H.im[i] + X.im[i] * H.re[i]);
  const yDft = cdft(Yre, Yim, true).re;
  const scale = Math.max(1, ...y.map(Math.abs));

  const dftErr = Math.max(...y.map((v, i) => Math.abs(v - yDft[i])));
  const dftOK = dftErr <= 1e-6 * scale;

  const sumX = x.reduce((a, b) => a + b, 0);
  const sumH = h.reduce((a, b) => a + b, 0);
  const expected = sumX * sumH;
  const actual = y.reduce((a, b) => a + b, 0);
  const sumOK = Math.abs(expected - actual) <= 1e-6 * Math.max(1, Math.abs(expected));

  const lin = linearConvolve(x, h);
  const fold = foldLinear(lin, N);
  const foldErr = Math.max(...y.map((v, i) => Math.abs(v - fold[i])));
  const foldOK = foldErr <= 1e-6 * scale;

  return { yDft, dftErr, dftOK, sumX, sumH, expected, actual, sumOK, foldErr, foldOK };
}

// ── Hardware helpers ─────────────────────────────────
const HW_SIGNALS = [
  { key: 'sine', label: 'Sine' },
  { key: 'square', label: 'Square' },
  { key: 'saw', label: 'Sawtooth' },
  { key: 'impulse', label: 'Impulse' },
  { key: 'custom', label: 'Custom' },
];
const HW_PRESETS = [
  { label: 'Delay by 2 — circular shift (rotates x)', h: [0, 0, 1] },
  { label: 'Moving Average — Low-pass (3 taps)', h: [1 / 3, 1 / 3, 1 / 3] },
  { label: 'Differencer — High-pass (detects change)', h: [1, -1] },
  { label: 'Exponential Decay — RC Low-pass', h: [1, 0.7, 0.49, 0.343, 0.24] },
  { label: 'Unit Impulse — Passthrough', h: [1] },
];
// exactly one period (N samples) of the chosen waveform
function onePeriod(type, A, N) {
  return Array.from({ length: N }, (_, n) => {
    if (type === 'sine') return A * Math.sin((TWO_PI * n) / N);
    if (type === 'square') return n < N / 2 ? A : -A;
    if (type === 'saw') return A * ((2 * n) / N - 1);
    if (type === 'impulse') return n === 0 ? A : 0;
    return 0;
  });
}
function tile(period, count) {
  return Array.from({ length: count }, (_, i) => period[i % period.length]);
}

// ── Canvas drawing helpers ───────────────────────────
function niceStep(range, target = 4) {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const nice = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return nice * mag;
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  words.forEach(w => {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = t;
  });
  if (cur) lines.push(cur);
  return lines;
}

// Light-theme stem plot. `ptColors` colours each stem; `divider` draws a
// dashed "wrap-around" line before that index.
function drawStem(ctx, { W, H, data, title, color, xLabel, yLabel, ptColors, divider }) {
  ctx.fillStyle = '#faf8fc'; ctx.fillRect(0, 0, W, H);
  const pad = { l: 62, r: 20, t: 38, b: 50 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const N = data.length;

  let lo = Math.min(0, ...data), hi = Math.max(0, ...data);
  if (hi - lo < 1e-9) hi = 1;
  const pv = (hi - lo) * 0.14;
  if (hi > 0) hi += pv;
  if (lo < 0) lo -= pv;
  const yOf = (v) => pad.t + plotH * (1 - (v - lo) / (hi - lo));

  const step = niceStep(hi - lo);
  const first = Math.ceil(lo / step - 1e-9), last = Math.floor(hi / step + 1e-9);
  ctx.font = '10px Poppins, sans-serif';
  for (let i = first; i <= last; i++) {
    const v = i * step, y = yOf(v);
    ctx.strokeStyle = Math.abs(v) < 1e-12 ? 'rgba(91,44,143,0.45)' : 'rgba(91,44,143,0.12)';
    ctx.lineWidth = Math.abs(v) < 1e-12 ? 1.3 : 1;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + plotW, y); ctx.stroke();
    ctx.fillStyle = '#8a8a9a'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(fmtShort(v, 3), pad.l - 8, y);
  }
  ctx.strokeStyle = 'rgba(91,44,143,0.2)'; ctx.lineWidth = 1;
  ctx.strokeRect(pad.l, pad.t, plotW, plotH);

  const y0 = yOf(0);
  const sp = plotW / N;
  const idxStep = N <= 24 ? 1 : Math.ceil(N / 12);
  data.forEach((v, i) => {
    const px = pad.l + (i + 0.5) * sp;
    const col = ptColors ? ptColors[i] : color;
    const py = yOf(v);
    ctx.strokeStyle = col; ctx.lineWidth = N > 40 ? 1.4 : 2;
    ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px, py, N > 40 ? 2.4 : 3.6, 0, TWO_PI); ctx.fill();
    if (N <= 12) {
      ctx.font = '600 10px Poppins, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = v >= 0 ? 'bottom' : 'top';
      ctx.fillText(fmtShort(v, 2), px, v >= 0 ? py - 6 : py + 6);
    }
    if (i % idxStep === 0) {
      ctx.fillStyle = '#6b6b7d'; ctx.font = '10px Poppins, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(String(i), px, pad.t + plotH + 8);
    }
  });

  if (divider != null && divider > 0 && divider < N) {
    const dx = pad.l + divider * sp;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#c9640f'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(dx, pad.t); ctx.lineTo(dx, pad.t + plotH); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c9640f';
    ctx.font = '600 10px Poppins, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('↩ these wrap onto n − N', dx + 6, pad.t + 6);
  }

  ctx.fillStyle = color;
  ctx.font = 'italic bold 13px "Times New Roman", Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, pad.l, 22);

  ctx.fillStyle = '#6b6b7d'; ctx.font = '10px Poppins, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(xLabel, pad.l + plotW / 2, H - 8);
  ctx.save();
  ctx.translate(14, pad.t + plotH / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText(yLabel, 0, 0);
  ctx.restore();
}

// Three concentric rings for ONE output sample y[n]:
//   outer  = x[k]                (fixed)
//   middle = h[(n−k) mod N]      (flipped, then rotated n slots)
//   inner  = products
//   centre = y[n] = Σ products
function drawRings(ctx, { W, H, x, h, n }) {
  const N = x.length;
  ctx.fillStyle = '#faf8fc'; ctx.fillRect(0, 0, W, H);

  const showLegend = W >= 620;
  const areaW = showLegend ? Math.round(W * 0.58) : W;
  const cx = areaW / 2, cy = H / 2 + 4;
  const R4 = Math.max(60, Math.min(areaW / 2 - 34, H / 2 - 30));
  const R3 = R4 * 0.78, R2 = R4 * 0.56, R1 = R4 * 0.33;
  const terms = circTerms(x, h, n);
  const ysum = terms.reduce((a, t) => a + t.p, 0);
  const ang = (k) => -Math.PI / 2 + (TWO_PI * k) / N;
  const fontPx = N <= 8 ? 13 : N <= 16 ? 11 : 8;

  const rings = [
    { r0: R3, r1: R4, fill: '#f3ecfa', txt: '#5b2c8f', val: k => terms[k].xk, idx: null },
    { r0: R2, r1: R3, fill: '#fff1e3', txt: '#c9640f', val: k => terms[k].hv, idx: k => terms[k].idx },
    { r0: R1, r1: R2, fill: '#e8f6ee', txt: '#1e8e5a', val: k => terms[k].p, idx: null },
  ];
  rings.forEach(rg => {
    for (let k = 0; k < N; k++) {
      const a0 = ang(k), a1 = ang(k + 1);
      ctx.beginPath();
      ctx.arc(cx, cy, rg.r1, a0, a1);
      ctx.arc(cx, cy, rg.r0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = rg.fill; ctx.fill();
      ctx.strokeStyle = '#c9b8de'; ctx.lineWidth = 1; ctx.stroke();

      const am = (a0 + a1) / 2, rm = (rg.r0 + rg.r1) / 2;
      const tx = cx + rm * Math.cos(am), ty = cy + rm * Math.sin(am);
      const v = rg.val(k);
      const showIdx = rg.idx && N <= 12;
      ctx.fillStyle = Math.abs(v) < 1e-12 ? '#b9b3c6' : rg.txt;
      ctx.font = `700 ${fontPx}px Poppins, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(fmtShort(v, 2), tx, ty - (showIdx ? 5 : 0));
      if (showIdx) {
        ctx.font = '9px Poppins, sans-serif';
        ctx.fillStyle = '#8a8a9a';
        ctx.fillText('h[' + rg.idx(k) + ']', tx, ty + 7);
      }
    }
  });

  // k labels outside the outer ring
  ctx.fillStyle = '#6b6b7d'; ctx.font = '10px Poppins, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lblStep = N <= 16 ? 1 : 2;
  for (let k = 0; k < N; k += lblStep) {
    const am = (ang(k) + ang(k + 1)) / 2;
    ctx.fillText('k=' + k, cx + (R4 + 17) * Math.cos(am), cy + (R4 + 17) * Math.sin(am));
  }

  // centre disc with y[n]
  ctx.beginPath(); ctx.arc(cx, cy, R1 - 2, 0, TWO_PI);
  ctx.fillStyle = '#5b2c8f'; ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '600 11px Poppins, sans-serif';
  ctx.fillText('y[' + n + ']', cx, cy - 11);
  ctx.font = '700 15px Poppins, sans-serif';
  ctx.fillText('= ' + fmtShort(ysum, 3), cx, cy + 8);

  if (showLegend) {
    const lx = areaW + 6, maxW = W - lx - 14;
    let ly = 44;
    ctx.fillStyle = '#5b2c8f';
    ctx.font = 'italic bold 13px "Times New Roman", Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('How to read the rings', lx, ly);
    ly += 20;
    const items = [
      ['#5b2c8f', 'Outer ring: x[k] — stays fixed'],
      ['#f5821f', 'Middle ring: h[(n−k) mod N] — h flipped, then rotated n slots'],
      ['#1e8e5a', 'Inner ring: products x[k]·h[(n−k) mod N]'],
      ['#5b2c8f', 'Centre: y[n] = sum of the inner ring'],
    ];
    ctx.font = '11px Poppins, sans-serif';
    items.forEach(([col, text]) => {
      ctx.fillStyle = col; ctx.fillRect(lx, ly - 9, 10, 10);
      ctx.fillStyle = '#3a3550';
      wrapLines(ctx, text, maxW - 18).forEach((ln, i) => {
        ctx.fillText(ln, lx + 18, ly + i * 14);
        if (i > 0) ly += 14;
      });
      ly += 22;
    });
    ly += 4;
    ctx.fillStyle = '#c9640f'; ctx.font = '600 11px Poppins, sans-serif';
    wrapLines(ctx, 'Press Next: the middle ring turns by one slot and every product changes.', maxW)
      .forEach((ln, i) => ctx.fillText(ln, lx, ly + i * 14));
  }
}
// ===PURE-END===

// ── Small shared UI helpers ──────────────────────────
const chipStyle = (active) => ({
  padding: '0.35rem 0.9rem',
  background: active ? '#5b2c8f' : 'white',
  color: active ? 'white' : '#5b2c8f',
  border: '1.5px solid #5b2c8f',
  borderRadius: '20px',
  fontFamily: 'Poppins, sans-serif',
  fontSize: '0.75rem',
  fontWeight: 600,
  cursor: 'pointer',
});
const smallBtn = (primary) => ({
  padding: '0.4rem 0.95rem',
  background: primary ? '#f5821f' : 'white',
  color: primary ? 'white' : '#5b2c8f',
  border: `1.5px solid ${primary ? '#f5821f' : '#5b2c8f'}`,
  borderRadius: '8px',
  fontFamily: 'Poppins, sans-serif',
  fontSize: '0.78rem',
  fontWeight: 600,
  cursor: 'pointer',
});

function ValueChips({ label, values, color }) {
  return (
    <div className="vscope-values-strip">
      {values.map((v, i) => (
        <span key={i} className="vscope-value-chip"
          style={{ color, borderColor: `${color}55`, background: `${color}12` }}>
          {label}[{i}] = {fmt(v, 2)}
        </span>
      ))}
    </div>
  );
}

// Responsive, DPI-aware canvas sizing
function useCanvasSize(fixedHeight) {
  const containerRef = useRef(null);
  const [size, setSize] = useState({ w: 640, h: fixedHeight || 340 });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        setSize(prev => ({ w: w > 0 ? w : prev.w, h: fixedHeight || prev.h }));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fixedHeight]);
  return [containerRef, size];
}

function setupCanvas(canvas, W, H) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function StemPlot({ data, title, color, xLabel, yLabel, ptColors, divider, height = 240 }) {
  const canvasRef = useRef(null);
  const [containerRef, size] = useCanvasSize(height);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data.length) return;
    const ctx = setupCanvas(canvas, size.w, height);
    drawStem(ctx, { W: size.w, H: height, data, title, color, xLabel, yLabel, ptColors, divider });
  }, [data, title, color, xLabel, yLabel, ptColors, divider, size.w, height]);
  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <canvas ref={canvasRef}
        key={`${data.map(v => v.toFixed(4)).join(',')}|${size.w}|${title}|${divider}`}
        style={{ display: 'block', width: '100%', borderRadius: '10px', border: '1px solid #e6dcef' }} />
    </div>
  );
}

// ── Ring visualizer with Play / Prev / Next ──────────
function RingViz({ xp, hp, n, setN }) {
  const N = xp.length;
  const dataKey = xp.join(',') + '|' + hp.join(',');
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef(null);
  const [containerRef, size] = useCanvasSize(400);

  useEffect(() => { setPlaying(false); }, [dataKey]);

  useEffect(() => {
    if (!playing) return;
    if (n >= N - 1) { setPlaying(false); return; }
    const id = setTimeout(() => setN(n + 1), 900);
    return () => clearTimeout(id);
  }, [playing, n, N, setN]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, size.w, 400);
    drawRings(ctx, { W: size.w, H: 400, x: xp, h: hp, n });
  }, [xp, hp, n, size.w]);

  const terms = circTerms(xp, hp, n);
  const sum = terms.reduce((a, t) => a + t.p, 0);
  const status = `y[${n}] = ` +
    terms.map(t => `${fmtShort(t.xk, 2)}×${fmtShort(t.hv, 2)}`).join(' + ') +
    ` = ${fmtShort(sum, 3)}`;

  return (
    <div>
      <div ref={containerRef} style={{ width: '100%' }}>
        <canvas ref={canvasRef} key={`${dataKey}|${n}|${size.w}`}
          style={{ display: 'block', width: '100%', borderRadius: '10px', border: '1px solid #e6dcef' }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.7rem' }}>
        <button style={smallBtn(false)} onClick={() => { setPlaying(false); setN(0); }}>⏮ Reset</button>
        <button style={smallBtn(false)} onClick={() => { setPlaying(false); setN(Math.max(0, n - 1)); }}>◀ Prev</button>
        <button style={smallBtn(true)} onClick={() => {
          if (playing) { setPlaying(false); return; }
          if (n >= N - 1) setN(0);
          setPlaying(true);
        }}>{playing ? '⏸ Pause' : '▶ Play'}</button>
        <button style={smallBtn(false)} onClick={() => { setPlaying(false); setN(Math.min(N - 1, n + 1)); }}>Next ▶</button>
        <span style={{ fontSize: '0.78rem', color: '#6b6b7d', marginLeft: '0.3rem' }}>
          output sample: <strong style={{ color: '#5b2c8f' }}>n = {n}</strong> (of 0 … {N - 1})
        </span>
      </div>
      <div style={{
        marginTop: '0.6rem', padding: '0.6rem 0.8rem', background: '#f3ecfa', borderRadius: '8px',
        fontFamily: "'Courier New', monospace", fontSize: '0.78rem', color: '#3a3550', lineHeight: 1.6,
        wordBreak: 'break-word',
      }}>{status}</div>
    </div>
  );
}

// ── Calculation table for one output sample ──────────
function CalculationTable({ xp, hp, n }) {
  const N = xp.length;
  const terms = circTerms(xp, hp, n);
  const sum = terms.reduce((a, t) => a + t.p, 0);
  const th = { padding: '0.5rem 0.6rem', color: '#5b2c8f', fontWeight: 700, textAlign: 'center' };
  const td = { padding: '0.45rem 0.6rem', textAlign: 'center', fontFamily: "'Courier New', monospace" };
  return (
    <div className="dsp-card conv-steps-card">
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>
        🧮 Numerical Calculation — how y[{n}] is computed
      </h3>
      <p style={{ fontSize: '0.8rem', color: '#6b6b7d', marginBottom: '0.8rem' }}>
        y[{n}] = Σ x[k]·h[({n}−k) mod {N}]. The "mod {N}" is the wrap-around: when {n}−k goes negative,
        the index jumps to the other end of h. Add the last column to get y[{n}].
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
          <thead>
            <tr style={{ background: '#f3ecfa' }}>
              <th style={th}>k</th><th style={th}>x[k]</th>
              <th style={th}>({n}−k)</th><th style={th}>({n}−k) mod {N}</th>
              <th style={th}>h[·]</th><th style={th}>x[k]·h[·]</th>
            </tr>
          </thead>
          <tbody>
            {terms.map(t => {
              const wrapped = n - t.k < 0;
              return (
                <tr key={t.k} style={{ borderTop: '1px solid #e6dcef', background: wrapped ? '#fff7ed' : 'transparent' }}>
                  <td style={{ ...td, fontWeight: 700, color: '#1e1033' }}>{t.k}</td>
                  <td style={td}>{fmt(t.xk, 2)}</td>
                  <td style={td}>{n - t.k}</td>
                  <td style={{ ...td, color: wrapped ? '#c9640f' : '#3a3550', fontWeight: wrapped ? 700 : 400 }}>{t.idx}{wrapped ? ' ↩' : ''}</td>
                  <td style={td}>{fmt(t.hv, 2)}</td>
                  <td style={{ ...td, color: '#1e8e5a', fontWeight: 600 }}>{fmt(t.p, 3)}</td>
                </tr>
              );
            })}
            <tr style={{ borderTop: '2px solid #5b2c8f', background: '#faf8fc' }}>
              <td style={{ ...td, fontWeight: 700 }} colSpan={5}>Σ  →  y[{n}]</td>
              <td style={{ ...td, color: '#1e8e5a', fontWeight: 700 }}>{fmt(sum, 3)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: '0.75rem', color: '#8a8a9a', margin: '0.6rem 0 0' }}>
        Orange rows (↩) are the terms where the index wrapped around — this is the only thing that makes it "circular".
      </p>
    </div>
  );
}

// ── Circulant matrix view:  y = C · x ────────────────
function CirculantCard({ xp, hp, y, n, setN }) {
  const N = xp.length;
  const C = circulant(hp);
  const th = { padding: '0.4rem 0.5rem', color: '#5b2c8f', fontWeight: 700, textAlign: 'center' };
  const td = { padding: '0.4rem 0.5rem', textAlign: 'center', fontFamily: "'Courier New', monospace" };
  return (
    <div className="dsp-card" style={{ background: '#faf8fc' }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>🧩 Matrix Method — y = C · x</h3>
      <p style={{ fontSize: '0.82rem', color: '#444', marginBottom: '0.8rem' }}>
        Row n of the circulant matrix C is h written backwards and rotated: C[n][k] = h[(n−k) mod N].
        Multiply each row with the column x[k] and you get y[n]. Orange cells are h[0] — notice how it
        slides one step along the diagonal and wraps around. Click a row to select that n.
      </p>
      {N <= 16 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ background: '#f3ecfa' }}>
                <th style={th}>n</th>
                {xp.map((v, k) => <th key={k} style={th}>k={k}<br /><span style={{ fontWeight: 500, color: '#6b6b7d' }}>x={fmtShort(v, 2)}</span></th>)}
                <th style={{ ...th, color: '#1e8e5a' }}>y[n]</th>
              </tr>
            </thead>
            <tbody>
              {C.map((row, r) => (
                <tr key={r} onClick={() => setN(r)}
                  style={{ borderTop: '1px solid #e6dcef', cursor: 'pointer', background: r === n ? '#f3ecfa' : 'white' }}>
                  <td style={{ ...td, fontWeight: 700, color: '#5b2c8f' }}>{r}</td>
                  {row.map((v, k) => {
                    const diag = (((r - k) % N) + N) % N === 0;
                    return (
                      <td key={k} style={{ ...td, background: diag ? '#fff1e3' : 'transparent', color: diag ? '#c9640f' : '#3a3550', fontWeight: diag ? 700 : 400 }}>
                        {fmtShort(v, 2)}
                      </td>
                    );
                  })}
                  <td style={{ ...td, color: '#1e8e5a', fontWeight: 700 }}>{fmt(y[r], 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p style={{ fontSize: '0.8rem', color: '#8a8a9a', margin: 0 }}>
          The matrix is hidden for N &gt; 16 (too wide) — use the ring visualizer and the calculation table instead.
        </p>
      )}
    </div>
  );
}

// ── Time-aliasing table: linear result folded onto N points ──
function AliasTable({ lin, N, y }) {
  const L = lin.length;
  const th = { padding: '0.5rem 0.6rem', color: '#5b2c8f', fontWeight: 700, textAlign: 'left' };
  const td = { padding: '0.45rem 0.6rem', fontFamily: "'Courier New', monospace" };
  return (
    <div className="dsp-card conv-steps-card">
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>
        🔁 Linear vs Circular — where the wrap-around comes from
      </h3>
      {L <= N ? (
        <p style={{ fontSize: '0.85rem', color: '#166534', margin: 0, lineHeight: 1.7 }}>
          ✓ The linear convolution has only L+M−1 = {L} samples and N = {N} ≥ {L}, so nothing wraps around.
          The circular result is <strong>exactly the same</strong> as the linear result (padded with zeros).
        </p>
      ) : (
        <>
          <p style={{ fontSize: '0.8rem', color: '#6b6b7d', marginBottom: '0.8rem' }}>
            Linear convolution has L+M−1 = {L} samples but the circular output only has N = {N}.
            The last {L - N} linear sample{L - N > 1 ? 's' : ''} (index ≥ N) cannot fit, so they
            <strong> wrap around and add onto n − N</strong>. This is <em>time-domain aliasing</em>:
            y_circ[n] = y_lin[n] + y_lin[n+N] + …
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ background: '#f3ecfa' }}>
                  <th style={th}>n</th><th style={th}>linear samples that land on n</th><th style={th}>y_circ[n]</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: N }, (_, n) => {
                  const parts = [];
                  for (let i = n; i < L; i += N) parts.push({ i, v: lin[i] });
                  const mixed = parts.length > 1;
                  return (
                    <tr key={n} style={{ borderTop: '1px solid #e6dcef', background: mixed ? '#fff7ed' : 'transparent' }}>
                      <td style={{ ...td, fontWeight: 700, color: '#1e1033' }}>{n}</td>
                      <td style={td}>
                        {parts.map((p, j) => (
                          <span key={j}>{j > 0 && ' + '}y_lin[{p.i}]={fmtShort(p.v, 2)}</span>
                        ))}
                      </td>
                      <td style={{ ...td, color: '#1e8e5a', fontWeight: 700 }}>{fmt(y[n], 2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#8a8a9a', margin: '0.6rem 0 0' }}>
            Orange rows are corrupted by aliasing. Choose <strong>N = L+M−1</strong> to make them disappear.
          </p>
        </>
      )}
    </div>
  );
}

function VerifyCard({ v }) {
  const all = v.dftOK && v.sumOK && v.foldOK;
  const row = (ok, text) => (
    <div style={{ color: ok ? '#166534' : '#991b1b', marginBottom: '0.25rem' }}>
      {ok ? '✓' : '✗'} {text}
    </div>
  );
  return (
    <div className="dsp-card" style={{
      background: all ? '#f0fdf4' : '#fef2f2',
      border: `1px solid ${all ? '#bbf7d0' : '#fecaca'}`,
    }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: all ? '#16a34a' : '#dc2626' }}>
        {all ? '✓ Result Verified' : '✗ Result Mismatch'}
      </h3>
      <div style={{ fontSize: '0.82rem', lineHeight: 1.7 }}>
        {row(v.dftOK, `DFT method: y = IDFT( X[k]·H[k] ) matches the time-domain sum (max error ${v.dftErr.toExponential(1)}).`)}
        {row(v.sumOK, `Sum rule: Σy = Σx × Σh → ${fmt(v.sumX, 2)} × ${fmt(v.sumH, 2)} = ${fmt(v.expected, 2)}, and Σy = ${fmt(v.actual, 2)}.`)}
        {row(v.foldOK, `Aliasing rule: folding the linear convolution onto N points gives the same y (max error ${v.foldErr.toExponential(1)}).`)}
      </div>
    </div>
  );
}

// ── Math Simulation ──────────────────────────────────
const MATH_PRESETS = [
  { key: 'textbook', label: 'Textbook', x: '1 2 3 4', h: '1 1 1', mode: 'max' },
  { key: 'rotate', label: 'Delay → rotate', x: '1 2 3 4', h: '0 0 1', mode: 'max' },
  { key: 'alias', label: 'Aliasing demo', x: '1 2 3 4', h: '1 2', mode: 'max' },
  { key: 'full', label: 'N = L+M−1 (= linear)', x: '1 2 3 4', h: '1 1 1', mode: 'full' },
  { key: 'avg', label: 'Moving average', x: '2 4 6 8 10 12', h: '1 1', mode: 'max' },
];

function MathSimulation() {
  const [xInput, setXInput] = useState('1 2 3 4');
  const [hInput, setHInput] = useState('1 1 1');
  const [nMode, setNMode] = useState('max');          // 'max' | 'full' | 'custom'
  const [customN, setCustomN] = useState('8');
  const [presetKey, setPresetKey] = useState('textbook');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [selN, setSelN] = useState(0);

  const run = useCallback((xs, hs, mode, cn) => {
    const x = parseSeq(xs), h = parseSeq(hs);
    if (!x.length || !h.length || x.some(isNaN) || h.some(isNaN)) {
      setError('Please enter valid numbers separated by spaces for both sequences.');
      setResult(null);
      return;
    }
    if (x.length > MAX_N || h.length > MAX_N) {
      setError(`Please use at most ${MAX_N} samples in each sequence.`);
      setResult(null);
      return;
    }
    const L = x.length, M = h.length, base = Math.max(L, M);
    const N = mode === 'max' ? base : mode === 'full' ? L + M - 1 : Math.round(Number(cn));
    if (!(N >= base)) {
      setError(`N must be a whole number of at least max(L, M) = ${base}.`);
      setResult(null);
      return;
    }
    if (N > MAX_N) {
      setError(`N = ${N} is too large — this lab supports N up to ${MAX_N}.`);
      setResult(null);
      return;
    }
    const c = circularConvolve(x, h, N);
    const lin = linearConvolve(x, h);
    setError('');
    setResult({ x, h, L, M, N, lin, ...c, verify: verifyCirc(x, h, N, c.y) });
    setSelN(n => (n < N ? n : 0));
  }, []);

  useEffect(() => { run(xInput, hInput, nMode, customN); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const applyPreset = (p) => {
    setPresetKey(p.key);
    setXInput(p.x); setHInput(p.h); setNMode(p.mode);
    run(p.x, p.h, p.mode, customN);
  };

  const N = result ? result.N : 0;

  return (
    <div>
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>Enter Sequences</h3>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {MATH_PRESETS.map(p => (
            <button key={p.key} onClick={() => applyPreset(p)} style={chipStyle(presetKey === p.key)}>{p.label}</button>
          ))}
        </div>

        <div className="conv-input-grid">
          <div>
            <label className="conv-input-label">x[n] — Input Sequence</label>
            <input value={xInput} className="conv-input-field" placeholder="e.g. 1 2 3 4"
              onChange={e => { setPresetKey('custom'); setXInput(e.target.value); }} />
          </div>
          <div>
            <label className="conv-input-label">h[n] — Second Sequence</label>
            <input value={hInput} className="conv-input-field" placeholder="e.g. 1 1 1"
              onChange={e => { setPresetKey('custom'); setHInput(e.target.value); }} />
          </div>
        </div>

        <div style={{ marginTop: '0.9rem' }}>
          <div className="conv-input-label" style={{ marginBottom: '0.4rem' }}>Block length N</div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button style={chipStyle(nMode === 'max')} onClick={() => { setPresetKey('custom'); setNMode('max'); }}>N = max(L, M)</button>
            <button style={chipStyle(nMode === 'full')} onClick={() => { setPresetKey('custom'); setNMode('full'); }}>N = L + M − 1</button>
            <button style={chipStyle(nMode === 'custom')} onClick={() => { setPresetKey('custom'); setNMode('custom'); }}>Custom N</button>
            {nMode === 'custom' && (
              <input value={customN} onChange={e => setCustomN(e.target.value)} className="conv-input-field"
                style={{ width: '5rem', margin: 0 }} placeholder="N" />
            )}
          </div>
        </div>

        <button className="conv-simulate-btn" onClick={() => run(xInput, hInput, nMode, customN)}>▶ Simulate</button>
        {error && <div className="conv-error-msg">⚠️ {error}</div>}
        <p style={{ fontSize: '0.78rem', color: '#8a8a9a', marginTop: '0.6rem', marginBottom: 0 }}>
          Pick a preset or type your own values, choose N, then click <strong>Simulate</strong>.
          Try <strong>Aliasing demo</strong> first, then <strong>N = L+M−1</strong> to see the wrap-around disappear.
        </p>
      </div>

      {result && (
        <>
          <div className="dsp-card conv-steps-card">
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>📋 Overview</h3>
            <div className="conv-step-row">
              <span className="conv-step-num">1</span>
              <span>Lengths: L = {result.L} (x), M = {result.M} (h). Block length <strong>N = {result.N}</strong>.</span>
            </div>
            <div className="conv-step-row">
              <span className="conv-step-num">2</span>
              <span>Both sequences are zero-padded to length N, so the output also has exactly <strong>N = {result.N}</strong> samples (linear convolution would give L+M−1 = {result.lin.length}).</span>
            </div>
            <div className="conv-step-row">
              <span className="conv-step-num">3</span>
              <span>Formula applied: y[n] = Σₖ x[k] · h[(n−k) mod N] for each n = 0 … {result.N - 1}.</span>
            </div>
            <div className="conv-step-row">
              <span className="conv-step-num">4</span>
              <span>
                {result.N >= result.lin.length
                  ? <>N ≥ L+M−1 = {result.lin.length}, so <strong>no aliasing</strong> — the result equals linear convolution.</>
                  : <>N &lt; L+M−1 = {result.lin.length}, so the last <strong>{result.lin.length - result.N}</strong> linear sample(s) <strong>wrap around</strong> (time aliasing).</>}
              </span>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#6b6b7d', marginBottom: '0.3rem' }}>OUTPUT SEQUENCE y[n] = x[n] ⓝ h[n]</div>
              <ValueChips label="y" values={result.y} color="#1e8e5a" />
            </div>
          </div>

          <div className="dsp-card">
            <StemPlot data={result.x} color="#5b2c8f" title="x[n] — Zero-Padded Input"
              xLabel="n (sample index)" yLabel="x[n]" />
          </div>
          <div className="dsp-card">
            <StemPlot data={result.h} color="#f5821f" title="h[n] — Zero-Padded Sequence"
              xLabel="n (sample index)" yLabel="h[n]" />
          </div>
          <div className="dsp-card conv-output-card">
            <StemPlot data={result.y} color="#1e8e5a" title="y[n] = x[n] ⓝ h[n] — Circular Convolution Output"
              xLabel="n (sample index)" yLabel="y[n]" />
          </div>
          <div className="dsp-card">
            <StemPlot data={result.lin} color="#8b5cf6"
              ptColors={result.lin.map((_, i) => (i >= result.N ? '#f5821f' : '#8b5cf6'))}
              divider={result.lin.length > result.N ? result.N : null}
              title={`y_lin[n] — what LINEAR convolution gives (${result.lin.length} samples)`}
              xLabel="n (sample index)" yLabel="y_lin[n]" />
            <p style={{ fontSize: '0.75rem', color: '#8a8a9a', margin: '0.6rem 0 0' }}>
              Compare with the green plot above: any orange sample (n ≥ N) is added back onto n − N in the circular result.
            </p>
          </div>

          <div className="dsp-card" style={{ background: '#faf8fc' }}>
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>🎡 See how one y[n] is built</h3>
            <p style={{ fontSize: '0.82rem', color: '#444', marginBottom: '0.8rem' }}>
              Think of x[k] written on a fixed outer ring and h written <em>backwards</em> on a ring that can rotate.
              For each n you turn the h-ring by one slot, multiply what lines up, and add. Press <strong>▶ Play</strong> and
              watch y[0], y[1], y[2] … appear — nothing falls off the end, it just comes around the other side.
            </p>
            <div style={{ marginBottom: '0.9rem' }}>
              <div className="conv-input-label" style={{ marginBottom: '0.4rem' }}>Choose output sample n</div>
              {N <= 16 ? (
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {Array.from({ length: N }, (_, k) => (
                    <button key={k} onClick={() => setSelN(k)}
                      style={{ ...chipStyle(selN === k), padding: '0.3rem 0.8rem' }}>n = {k}</button>
                  ))}
                </div>
              ) : (
                <select className="vscope-preset-select" value={selN} onChange={e => setSelN(Number(e.target.value))}>
                  {Array.from({ length: N }, (_, k) => <option key={k} value={k}>n = {k}</option>)}
                </select>
              )}
            </div>
            <RingViz xp={result.x} hp={result.h} n={selN} setN={setSelN} />
          </div>

          <CalculationTable xp={result.x} hp={result.h} n={selN} />
          <CirculantCard xp={result.x} hp={result.h} y={result.y} n={selN} setN={setSelN} />
          <AliasTable lin={result.lin} N={result.N} y={result.y} />
          <VerifyCard v={result.verify} />
        </>
      )}
    </div>
  );
}

// ── Hardware Simulation ──────────────────────────────
function HardwareSimulation() {
  const [powerOn, setPowerOn] = useState(false);
  const [sigType, setSigType] = useState('sine');
  const [customSeq, setCustomSeq] = useState('1 3 2 -1 -3 -2');
  const [amplitude, setAmplitude] = useState(4);
  const [fs, setFs] = useState(8);
  const [blockN, setBlockN] = useState(8);
  const [presetIndex, setPresetIndex] = useState(0);
  const [channelMode, setChannelMode] = useState('dual');

  const [vDiv, setVDiv] = useState(2);
  const [timeDiv, setTimeDiv] = useState(0.4);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);

  const h = HW_PRESETS[presetIndex].h;
  const isCustom = sigType === 'custom';

  // one period of x(n); N is raised to M if h has more taps than the block
  let xPeriod, N;
  if (isCustom) {
    let c = parseSeq(customSeq).filter(v => !isNaN(v)).slice(0, MAX_N);
    if (c.length < 2) c = [0, 0];
    N = Math.max(c.length, h.length);
    xPeriod = padTo(c, N);
  } else {
    N = Math.max(blockN, h.length);
    xPeriod = onePeriod(sigType, amplitude, N);
  }
  const cc = circularConvolve(xPeriod, h, N);
  const ver = verifyCirc(xPeriod, h, N, cc.y);

  const maxTime = timeDiv * 10;
  const numSamples = Math.max(2 * N, Math.min(2000, Math.ceil((maxTime + 2) * fs) + 1));
  const xS = tile(cc.x, numSamples);
  const hS = tile(cc.h, numSamples);
  const yS = tile(cc.y, numSamples);

  const channels = [
    { key: 'ch1', dual: true, label: 'Ch1: x(n)', color: '#00e5ff', samples: xS, staircase: true },
    { key: 'ch2', dual: true, label: 'Ch2: h(n)', color: '#a855f7', samples: hS, pulse: true },
    { key: 'ch3', dual: true, label: 'Ch3: y(n)', color: '#f5821f', samples: yS, staircase: true },
  ];

  const period = N / fs;
  const raised = (isCustom ? Math.max(parseSeq(customSeq).filter(v => !isNaN(v)).length, 2) : blockN) < N;
  const th = { padding: '0.45rem 0.6rem', textAlign: 'center', color: '#5b2c8f', fontWeight: 700 };
  const td = { padding: '0.4rem 0.6rem', textAlign: 'center', fontFamily: "'Courier New', monospace" };

  return (
    <div className="vscope-wrap">
      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to get the result</div>
        <ol>
          <li>Turn the <strong>Power</strong> switch ON and pick a <strong>Signal Type</strong>. The generator outputs exactly <strong>one period = N samples</strong> of the waveform, repeated forever — that is what makes the convolution <em>circular</em>.</li>
          <li>Pick a system from <strong>Impulse Response Block h(n)</strong>. Try <strong>Delay by 2</strong> first: y(n) is the same waveform rotated by 2 samples — whatever falls off the end re-enters at the start.</li>
          <li><strong>Ch1</strong> = x(n), <strong>Ch2</strong> = h(n) (zero-padded to N), <strong>Ch3</strong> = y(n). <strong>Dual (All)</strong> overlays the three so you can see how each output point comes from x and h.</li>
          <li>Compare the measured y(n) with the theoretical IDFT( X[k]·H[k] ) in the table below the scope.</li>
        </ol>
      </div>

      <div className="vscope-block-diagram">
        <div className="vscope-block"><div>Signal</div><div>Generator x(n)</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">x(n) → Ch1</span></div>
        <div className="vscope-block"><div>Impulse Response</div><div>Block h(n)</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">h(n) → Ch2</span></div>
        <div className="vscope-block"><div>N-point Circular</div><div>Convolver</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">y(n) → Ch3</span></div>
        <div className="vscope-block"><div>Virtual</div><div>Scope</div></div>
      </div>

      <div className="vscope-power-row">
        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#3a3550' }}>Power</span>
        <button className={`vscope-power-toggle ${powerOn ? 'on' : ''}`} onClick={() => setPowerOn(!powerOn)}>
          <span className="vscope-power-knob" />
        </button>
        <span className={`vscope-power-label ${powerOn ? 'on' : 'off'}`}>{powerOn ? 'Circuit ON' : 'Circuit OFF'}</span>
      </div>

      <div className="rosc-main-panel">
        <div className="rosc-scope-col">
          <div className="vscope-screen-wrap rosc-screen-fill">
            <RealisticScope channels={channels} fs={fs}
              vDiv={vDiv} timeDiv={timeDiv} posX={posX} posY={posY}
              channelMode={channelMode} powerOn={powerOn} />
          </div>
        </div>

        <div className="rosc-controls-col">
          <div className="vscope-control-group">
            <div className="vscope-group-title">Oscilloscope Controls</div>
            <div className="vscope-channel-btns" style={{ marginBottom: '0.8rem' }}>
              <button className={`vscope-channel-btn ${channelMode === 'ch1' ? 'active' : ''}`} onClick={() => setChannelMode('ch1')}>Ch 1</button>
              <button className={`vscope-channel-btn ${channelMode === 'ch2' ? 'active' : ''}`} onClick={() => setChannelMode('ch2')}>Ch 2</button>
              <button className={`vscope-channel-btn ${channelMode === 'ch3' ? 'active' : ''}`} onClick={() => setChannelMode('ch3')}>Ch 3</button>
              <button className={`vscope-channel-btn ${channelMode === 'dual' ? 'active' : ''}`} onClick={() => setChannelMode('dual')}>Dual (All)</button>
            </div>
            <div className="rknob-grid-2col">
              <ScrollKnob label="V/div" value={vDiv} min={0.5} max={5} step={0.5} unit="V" decimals={1} onChange={setVDiv} />
              <ScrollKnob label="Time/div" value={timeDiv} min={0.1} max={2} step={0.1} unit="ms" decimals={1} onChange={setTimeDiv} />
              <ScrollKnob label="Position X" value={posX} min={-2} max={2} step={0.2} unit="ms" decimals={1} onChange={setPosX} />
              <ScrollKnob label="Position Y" value={posY} min={-4} max={4} step={0.5} unit="V" decimals={1} onChange={setPosY} />
            </div>
          </div>

          <div className="vscope-control-group">
            <div className="vscope-group-title">Function Generator</div>

            <div className="conv-input-label" style={{ marginBottom: '0.5rem' }}>Signal Type</div>
            <div className="vscope-channel-btns" style={{ marginBottom: '0.9rem' }}>
              {HW_SIGNALS.map(s => (
                <button key={s.key} className={`vscope-channel-btn ${sigType === s.key ? 'active' : ''}`}
                  onClick={() => setSigType(s.key)}>{s.label}</button>
              ))}
            </div>

            {isCustom ? (
              <div style={{ marginBottom: '0.9rem' }}>
                <label className="conv-input-label">x[n] — one period (N = number of values)</label>
                <input value={customSeq} onChange={e => setCustomSeq(e.target.value)}
                  placeholder="e.g. 1 3 2 -1 -3 -2" className="conv-input-field" />
              </div>
            ) : (
              <>
                <div className="rknob-grid-2col" style={{ marginBottom: '0.9rem' }}>
                  <ScrollKnob label="Amplitude (A)" value={amplitude} min={0.5} max={10} step={0.5} unit="V" decimals={1} onChange={setAmplitude} />
                  <ScrollKnob label="Sampling (fₛ)" value={fs} min={2} max={20} step={1} unit="kHz" onChange={setFs} />
                </div>
                <div className="conv-input-label" style={{ marginBottom: '0.5rem' }}>Block length N (samples per period)</div>
                <div className="vscope-channel-btns" style={{ marginBottom: '0.9rem' }}>
                  {[6, 8, 12, 16].map(n => (
                    <button key={n} className={`vscope-channel-btn ${blockN === n ? 'active' : ''}`}
                      onClick={() => setBlockN(n)}>{n}</button>
                  ))}
                </div>
              </>
            )}
            {isCustom && (
              <div className="rknob-grid-2col" style={{ justifyContent: 'center', marginBottom: '0.9rem' }}>
                <ScrollKnob label="Sampling (fₛ)" value={fs} min={2} max={20} step={1} unit="kHz" onChange={setFs} />
              </div>
            )}

            <div>
              <div className="conv-input-label" style={{ marginBottom: '0.4rem' }}>Impulse Response Block h(n)</div>
              <select className="vscope-preset-select" value={presetIndex}
                onChange={e => setPresetIndex(Number(e.target.value))}>
                {HW_PRESETS.map((p, i) => <option key={i} value={i}>{p.label}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="quant-analysis">
        <div className="vscope-group-title" style={{ color: '#5b2c8f' }}>ℹ️ Timing of this setup</div>
        <p style={{ fontSize: '0.8rem', color: '#444', margin: 0, lineHeight: 1.7 }}>
          N = <strong>{N}</strong> samples per period, fₛ = {fs} kHz → one period lasts N/fₛ = <strong>{fmtShort(period, 3)} ms</strong>{' '}
          (fundamental frequency fₛ/N = {fmtShort(fs / N, 3)} kHz). The same N samples repeat on the screen, so a point that
          leaves the right edge of one period re-enters at the left edge of the next — that is the wrap-around.
          {raised && <> (N was raised to <strong>{N}</strong> because h(n) has {h.length} taps and must fit in one block.)</>}
        </p>
      </div>

      {powerOn && (
        <>
          <div className="vscope-output-list">
            <div className="vscope-group-title" style={{ color: '#c9640f' }}>
              🎯 Circular convolution output points — y(n) = x(n) ⓝ h(n), one period
            </div>
            <ValueChips label="y" values={cc.y} color="#c9640f" />
          </div>

          <div className="quant-analysis">
            <div className="vscope-group-title" style={{ color: '#5b2c8f' }}>
              🎯 Measured vs theoretical — time-domain sum vs IDFT( X[k]·H[k] )
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ background: '#f3ecfa' }}>
                    {['n', 'x(n)', 'h(n)', 'y(n) measured', 'y(n) theory (DFT)', '|error|'].map(c => <th key={c} style={th}>{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {cc.y.map((v, i) => (
                    <tr key={i} style={{ borderTop: '1px solid #e6dcef' }}>
                      <td style={{ ...td, fontWeight: 700, color: '#1e1033' }}>{i}</td>
                      <td style={td}>{fmt(cc.x[i], 3)}</td>
                      <td style={td}>{fmt(cc.h[i], 3)}</td>
                      <td style={{ ...td, color: '#c9640f', fontWeight: 600 }}>{fmt(v, 3)}</td>
                      <td style={{ ...td, color: '#5b2c8f', fontWeight: 600 }}>{fmt(ver.yDft[i], 3)}</td>
                      <td style={{ ...td, color: '#166534' }}>{Math.abs(v - ver.yDft[i]).toExponential(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: '0.8rem', margin: '0.7rem 0 0', fontWeight: 600, color: ver.dftOK ? '#166534' : '#991b1b' }}>
              {ver.dftOK
                ? '✓ Both methods agree — circular convolution in time = multiplication in the DFT domain.'
                : '✗ The two methods disagree.'}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

// ── Top-level Simulation wrapper — tab switch between Math & Hardware ──
function CircConvSimulation() {
  const [simView, setSimView] = useState('math');
  return (
    <div>
      <div className="sim-tabs">
        <button className={`sim-tab ${simView === 'math' ? 'active' : ''}`}
          onClick={() => setSimView('math')}>📐 Math Simulation</button>
        <button className={`sim-tab ${simView === 'hardware' ? 'active' : ''}`}
          onClick={() => setSimView('hardware')}>🔬 Hardware Simulation</button>
      </div>
      {simView === 'hardware' ? <HardwareSimulation /> : <MathSimulation />}
    </div>
  );
}

// ── Main Export ──────────────────────────────────────
export default function CircularConvolution() {
  return (
    <ExperimentLayout
      expNumber={5}
      expTitle="Circular Convolution of Two Sequences"
      badge="DSP — Exp 5"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 5"

      aim="To compute and visualize the circular convolution of two discrete-time sequences x[n] and h[n], to see how it differs from linear convolution (time-domain aliasing), and to verify it using the DFT."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Engine',
      ]}

      procedure={[
        'Pick a preset (or type your own x[n] and h[n]) and choose the block length N',
        'Click the Simulate button — both sequences are zero-padded to length N',
        'Observe the output y[n]: it has exactly N samples (unlike linear convolution)',
        'Press Play in the ring visualizer and watch the h-ring rotate one slot for every output sample',
        'Study the Numerical Calculation table and the circulant matrix to see the wrap-around index (n−k) mod N',
        'Try the Aliasing demo, then switch to N = L+M−1 and observe the wrap-around disappear',
        'Check the Verify Result badge: IDFT(X·H), the Σy = Σx·Σh rule and the aliasing-fold check',
        'Switch to Hardware Simulation, turn the power ON and generate one period of a Sine, Square, Sawtooth or Impulse',
        'Select "Delay by 2" and watch y(n) become x(n) rotated by 2 samples; then try the Moving Average and Differencer blocks',
        'Compare the measured y(n) with the theoretical IDFT( X[k]·H[k] ) in the Measured vs theoretical table',
      ]}

      theory={`**Circular Convolution** combines two finite-length discrete sequences using wrap-around (modulo-N) indexing instead of the simple shifting used in linear convolution.

**Formula:** y[n] = x[n] ⓝ h[n] = Σₖ x[k] · h[(n−k) mod N], for n = 0 … N−1

Both sequences are first zero-padded to the same length N. The output y[n] always has length N — it never grows longer, because indices that go out of range simply "wrap around" to the other end of the sequence instead of extending it.

**Matrix (circulant) method:** y = C · x, where C[n][k] = h[(n−k) mod N]. Each row of C is the previous row shifted one place to the right with wrap-around — h flipped and rotated.

**Ring picture:** write x[k] on a fixed ring and h on a rotating ring, with h written backwards. For each n turn the inner ring by one slot, multiply the numbers that line up, and add them. After N turns the ring is back where it started.

**Key difference from Linear Convolution:**
- Linear convolution output length = L + M − 1 (grows)
- Circular convolution output length = N (stays fixed)

**Time-domain aliasing:** if N < L + M − 1, the samples of the linear result with index ≥ N wrap around and add onto index n − N:
y_circ[n] = y_lin[n] + y_lin[n+N] + …
If N ≥ L + M − 1 nothing overlaps and circular convolution gives the exact same result as linear convolution. This is the basis of fast convolution with the FFT (overlap-add / overlap-save).

**Frequency-domain connection:** circular convolution in the time domain corresponds to simple multiplication in the DFT domain:
Y[k] = X[k] · H[k]  ⟺  y[n] = x[n] ⓝ h[n]
Linear convolution does not have this property unless the sequences are padded to N ≥ L + M − 1.

**Properties:** commutative, associative and distributive; convolving with a unit impulse δ[n] returns x[n]; convolving with a delayed impulse δ[n−d] circularly rotates x[n] by d places.

**Applications:** Fast convolution via FFT, circular filtering, periodic signal analysis, image processing (2D circular convolution).`}

      pretest={[
        { q:'Circular convolution combines sequences using?', opts:['Simple addition','Wrap-around (modulo-N) indexing','Direct multiplication only','Subtraction'], ans:1 },
        { q:'If x[n] and h[n] are each zero-padded to length N, the circular convolution output length is?', opts:['N', 'N+1', '2N-1', 'N-1'], ans:0 },
        { q:'Circular convolution in time domain corresponds to what operation in the DFT domain?', opts:['Addition','Convolution again','Multiplication','Division'], ans:2 },
        { q:'For circular convolution to equal linear convolution, N must be at least?', opts:['N = L (shorter length)','N ≥ L+M-1','N = 1','N = M-L'], ans:1 },
        { q:'Circular convolution is fundamental to which fast algorithm?', opts:['Bubble sort','FFT-based fast convolution','Newton-Raphson method','Binary search'], ans:1 },
      ]}

      simulation={<CircConvSimulation />}

      posttest={[
        { q:'The main difference between linear and circular convolution is?', opts:['Linear uses addition, circular uses subtraction','Circular wraps around (mod N), linear extends the output','They are exactly the same','Circular only works on even-length sequences'], ans:1 },
        { q:'For x = [1, 2, 3, 4] and h = [1, 1, 1] with N = 4, the circular convolution value y[0] is?', opts:['1','6','8','10'], ans:2 },
        { q:'Circular convolution is used to implement which of these efficiently?', opts:['Sorting algorithms','FFT-based fast filtering','Binary trees','Hash tables'], ans:1 },
        { q:'If N is too small (less than L+M-1), the circular convolution result will show?', opts:['No difference from linear convolution','Aliasing/overlap error compared to linear convolution','A shorter but still correct answer','An error message only'], ans:1 },
        { q:'Y[k] = X[k]·H[k] in the DFT domain corresponds to which time-domain operation?', opts:['Linear convolution','Circular convolution','Simple multiplication of sequences','Addition of sequences'], ans:1 },
      ]}

      references={[
        'Proakis & Manolakis — Digital Signal Processing',
        'Oppenheim & Schafer — Discrete-Time Signal Processing',
        'Haykin & Van Veen — Signals and Systems',
        'GHRCE DSP Lab Manual — Electronics Department',
      ]}

      contributors={[
        'Prof. B. Patil — GHRCE Electronics Department',
        'Virtual Lab Team — GHRCE Nagpur',
      ]}
    />
  );
}