import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';
import { ScrollKnob, RealisticScope } from '../../../../components/RealOscilloscope';

// ── Core frequency-response math: H(z) = 1 / (1 - a z^-1) ──────────
// Evaluated on the unit circle, z = e^jω → H(e^jω) = 1 / (1 - a e^-jω)
function evalH(omega, a) {
  const reD = 1 - a * Math.cos(omega);   // Re{1 - a e^-jω}
  const imD = a * Math.sin(omega);        // Im{1 - a e^-jω}
  const denom2 = reD * reD + imD * imD;
  const mag = 1 / Math.sqrt(denom2);
  const phase = Math.atan2(-imD, reD);
  return { reD, imD, mag, phase };
}

function computeFreqResponse(a, N = 400) {
  const omegas = [], mag = [], phase = [];
  for (let k = 0; k < N; k++) {
    const omega = (k / (N - 1)) * Math.PI;
    const h = evalH(omega, a);
    omegas.push(omega); mag.push(h.mag); phase.push(h.phase);
  }
  return { omegas, mag, phase };
}

// Single-frequency DFT (Goertzel-style) — measures the amplitude and
// phase of one specific frequency component in a sampled signal. Used
// in the Hardware tab to INDEPENDENTLY measure gain/phase from the
// simulated scope trace, rather than just reading the formula.
function singleFreqDFT(signal, cyclesPerSample) {
  let re = 0, im = 0;
  const Nn = signal.length;
  for (let n = 0; n < Nn; n++) {
    const angle = 2 * Math.PI * cyclesPerSample * n;
    re += signal[n] * Math.cos(angle);
    im -= signal[n] * Math.sin(angle);
  }
  const amp = (2 / Nn) * Math.sqrt(re * re + im * im);
  const phase = Math.atan2(im, re);
  return { amp, phase };
}

function wrapPhase(p) {
  let w = p;
  while (w > Math.PI) w -= 2 * Math.PI;
  while (w < -Math.PI) w += 2 * Math.PI;
  return w;
}

// ── Magnitude + Phase response chart (DPI-aware, responsive) ───────
function drawMagnitudePanel(ctx, data, omegas, x0, y0, w, h, color) {
  const maxVal = Math.max(...data, 0.1) * 1.08;
  ctx.strokeStyle = 'rgba(91,44,143,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = y0 + (h / 4) * i;
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke();
    const val = maxVal * (1 - i / 4);
    ctx.fillStyle = '#8a8a9a';
    ctx.font = '9px Poppins, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(val.toFixed(2), x0 - 6, gy);
  }
  ctx.strokeStyle = 'rgba(91,44,143,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x0, y0 + h); ctx.lineTo(x0 + w, y0 + h); ctx.stroke();

  ctx.strokeStyle = color; ctx.lineWidth = 2.2;
  ctx.beginPath();
  data.forEach((v, i) => {
    const px = x0 + (omegas[i] / Math.PI) * w;
    const py = y0 + h - (v / maxVal) * h;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = 'italic bold 12px "Times New Roman", Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('|H(e^jω)| — Magnitude Response', x0 + 2, y0 - 8);
}

function drawPhasePanel(ctx, data, omegas, x0, y0, w, h, color) {
  ctx.strokeStyle = 'rgba(245,130,31,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = y0 + (h / 4) * i;
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke();
  }
  ctx.fillStyle = '#8a8a9a'; ctx.font = '9px Poppins, sans-serif';
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText('+π', x0 - 6, y0 + 2);
  ctx.fillText('0', x0 - 6, y0 + h / 2);
  ctx.fillText('-π', x0 - 6, y0 + h - 2);

  ctx.strokeStyle = 'rgba(245,130,31,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x0, y0 + h / 2); ctx.lineTo(x0 + w, y0 + h / 2); ctx.stroke();

  ctx.strokeStyle = color; ctx.lineWidth = 2.2;
  ctx.beginPath();
  data.forEach((v, i) => {
    const px = x0 + (omegas[i] / Math.PI) * w;
    const py = y0 + h / 2 - (v / Math.PI) * (h / 2);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = 'italic bold 12px "Times New Roman", Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('∠H(e^jω) — Phase Response (rad)', x0 + 2, y0 - 8);
}

function FreqResponseChart({ mag, phase, omegas }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [cw, setCw] = useState(600);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) setCw(Math.round(w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !mag.length) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = cw, cssH = 340;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#faf8fc';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { l: 56, r: 20, t: 30, b: 42 };
    const plotW = cssW - pad.l - pad.r;
    const gap = 20;
    const halfH = (cssH - pad.t - pad.b - gap) / 2;

    drawMagnitudePanel(ctx, mag, omegas, pad.l, pad.t, plotW, halfH, '#5b2c8f');
    drawPhasePanel(ctx, phase, omegas, pad.l, pad.t + halfH + gap, plotW, halfH, '#f5821f');

    ctx.fillStyle = '#8a8a9a'; ctx.font = '10px Poppins, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ['0', 'π/4', 'π/2', '3π/4', 'π'].forEach((label, i) => {
      const x = pad.l + (i / 4) * plotW;
      ctx.fillText(label, x, cssH - pad.b + 8);
    });
    ctx.fillStyle = '#6b6b7d';
    ctx.fillText('ω (radians/sample) →', pad.l + plotW / 2, cssH - 16);
  }, [mag, phase, omegas, cw]);

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <canvas ref={canvasRef} key={`${mag.join(',')}|${cw}`}
        style={{ width: '100%', display: 'block', borderRadius: '10px', border: '1px solid #e6dcef' }} />
    </div>
  );
}

