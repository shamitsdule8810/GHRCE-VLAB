import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';
import { ScrollKnob, RealisticScope } from '../../../../components/RealOscilloscope';

// ===PURE-START===
// Everything between PURE-START and PURE-END is plain JS (no React) —
// DFT maths, tone helpers, challenge logic and the three canvas drawings.

const TWO_PI = 2 * Math.PI;

// Number formatter that never prints "-0.000"
function fmt(v, d = 3) {
  const r = Number(v.toFixed(d));
  return (r === 0 ? 0 : r).toFixed(d);
}
const fmtShort = (v, d = 2) => String(+v.toFixed(d));

// ── DFT: X[k] = Σ x[n]·e^(−j2πkn/N) ──────────────────
// Bins whose magnitude is just floating-point noise get phase 0 and are
// flagged `tiny` (their phase is mathematically undefined).
function computeDFT(x) {
  const N = x.length;
  const real = [], imag = [], mag = [], phase = [], tiny = [];
  const scale = Math.max(...x.map(Math.abs), 1) * N;
  const clean = (v) => (Math.abs(v) < 1e-9 * scale ? 0 : v);
  for (let k = 0; k < N; k++) {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const ang = (TWO_PI * k * n) / N;
      re += x[n] * Math.cos(ang);
      im -= x[n] * Math.sin(ang);
    }
    re = clean(re); im = clean(im);
    const m = Math.sqrt(re * re + im * im);
    const isTiny = m < 1e-9 * scale;
    real.push(re); imag.push(im); mag.push(m);
    tiny.push(isTiny);
    phase.push(isTiny ? 0 : Math.atan2(im, re));
  }
  return { real, imag, mag, phase, tiny };
}

// Inverse DFT (real part): x[n] = (1/N) Σ (a·cosθ − b·sinθ), θ = 2πkn/N
function computeIDFT(real, imag) {
  const N = real.length;
  const out = [];
  for (let n = 0; n < N; n++) {
    let s = 0;
    for (let k = 0; k < N; k++) {
      const ang = (TWO_PI * k * n) / N;
      s += real[k] * Math.cos(ang) - imag[k] * Math.sin(ang);
    }
    out.push(s / N);
  }
  return out;
}

// The N terms x[n]·e^(−jθ) that add up to X[k]
function dftTerms(x, k) {
  const N = x.length;
  return x.map((xn, n) => {
    const turns = (k * n) % N;
    const ang = (TWO_PI * k * n) / N;
    const c = Math.cos(ang), ns = -Math.sin(ang);
    return { n, xn, deg: (360 * turns) / N, c, ns, re: xn * c, im: xn * ns };
  });
}

// Three independent checks that the DFT result is right
function verifyDFT(x, dft) {
  const N = x.length;
  const scale = Math.max(1, ...x.map(Math.abs));
  const eTime = x.reduce((a, v) => a + v * v, 0);
  const eFreq = dft.mag.reduce((a, m) => a + m * m, 0) / N;
  const parsevalOK = Math.abs(eTime - eFreq) <= 1e-6 * Math.max(1, eTime);

  const xr = computeIDFT(dft.real, dft.imag);
  const idftErr = Math.max(...x.map((v, i) => Math.abs(v - xr[i])));
  const idftOK = idftErr <= 1e-6 * scale;

  let symErr = 0;
  for (let k = 1; k < N; k++) symErr = Math.max(symErr, Math.abs(dft.mag[k] - dft.mag[N - k]));
  const symOK = symErr <= 1e-6 * scale * N;

  return { eTime, eFreq, parsevalOK, idftErr, idftOK, symErr, symOK };
}

// ── Spectrum-analyzer helpers ────────────────────────
// single-sided amplitude: A[k] = 2|X[k]|/N (DC and Nyquist: |X[k]|/N)
function singleSided(mag, N) {
  const half = Math.floor(N / 2);
  const out = [];
  for (let k = 0; k <= half; k++) {
    const edge = k === 0 || (N % 2 === 0 && k === N / 2);
    out.push((edge ? 1 : 2) * mag[k] / N);
  }
  return out;
}
// frequency a tone really shows up at after sampling (aliasing fold)
function aliasFreq(f, fs) {
  return Math.abs(f - fs * Math.round(f / fs));
}
// tones: [{A (V), f (kHz)}], t in ms  →  Σ A·sin(2π f t)
function sumTones(tones, t) {
  let s = 0;
  for (const tn of tones) s += tn.A * Math.sin(TWO_PI * tn.f * t);
  return s;
}
function genToneSamples(tones, fs, N) {
  return Array.from({ length: N }, (_, n) => sumTones(tones, n / fs));
}
function findPeaks(amps, fs, N, thresh = 0.3) {
  const peaks = [];
  for (let k = 0; k < amps.length; k++) {
    const left = k > 0 ? amps[k - 1] : -1;
    const right = k < amps.length - 1 ? amps[k + 1] : -1;
    if (amps[k] >= thresh && amps[k] > left && amps[k] >= right) {
      peaks.push({ k, f: (k * fs) / N, a: amps[k] });
    }
  }
  return peaks;
}

// ── Mystery-signal challenge ─────────────────────────
const CH_FS = 16;   // kHz — fixed, so every hidden tone lands exactly on a bin
const CH_N = 64;    // → Δf = 0.25 kHz
const CH_FREQS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7];
const CH_AMPS = [1, 2, 3, 4];

function newMystery(count) {
  const pool = CH_FREQS.slice();
  const out = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const f = pool.splice(idx, 1)[0];
    out.push({ f, A: CH_AMPS[Math.floor(Math.random() * CH_AMPS.length)] });
  }
  return out.sort((a, b) => a.f - b.f);
}
function checkGuess(str, hidden) {
  const g = str.trim().split(/[\s,]+/).filter(Boolean).map(Number);
  if (!g.length || g.some(isNaN)) return { status: 'invalid', correct: 0 };
  if (g.length !== hidden.length) return { status: 'count', correct: 0, guessed: g.length };
  const gs = g.slice().sort((a, b) => a - b);
  const hs = hidden.map(t => t.f).sort((a, b) => a - b);
  const correct = gs.filter((v, i) => Math.abs(v - hs[i]) < 0.1).length;
  return { status: correct === hs.length ? 'ok' : 'partial', correct };
}

// ── Canvas drawing helpers ───────────────────────────
function drawArrow(ctx, x0, y0, x1, y1, color, lw, head = 7) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  if (len < 3) return;
  const ux = dx / len, uy = dy / len;
  const h = Math.min(head, len * 0.6);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5);
  ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5);
  ctx.closePath(); ctx.fill();
}

function niceStep(range, target = 4) {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const nice = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return nice * mag;
}

