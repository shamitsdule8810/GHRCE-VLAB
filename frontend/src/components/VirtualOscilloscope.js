import React, { useState, useEffect, useRef } from 'react';

// ── Convolution helpers ──────────────────────────────
function linearConvolve(x, h) {
  const len = x.length + h.length - 1;
  const y = new Array(len).fill(0);
  for (let n = 0; n < len; n++)
    for (let k = 0; k < x.length; k++)
      if (n - k >= 0 && n - k < h.length)
        y[n] += x[k] * h[n - k];
  return y;
}

// Circular convolution — output length always equals x's length (N),
// h is implicitly zero-padded to N, and indices wrap around (mod N)
// instead of extending — this is the key conceptual difference from
// linear convolution.
function circularConvolve(x, h) {
  const N = x.length;
  const y = new Array(N).fill(0);
  for (let nIdx = 0; nIdx < N; nIdx++) {
    let sum = 0;
    for (let k = 0; k < N; k++) {
      const hIdx = ((nIdx - k) % N + N) % N;
      const hVal = hIdx < h.length ? h[hIdx] : 0;
      sum += x[k] * hVal;
    }
    y[nIdx] = sum;
  }
  return y;
}

// Upsamples a coarse sample array into `count` evenly-spaced points using
// linear interpolation — used to draw a smooth connecting curve through
// the actual (sparser) sampled points.
function denseInterpolate(samples, count) {
  if (samples.length < 2) return samples.slice();
  const maxIdx = samples.length - 1;
  const out = [];
  for (let i = 0; i < count; i++) {
    const pos = (i / (count - 1)) * maxIdx;
    const i0 = Math.floor(pos);
    const i1 = Math.min(i0 + 1, maxIdx);
    const frac = pos - i0;
    out.push(samples[i0] + (samples[i1] - samples[i0]) * frac);
  }
  return out;
}

const PRESETS = [
  { label: 'Unit Impulse — Passthrough (no filtering)', h: [1] },
  { label: 'Moving Average — Low-pass (smooths signal)', h: [0.333, 0.333, 0.333] },
  { label: 'Differencer — High-pass (detects change)', h: [1, -1] },
  { label: 'Exponential Decay — RC Low-pass Filter', h: [1, 0.7, 0.49, 0.343, 0.24] },
];

const DENSE_POINTS = 400;
const REF_AMPLITUDE = 5; // matches the Amplitude slider's max — used only to fix
                          // the vertical scale, so the axis never rescales itself
                          // to whatever the CURRENT amplitude happens to be.

// ── Small chip-list to show exact sample values ──
function ValueChips({ label, values, color }) {
  return (
    <div className="vscope-values-strip">
      {values.map((v, i) => (
        <span key={i} className="vscope-value-chip" style={{ color, borderColor: `${color}55`, background: `${color}12` }}>
          {label}[{i}] = {v.toFixed(2)}
        </span>
      ))}
    </div>
  );
}