// ── Numerical Calculation Table — shows exactly how H(e^jω) is
// computed at five canonical frequencies ──
function FreqCalculationTable({ poleA }) {
  const canonical = [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4, Math.PI];
  const labels = ['0', 'π/4', 'π/2', '3π/4', 'π'];
  const rows = canonical.map((omega, i) => ({ label: labels[i], ...evalH(omega, poleA) }));

  return (
    <div className="dsp-card conv-steps-card">
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>🧮 Numerical Calculation Table</h3>
      <p style={{ fontSize: '0.8rem', color: '#6b6b7d', marginBottom: '0.8rem' }}>
        H(e^jω) = 1 / (1 − a·e^(−jω)) is evaluated directly at five canonical frequencies — this is exactly how every point on the curves above was computed:
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ background: '#f3ecfa', textAlign: 'left' }}>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>ω</th>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>1 − a·e^(−jω)</th>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>|H(e^jω)|</th>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>∠H(e^jω)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={{ borderTop: '1px solid #e6dcef' }}>
                <td style={{ padding: '0.5rem 0.7rem', fontWeight: 700, color: '#1e1033' }}>{r.label}</td>
                <td style={{ padding: '0.5rem 0.7rem', fontFamily: "'Courier New', monospace" }}>
                  {r.reD.toFixed(3)} {r.imD >= 0 ? '+' : '−'} j{Math.abs(r.imD).toFixed(3)}
                </td>
                <td style={{ padding: '0.5rem 0.7rem', fontWeight: 700, color: '#1e8e5a' }}>{r.mag.toFixed(4)}</td>
                <td style={{ padding: '0.5rem 0.7rem', color: '#c9640f', fontWeight: 600 }}>{r.phase.toFixed(4)} rad</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Verify Result — independent closed-form check at ω=0 and ω=π ───
function FreqVerifyResult({ poleA, mag }) {
  const dcExpected = 1 / (1 - poleA);
  const nyExpected = 1 / (1 + poleA);
  const dcActual = mag[0];
  const nyActual = mag[mag.length - 1];
  const verified = Math.abs(dcExpected - dcActual) < 1e-3 && Math.abs(nyExpected - nyActual) < 1e-3;

  return (
    <div className="dsp-card" style={{
      background: verified ? '#f0fdf4' : '#fef2f2',
      border: `1px solid ${verified ? '#bbf7d0' : '#fecaca'}`,
    }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: verified ? '#16a34a' : '#dc2626' }}>
        {verified ? '✓ Result Verified' : '✗ Result Mismatch'}
      </h3>
      <p style={{ fontSize: '0.82rem', color: '#444', marginBottom: 0, lineHeight: 1.7 }}>
        Independent closed-form check: at ω = 0 (DC), |H(e^j0)| = 1/(1−a) = {dcExpected.toFixed(4)} — the curve gives {dcActual.toFixed(4)}.<br />
        At ω = π (Nyquist), |H(e^jπ)| = 1/(1+a) = {nyExpected.toFixed(4)} — the curve gives {nyActual.toFixed(4)}.
      </p>
    </div>
  );
}