// Light-theme stem plot used for x[n], |X[k]| and ∠X[k]
function drawStem(ctx, { W, H, data, title, color, xLabel, yLabel, fixedRange, ticks, tiny }) {
  ctx.fillStyle = '#faf8fc'; ctx.fillRect(0, 0, W, H);
  const pad = { l: 62, r: 20, t: 38, b: 50 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const N = data.length;

  let lo, hi;
  if (fixedRange) { lo = fixedRange[0]; hi = fixedRange[1]; }
  else {
    lo = Math.min(0, ...data); hi = Math.max(0, ...data);
    if (hi - lo < 1e-9) hi = 1;
    const pv = (hi - lo) * 0.14;
    if (hi > 0) hi += pv;
    if (lo < 0) lo -= pv;
  }
  const yOf = (v) => pad.t + plotH * (1 - (v - lo) / (hi - lo));

  let tickList = ticks;
  if (!tickList) {
    const step = niceStep(hi - lo);
    tickList = [];
    const first = Math.ceil(lo / step - 1e-9), last = Math.floor(hi / step + 1e-9);
    for (let i = first; i <= last; i++) tickList.push({ v: i * step, label: fmtShort(i * step, 3) });
  }
  ctx.font = '10px Poppins, sans-serif';
  tickList.forEach(t => {
    const y = yOf(t.v);
    ctx.strokeStyle = Math.abs(t.v) < 1e-12 ? 'rgba(91,44,143,0.45)' : 'rgba(91,44,143,0.12)';
    ctx.lineWidth = Math.abs(t.v) < 1e-12 ? 1.3 : 1;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + plotW, y); ctx.stroke();
    ctx.fillStyle = '#8a8a9a'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(t.label, pad.l - 8, y);
  });
  ctx.strokeStyle = 'rgba(91,44,143,0.2)'; ctx.lineWidth = 1;
  ctx.strokeRect(pad.l, pad.t, plotW, plotH);

  const y0 = yOf(0);
  const sp = plotW / N;
  const idxStep = N <= 24 ? 1 : Math.ceil(N / 12);
  data.forEach((v, i) => {
    const px = pad.l + (i + 0.5) * sp;
    if (tiny && tiny[i]) {
      ctx.strokeStyle = '#b9a6d1'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(px, y0, 3.2, 0, TWO_PI); ctx.stroke();
    } else {
      const py = yOf(v);
      ctx.strokeStyle = color; ctx.lineWidth = N > 40 ? 1.4 : 2;
      ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(px, py, N > 40 ? 2.4 : 3.6, 0, TWO_PI); ctx.fill();
      if (N <= 12) {
        ctx.font = '600 10px Poppins, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = v >= 0 ? 'bottom' : 'top';
        ctx.fillText(fmtShort(v, 2), px, v >= 0 ? py - 6 : py + 6);
      }
    }
    if (i % idxStep === 0) {
      ctx.fillStyle = '#6b6b7d'; ctx.font = '10px Poppins, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(String(i), px, pad.t + plotH + 8);
    }
  });

  ctx.fillStyle = color;
  ctx.font = 'italic bold 13px "Times New Roman", Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, pad.l, 22);

  ctx.fillStyle = '#6b6b7d'; ctx.font = '10px Poppins, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(xLabel, pad.l + plotW / 2, H - 8);
  ctx.save();
  ctx.translate(14, pad.t + plotH / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText(yLabel, 0, 0);
  ctx.restore();
}

// Dark spectrum-analyzer screen (single-sided amplitude spectrum)
const SPEC_PAD = { l: 62, r: 24, t: 32, b: 48 };
const SPEC_YMAX = 10;
function drawSpectrum(ctx, { W, H, amps, fs, N, powerOn, peaks, showPeakLabels, hoverK }) {
  ctx.fillStyle = '#0a0e14'; ctx.fillRect(0, 0, W, H);
  if (!powerOn) {
    ctx.fillStyle = '#c0392b';
    ctx.font = '600 14px Poppins, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⏻ Circuit OFF — turn on power to see the spectrum', W / 2, H / 2);
    return;
  }
  const pad = SPEC_PAD;
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const half = Math.floor(N / 2);
  const nyq = fs / 2;
  const yOf = (v) => pad.t + plotH * (1 - Math.min(v, SPEC_YMAX) / SPEC_YMAX);
  const xOfK = (k) => pad.l + (k / half) * plotW;

  ctx.font = '11px Poppins, sans-serif';
  for (let v = 0; v <= SPEC_YMAX; v += 2) {
    const y = yOf(v);
    ctx.strokeStyle = v === 0 ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.08)';
    ctx.lineWidth = v === 0 ? 1.3 : 1;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + plotW, y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(v.toFixed(0) + 'V', pad.l - 8, y);
  }
  const divs = 8;
  for (let i = 0; i <= divs; i++) {
    const gx = pad.l + (plotW / divs) * i;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(gx, pad.t); ctx.lineTo(gx, pad.t + plotH); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(fmtShort((i / divs) * nyq, 2), gx, pad.t + plotH + 6);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1;
  ctx.strokeRect(pad.l, pad.t, plotW, plotH);

  ctx.save();
  ctx.beginPath(); ctx.rect(pad.l - 4, pad.t - 2, plotW + 8, plotH + 4); ctx.clip();
  const y0 = yOf(0);
  amps.forEach((a, k) => {
    const px = xOfK(k), py = yOf(a);
    ctx.strokeStyle = '#f5821f'; ctx.lineWidth = half > 48 ? 1.5 : 2.4;
    ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, py); ctx.stroke();
    if (a > 0.02) {
      ctx.fillStyle = '#f5821f';
      ctx.beginPath(); ctx.arc(px, py, half > 48 ? 2.2 : 3.2, 0, TWO_PI); ctx.fill();
    }
  });
  ctx.restore();

  if (showPeakLabels) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    peaks.forEach(p => {
      const px = xOfK(p.k);
      const top = Math.max(yOf(p.a), pad.t + 36);
      ctx.font = '600 11px Poppins, sans-serif';
      ctx.fillStyle = '#ffd9b3';
      ctx.fillText(fmtShort(p.a, 2) + ' V', px, top - 20);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '11px Poppins, sans-serif';
      ctx.fillText(fmtShort(p.f, 2) + ' kHz', px, top - 7);
    });
  }

  ctx.fillStyle = '#f5821f';
  ctx.font = 'italic 13px "Times New Roman", Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('|X[k]| — single-sided amplitude spectrum  (A = 2|X[k]|/N)', pad.l + 4, 14);

  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '11px Poppins, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('Frequency (kHz) →', pad.l + plotW / 2, H - 8);
  ctx.save();
  ctx.translate(18, pad.t + plotH / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText('Amplitude (V)', 0, 0);
  ctx.restore();

  if (hoverK !== null && hoverK >= 0 && hoverK <= half) {
    const px = xOfK(hoverK);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + plotH); ctx.stroke();
    ctx.setLineDash([]);
    const lines = [
      'bin k = ' + hoverK,
      'f = ' + fmt((hoverK * fs) / N, 3) + ' kHz',
      'A = ' + fmt(amps[hoverK], 3) + ' V',
    ];
    const bw = 118, bh = 56;
    let bx = px + 12;
    if (bx + bw > W - 6) bx = px - 12 - bw;
    const by = pad.t + 8;
    ctx.fillStyle = 'rgba(20,12,35,0.94)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#f5821f'; ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#fff'; ctx.font = '11px Poppins, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    lines.forEach((ln, i) => ctx.fillText(ln, bx + 8, by + 13 + i * 15));
  }
}