// ── Oscilloscope trace canvas ──
function ScopeScreen({ x, y, fs, channelMode, powerOn, absMax }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [cw, setCw] = useState(600);
  const [hover, setHover] = useState(null);
  const layoutRef = useRef(null);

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
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = cw;
    const cssH = 280;

    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#0a0e14';
    ctx.fillRect(0, 0, cssW, cssH);

    if (!powerOn) {
      ctx.fillStyle = '#c0392b';
      ctx.font = '600 13px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⏻ Circuit OFF — turn on power to see the trace', cssW / 2, cssH / 2);
      layoutRef.current = null;
      return;
    }

    const pad = { l: 56, r: 20, t: 16, b: 40 };
    const plotW = cssW - pad.l - pad.r;
    const plotH = cssH - pad.t - pad.b;

    const showX = channelMode === 'ch1' || channelMode === 'dual';
    const showY = channelMode === 'ch2' || channelMode === 'dual';

    const maxLen = Math.max(
      showX ? x.samples.length : 0,
      showY ? y.samples.length : 0,
      1
    );
    const maxTime = (maxLen - 1) / fs || 1;

    const scaleXpos = (t) => pad.l + (t / maxTime) * plotW;
    const scaleYpos = (v) => pad.t + plotH / 2 - (v / absMax) * (plotH / 2);

    layoutRef.current = { pad, plotW, plotH, maxTime, absMax, fs };

    ctx.font = '10px Poppins, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i <= 4; i++) {
      const gy = pad.t + (plotH / 4) * i;
      const val = absMax * (1 - i / 2);
      ctx.strokeStyle = Math.abs(val) < 1e-9 ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = Math.abs(val) < 1e-9 ? 1.3 : 1;
      ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(pad.l + plotW, gy); ctx.stroke();

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(val.toFixed(1) + 'V', pad.l - 8, gy);
    }

    const gridDivs = 8;
    for (let i = 0; i <= gridDivs; i++) {
      const gx = pad.l + (plotW / gridDivs) * i;
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx, pad.t); ctx.lineTo(gx, pad.t + plotH); ctx.stroke();

      const tVal = (i / gridDivs) * maxTime;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(tVal.toFixed(2) + 's', gx, pad.t + plotH + 6);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.strokeRect(pad.l, pad.t, plotW, plotH);

    const drawSmoothCurve = (denseVals, duration, color) => {
      if (!denseVals || !denseVals.length) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      denseVals.forEach((v, i) => {
        const t = (i / (denseVals.length - 1)) * duration;
        const px = scaleXpos(t);
        const py = scaleYpos(v);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const drawSampleDots = (samples, color) => {
      if (!samples || !samples.length) return;
      ctx.fillStyle = color;
      samples.forEach((v, i) => {
        const t = i / fs;
        const px = scaleXpos(t);
        const py = scaleYpos(v);
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0a0e14';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    };

    if (showX) {
      const durX = (x.samples.length - 1) / fs;
      drawSmoothCurve(x.dense, durX, '#00e5ff');
      drawSampleDots(x.samples, '#00e5ff');
    }
    if (showY) {
      const durY = (y.samples.length - 1) / fs;
      drawSmoothCurve(y.dense, durY, '#ff9d3d');
      drawSampleDots(y.samples, '#ff9d3d');
    }

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Time (s) →', pad.l + plotW / 2, cssH - 6);

    ctx.save();
    ctx.translate(16, pad.t + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Amplitude (V)', 0, 0);
    ctx.restore();

    if (hover) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hover.px, pad.t);
      ctx.lineTo(hover.px, pad.t + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    let legendX = pad.l + 8;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '10px Poppins, sans-serif';
    if (showX) {
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(legendX, pad.t + 8, 10, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(' Ch1: x(n)', legendX + 12, pad.t + 9);
      legendX += 90;
    }
    if (showY) {
      ctx.fillStyle = '#ff9d3d';
      ctx.fillRect(legendX, pad.t + 8, 10, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(' Ch2: y(n)', legendX + 12, pad.t + 9);
    }
  }, [x, y, fs, channelMode, powerOn, cw, absMax, hover]);

  const handleMouseMove = (e) => {
    const layout = layoutRef.current;
    if (!layout) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const { pad, plotW, maxTime, fs: fsRate } = layout;
    if (px < pad.l || px > pad.l + plotW) { setHover(null); return; }

    const t = ((px - pad.l) / plotW) * maxTime;
    const idx = Math.round(t * fsRate);

    const showX = channelMode === 'ch1' || channelMode === 'dual';
    const showY = channelMode === 'ch2' || channelMode === 'dual';
    const xVal = showX && x.samples[idx] !== undefined ? x.samples[idx] : null;
    const yVal = showY && y.samples[idx] !== undefined ? y.samples[idx] : null;

    setHover({ px, time: idx / fsRate, xVal, yVal });
  };

  return (
    <div ref={containerRef} style={{ width: '100%', position: 'relative' }}>
      <canvas
        ref={canvasRef}
        key={`${channelMode}|${powerOn}|${absMax}|${x.samples.join(',')}|${y.samples.join(',')}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHover(null)}
        style={{ display: 'block', width: '100%', borderRadius: '10px', cursor: powerOn ? 'crosshair' : 'default' }}
      />
      {hover && (
        <div className="vscope-readout" style={{ left: Math.min(Math.max(hover.px, 70), cw - 90) }}>
          <div>t = {hover.time.toFixed(3)}s</div>
          {hover.xVal !== null && <div style={{ color: '#00e5ff' }}>x(n) = {hover.xVal.toFixed(3)}V</div>}
          {hover.yVal !== null && <div style={{ color: '#ff9d3d' }}>y(n) = {hover.yVal.toFixed(3)}V</div>}
        </div>
      )}
    </div>
  );
}

// ── Main exported component ──
// mode: 'linear' (default) or 'circular' — determines which convolution
// is used to compute the output, and adjusts on-screen labels to match.
export default function VirtualOscilloscope({ mode = 'linear' }) {
  const [powerOn, setPowerOn] = useState(false);
  const [amplitude, setAmplitude] = useState(2);
  const [freq, setFreq] = useState(2);
  const [fs, setFs] = useState(20);
  const [presetIndex, setPresetIndex] = useState(1);
  const [channelMode, setChannelMode] = useState('dual');

  const convolve = mode === 'circular' ? circularConvolve : linearConvolve;
  const blockLabel = mode === 'circular' ? 'Circular Conv. Block h(n)' : 'Impulse Response Block h(n)';
  const resultLabel = mode === 'circular' ? 'circular convolution' : 'linear convolution';

  const numCycles = 6;
  const totalDuration = numCycles / freq;
  const numSamples = Math.max(10, Math.min(400, Math.round(totalDuration * fs)));

  const n = Array.from({ length: numSamples }, (_, i) => i);
  const xSamples = n.map(i => amplitude * Math.sin((2 * Math.PI * freq * i) / fs));

  const xDense = Array.from({ length: DENSE_POINTS }, (_, i) => {
    const t = (i / (DENSE_POINTS - 1)) * totalDuration;
    return amplitude * Math.sin(2 * Math.PI * freq * t);
  });

  const h = PRESETS[presetIndex].h;
  const ySamples = convolve(xSamples, h);
  const yDense = denseInterpolate(ySamples, DENSE_POINTS);

  const xRef = n.map(i => REF_AMPLITUDE * Math.sin((2 * Math.PI * freq * i) / fs));
  const yRef = convolve(xRef, h);
  const xDomain = Math.max(...xRef.map(Math.abs), 0.5) * 1.1;
  const yDomain = Math.max(...yRef.map(Math.abs), 0.5) * 1.1;
  const absMax = channelMode === 'ch1' ? xDomain : channelMode === 'ch2' ? yDomain : Math.max(xDomain, yDomain);

  const aliasing = fs < 2 * freq;

  return (
    <div className="vscope-wrap">

      {/* ── Instructions ── */}
      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to get the result</div>
        <ol>
          <li>Turn the <strong>Power</strong> switch ON below.</li>
          <li>Use the <strong>Amplitude</strong>, <strong>Frequency (f<sub>m</sub>)</strong> and <strong>Sampling Frequency (f<sub>s</sub>)</strong> sliders to set up the input signal x(n).</li>
          <li>Pick a filter from <strong>{blockLabel}</strong> — this is the system the signal will pass through.</li>
          <li>Click <strong>Channel 1</strong> to view the input x(n), <strong>Channel 2</strong> to view the output y(n), or <strong>Dual</strong> to compare both.</li>
          <li><strong>Hover your mouse over the screen</strong> to read the exact time and amplitude value at any point — this is your {resultLabel} result.</li>
        </ol>
      </div>

      {/* ── Block Diagram ── */}
      <div className="vscope-block-diagram">
        <div className="vscope-block">
          <div>Signal</div>
          <div>Generator x(n)</div>
        </div>
        <div className="vscope-arrow vscope-arrow-1">
          <span className="vscope-arrow-label">x(n) → Ch1</span>
        </div>
        <div className="vscope-block">
          <div>{mode === 'circular' ? 'Circular Conv.' : 'Impulse Response'}</div>
          <div>Block h(n)</div>
        </div>
        <div className="vscope-arrow vscope-arrow-2">
          <span className="vscope-arrow-label">y(n) → Ch2</span>
        </div>
        <div className="vscope-block">
          <div>Virtual</div>
          <div>Scope</div>
        </div>
      </div>

      {/* ── Power ── */}
      <div className="vscope-power-row">
        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#3a3550' }}>Power</span>
        <button
          className={`vscope-power-toggle ${powerOn ? 'on' : ''}`}
          onClick={() => setPowerOn(!powerOn)}
        >
          <span className="vscope-power-knob" />
        </button>
        <span className={`vscope-power-label ${powerOn ? 'on' : 'off'}`}>
          {powerOn ? 'Circuit ON' : 'Circuit OFF'}
        </span>
      </div>

      {/* ── Screen ── */}
      <div className="vscope-screen-wrap">
        <ScopeScreen
          x={{ samples: xSamples, dense: xDense }}
          y={{ samples: ySamples, dense: yDense }}
          fs={fs}
          channelMode={channelMode}
          powerOn={powerOn}
          absMax={absMax}
        />
      </div>

      {aliasing && powerOn && (
        <div className="vscope-aliasing-warning">
          ⚠️ Aliasing risk: Sampling Frequency (f<sub>s</sub>) should be at least 2× the signal Frequency (f<sub>m</sub>) — try raising f<sub>s</sub> or lowering f<sub>m</sub>.
        </div>
      )}

      {/* ── Controls ── */}
      <div className="vscope-controls-grid">

        <div className="vscope-control-group">
          <div className="vscope-group-title">Function Generator</div>

          <div className="vscope-slider-row">
            <label className="vscope-slider-label">Amplitude (A) — {amplitude.toFixed(1)} V</label>
            <input type="range" min="0.5" max="10" step="0.5" value={amplitude}
              onChange={e => setAmplitude(Number(e.target.value))} className="vscope-slider" />
          </div>

          <div className="vscope-slider-row">
            <label className="vscope-slider-label">Frequency (f<sub>m</sub>) — {freq} Hz</label>
            <input type="range" min="1" max="10000000" step="1" value={freq}
              onChange={e => setFreq(Number(e.target.value))} className="vscope-slider" />
          </div>

          <div className="vscope-slider-row">
            <label className="vscope-slider-label">Sampling Frequency (f<sub>s</sub>) — {fs} Hz</label>
            <input type="range" min="5" max="50" step="1" value={fs}
              onChange={e => setFs(Number(e.target.value))} className="vscope-slider" />
          </div>
        </div>

        <div className="vscope-control-group">
          <div className="vscope-group-title">{blockLabel}</div>
          <select
            className="vscope-preset-select"
            value={presetIndex}
            onChange={e => setPresetIndex(Number(e.target.value))}
          >
            {PRESETS.map((p, i) => (
              <option key={i} value={i}>{p.label}</option>
            ))}
          </select>

          <div className="vscope-group-title" style={{ marginTop: '1rem' }}>Oscilloscope</div>
          <div className="vscope-channel-btns">
            <button className={`vscope-channel-btn ${channelMode === 'ch1' ? 'active' : ''}`}
              onClick={() => setChannelMode('ch1')}>Channel 1</button>
            <button className={`vscope-channel-btn ${channelMode === 'ch2' ? 'active' : ''}`}
              onClick={() => setChannelMode('ch2')}>Channel 2</button>
            <button className={`vscope-channel-btn ${channelMode === 'dual' ? 'active' : ''}`}
              onClick={() => setChannelMode('dual')}>Dual</button>
          </div>
        </div>

      </div>

      {/* ── Clear numeric list of the actual output points ── */}
      {powerOn && (channelMode === 'ch2' || channelMode === 'dual') && (
        <div className="vscope-output-list">
          <div className="vscope-group-title" style={{ color: '#c9640f' }}>
            🎯 These are the {resultLabel} output points — y(n)
          </div>
          <ValueChips label="y" values={ySamples} color="#c9640f" />
        </div>
      )}
    </div>
  );
}