// ── Math Simulation ──────────────────────────────────
function MathSimulation() {
  const [poleA, setPoleA] = useState(0.5);
  const [freqData, setFreqData] = useState(null);

  const compute = useCallback(() => {
    setFreqData(computeFreqResponse(poleA, 400));
  }, [poleA]);

  useEffect(() => { compute(); }, [compute]);

  const filterType = poleA > 0.1 ? '🔵 Low Pass Filter'
    : poleA < -0.1 ? '🔴 High Pass Filter'
    : '⚪ All Pass (Flat)';

  return (
    <div>
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>Set Pole Value 'a'</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}>
            <input type="range" min="-0.99" max="0.99" step="0.01"
              value={poleA}
              onChange={e => setPoleA(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#5b2c8f', height: '6px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between',
              fontSize: '0.72rem', color: '#888', marginTop: '4px' }}>
              <span>-0.99 (HPF)</span>
              <span>0 (Flat)</span>
              <span>0.99 (LPF)</span>
            </div>
          </div>

          <div style={{ background: '#f3ecfa', border: '1px solid #e6dcef',
            borderRadius: '10px', padding: '0.8rem 1.5rem', textAlign: 'center', minWidth: '150px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#5b2c8f', lineHeight: 1 }}>
              a = {poleA.toFixed(2)}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#5b2c8f', fontWeight: 600, marginTop: '4px' }}>
              {filterType}
            </div>
            <div style={{ fontSize: '0.72rem', color: Math.abs(poleA) < 1 ? '#16a34a' : '#dc2626',
              marginTop: '2px', fontWeight: 600 }}>
              {Math.abs(poleA) < 1 ? '✅ Stable' : '❌ Unstable'}
            </div>
          </div>
        </div>
      </div>

      {freqData && (
        <>
          <div className="dsp-card">
            <FreqResponseChart mag={freqData.mag} phase={freqData.phase} omegas={freqData.omegas} />
          </div>

          <FreqCalculationTable poleA={poleA} />

          <FreqVerifyResult poleA={poleA} mag={freqData.mag} />

          <div className="dsp-card" style={{ background: '#faf8fc' }}>
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>📊 Observations</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f3ecfa' }}>
                  <th style={{ padding: '0.5rem 0.8rem', textAlign: 'left', color: '#5b2c8f' }}>Parameter</th>
                  <th style={{ padding: '0.5rem 0.8rem', textAlign: 'left', color: '#5b2c8f' }}>Value</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Pole Value (a)', poleA.toFixed(2)],
                  ['Filter Type', filterType],
                  ['Stability', Math.abs(poleA) < 1 ? '✅ Stable' : '❌ Unstable'],
                  ['Max Magnitude', Math.max(...freqData.mag).toFixed(4)],
                  ['Min Magnitude', Math.min(...freqData.mag).toFixed(4)],
                  ['At ω=0 (DC)', freqData.mag[0].toFixed(4)],
                  ['At ω=π (Nyquist)', freqData.mag[freqData.mag.length - 1].toFixed(4)],
                ].map(([label, val], i) => (
                  <tr key={i} style={{ borderTop: '1px solid #e6dcef' }}>
                    <td style={{ padding: '0.5rem 0.8rem', fontWeight: 600, color: '#444' }}>{label}</td>
                    <td style={{ padding: '0.5rem 0.8rem', color: '#5b2c8f', fontWeight: 600 }}>{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="dsp-card">
            <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>💡 Try These Values</h3>
            <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
              {[
                { label: 'Strong LPF', val: 0.9 },
                { label: 'Weak LPF', val: 0.3 },
                { label: 'Flat', val: 0.0 },
                { label: 'Weak HPF', val: -0.3 },
                { label: 'Strong HPF', val: -0.9 },
              ].map((btn, i) => (
                <button key={i}
                  onClick={() => setPoleA(btn.val)}
                  style={{
                    padding: '0.4rem 1rem',
                    background: poleA === btn.val ? '#5b2c8f' : 'white',
                    color: poleA === btn.val ? 'white' : '#5b2c8f',
                    border: '1.5px solid #5b2c8f',
                    borderRadius: '20px',
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}>
                  {btn.label} (a={btn.val})
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Hardware Simulation — sine sweep through the real IIR system
// y(n) = x(n) + a·y(n−1), measuring gain & phase on a scope exactly
// like a real frequency-response lab bench ──
function HardwareSimulation() {
  const [powerOn, setPowerOn] = useState(false);
  const [amplitude, setAmplitude] = useState(5);
  const [freq, setFreq] = useState(2);
  const [fs, setFs] = useState(10);
  const [poleA, setPoleA] = useState(0.5);
  const [channelMode, setChannelMode] = useState('dual');

  const [vDiv, setVDiv] = useState(2);
  const [timeDiv, setTimeDiv] = useState(0.5);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);

  const DENSE_POINTS = 600;
  const maxTime = timeDiv * 10;

  const numSamples = Math.max(20, Math.min(2000, Math.round(maxTime * fs)));
  const warmupSamples = Math.min(2000, Math.ceil(Math.log(0.001) / Math.log(Math.max(Math.abs(poleA), 0.001))));
  const totalLen = warmupSamples + numSamples;

  let yPrev = 0;
  const xAll = new Array(totalLen);
  const yAll = new Array(totalLen);
  for (let n = 0; n < totalLen; n++) {
    const t = n / fs;
    const xn = amplitude * Math.sin(2 * Math.PI * freq * t);
    const yn = xn + poleA * yPrev;
    xAll[n] = xn; yAll[n] = yn;
    yPrev = yn;
  }
  const xSamples = xAll.slice(warmupSamples);
  const ySamples = yAll.slice(warmupSamples);

  const xDense = Array.from({ length: DENSE_POINTS }, (_, i) => {
    const t = (i / (DENSE_POINTS - 1)) * maxTime;
    return amplitude * Math.sin(2 * Math.PI * freq * t);
  });
  const yDense = Array.from({ length: DENSE_POINTS }, (_, i) => {
    const pos = (i / (DENSE_POINTS - 1)) * (ySamples.length - 1);
    const i0 = Math.floor(pos), i1 = Math.min(i0 + 1, ySamples.length - 1);
    const frac = pos - i0;
    return ySamples[i0] + (ySamples[i1] - ySamples[i0]) * frac;
  });

  const channels = [
    { key: 'ch1', dual: true, label: 'Ch1: x(n) — input', color: '#00e5ff', samples: xSamples, dense: xDense },
    { key: 'ch2', dual: true, label: 'Ch2: y(n) — output', color: '#f5821f', samples: ySamples, dense: yDense },
  ];

  const freqNorm = freq / fs;
  const xMeas = singleFreqDFT(xSamples, freqNorm);
  const yMeas = singleFreqDFT(ySamples, freqNorm);
  const measuredGain = xMeas.amp > 1e-6 ? yMeas.amp / xMeas.amp : 0;
  const measuredPhase = wrapPhase(yMeas.phase - xMeas.phase);

  const theo = evalH(2 * Math.PI * freqNorm, poleA);
  const gainClose = Math.abs(measuredGain - theo.mag) < 0.05 * theo.mag + 0.03;
  const phaseClose = Math.abs(wrapPhase(measuredPhase - theo.phase)) < 0.25;

  const aliasing = fs < 2 * freq;

  return (
    <div className="vscope-wrap">
      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to get the result</div>
        <ol>
          <li>Turn the <strong>Power</strong> switch ON, then set the <strong>Pole 'a'</strong> knob — this defines the system H(z) = 1/(1 − a·z⁻¹) under test.</li>
          <li>Set the <strong>Input Frequency (fₘ)</strong> and <strong>Sampling Frequency (fₛ)</strong> for the sine wave applied to the system.</li>
          <li><strong>Channel 1</strong> shows the input x(n), <strong>Channel 2</strong> shows the filtered output y(n) — use <strong>Dual</strong> to see both overlaid: the amplitude ratio between them is the gain |H(e^jω)|, and the horizontal shift between them is the phase delay.</li>
          <li>Check the <strong>Measured vs Theoretical</strong> panel below — it independently measures gain/phase from the scope trace and compares them to the formula.</li>
        </ol>
      </div>

      <div className="vscope-block-diagram">
        <div className="vscope-block"><div>Signal</div><div>Generator x(n)</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">x(n) → Ch1</span></div>
        <div className="vscope-block"><div>System</div><div>H(z) = 1/(1−az⁻¹)</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">y(n) → Ch2</span></div>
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
            <RealisticScope
              channels={channels} fs={fs}
              vDiv={vDiv} timeDiv={timeDiv} posX={posX} posY={posY}
              channelMode={channelMode} powerOn={powerOn}
            />
          </div>
        </div>

        <div className="rosc-controls-col">
          <div className="vscope-control-group">
            <div className="vscope-group-title">Oscilloscope Controls</div>
            <div className="vscope-channel-btns" style={{ marginBottom: '0.8rem' }}>
              <button className={`vscope-channel-btn ${channelMode === 'ch1' ? 'active' : ''}`} onClick={() => setChannelMode('ch1')}>Ch 1</button>
              <button className={`vscope-channel-btn ${channelMode === 'ch2' ? 'active' : ''}`} onClick={() => setChannelMode('ch2')}>Ch 2</button>
              <button className={`vscope-channel-btn ${channelMode === 'dual' ? 'active' : ''}`} onClick={() => setChannelMode('dual')}>Dual (Ch1+Ch2)</button>
            </div>
            <div className="rknob-grid-2col">
              <ScrollKnob label="V/div" value={vDiv} min={0.5} max={5} step={0.5} unit="V" decimals={1} onChange={setVDiv} />
              <ScrollKnob label="Time/div" value={timeDiv} min={0.2} max={2} step={0.2} unit="ms" decimals={1} onChange={setTimeDiv} />
              <ScrollKnob label="Position X" value={posX} min={-2} max={2} step={0.2} unit="ms" decimals={1} onChange={setPosX} />
              <ScrollKnob label="Position Y" value={posY} min={-4} max={4} step={0.5} unit="V" decimals={1} onChange={setPosY} />
            </div>
          </div>

          <div className="vscope-control-group">
            <div className="vscope-group-title">Function Generator</div>
            <div className="rknob-grid-2col" style={{ marginBottom: '0.9rem' }}>
              <ScrollKnob label="Amplitude (A)" value={amplitude} min={0.5} max={10} step={0.5} unit="V" decimals={1} onChange={setAmplitude} />
              <ScrollKnob label="Freq (fₘ)" value={freq} min={1} max={10} step={1} unit="kHz" onChange={setFreq} />
            </div>
            <div className="rknob-grid-2col" style={{ marginBottom: '0.9rem' }}>
              <ScrollKnob label="Sampling (fₛ)" value={fs} min={2} max={20} step={1} unit="kHz" onChange={setFs} />
              <ScrollKnob label="Pole (a)" value={poleA} min={-0.99} max={0.99} step={0.01} decimals={2} unit="" onChange={setPoleA} />
            </div>
          </div>
        </div>
      </div>

      {aliasing && powerOn && (
        <div className="vscope-aliasing-warning">
          ⚠️ Aliasing risk: Sampling Frequency (f<sub>s</sub>) should be at least 2× the signal Frequency (f<sub>m</sub>) — try raising f<sub>s</sub> or lowering f<sub>m</sub>.
        </div>
      )}

      {powerOn && (
        <div className="quant-analysis">
          <div className="vscope-group-title" style={{ color: '#5b2c8f' }}>
            🎯 Measured (from scope) vs Theoretical (from formula)
          </div>
          <div className="quant-metrics-grid">
            <div className="quant-metric">
              <div style={{ fontSize: '0.72rem', color: '#8a8a9a', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>Measured Gain</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#5b2c8f' }}>{measuredGain.toFixed(4)}</div>
            </div>
            <div className="quant-metric">
              <div style={{ fontSize: '0.72rem', color: '#8a8a9a', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>Theoretical |H(e^jω)|</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#5b2c8f' }}>{theo.mag.toFixed(4)}</div>
            </div>
            <div className="quant-metric">
              <div style={{ fontSize: '0.72rem', color: '#8a8a9a', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>Measured Phase</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#c9640f' }}>{measuredPhase.toFixed(4)} rad</div>
            </div>
            <div className="quant-metric">
              <div style={{ fontSize: '0.72rem', color: '#8a8a9a', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>Theoretical ∠H(e^jω)</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#c9640f' }}>{theo.phase.toFixed(4)} rad</div>
            </div>
          </div>
          <div style={{
            marginTop: '0.6rem', fontSize: '0.82rem', fontWeight: 700,
            color: (gainClose && phaseClose) ? '#16a34a' : '#dc2626',
          }}>
            {(gainClose && phaseClose)
              ? '✓ Measured values match the theoretical formula'
              : '⚠️ Measured values drifted from theory — try a lower frequency or a longer Time/div so more full cycles are captured'}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Top-level Simulation wrapper — tab switch between Math & Hardware ──
function FreqSimulation() {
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
export default function FrequencyResponse() {
  return (
    <ExperimentLayout
      expNumber={3}
      expTitle="Frequency Response of First Order System"
      badge="DSP — Exp 3"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 3"

      aim="To compute and plot the frequency response (magnitude and phase) of a first-order discrete-time system H(z) = 1/(1 - az⁻¹) for different values of pole 'a', and to verify it practically by measuring gain and phase shift on a simulated oscilloscope."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Engine',
      ]}

      procedure={[
        'Set the pole value "a" using the slider (-0.99 to 0.99)',
        'Observe the Magnitude Response plot — top graph',
        'Observe the Phase Response plot — bottom graph (now shows the true signed phase, not just its magnitude)',
        'Study the Numerical Calculation Table to see exactly how H(e^jω) is evaluated at five canonical frequencies',
        'Check the Verify Result badge, which independently confirms the curve using the closed-form DC and Nyquist gains',
        'Note the filter type displayed (LPF / HPF / Flat)',
        'Try a = 0.9 and record — this is a Low Pass Filter',
        'Try a = -0.9 and record — this is a High Pass Filter',
        'Try a = 0 and record — this is an All Pass (flat) response',
        'Switch to Hardware Simulation to apply a real sine wave to the system y(n) = x(n) + a·y(n−1) and measure gain/phase directly off the oscilloscope trace',
        'Compare the Measured Gain/Phase (read off the scope) against the Theoretical values — they should match',
      ]}

      theory={`The **frequency response** of a discrete-time system is obtained by evaluating its Z-transform on the unit circle (z = e^jω).

**System Transfer Function:**
H(z) = 1 / (1 - az⁻¹)

**Substituting z = e^jω:**
H(e^jω) = 1 / (1 - a·e^(-jω))

**Difference Equation form (used in the Hardware Simulation):**
y[n] = x[n] + a·y[n-1] — this is the actual recursive filter the Hardware tab runs, sample by sample, exactly like a real digital filter chip would.

**Magnitude Response:** |H(e^jω)| shows how much each frequency component is amplified or attenuated by the system.

**Phase Response:** ∠H(e^jω) shows the phase shift introduced at each frequency.

**Filter Behavior based on pole value:**
- 0 < a < 1 → Low Pass Filter (LPF) — passes low frequencies, attenuates high
- -1 < a < 0 → High Pass Filter (HPF) — passes high frequencies, attenuates low
- a = 0 → All Pass / Flat response
- |a| ≥ 1 → Unstable system (pole outside unit circle)

**Stability Condition:**
For a stable system, all poles must lie inside the unit circle: |a| < 1

**Measuring gain and phase practically:** On a real oscilloscope, you'd apply a sine wave to the system and read off two things from the Dual trace — the ratio of output amplitude to input amplitude (the gain |H(e^jω)| at that frequency), and the horizontal time-shift between the two traces converted to a phase angle (∠H(e^jω)). The Hardware Simulation tab does exactly this, and shows both the measured values and the theoretical formula side-by-side so you can confirm they agree.`}

      pretest={[
        { q:'Frequency response is obtained by evaluating Z-transform on?', opts:['Real axis','Unit circle','Imaginary axis','Origin'], ans:1 },
        { q:'For a stable system, poles must be?', opts:['Outside unit circle','Inside unit circle','On unit circle','At origin'], ans:1 },
        { q:'Magnitude response shows?', opts:['Phase shift','Amplitude change at each frequency','Time delay','Signal energy'], ans:1 },
        { q:'H(z) = 1/(1-az⁻¹) for 0<a<1 acts as?', opts:['HPF','LPF','BPF','BSF'], ans:1 },
        { q:'Phase response shows?', opts:['Amplitude change','Phase shift at each frequency','Signal energy','Bandwidth'], ans:1 },
      ]}

      simulation={<FreqSimulation />}

      posttest={[
        { q:'If a = -0.9, the filter behaves as?', opts:['LPF','HPF','BPF','All pass'], ans:1 },
        { q:'At ω = π (Nyquist), z = ?', opts:['1','-1','j','-j'], ans:1 },
        { q:'Frequency response is periodic with period?', opts:['π','2π','π/2','4π'], ans:1 },
        { q:'For a = 0, H(z) becomes?', opts:['Zero','All-pass (H=1)','Unstable','LPF'], ans:1 },
        { q:'On a real oscilloscope, the gain |H(e^jω)| at a given frequency is measured as?', opts:['Input amplitude only','Output amplitude only','Ratio of output to input amplitude','Time delay between traces'], ans:2 },
      ]}

      references={[
        'Proakis & Manolakis — Digital Signal Processing',
        'Oppenheim & Schafer — Discrete-Time Signal Processing',
        'Haykin & Van Veen — Signals and Systems',
        'GHRCE DSP Lab Manual — Electronics Department',
      ]}

      contributors={[
        'Prof laxshman prashant thakre — GHRCE Electronics Department',
        'Virtual Lab Team — GHRCE Nagpur',
      ]}
    />
  );
}