// "Winding" picture of ONE DFT bin: every sample becomes a rotated arrow
// x[n]·e^(−j2πkn/N); laid head-to-tail they add up to X[k].
function drawWinding(ctx, { W, H, x, k, step }) {
  const N = x.length;
  ctx.fillStyle = '#faf8fc'; ctx.fillRect(0, 0, W, H);

  const terms = x.map((xn, n) => {
    const a = (TWO_PI * k * n) / N;
    return { re: xn * Math.cos(a), im: -xn * Math.sin(a) };
  });
  const S = [{ re: 0, im: 0 }];
  terms.forEach(t => {
    const p = S[S.length - 1];
    S.push({ re: p.re + t.re, im: p.im + t.im });
  });
  const cl = (v) => (Math.abs(v) < 1e-9 ? 0 : v);
  const maxAbs = Math.max(...x.map(Math.abs), 1e-9);
  const split = Math.round(W * 0.44);

  ctx.strokeStyle = '#e6dcef'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(split, 10); ctx.lineTo(split, H - 10); ctx.stroke();

  // ── left: twiddle-factor phasors on the unit circle ──
  const lcx = split / 2, lcy = H / 2 + 14;
  const R = Math.max(24, Math.min(split / 2 - 30, H / 2 - 48));
  ctx.fillStyle = '#5b2c8f';
  ctx.font = 'italic bold 12px "Times New Roman", Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('x[n]·e^(−j2πkn/N)', 12, 20);
  ctx.fillStyle = '#8a8a9a'; ctx.font = '11px Poppins, sans-serif';
  ctx.fillText('bin k = ' + k + '  ·  each arrow = one sample', 12, 36);

  ctx.strokeStyle = '#c9b8de'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(lcx, lcy, R, 0, TWO_PI); ctx.stroke();
  ctx.strokeStyle = 'rgba(91,44,143,0.18)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(lcx - R - 8, lcy); ctx.lineTo(lcx + R + 8, lcy);
  ctx.moveTo(lcx, lcy - R - 8); ctx.lineTo(lcx, lcy + R + 8);
  ctx.stroke();
  ctx.fillStyle = '#8a8a9a'; ctx.font = '10px Poppins, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Re', lcx + R + 10, lcy);
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText('Im', lcx, lcy - R - 9);

  const visited = new Set();
  for (let n = 0; n < N; n++) visited.add((k * n) % N);
  for (let m = 0; m < N; m++) {
    const px = lcx + R * Math.cos((TWO_PI * m) / N);
    const py = lcy + R * Math.sin((TWO_PI * m) / N);   // e^(−j·) → Im negative → y down
    ctx.fillStyle = visited.has(m) ? 'rgba(91,44,143,0.55)' : '#d6cbe6';
    ctx.beginPath(); ctx.arc(px, py, visited.has(m) ? 3.4 : 2.2, 0, TWO_PI); ctx.fill();
  }
  const sc = R / maxAbs;
  for (let n = 0; n < Math.min(step, N); n++) {
    const cur = n === step - 1;
    const tx = lcx + sc * terms[n].re, ty = lcy - sc * terms[n].im;
    drawArrow(ctx, lcx, lcy, tx, ty, cur ? '#f5821f' : 'rgba(91,44,143,0.5)', cur ? 2.6 : 1.6, 7);
    const mag = Math.hypot(terms[n].re, terms[n].im);
    if ((N <= 16 || cur) && mag > 1e-9) {
      ctx.fillStyle = cur ? '#c9640f' : '#5b2c8f';
      ctx.font = (cur ? '700 ' : '600 ') + '10px Poppins, sans-serif';
      ctx.textAlign = tx >= lcx ? 'left' : 'right';
      ctx.textBaseline = ty >= lcy ? 'top' : 'bottom';
      ctx.fillText('n=' + n, tx + (tx >= lcx ? 5 : -5), ty + (ty >= lcy ? 3 : -3));
    }
  }
  ctx.fillStyle = '#5b2c8f';
  ctx.beginPath(); ctx.arc(lcx, lcy, 3, 0, TWO_PI); ctx.fill();

  // ── right: head-to-tail sum ──
  const px0 = split + 36, pw = W - px0 - 20;
  const py0 = 46, ph = H - py0 - 22;
  ctx.fillStyle = '#5b2c8f';
  ctx.font = 'italic bold 12px "Times New Roman", Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('head-to-tail sum  Σ → X[k]', split + 14, 20);
  ctx.fillStyle = '#8a8a9a'; ctx.font = '11px Poppins, sans-serif';
  ctx.fillText('arrows placed end to end', split + 14, 36);

  let minRe = 0, maxRe = 0, minIm = 0, maxIm = 0;
  S.forEach(p => {
    minRe = Math.min(minRe, p.re); maxRe = Math.max(maxRe, p.re);
    minIm = Math.min(minIm, p.im); maxIm = Math.max(maxIm, p.im);
  });
  let spanRe = maxRe - minRe, spanIm = maxIm - minIm;
  if (Math.max(spanRe, spanIm) < 1e-9) { spanRe = 1; spanIm = 1; }
  spanRe = Math.max(spanRe, 1e-9); spanIm = Math.max(spanIm, 1e-9);
  const scl = 0.8 * Math.min(pw / spanRe, ph / spanIm);
  const midRe = (maxRe + minRe) / 2, midIm = (maxIm + minIm) / 2;
  const ox = px0 + pw / 2 - midRe * scl, oy = py0 + ph / 2 + midIm * scl;
  const tx = (re) => ox + re * scl, ty = (im) => oy - im * scl;

  ctx.strokeStyle = 'rgba(91,44,143,0.2)'; ctx.lineWidth = 1;
  ctx.strokeRect(px0 - 10, py0 - 6, pw + 20, ph + 12);
  ctx.strokeStyle = 'rgba(91,44,143,0.3)';
  ctx.beginPath();
  if (oy > py0 - 6 && oy < py0 + ph + 6) { ctx.moveTo(px0 - 10, oy); ctx.lineTo(px0 + pw + 10, oy); }
  if (ox > px0 - 10 && ox < px0 + pw + 10) { ctx.moveTo(ox, py0 - 6); ctx.lineTo(ox, py0 + ph + 6); }
  ctx.stroke();
  ctx.fillStyle = '#8a8a9a'; ctx.font = '10px Poppins, sans-serif';
  ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  ctx.fillText('Re', px0 + pw + 8, py0 + ph + 4 > oy ? Math.min(oy - 2, py0 + ph) : py0 + ph);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('Im', Math.min(ox + 4, px0 + pw - 10), py0 - 4);

  const st = Math.min(step, N);
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = '#d6cbe6'; ctx.lineWidth = 1.4;
  for (let m = st; m < N; m++) {
    ctx.beginPath(); ctx.moveTo(tx(S[m].re), ty(S[m].im)); ctx.lineTo(tx(S[m + 1].re), ty(S[m + 1].im)); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let m = 0; m < st; m++) {
    const cur = m === st - 1;
    drawArrow(ctx, tx(S[m].re), ty(S[m].im), tx(S[m + 1].re), ty(S[m + 1].im),
      cur ? '#f5821f' : '#5b2c8f', cur ? 3 : 2, 8);
  }
  for (let m = 0; m <= st; m++) {
    const last = m === st;
    ctx.fillStyle = last ? '#f5821f' : '#5b2c8f';
    ctx.beginPath(); ctx.arc(tx(S[m].re), ty(S[m].im), last ? 4.8 : 3, 0, TWO_PI); ctx.fill();
  }
  if (st > 0) {
    ctx.setLineDash([6, 4]);
    drawArrow(ctx, ox, oy, tx(S[st].re), ty(S[st].im), '#1e8e5a', 2, 9);
    ctx.setLineDash([]);
    const re = cl(S[st].re), im = cl(S[st].im);
    const label = (st === N ? 'X[' + k + '] = ' : 'sum so far = ') +
      fmt(re, 2) + (im < 0 ? ' − j' : ' + j') + fmt(Math.abs(im), 2);
    ctx.font = '700 11px Poppins, sans-serif';
    ctx.fillStyle = '#1e8e5a';
    const ex = tx(S[st].re), ey = ty(S[st].im);
    const wide = ctx.measureText(label).width;
    const rightSide = ex + 10 + wide < W - 6;
    ctx.textAlign = rightSide ? 'left' : 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, ex + (rightSide ? 10 : -10), Math.max(ey - 8, py0 + 8));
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

