import React, { useState, useEffect, useRef } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';

// ── Quantization math ─────────────────────────────────
function quantize(values, bits, amplitude) {
  const levels = Math.pow(2, bits);
  const step = (2 * amplitude) / (levels - 1);
  return values.map(v => {
    const idx = Math.round((v + amplitude) / step);
    const clamped = Math.max(0, Math.min(levels - 1, idx));
    return -amplitude + clamped * step;
  });
}

// ── Scroll-wheel rotary knob ──────────────────────────
function ScrollKnob({ label, value, min, max, step, unit, onChange, decimals = 0 }) {
  const dialRef = useRef(null);
  const valueRef = useRef(value);
  useEffect(() => { valueRef.current = value; }, [value]);

  useEffect(() => {
    const el = dialRef.current;
    if (!el) return;
    const handler = (e) => {
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      let newVal = valueRef.current + dir * step;
      newVal = Math.round(newVal / step) * step;
      newVal = Math.min(max, Math.max(min, newVal));
      onChange(Number(newVal.toFixed(4)));
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, [step, min, max, onChange]);

  const pct = (value - min) / (max - min);
  const angle = -135 + pct * 270;

  return (
    <div className="rknob-wrap">
      <div className="rknob-dial rknob-dial-sm" ref={dialRef} style={{ transform: `rotate(${angle}deg)` }}>
        <div className="rknob-pointer" />
      </div>
      <div className="rknob-value">{value.toFixed(decimals)}{unit}</div>
      <div className="rknob-label">{label}</div>
    </div>
  );
}

// ── Oscilloscope screen — now fills whatever height its container
// gives it (matching the controls column's height), instead of a
// fixed pixel height that left dead space when the controls were
// taller than the scope. ──
function RealisticScope({ channels, fs, vDiv, timeDiv, posX, posY, channelMode, powerOn }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [cw, setCw] = useState(700);
  const [ch, setCh] = useState(480);
  const [hover, setHover] = useState(null);
  const layoutRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0) setCw(Math.round(w));
        if (h > 0) setCh(Math.round(h));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = cw, cssH = ch;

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
      ctx.font = '600 14px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⏻ Circuit OFF — turn on power to see the trace', cssW / 2, cssH / 2);
      layoutRef.current = null;
      return;
    }

    const active = channels.filter(c => channelMode === 'dual' ? c.dual : channelMode === c.key);
    if (!active.length) { layoutRef.current = null; return; }

    const pad = { l: 62, r: 24, t: 20, b: 44 };
    const plotW = cssW - pad.l - pad.r;
    const plotH = cssH - pad.t - pad.b;

    const maxTime = timeDiv * 10;
    const absMax = vDiv * 4;

    const scaleXpos = (t) => pad.l + ((t - posX) / maxTime) * plotW;
    const scaleYpos = (v) => pad.t + plotH / 2 - ((v + posY) / absMax) * (plotH / 2);
    layoutRef.current = { pad, plotW, plotH, maxTime, fs, active, scaleXpos, scaleYpos };

    ctx.font = '11px Poppins, sans-serif';
    for (let i = 0; i <= 4; i++) {
      const gy = pad.t + (plotH / 4) * i;
      const val = absMax * (1 - i / 2);
      ctx.strokeStyle = Math.abs(val) < 1e-9 ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = Math.abs(val) < 1e-9 ? 1.3 : 1;
      ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(pad.l + plotW, gy); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(val.toFixed(2) + 'V', pad.l - 8, gy);
    }

    const gridDivs = 10;
    for (let i = 0; i <= gridDivs; i++) {
      const gx = pad.l + (plotW / gridDivs) * i;
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx, pad.t); ctx.lineTo(gx, pad.t + plotH); ctx.stroke();
      const tVal = (i / gridDivs) * maxTime;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(tVal.toFixed(2) + 'ms', gx, pad.t + plotH + 6);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.strokeRect(pad.l, pad.t, plotW, plotH);
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.l, pad.t, plotW, plotH);
    ctx.clip();

    active.forEach(c => {
      if (c.dense) {
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const totalSpan = (c.samples.length - 1) / fs;
        c.dense.forEach((v, i) => {
          const t = (i / (c.dense.length - 1)) * totalSpan;
          const px = scaleXpos(t);
          const py = scaleYpos(v);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
      } else if (c.pulse) {
        const period = 1 / fs;
        const halfWidth = period * 0.16;
        const yZero = scaleYpos(0);
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        c.samples.forEach((v, i) => {
          const t = i / fs;
          const xLeft = scaleXpos(t - halfWidth);
          const xMid = scaleXpos(t);
          const xRight = scaleXpos(t + halfWidth);
          if (i === 0) ctx.moveTo(xLeft, yZero); else ctx.lineTo(xLeft, yZero);
          ctx.lineTo(xMid, scaleYpos(v));
          ctx.lineTo(xRight, yZero);
        });
        ctx.stroke();
      } else if (c.staircase) {
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        c.samples.forEach((v, i) => {
          const t0 = i / fs;
          const t1 = (i + 1) / fs;
          const px0 = scaleXpos(t0);
          const px1 = scaleXpos(t1);
          const py = scaleYpos(v);
          if (i === 0) ctx.moveTo(px0, py); else ctx.lineTo(px0, py);
          ctx.lineTo(px1, py);
        });
        ctx.stroke();
      }
    });
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '11px Poppins, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Time (ms) →', pad.l + plotW / 2, cssH - 8);
    ctx.save();
    ctx.translate(18, pad.t + plotH / 2);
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

    let legendX = pad.l + 10;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '11px Poppins, sans-serif';
    active.forEach(c => {
      ctx.fillStyle = c.color;
      ctx.fillRect(legendX, pad.t + 10, 12, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(' ' + c.label, legendX + 14, pad.t + 11);
      legendX += 22 + c.label.length * 6.2;
    });
  }, [channels, fs, vDiv, timeDiv, posX, posY, channelMode, powerOn, cw, ch, hover]);

  const handleMouseMove = (e) => {
    const layout = layoutRef.current;
    if (!layout) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const { pad, plotW, maxTime, fs: fsRate, active } = layout;
    if (px < pad.l || px > pad.l + plotW) { setHover(null); return; }
    const t = ((px - pad.l) / plotW) * maxTime + posX;
    const idx = Math.round(t * fsRate);
    const readings = active.map(c => ({
      label: c.label, color: c.color,
      val: c.samples[idx] !== undefined ? c.samples[idx] : null,
    }));
    setHover({ px, time: t, readings });
  };

  const chanKey = channels.map(c => c.samples.join(',')).join('|');

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas
        ref={canvasRef}
        key={`${channelMode}|${powerOn}|${vDiv}|${timeDiv}|${posX}|${posY}|${chanKey}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHover(null)}
        style={{ display: 'block', width: '100%', height: '100%', borderRadius: '10px', cursor: powerOn ? 'crosshair' : 'default' }}
      />
      {hover && (
        <div className="vscope-readout" style={{ left: Math.min(Math.max(hover.px, 70), cw - 100) }}>
          <div>t = {hover.time.toFixed(3)}ms</div>
          {hover.readings.map((r, i) => r.val !== null && (
            <div key={i} style={{ color: r.color }}>{r.label} = {r.val.toFixed(3)}V</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Simulation ───────────────────────────────────
function QuantizationSimulation() {
  const [powerOn, setPowerOn] = useState(false);
  const [amplitude, setAmplitude] = useState(5);
  const [freq, setFreq] = useState(2);
  const [fs, setFs] = useState(10);
  const [bits, setBits] = useState(3);
  const [channelMode, setChannelMode] = useState('dual');

  const [vDiv, setVDiv] = useState(2);
  const [timeDiv, setTimeDiv] = useState(0.5);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);

  const DENSE_POINTS = 600;
  const maxTime = timeDiv * 10;

  const numSamples = Math.max(20, Math.min(2000, Math.round(maxTime * fs)));
  const n = Array.from({ length: numSamples }, (_, i) => i);
  const ySamples = n.map(i => amplitude * Math.sin((2 * Math.PI * freq * i) / fs));
  const qSamples = quantize(ySamples, bits, amplitude);

  const xDense = Array.from({ length: DENSE_POINTS }, (_, i) => {
    const t = (i / (DENSE_POINTS - 1)) * maxTime;
    return amplitude * Math.sin(2 * Math.PI * freq * t);
  });

  const errorSamples = ySamples.map((v, i) => v - qSamples[i]);
  const meanSqError = errorSamples.reduce((s, e) => s + e * e, 0) / errorSamples.length;
  const rmsError = Math.sqrt(meanSqError);
  const signalPower = ySamples.reduce((s, v) => s + v * v, 0) / ySamples.length;
  const computedSQNR = meanSqError > 0 ? 10 * Math.log10(signalPower / meanSqError) : Infinity;
  const theoreticalSQNR = 6.02 * bits + 1.76;

  const channels = [
    { key: 'ch1', dual: true, label: 'Ch1: Input x(t)', color: '#00e5ff', samples: ySamples, dense: xDense },
    { key: 'ch2', dual: true, label: 'Ch2: Sampled y(n)', color: '#f5821f', samples: ySamples, pulse: true },
    { key: 'ch3', dual: true, label: 'Ch3: Quantized q(n)', color: '#1e8e5a', samples: qSamples, staircase: true },
  ];

  return (
    <div className="vscope-wrap">

      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to run the experiment</div>
        <ol>
          <li>Turn the <strong>Power</strong> switch ON, then set the Function Generator knobs (Amplitude, f<sub>m</sub>, f<sub>s</sub>, Bits).</li>
          <li>Pick a channel (or Dual) and adjust <strong>V/div</strong> and <strong>Time/div</strong> so the waveform fits nicely on screen — exactly like tuning a real oscilloscope.</li>
          <li>Use <strong>Position X/Y</strong> to shift the trace if you need to re-centre it.</li>
          <li>Hover on the screen to read exact values. Scroll while hovering over any knob to change its value.</li>
        </ol>
      </div>

      <div className="vscope-block-diagram" style={{ flexWrap: 'wrap' }}>
        <div className="vscope-block"><div>Signal</div><div>Generator x(t)</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">x(t)</span></div>
        <div className="vscope-block"><div>Sampling</div><div>Block</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">y(n) → Ch2</span></div>
        <div className="vscope-block"><div>Quantization</div><div>Block</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">q(n) → Ch3</span></div>
        <div className="vscope-block"><div>Virtual</div><div>Scope</div></div>
      </div>

      <div className="vscope-power-row">
        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#3a3550' }}>Power</span>
        <button className={`vscope-power-toggle ${powerOn ? 'on' : ''}`} onClick={() => setPowerOn(!powerOn)}>
          <span className="vscope-power-knob" />
        </button>
        <span className={`vscope-power-label ${powerOn ? 'on' : 'off'}`}>{powerOn ? 'Circuit ON' : 'Circuit OFF'}</span>
      </div>

      <div className="quant-main-panel">
        <div className="quant-scope-col">
          <div className="vscope-screen-wrap quant-screen-fill">
            <RealisticScope
              channels={channels} fs={fs}
              vDiv={vDiv} timeDiv={timeDiv} posX={posX} posY={posY}
              channelMode={channelMode} powerOn={powerOn}
            />
          </div>
        </div>

        <div className="quant-controls-col">
          <div className="vscope-control-group">
            <div className="vscope-group-title">Oscilloscope Controls</div>
            <div className="vscope-channel-btns" style={{ marginBottom: '0.8rem' }}>
              <button className={`vscope-channel-btn ${channelMode === 'ch1' ? 'active' : ''}`} onClick={() => setChannelMode('ch1')}>Ch 1</button>
              <button className={`vscope-channel-btn ${channelMode === 'ch2' ? 'active' : ''}`} onClick={() => setChannelMode('ch2')}>Ch 2</button>
              <button className={`vscope-channel-btn ${channelMode === 'ch3' ? 'active' : ''}`} onClick={() => setChannelMode('ch3')}>Ch 3</button>
              <button className={`vscope-channel-btn ${channelMode === 'dual' ? 'active' : ''}`} onClick={() => setChannelMode('dual')}>Dual</button>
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
            <div className="rknob-grid-2col">
              <ScrollKnob label="Amplitude (A)" value={amplitude} min={0.5} max={10} step={0.5} unit="V" decimals={1} onChange={setAmplitude} />
              <ScrollKnob label="Freq (fₘ)" value={freq} min={1} max={10} step={1} unit="kHz" onChange={setFreq} />
              <ScrollKnob label="Sampling (fₛ)" value={fs} min={2} max={20} step={1} unit="kHz" onChange={setFs} />
              <ScrollKnob label="Bits (n)" value={bits} min={1} max={10} step={1} unit="b" onChange={setBits} />
            </div>
          </div>
        </div>
      </div>

      {powerOn && (
        <div className="quant-analysis">
          <div className="vscope-group-title" style={{ color: '#c9640f', marginBottom: '0.6rem' }}>
            📊 Quantization Error Analysis (this is the part the real lab doesn't show!)
          </div>
          <div className="quant-metrics-grid">
            <div className="quant-metric">
              <div className="quant-metric-label">Quantization Levels</div>
              <div className="quant-metric-value">{Math.pow(2, bits)} (2^{bits})</div>
            </div>
            <div className="quant-metric">
              <div className="quant-metric-label">RMS Quantization Error</div>
              <div className="quant-metric-value">{rmsError.toFixed(4)} V</div>
            </div>
            <div className="quant-metric">
              <div className="quant-metric-label">Computed SQNR</div>
              <div className="quant-metric-value">{isFinite(computedSQNR) ? computedSQNR.toFixed(2) + ' dB' : '∞ (no error)'}</div>
            </div>
            <div className="quant-metric">
              <div className="quant-metric-label">Theoretical SQNR (6.02n+1.76)</div>
              <div className="quant-metric-value">{theoreticalSQNR.toFixed(2)} dB</div>
            </div>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#8a8a9a', marginTop: '0.7rem', marginBottom: 0 }}>
            Try lowering the Bits (n) knob to 2 or 3 — you'll see the RMS error grow and the SQNR drop sharply, and the quantization "staircase" on Channel 3 becomes clearly visible.
          </p>
        </div>
      )}
    </div>
  );
}

// ── Main Export ──────────────────────────────────────
export default function Quantization() {
  return (
    <ExperimentLayout
      expNumber={10}
      expTitle="Quantization of Continuous-Amplitude Discrete-Time Signals"
      badge="DSP — Exp 10"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 10"

      aim="To learn how to set the number of levels of a quantizer, and to calculate the error involved after quantization of a continuous-amplitude, discrete-time signal."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Engine',
      ]}

      procedure={[
        'Observe the block diagram and turn the power ON',
        'Select the Amplitude (A), Frequency (fm), Sampling Frequency (fs) and Bits (n) on the Function Generator',
        'Pick a channel (or Dual) and adjust V/div and Time/div on the Oscilloscope Controls until the waveform is clearly visible',
        'Use Position X/Y to re-centre the trace if needed',
        'Hover on the graph to read the exact value of any channel at a given instant of time',
        'Note the RMS quantization error and SQNR shown below the scope, and observe how they change with the number of bits',
      ]}

      theory={`**Quantization** is the process of mapping a continuous range of amplitude values to a finite set of discrete levels. It is the step that converts a sampled analog signal into a truly digital signal.

**Sampling vs Quantization:**
- Sampling discretizes the *time* axis: y(n) = x(nT), where T = 1/fs
- Quantization discretizes the *amplitude* axis: q(n) = Q[y(n)], mapping each sample to the nearest of 2ⁿ available levels

**Uniform Quantizer:** For a signal with amplitude range [−A, +A] and n-bit resolution, the step size is:
Δ = 2A / (2ⁿ − 1)

**Quantization Error:** e(n) = y(n) − q(n)
This error is bounded by ±Δ/2 for a well-designed quantizer, and behaves like additive noise — hence it's often called *quantization noise*.

**Signal-to-Quantization-Noise Ratio (SQNR):** For a full-scale sinusoidal input, the theoretical SQNR is approximately:
SQNR ≈ 6.02n + 1.76 dB

This is a fundamental result in digital signal processing: **every additional bit of resolution improves the SQNR by about 6 dB** — this is why 16-bit audio (CD quality) sounds so much cleaner than 8-bit audio.

**Applications:** Analog-to-Digital Converters (ADCs), digital audio (CD/MP3), image compression (pixel quantization), digital communication systems.`}

      pretest={[
        { q:'Quantization discretizes which axis of a signal?', opts:['Time axis','Amplitude axis','Frequency axis','Phase axis'], ans:1 },
        { q:'With n-bit quantization, the number of available levels is?', opts:['n','2n','2ⁿ','n²'], ans:2 },
        { q:'The difference between the actual sample and its quantized value is called?', opts:['Sampling error','Quantization error','Aliasing error','Truncation error'], ans:1 },
        { q:'Approximately how much does SQNR improve per additional bit?', opts:['1 dB','3 dB','6 dB','12 dB'], ans:2 },
        { q:'Sampling followed by quantization together are known as?', opts:['Filtering','Analog-to-Digital Conversion','Modulation','Convolution'], ans:1 },
      ]}

      simulation={<QuantizationSimulation />}

      posttest={[
        { q:'For a 3-bit quantizer, how many quantization levels are there?', opts:['3','6','8','16'], ans:2 },
        { q:'Increasing the number of bits in a quantizer will?', opts:['Increase quantization error','Decrease quantization error and increase SQNR','Have no effect','Only affect sampling rate'], ans:1 },
        { q:'The theoretical SQNR formula 6.02n + 1.76 dB applies to which kind of input?', opts:['DC input','Full-scale sinusoidal input','Random noise input','Square wave input'], ans:1 },
        { q:'Quantization error is often modeled as?', opts:['A deterministic bias only','Additive noise','A frequency shift','A phase delay'], ans:1 },
        { q:'Which comes first in an ADC pipeline?', opts:['Quantization then Sampling','Sampling then Quantization','They happen simultaneously with no order','Neither is needed for ADC'], ans:1 },
      ]}

      references={[
        'Proakis & Manolakis — Digital Signal Processing',
        'Oppenheim & Schafer — Discrete-Time Signal Processing',
        'IIT Kharagpur Virtual Labs — Study of Quantization (reference experiment)',
        'GHRCE DSP Lab Manual — Electronics Department',
      ]}

      contributors={[
        'Prof. B. Patil — GHRCE Electronics Department',
        'Virtual Lab Team — GHRCE Nagpur',
      ]}
    />
  );
}