// Responsive, DPI-aware canvas that redraws through `draw(ctx, W, H)`
function useCanvasSize(fixedHeight) {
  const containerRef = useRef(null);
  const [size, setSize] = useState({ w: 640, h: fixedHeight || 340 });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        const h = Math.round(entry.contentRect.height);
        setSize(prev => ({
          w: w > 0 ? w : prev.w,
          h: fixedHeight ? fixedHeight : (h > 0 ? h : prev.h),
        }));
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

function StemPlot({ data, title, color, xLabel, yLabel, fixedRange, ticks, tiny, height = 240 }) {
  const canvasRef = useRef(null);
  const [containerRef, size] = useCanvasSize(height);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data.length) return;
    const ctx = setupCanvas(canvas, size.w, height);
    drawStem(ctx, { W: size.w, H: height, data, title, color, xLabel, yLabel, fixedRange, ticks, tiny });
  }, [data, title, color, xLabel, yLabel, fixedRange, ticks, tiny, size.w, height]);
  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <canvas ref={canvasRef}
        key={`${data.map(v => v.toFixed(4)).join(',')}|${size.w}|${title}`}
        style={{ display: 'block', width: '100%', borderRadius: '10px', border: '1px solid #e6dcef' }} />
    </div>
  );
}

// ── Winding visualizer with Play / Next / Prev ───────
function WindingViz({ x, k }) {
  const N = x.length;
  const xKey = x.join(',');
  const [step, setStep] = useState(N);
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef(null);
  const [containerRef, size] = useCanvasSize(360);

  useEffect(() => { setStep(N); setPlaying(false); }, [k, xKey, N]);

  useEffect(() => {
    if (!playing) return;
    if (step >= N) { setPlaying(false); return; }
    const id = setTimeout(() => setStep(s => s + 1), 700);
    return () => clearTimeout(id);
  }, [playing, step, N]);

  const st = Math.min(step, N);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, size.w, 360);
    drawWinding(ctx, { W: size.w, H: 360, x, k, step: st });
  }, [x, k, st, size.w]);

  const terms = dftTerms(x, k);
  let status;
  if (st === 0) {
    status = 'Press ▶ Play or Next to add the samples one by one.';
  } else {
    const t = terms[st - 1];
    let sr = 0, si = 0;
    for (let i = 0; i < st; i++) { sr += terms[i].re; si += terms[i].im; }
    status = `n = ${st - 1}: x[${st - 1}]·e^(−j${fmt(t.deg, 1)}°) = ${fmt(t.xn, 2)} × (${fmt(t.c, 3)} ${t.ns < 0 ? '−' : '+'} j${fmt(Math.abs(t.ns), 3)}) = ${fmt(t.re, 3)} ${t.im < 0 ? '−' : '+'} j${fmt(Math.abs(t.im), 3)}  →  sum so far = ${fmt(sr, 3)} ${si < 0 ? '−' : '+'} j${fmt(Math.abs(si), 3)}`;
  }

  return (
    <div>
      <div ref={containerRef} style={{ width: '100%' }}>
        <canvas ref={canvasRef} key={`${xKey}|${k}|${st}|${size.w}`}
          style={{ display: 'block', width: '100%', borderRadius: '10px', border: '1px solid #e6dcef' }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.7rem' }}>
        <button style={smallBtn(false)} onClick={() => { setPlaying(false); setStep(0); }}>⏮ Reset</button>
        <button style={smallBtn(false)} onClick={() => { setPlaying(false); setStep(s => Math.max(0, s - 1)); }}>◀ Prev</button>
        <button style={smallBtn(true)} onClick={() => {
          if (playing) { setPlaying(false); return; }
          if (st >= N) setStep(0);
          setPlaying(true);
        }}>{playing ? '⏸ Pause' : '▶ Play'}</button>
        <button style={smallBtn(false)} onClick={() => { setPlaying(false); setStep(s => Math.min(N, s + 1)); }}>Next ▶</button>
        <button style={smallBtn(false)} onClick={() => { setPlaying(false); setStep(N); }}>Show all</button>
        <span style={{ fontSize: '0.78rem', color: '#6b6b7d', marginLeft: '0.3rem' }}>
          terms added: <strong style={{ color: '#5b2c8f' }}>{st} / {N}</strong>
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

// ── Calculation table for one bin k ──────────────────
function CalculationTable({ x, k }) {
  const N = x.length;
  const terms = dftTerms(x, k);
  const sumRe = terms.reduce((a, t) => a + t.re, 0);
  const sumIm = terms.reduce((a, t) => a + t.im, 0);
  const th = { padding: '0.5rem 0.6rem', color: '#5b2c8f', fontWeight: 700, textAlign: 'center' };
  const td = { padding: '0.45rem 0.6rem', textAlign: 'center', fontFamily: "'Courier New', monospace" };
  return (
    <div className="dsp-card conv-steps-card">
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>
        🧮 Numerical Calculation — how X[{k}] is computed
      </h3>
      <p style={{ fontSize: '0.8rem', color: '#6b6b7d', marginBottom: '0.8rem' }}>
        X[{k}] = Σ x[n]·e^(−j2π·{k}·n/{N}). Each row is one term x[n]·(cos θ − j sin θ) with θ = 2π·{k}·n/{N}. Add the last two columns and you get X[{k}].
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
          <thead>
            <tr style={{ background: '#f3ecfa' }}>
              <th style={th}>n</th><th style={th}>x[n]</th><th style={th}>θ</th>
              <th style={th}>cos θ</th><th style={th}>−sin θ</th>
              <th style={th}>Re term</th><th style={th}>Im term</th>
            </tr>
          </thead>
          <tbody>
            {terms.map(t => (
              <tr key={t.n} style={{ borderTop: '1px solid #e6dcef' }}>
                <td style={{ ...td, fontWeight: 700, color: '#1e1033' }}>{t.n}</td>
                <td style={td}>{fmt(t.xn, 2)}</td>
                <td style={td}>{fmt(t.deg, 1)}°</td>
                <td style={td}>{fmt(t.c, 3)}</td>
                <td style={td}>{fmt(t.ns, 3)}</td>
                <td style={{ ...td, color: '#5b2c8f', fontWeight: 600 }}>{fmt(t.re, 3)}</td>
                <td style={{ ...td, color: '#c9640f', fontWeight: 600 }}>{fmt(t.im, 3)}</td>
              </tr>
            ))}
            <tr style={{ borderTop: '2px solid #5b2c8f', background: '#faf8fc' }}>
              <td style={{ ...td, fontWeight: 700 }} colSpan={5}>Σ  →  X[{k}]</td>
              <td style={{ ...td, color: '#5b2c8f', fontWeight: 700 }}>{fmt(sumRe, 3)}</td>
              <td style={{ ...td, color: '#c9640f', fontWeight: 700 }}>{fmt(sumIm, 3)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: '0.82rem', color: '#1e1033', margin: '0.8rem 0 0', fontWeight: 600 }}>
        X[{k}] = {fmt(sumRe, 3)} {sumIm < 0 ? '−' : '+'} j{fmt(Math.abs(sumIm), 3)}
        &nbsp;→&nbsp; |X[{k}]| = {fmt(Math.hypot(sumRe, sumIm), 3)}
      </p>
    </div>
  );
}

function VerifyCard({ v }) {
  const all = v.parsevalOK && v.idftOK && v.symOK;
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
        {row(v.parsevalOK, `Parseval's theorem: Σ|x[n]|² = ${fmt(v.eTime, 4)} and (1/N)·Σ|X[k]|² = ${fmt(v.eFreq, 4)} — energy is the same in both domains.`)}
        {row(v.idftOK, `Inverse DFT round-trip: rebuilding x[n] from X[k] gives a maximum error of ${v.idftErr.toExponential(1)}.`)}
        {row(v.symOK, 'Conjugate symmetry: for a real signal |X[k]| = |X[N−k]| for every k.')}
      </div>
    </div>
  );
}

// ── Math Simulation ──────────────────────────────────
const MAX_N = 64;
function MathSimulation() {
  const [inputType, setInputType] = useState('custom');
  const [inputStr, setInputStr] = useState('1 2 3 4 3 2 1 0');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [selK, setSelK] = useState(1);

  const presets = {
    impulse: Array.from({ length: 8 }, (_, i) => (i === 0 ? 1 : 0)).join(' '),
    step: Array.from({ length: 8 }, () => 1).join(' '),
    sine: Array.from({ length: 8 }, (_, i) => Math.sin((TWO_PI * i) / 8).toFixed(3)).join(' '),
    ramp: Array.from({ length: 8 }, (_, i) => i).join(' '),
    'two-tone': Array.from({ length: 8 }, (_, i) =>
      (Math.sin((TWO_PI * i) / 8) + 0.5 * Math.sin((TWO_PI * 3 * i) / 8)).toFixed(3)).join(' '),
  };

  const run = useCallback((str) => {
    const x = str.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (x.length < 2 || x.some(isNaN)) {
      setError('Please enter at least 2 valid numbers separated by spaces.');
      setResult(null);
      return;
    }
    if (x.length > MAX_N) {
      setError(`Please use at most ${MAX_N} samples (you entered ${x.length}).`);
      setResult(null);
      return;
    }
    setError('');
    const dft = computeDFT(x);
    setResult({ x, ...dft, verify: verifyDFT(x, dft) });
    setSelK(k => (k < x.length ? k : 0));
  }, []);

  useEffect(() => { run(inputStr); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePreset = (type) => {
    setInputType(type);
    if (type !== 'custom') { setInputStr(presets[type]); run(presets[type]); }
  };

  const N = result ? result.x.length : 0;
  const th = { padding: '0.5rem', textAlign: 'center', color: '#5b2c8f', fontWeight: 700 };
  const td = { padding: '0.4rem', textAlign: 'center', fontFamily: "'Courier New', monospace" };

  return (
    <div>
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>Input Sequence x[n]</h3>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {['custom', 'impulse', 'step', 'sine', 'ramp', 'two-tone'].map(type => (
            <button key={type} onClick={() => handlePreset(type)}
              style={{ ...chipStyle(inputType === type), textTransform: 'capitalize' }}>{type}</button>
          ))}
        </div>
        <label className="conv-input-label">x[n] — values separated by spaces</label>
        <input className="conv-input-field" value={inputStr}
          onChange={e => { setInputType('custom'); setInputStr(e.target.value); }}
          placeholder="e.g. 1 2 3 4 3 2 1 0" />
        <button className="conv-simulate-btn" onClick={() => run(inputStr)}>▶ Simulate</button>
        {error && <div className="conv-error-msg">⚠️ {error}</div>}
        <p style={{ fontSize: '0.78rem', color: '#8a8a9a', marginTop: '0.6rem', marginBottom: 0 }}>
          Pick a preset, or type your own values and click <strong>Simulate</strong>. Up to {MAX_N} samples.
        </p>
      </div>

      {result && (
        <>
          <div className="dsp-card conv-steps-card">
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>📋 Overview</h3>
            <div className="conv-step-row">
              <span className="conv-step-num">1</span>
              <span>Input length <strong>N</strong> = {N} samples → an <strong>{N}-point DFT</strong> gives <strong>{N}</strong> output values X[0] … X[{N - 1}].</span>
            </div>
            <div className="conv-step-row">
              <span className="conv-step-num">2</span>
              <span>Bin k sits at frequency ω<sub>k</sub> = 2πk/N — bins are spaced <strong>2π/{N} = {fmt(TWO_PI / N, 4)} rad</strong> apart.</span>
            </div>
            <div className="conv-step-row">
              <span className="conv-step-num">3</span>
              <span>Formula applied: X[k] = Σₙ x[n]·e^(−j2πkn/N) for every k = 0 … {N - 1}.</span>
            </div>
          </div>

          <div className="dsp-card">
            <StemPlot data={result.x} color="#5b2c8f" title="x[n] — Input Signal"
              xLabel="n (sample index)" yLabel="x[n]" />
          </div>
          <div className="dsp-card">
            <StemPlot data={result.mag} color="#f5821f" title="|X[k]| — Magnitude Spectrum"
              xLabel="k (frequency bin)" yLabel="|X[k]|" />
          </div>
          <div className="dsp-card">
            <StemPlot data={result.phase} color="#8b5cf6" title="∠X[k] — Phase Spectrum (radians)"
              xLabel="k (frequency bin)" yLabel="phase (rad)" tiny={result.tiny}
              fixedRange={[-Math.PI * 1.1, Math.PI * 1.1]}
              ticks={[
                { v: Math.PI, label: '+π' }, { v: Math.PI / 2, label: '+π/2' }, { v: 0, label: '0' },
                { v: -Math.PI / 2, label: '−π/2' }, { v: -Math.PI, label: '−π' },
              ]} />
            <p style={{ fontSize: '0.75rem', color: '#8a8a9a', margin: '0.6rem 0 0' }}>
              Hollow grey dots mark bins where |X[k]| ≈ 0 — the phase of a zero is undefined, so it is shown as 0.
            </p>
          </div>

          <div className="dsp-card" style={{ background: '#faf8fc' }}>
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>🌀 See how one bin X[k] is built</h3>
            <p style={{ fontSize: '0.82rem', color: '#444', marginBottom: '0.8rem' }}>
              The DFT multiplies every sample by a rotating arrow e^(−j2πkn/N) and adds them all up. Pick a bin <strong>k</strong>,
              then press <strong>▶ Play</strong> and watch the arrows get placed head-to-tail — the final green arrow <em>is</em> X[k].
            </p>
            <div style={{ marginBottom: '0.9rem' }}>
              <div className="conv-input-label" style={{ marginBottom: '0.4rem' }}>Choose bin k</div>
              {N <= 16 ? (
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {Array.from({ length: N }, (_, k) => (
                    <button key={k} onClick={() => setSelK(k)}
                      style={{ ...chipStyle(selK === k), padding: '0.3rem 0.8rem' }}>k = {k}</button>
                  ))}
                </div>
              ) : (
                <select className="vscope-preset-select" value={selK} onChange={e => setSelK(Number(e.target.value))}>
                  {Array.from({ length: N }, (_, k) => <option key={k} value={k}>k = {k}</option>)}
                </select>
              )}
            </div>
            <WindingViz x={result.x} k={selK} />
          </div>

          <CalculationTable x={result.x} k={selK} />

          <div className="dsp-card" style={{ background: '#faf8fc' }}>
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>📊 DFT Values Table (all bins)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead>
                  <tr style={{ background: '#f3ecfa' }}>
                    {['k', 'ωₖ = 2πk/N (rad)', 'Re X[k]', 'Im X[k]', '|X[k]|', '∠X[k] (rad)'].map(h => (
                      <th key={h} style={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.mag.map((_, k) => (
                    <tr key={k} onClick={() => setSelK(k)}
                      style={{ borderTop: '1px solid #e6dcef', cursor: 'pointer',
                        background: k === selK ? '#f3ecfa' : (k % 2 === 0 ? 'white' : '#faf8fc') }}>
                      <td style={{ ...td, fontWeight: 700, color: '#5b2c8f' }}>{k}</td>
                      <td style={td}>{fmt((TWO_PI * k) / N, 3)}</td>
                      <td style={td}>{fmt(result.real[k], 3)}</td>
                      <td style={td}>{fmt(result.imag[k], 3)}</td>
                      <td style={{ ...td, color: '#c9640f', fontWeight: 600 }}>{fmt(result.mag[k], 3)}</td>
                      <td style={{ ...td, color: result.tiny[k] ? '#b9a6d1' : '#7c3aed', fontWeight: 600 }}>
                        {result.tiny[k] ? '—' : fmt(result.phase[k], 3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#8a8a9a', margin: '0.6rem 0 0' }}>
              Click any row to jump the visualizer and calculation table to that bin.
            </p>
          </div>

          <VerifyCard v={result.verify} />
        </>
      )}
    </div>
  );
}

// ── Spectrum analyzer screen ─────────────────────────
function SpectrumScope({ amps, fs, N, powerOn, peaks, showPeakLabels }) {
  const canvasRef = useRef(null);
  const [containerRef, size] = useCanvasSize(0);
  const [hoverK, setHoverK] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, size.w, size.h);
    drawSpectrum(ctx, { W: size.w, H: size.h, amps, fs, N, powerOn, peaks, showPeakLabels, hoverK });
  }, [amps, fs, N, powerOn, peaks, showPeakLabels, size.w, size.h, hoverK]);

  const onMove = (e) => {
    if (!powerOn) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const plotW = size.w - SPEC_PAD.l - SPEC_PAD.r;
    if (px < SPEC_PAD.l - 6 || px > SPEC_PAD.l + plotW + 6) { setHoverK(null); return; }
    const half = Math.floor(N / 2);
    const k = Math.round(((px - SPEC_PAD.l) / plotW) * half);
    setHoverK(Math.max(0, Math.min(half, k)));
  };

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas ref={canvasRef}
        key={`${powerOn}|${fs}|${N}|${amps.map(a => a.toFixed(3)).join(',')}|${size.w}|${size.h}`}
        onMouseMove={onMove} onMouseLeave={() => setHoverK(null)}
        style={{ display: 'block', width: '100%', height: '100%', borderRadius: '10px',
          cursor: powerOn ? 'crosshair' : 'default' }} />
    </div>
  );
}

// ── Hardware Simulation ──────────────────────────────
function HardwareSimulation() {
  const [mode, setMode] = useState('free');       // 'free' | 'challenge'
  const [powerOn, setPowerOn] = useState(false);
  const [numTones, setNumTones] = useState(2);
  const [tones, setTones] = useState([{ A: 5, f: 1 }, { A: 3, f: 2 }, { A: 2, f: 3 }]);
  const [fs, setFs] = useState(8);
  const [N, setN] = useState(64);

  const [vDiv, setVDiv] = useState(3);
  const [timeDiv, setTimeDiv] = useState(0.5);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);

  const [difficulty, setDifficulty] = useState(2);
  const [mystery, setMystery] = useState(() => newMystery(2));
  const [guess, setGuess] = useState('');
  const [feedback, setFeedback] = useState(null);   // { ok, text }
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ solved: 0, attempts: 0 });

  const setTone = (i, key, v) =>
    setTones(prev => prev.map((t, j) => (j === i ? { ...t, [key]: v } : t)));

  const isChallenge = mode === 'challenge';
  const activeFs = isChallenge ? CH_FS : fs;
  const activeN = isChallenge ? CH_N : N;
  const activeTones = isChallenge ? mystery : tones.slice(0, numTones);

  // DFT of the first N samples → spectrum
  const xN = genToneSamples(activeTones, activeFs, activeN);
  const dft = computeDFT(xN);
  const amps = singleSided(dft.mag, activeN);
  const peaks = findPeaks(amps, activeFs, activeN);
  const half = Math.floor(activeN / 2);

  // Time-domain scope data
  const DENSE_POINTS = 1000;
  const maxTime = timeDiv * 10;
  const numSamples = Math.max(20, Math.min(2000, Math.round(maxTime * activeFs)));
  const span = (numSamples - 1) / activeFs;
  const xSamples = Array.from({ length: numSamples }, (_, i) => sumTones(activeTones, i / activeFs));
  const xDense = Array.from({ length: DENSE_POINTS }, (_, i) =>
    sumTones(activeTones, (i / (DENSE_POINTS - 1)) * span));
  const channels = [
    { key: 'ch1', dual: true, label: 'x(n) — sampled mix', color: '#00e5ff', samples: xSamples, dense: xDense },
  ];

  // Set-vs-measured rows (free mode)
  const toneRows = activeTones.map(t => {
    const fa = aliasFreq(t.f, activeFs);
    const atNyq = Math.abs(t.f - activeFs / 2) < 1e-9;
    const aliased = t.f > activeFs / 2 + 1e-9;
    const binPos = (fa * activeN) / activeFs;
    const aligned = Math.abs(binPos - Math.round(binPos)) < 1e-6;
    const kc = Math.round(binPos);
    let kBest = Math.min(kc, half), best = -1;
    for (let k = Math.max(0, kc - 1); k <= Math.min(half, kc + 1); k++) {
      if (amps[k] > best) { best = amps[k]; kBest = k; }
    }
    return { ...t, fa, atNyq, aliased, binPos, aligned, kBest, fMeas: (kBest * activeFs) / activeN, aMeas: best };
  });
  const anyAlias = !isChallenge && toneRows.some(r => r.aliased);

  const startChallenge = (count) => {
    setDifficulty(count);
    setMystery(newMystery(count));
    setGuess(''); setFeedback(null); setRevealed(false);
  };
  const doCheck = () => {
    const r = checkGuess(guess, mystery);
    if (r.status === 'invalid') {
      setFeedback({ ok: false, text: 'Enter the frequencies in kHz separated by spaces, e.g.  2 5.5' });
    } else if (r.status === 'count') {
      setScore(s => ({ ...s, attempts: s.attempts + 1 }));
      setFeedback({ ok: false, text: `You entered ${r.guessed} frequencies but the signal has ${mystery.length} tones. Count the peaks again.` });
    } else if (r.status === 'ok') {
      setScore(s => ({ solved: s.solved + 1, attempts: s.attempts + 1 }));
      setFeedback({ ok: true, text: '🎉 Correct! You read every tone straight off the spectrum — that is exactly what the DFT is for.' });
      setRevealed(true);
    } else {
      setScore(s => ({ ...s, attempts: s.attempts + 1 }));
      setFeedback({ ok: false, text: `${r.correct} of ${mystery.length} frequencies are right. Hover over the peaks to read their exact frequency.` });
    }
  };

  return (
    <div className="vscope-wrap">
      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to get the result</div>
        <ol>
          <li>Turn the <strong>Power</strong> switch ON. The Function Generator adds up to 3 sine tones and the signal is sampled at <strong>fₛ</strong>.</li>
          <li>The <strong>time-domain scope</strong> (top) shows the messy mixed waveform x(n) — you cannot tell its frequencies by eye.</li>
          <li>The <strong>Spectrum Analyzer</strong> (bottom) runs an N-point DFT: each tone appears as one clean peak. Hover to read a peak's exact frequency and amplitude.</li>
          <li>Try breaking it: choose a frequency that is <em>not</em> a multiple of fₛ/N (leakage), or push a tone above fₛ/2 (aliasing). Then try the <strong>🎯 Mystery Signal</strong> challenge!</li>
        </ol>
      </div>

      <div className="vscope-block-diagram">
        <div className="vscope-block"><div>Function</div><div>Generator Σ</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">x(t)</span></div>
        <div className="vscope-block"><div>Sampler</div><div>fₛ</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">x(n)</span></div>
        <div className="vscope-block"><div>N-point</div><div>DFT</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">|X[k]|</span></div>
        <div className="vscope-block"><div>Spectrum</div><div>Analyzer</div></div>
      </div>

      <div className="vscope-power-row">
        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#3a3550' }}>Power</span>
        <button className={`vscope-power-toggle ${powerOn ? 'on' : ''}`} onClick={() => setPowerOn(!powerOn)}>
          <span className="vscope-power-knob" />
        </button>
        <span className={`vscope-power-label ${powerOn ? 'on' : 'off'}`}>{powerOn ? 'Circuit ON' : 'Circuit OFF'}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
          <button style={chipStyle(!isChallenge)} onClick={() => setMode('free')}>🎛 Free Generator</button>
          <button style={chipStyle(isChallenge)} onClick={() => setMode('challenge')}>🎯 Mystery Signal</button>
        </span>
      </div>

      <div className="rosc-main-panel">
        <div className="rosc-scope-col">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5b2c8f', margin: '0 0 0.4rem' }}>
            ⏱ Time-domain scope — x(n)
          </div>
          <div className="vscope-screen-wrap" style={{ height: 330, marginBottom: '1rem' }}>
            <RealisticScope channels={channels} fs={activeFs}
              vDiv={vDiv} timeDiv={timeDiv} posX={posX} posY={posY}
              channelMode="dual" powerOn={powerOn} />
          </div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#c9640f', margin: '0 0 0.4rem' }}>
            📊 Spectrum Analyzer — |X[k]| ({activeN}-point DFT, Δf = {fmtShort(activeFs / activeN, 4)} kHz)
          </div>
          <div className="vscope-screen-wrap" style={{ height: 330 }}>
            <SpectrumScope amps={amps} fs={activeFs} N={activeN} powerOn={powerOn}
              peaks={peaks} showPeakLabels={!isChallenge} />
          </div>
        </div>

        <div className="rosc-controls-col">
          <div className="vscope-control-group">
            <div className="vscope-group-title">Oscilloscope Controls</div>
            <div className="rknob-grid-2col">
              <ScrollKnob label="V/div" value={vDiv} min={0.5} max={8} step={0.5} unit="V" decimals={1} onChange={setVDiv} />
              <ScrollKnob label="Time/div" value={timeDiv} min={0.2} max={2} step={0.1} unit="ms" decimals={1} onChange={setTimeDiv} />
              <ScrollKnob label="Position X" value={posX} min={-2} max={2} step={0.2} unit="ms" decimals={1} onChange={setPosX} />
              <ScrollKnob label="Position Y" value={posY} min={-4} max={4} step={0.5} unit="V" decimals={1} onChange={setPosY} />
            </div>
          </div>

          {!isChallenge ? (
            <div className="vscope-control-group">
              <div className="vscope-group-title">Function Generator</div>
              <div className="conv-input-label" style={{ marginBottom: '0.5rem' }}>Number of tones</div>
              <div className="vscope-channel-btns" style={{ marginBottom: '0.9rem' }}>
                {[1, 2, 3].map(n => (
                  <button key={n} className={`vscope-channel-btn ${numTones === n ? 'active' : ''}`}
                    onClick={() => setNumTones(n)}>{n} tone{n > 1 ? 's' : ''}</button>
                ))}
              </div>
              {tones.slice(0, numTones).map((t, i) => (
                <div key={i} className="rknob-grid-2col" style={{ marginBottom: '0.6rem' }}>
                  <ScrollKnob label={`Amp A${'₁₂₃'[i]}`} value={t.A} min={0.5} max={10} step={0.5} unit="V" decimals={1}
                    onChange={v => setTone(i, 'A', v)} />
                  <ScrollKnob label={`Freq f${'₁₂₃'[i]}`} value={t.f} min={0.5} max={12} step={0.5} unit="kHz" decimals={1}
                    onChange={v => setTone(i, 'f', v)} />
                </div>
              ))}
              <div className="rknob-grid-2col" style={{ justifyContent: 'center', margin: '0.4rem 0 0.9rem' }}>
                <ScrollKnob label="Sampling (fₛ)" value={fs} min={4} max={32} step={2} unit="kHz" onChange={setFs} />
              </div>
              <div className="conv-input-label" style={{ marginBottom: '0.5rem' }}>DFT size N (samples)</div>
              <div className="vscope-channel-btns">
                {[16, 32, 64, 128].map(n => (
                  <button key={n} className={`vscope-channel-btn ${N === n ? 'active' : ''}`}
                    onClick={() => setN(n)}>{n}</button>
                ))}
              </div>
            </div>
          ) : (
            <div className="vscope-control-group">
              <div className="vscope-group-title">🎯 Mystery Signal Challenge</div>
              <p style={{ fontSize: '0.8rem', color: '#444', lineHeight: 1.6, marginTop: 0 }}>
                A hidden signal made of <strong>{mystery.length} sine tones</strong> is playing (fₛ = 16 kHz, N = 64).
                Turn the power ON, <strong>hover over the peaks</strong> on the Spectrum Analyzer to read their
                frequencies, then type them below.
              </p>
              <div className="vscope-channel-btns" style={{ marginBottom: '0.8rem' }}>
                <button className={`vscope-channel-btn ${difficulty === 2 ? 'active' : ''}`} onClick={() => startChallenge(2)}>Easy · 2 tones</button>
                <button className={`vscope-channel-btn ${difficulty === 3 ? 'active' : ''}`} onClick={() => startChallenge(3)}>Hard · 3 tones</button>
              </div>
              <label className="conv-input-label">Your answer — frequencies in kHz</label>
              <input className="conv-input-field" value={guess} placeholder="e.g. 2 5.5"
                onChange={e => setGuess(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') doCheck(); }} />
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.7rem' }}>
                <button style={smallBtn(true)} onClick={doCheck}>✓ Check answer</button>
                <button style={smallBtn(false)} onClick={() => setRevealed(true)}>👁 Reveal</button>
                <button style={smallBtn(false)} onClick={() => startChallenge(difficulty)}>🔄 New signal</button>
              </div>
              {feedback && (
                <div style={{
                  marginTop: '0.7rem', padding: '0.6rem 0.8rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600,
                  background: feedback.ok ? '#f0fdf4' : '#fff7ed',
                  color: feedback.ok ? '#166534' : '#9a3412',
                  border: `1px solid ${feedback.ok ? '#bbf7d0' : '#fed7aa'}`,
                }}>{feedback.text}</div>
              )}
              {revealed && (
                <div style={{ marginTop: '0.7rem', fontSize: '0.8rem', color: '#3a3550', lineHeight: 1.7 }}>
                  <strong>Answer:</strong>{' '}
                  {mystery.map(t => `${fmtShort(t.f, 1)} kHz (${t.A} V)`).join('  ·  ')}
                </div>
              )}
              <div style={{ marginTop: '0.8rem', fontSize: '0.78rem', color: '#6b6b7d' }}>
                Solved <strong style={{ color: '#5b2c8f' }}>{score.solved}</strong> · Attempts <strong>{score.attempts}</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {anyAlias && powerOn && (
        <div className="vscope-aliasing-warning">
          ⚠️ Aliasing: a tone is above fₛ/2 = {fmtShort(activeFs / 2, 2)} kHz, so it is folded back to a lower frequency on the spectrum.
          Raise fₛ or lower that tone's frequency.
        </div>
      )}

      {powerOn && !isChallenge && (
        <div className="quant-analysis">
          <div className="vscope-group-title" style={{ color: '#5b2c8f' }}>
            🎯 Set tones vs what the DFT measured
          </div>
          <p style={{ fontSize: '0.78rem', color: '#6b6b7d', margin: '0 0 0.6rem' }}>
            Frequency resolution Δf = fₛ/N = {fmtShort(activeFs / activeN, 4)} kHz · observation window N/fₛ = {fmtShort(activeN / activeFs, 3)} ms ·
            Nyquist limit fₛ/2 = {fmtShort(activeFs / 2, 2)} kHz
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ background: '#f3ecfa' }}>
                  {['Tone', 'Set (f, A)', 'Peak found (f, A)', 'Status'].map(h => (
                    <th key={h} style={{ padding: '0.5rem 0.6rem', textAlign: 'left', color: '#5b2c8f', fontWeight: 700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {toneRows.map((r, i) => {
                  let status, color = '#166534';
                  if (r.atNyq) {
                    status = `At exactly fₛ/2 the samples of a sine are all zero — the tone vanishes. Keep fₛ above 2f.`; color = '#9a3412';
                  } else if (r.aliased) {
                    status = `Aliased: ${fmtShort(r.f, 2)} kHz > fₛ/2, it shows up at ${fmtShort(r.fa, 2)} kHz instead.`; color = '#9a3412';
                  } else if (!r.aligned) {
                    status = `Leakage: f·N/fₛ = ${fmtShort(r.binPos, 3)} is not a whole number, so the energy smears across neighbouring bins and the peak reads ${fmtShort(r.aMeas, 2)} V instead of ${fmtShort(r.A, 2)} V.`; color = '#9a3412';
                  } else {
                    status = `✓ Lands exactly on bin k = ${r.kBest} (f·N/fₛ = ${fmtShort(r.binPos, 0)}) — clean peak.`;
                  }
                  return (
                    <tr key={i} style={{ borderTop: '1px solid #e6dcef' }}>
                      <td style={{ padding: '0.5rem 0.6rem', fontWeight: 700, color: '#1e1033' }}>Tone {i + 1}</td>
                      <td style={{ padding: '0.5rem 0.6rem', fontFamily: "'Courier New', monospace" }}>{fmtShort(r.f, 2)} kHz, {fmtShort(r.A, 2)} V</td>
                      <td style={{ padding: '0.5rem 0.6rem', fontFamily: "'Courier New', monospace", color: '#c9640f', fontWeight: 600 }}>
                        {fmtShort(r.fMeas, 3)} kHz, {fmtShort(r.aMeas, 3)} V
                      </td>
                      <td style={{ padding: '0.5rem 0.6rem', color, fontWeight: 600 }}>{status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Top-level Simulation wrapper — tab switch between Math & Hardware ──
function DFTSimulation() {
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
export default function DFT() {
  return (
    <ExperimentLayout
      expNumber={4}
      expTitle="DFT — Magnitude and Phase Spectrum"
      badge="DSP — Exp 4"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 4"

      aim="To compute the Discrete Fourier Transform (DFT) of a given sequence, plot its magnitude and phase spectra, and observe the spectrum of a sampled multi-tone signal on a virtual spectrum analyzer."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Engine',
      ]}

      procedure={[
        'Select a preset signal (impulse, step, sine, ramp, two-tone) or type your own x[n] values',
        'Click the Simulate button to compute the DFT',
        'Observe the input stem plot x[n], the Magnitude Spectrum |X[k]| and the Phase Spectrum ∠X[k]',
        'Pick a bin k and press Play in the winding visualizer — watch the rotated sample arrows add head-to-tail into X[k]',
        'Study the Numerical Calculation table to see every term x[n]·e^(−j2πkn/N) that makes up X[k]',
        'Check the Verify Result badge: Parseval\'s theorem, inverse-DFT round trip and conjugate symmetry',
        'Verify: the DFT of an impulse is flat, and the DFT of a constant (step) is a single spike at k = 0',
        'Switch to Hardware Simulation, turn the power ON and add 1 to 3 sine tones with the Function Generator',
        'Read each tone\'s frequency and amplitude off the Spectrum Analyzer (hover over a peak) and compare with the "Set vs measured" table',
        'Pick a frequency that is not a multiple of fₛ/N and observe spectral leakage; push a tone above fₛ/2 and observe aliasing',
        'Try the Mystery Signal challenge: find the hidden tone frequencies using only the spectrum',
      ]}

      theory={`The **Discrete Fourier Transform (DFT)** converts a finite-length discrete-time signal from the time domain to the frequency domain.

**DFT Formula:**
X[k] = Σ(n=0 to N-1) x[n] · e^(-j2πkn/N)

Where:
- x[n] = input sequence of length N
- X[k] = DFT coefficient at frequency index k
- k = 0, 1, 2, ..., N-1

**What the formula really does:** every sample x[n] is multiplied by a rotating unit arrow e^(-j2πkn/N) and all the arrows are added. If the signal contains a component that rotates at the same rate as bin k, the arrows line up and X[k] becomes large; otherwise they cancel. The winding visualizer in the Math Simulation shows exactly this.

**Magnitude Spectrum:** |X[k]| = √(Re²{X[k]} + Im²{X[k]})

**Phase Spectrum:** ∠X[k] = arctan(Im{X[k]} / Re{X[k]}). The phase of a bin whose magnitude is zero is undefined.

**Key Properties of DFT:**
- Linearity: DFT{ax[n] + by[n]} = aX[k] + bY[k]
- Periodicity: X[k] = X[k+N]
- Symmetry: For real x[n], |X[k]| = |X[N-k]|
- Parseval's theorem: Σ|x[n]|² = (1/N) Σ|X[k]|² (energy is the same in both domains)
- DFT of unit impulse δ[n] → flat magnitude spectrum (all 1s)
- DFT of constant sequence → single spike at k=0

**Reading a spectrum analyzer:**
- Bin k corresponds to the frequency f = k·fs/N, so the **frequency resolution** is Δf = fs/N.
- A sine of amplitude A on an exact bin gives a peak of height A when plotted as 2|X[k]|/N (single-sided spectrum).
- **Spectral leakage:** if f is not a whole multiple of fs/N, the signal does not fit a whole number of cycles in the window and its energy smears across neighbouring bins.
- **Aliasing:** a tone above fs/2 cannot be represented and appears folded at the lower frequency |f − fs|. This is why fs must be more than twice the highest frequency.

**Applications:** Spectral analysis, frequency identification, filter design, audio processing.`}

      pretest={[
        { q:'DFT converts signal from?', opts:['Frequency to time','Time to frequency','Spatial to frequency','None'], ans:1 },
        { q:'DFT formula uses which basis functions?', opts:['Sine only','Cosine only','Complex exponentials','Real exponentials'], ans:2 },
        { q:'For N-point DFT, number of output samples is?', opts:['N/2','N-1','N','2N'], ans:2 },
        { q:'DFT of unit impulse δ[n] gives?', opts:['Zero everywhere','One everywhere (flat)','Ramp','Sine wave'], ans:1 },
        { q:'FFT is faster version of DFT with complexity?', opts:['O(N²)','O(N log N)','O(N)','O(log N)'], ans:1 },
      ]}

      simulation={<DFTSimulation />}

      posttest={[
        { q:'Magnitude spectrum of real signal is?', opts:['Asymmetric','Symmetric about N/2','Random','Zero'], ans:1 },
        { q:'DFT of a constant sequence has energy at?', opts:['All frequencies','Only k=0','Only k=N/2','No frequency'], ans:1 },
        { q:'With fs = 16 kHz and an N = 64 point DFT, the frequency resolution is?', opts:['0.25 kHz','0.5 kHz','1 kHz','4 kHz'], ans:0 },
        { q:'IDFT recovers original signal from?', opts:['Magnitude only','Phase only','Both magnitude and phase','Neither'], ans:2 },
        { q:'DFT is periodic with period?', opts:['N/2','N','2N','N²'], ans:1 },
      ]}

      references={[
        'Proakis & Manolakis — Digital Signal Processing',
        'Oppenheim & Schafer — Discrete-Time Signal Processing',
        'S.K. Mitra — Digital Signal Processing: A Computer-Based Approach',
        'GHRCE DSP Lab Manual — Electronics Department',
      ]}

      contributors={[
        'Prof. B. Patil — GHRCE Electronics Department',
        'Virtual Lab Team — GHRCE Nagpur',
      ]}
    />
  );
}