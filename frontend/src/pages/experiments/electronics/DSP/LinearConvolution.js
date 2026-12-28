import React, { useState, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';
import ConvolutionVisualizer from '../../../../components/ConvolutionVisualizer';
import { ScrollKnob, RealisticScope } from '../../../../components/RealOscilloscope';


// ── Convolution logic ────────────────────────────────
function linearConvolve(x, h) {
  const len = x.length + h.length - 1;
  const y = new Array(len).fill(0);
  for (let n = 0; n < len; n++)
    for (let k = 0; k < x.length; k++)
      if (n - k >= 0 && n - k < h.length)
        y[n] += x[k] * h[n - k];
  return y;
}

// For each output index n, list which (k, x[k], h[n-k]) pairs contributed —
// this is what actually shows a student HOW y[n] was built, not just the
// final number.
function buildCalculationSteps(x, h, y) {
  return y.map((yn, n) => {
    const terms = [];
    for (let k = 0; k < x.length; k++) {
      const hi = n - k;
      if (hi >= 0 && hi < h.length) {
        terms.push({ k, xk: x[k], hi, hval: h[hi], product: x[k] * h[hi] });
      }
    }
    return { n, terms, yn };
  });
}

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

// ── Unit Impulse demonstration — a fixed, self-contained example ──
function UnitImpulseDemo() {
  const x = [2, 1, 3, 2];
  const delta = [1];

  return (
    <div className="dsp-card" style={{ background: '#faf8fc' }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>🔑 Unit Impulse Property</h3>
      <p style={{ fontSize: '0.85rem', color: '#444', marginBottom: '0.8rem' }}>
        The unit impulse δ[n] is <strong>1 at n = 0</strong> and <strong>0 everywhere else</strong>. It is the
        identity element of convolution: convolving any sequence with δ[n] returns that same sequence unchanged.
      </p>
      <div className="formula-box">x[n] * δ[n] = x[n]</div>
      <div style={{ marginTop: '1rem' }}>
        <ConvolutionVisualizer x={x} h={delta} />
      </div>
      <p style={{ fontSize: '0.8rem', color: '#8a8a9a', marginTop: '0.8rem', marginBottom: 0 }}>
        Notice y[n] is identical to x[n] — this confirms δ[n] is convolution's identity element, exactly like multiplying a number by 1.
      </p>
    </div>
  );
}

// ── Calculation table — shows EXACTLY which samples were multiplied
// and summed to produce each y[n] ──
function CalculationTable({ x, h, y }) {
  const steps = buildCalculationSteps(x, h, y);

  return (
    <div className="dsp-card conv-steps-card">
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>🧮 Numerical Calculation Table</h3>
      <p style={{ fontSize: '0.8rem', color: '#6b6b7d', marginBottom: '0.8rem' }}>
        Every output sample y[n] is the sum of x[k] · h[n−k] for all valid overlapping k. Here is exactly what happened for each n:
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ background: '#f3ecfa', textAlign: 'left' }}>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>n</th>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>Terms (x[k] · h[n−k])</th>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>Sum</th>
              <th style={{ padding: '0.5rem 0.7rem', color: '#5b2c8f', fontWeight: 700 }}>y[n]</th>
            </tr>
          </thead>
          <tbody>
            {steps.map(step => (
              <tr key={step.n} style={{ borderTop: '1px solid #e6dcef' }}>
                <td style={{ padding: '0.5rem 0.7rem', fontWeight: 700, color: '#1e1033' }}>{step.n}</td>
                <td style={{ padding: '0.5rem 0.7rem', fontFamily: "'Courier New', monospace" }}>
                  {step.terms.map((t, i) => (
                    <span key={i}>
                      {i > 0 && ' + '}
                      x[{t.k}]·h[{t.hi}] = {t.xk}×{t.hval}
                    </span>
                  ))}
                </td>
                <td style={{ padding: '0.5rem 0.7rem', fontFamily: "'Courier New', monospace", color: '#6b6b7d' }}>
                  {step.terms.map(t => t.product.toFixed(2)).join(' + ')}
                </td>
                <td style={{ padding: '0.5rem 0.7rem', fontWeight: 700, color: '#1e8e5a' }}>{step.yn.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Verify Result — an independently-derived mathematical check.
// Convolution has a real invariant: the sum of all output samples
// always equals (sum of x) × (sum of h). ──
function VerifyResult({ x, h, y }) {
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumH = h.reduce((a, b) => a + b, 0);
  const expected = sumX * sumH;
  const actual = y.reduce((a, b) => a + b, 0);
  const verified = Math.abs(expected - actual) < 1e-6;

  return (
    <div className="dsp-card" style={{
      background: verified ? '#f0fdf4' : '#fef2f2',
      border: `1px solid ${verified ? '#bbf7d0' : '#fecaca'}`,
    }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0, color: verified ? '#16a34a' : '#dc2626' }}>
        {verified ? '✓ Result Verified' : '✗ Result Mismatch'}
      </h3>
      <p style={{ fontSize: '0.82rem', color: '#444', marginBottom: 0, lineHeight: 1.7 }}>
        Independent check: for any convolution, Σy[n] must equal (Σx[k]) × (Σh[k]).<br />
        Σx = {sumX.toFixed(2)}, Σh = {sumH.toFixed(2)} → expected Σy = {expected.toFixed(2)}.<br />
        Actual Σy (from the computed output) = {actual.toFixed(2)}.
      </p>
    </div>
  );
}

// ── Math Simulation (sequence input, step-by-step, graphs) ──────────
function MathSimulation() {
  const [xInput, setXInput] = useState('1 2 1');
  const [hInput, setHInput] = useState('1 1');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const parseSeq = (str) =>
    str.trim().split(/\s+/).filter(Boolean).map(Number);

  const runSimulation = useCallback(() => {
    const x = parseSeq(xInput);
    const h = parseSeq(hInput);

    if (!x.length || !h.length || x.some(isNaN) || h.some(isNaN)) {
      setError('Please enter valid numbers separated by spaces for both sequences.');
      setResult(null);
      return;
    }
    setError('');
    const y = linearConvolve(x, h);
    setResult({ x, h, y });
  }, [xInput, hInput]);

  React.useEffect(() => { runSimulation(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>Enter Sequences</h3>

        <div className="conv-input-grid">
          <div>
            <label className="conv-input-label">x[n] — Input Sequence</label>
            <input
              value={xInput}
              onChange={e => setXInput(e.target.value)}
              placeholder="e.g. 1 2 1"
              className="conv-input-field"
            />
          </div>
          <div>
            <label className="conv-input-label">h[n] — Impulse Response</label>
            <input
              value={hInput}
              onChange={e => setHInput(e.target.value)}
              placeholder="e.g. 1 1"
              className="conv-input-field"
            />
          </div>
        </div>

        <button className="conv-simulate-btn" onClick={runSimulation}>
          ▶ Simulate
        </button>

        {error && (
          <div className="conv-error-msg">⚠️ {error}</div>
        )}

        <p style={{ fontSize: '0.78rem', color: '#8a8a9a', marginTop: '0.6rem', marginBottom: 0 }}>
          Change the values above, then click <strong>Simulate</strong> to update the results and graphs.
        </p>
      </div>

      {result && (
        <>
          <div className="dsp-card conv-steps-card">
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: '#5b2c8f' }}>📋 Overview</h3>

            <div className="conv-step-row">
              <span className="conv-step-num">1</span>
              <span>Input length <strong>N</strong> = {result.x.length}, Impulse response length <strong>M</strong> = {result.h.length}</span>
            </div>
            <div className="conv-step-row">
              <span className="conv-step-num">2</span>
              <span>Output length = N + M − 1 = {result.x.length} + {result.h.length} − 1 = <strong>{result.y.length}</strong></span>
            </div>
            <div className="conv-step-row">
              <span className="conv-step-num">3</span>
              <span>Formula applied: y[n] = Σₖ x[k] · h[n−k] for each n = 0 … {result.y.length - 1}</span>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#6b6b7d', marginBottom: '0.3rem' }}>OUTPUT SEQUENCE y[n]</div>
              <ValueChips label="y" values={result.y} color="#1e8e5a" />
            </div>
          </div>

          <ConvolutionVisualizer x={result.x} h={result.h} />

          <CalculationTable x={result.x} h={result.h} y={result.y} />

          <VerifyResult x={result.x} h={result.h} y={result.y} />

          <UnitImpulseDemo />
        </>
      )}
    </>
  );
}

// ── Hardware Simulation — real-oscilloscope-style panel with a
// selectable input waveform (Sine / Cosine / Square / Custom Sequence) ──
const HW_PRESETS = [
  { label: 'Unit Impulse — Passthrough (no filtering)', h: [1] },
  { label: 'Moving Average — Low-pass (smooths signal)', h: [0.333, 0.333, 0.333] },
  { label: 'Differencer — High-pass (detects change)', h: [1, -1] },
  { label: 'Exponential Decay — RC Low-pass Filter', h: [1, 0.7, 0.49, 0.343, 0.24] },
];

const SIGNAL_TYPES = [
  { key: 'sine', label: 'Sine' },
  { key: 'cosine', label: 'Cosine' },
  { key: 'square', label: 'Square' },
  { key: 'custom', label: 'Custom Sequence' },
];

function generateWave(type, amplitude, freq, t) {
  const angle = 2 * Math.PI * freq * t;
  if (type === 'sine') return amplitude * Math.sin(angle);
  if (type === 'cosine') return amplitude * Math.cos(angle);
  if (type === 'square') return amplitude * (Math.sin(angle) >= 0 ? 1 : -1);
  return 0;
}

function HardwareSimulation() {
  const [powerOn, setPowerOn] = useState(false);
  const [signalType, setSignalType] = useState('sine');
  const [customSeqInput, setCustomSeqInput] = useState('1 2 3 4 3 2 1');
  const [amplitude, setAmplitude] = useState(5);
  const [freq, setFreq] = useState(2);
  const [fs, setFs] = useState(10);
  const [presetIndex, setPresetIndex] = useState(1);
  const [channelMode, setChannelMode] = useState('dual'); // 'ch1' | 'ch2' | 'ch3' | 'dual' (all channels)

  const [vDiv, setVDiv] = useState(2);
  const [timeDiv, setTimeDiv] = useState(0.5);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);

  const DENSE_POINTS = 600;
  const maxTime = timeDiv * 10;
  const isCustom = signalType === 'custom';

  // ── Build the input signal x(n) ──
  let xSamples, xDense;
  if (isCustom) {
    xSamples = customSeqInput.trim().split(/\s+/).filter(Boolean).map(Number).filter(v => !isNaN(v));
    if (!xSamples.length) xSamples = [0];
    xDense = null;
  } else {
    const numSamples = Math.max(20, Math.min(2000, Math.round(maxTime * fs)));
    const n = Array.from({ length: numSamples }, (_, i) => i);
    xSamples = n.map(i => generateWave(signalType, amplitude, freq, i / fs));
    xDense = Array.from({ length: DENSE_POINTS }, (_, i) => {
      const t = (i / (DENSE_POINTS - 1)) * maxTime;
      return generateWave(signalType, amplitude, freq, t);
    });
  }

  const h = HW_PRESETS[presetIndex].h;
  const ySamples = linearConvolve(xSamples, h);

  const yDense = Array.from({ length: DENSE_POINTS }, (_, i) => {
    const pos = (i / (DENSE_POINTS - 1)) * (ySamples.length - 1);
    const i0 = Math.floor(pos), i1 = Math.min(i0 + 1, ySamples.length - 1);
    const frac = pos - i0;
    return ySamples[i0] + (ySamples[i1] - ySamples[i0]) * frac;
  });

  const channels = [
    isCustom
      ? { key: 'ch1', dual: true, label: 'Ch1: x(n)', color: '#00e5ff', samples: xSamples, pulse: true }
      : { key: 'ch1', dual: true, label: 'Ch1: x(n)', color: '#00e5ff', samples: xSamples, dense: xDense },
    { key: 'ch2', dual: true, label: 'Ch2: h(n)', color: '#a855f7', samples: h, pulse: true },
    { key: 'ch3', dual: true, label: 'Ch3: y(n)', color: '#f5821f', samples: ySamples, dense: yDense },
  ];

  const aliasing = !isCustom && fs < 2 * freq;

  return (
    <div className="vscope-wrap">

      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to get the result</div>
        <ol>
          <li>Turn the <strong>Power</strong> switch ON, then pick a <strong>Signal Type</strong> (Sine, Cosine, Square, or your own Custom Sequence) for x(n).</li>
          <li>Pick a filter from <strong>Impulse Response Block h(n)</strong> — this is the system the signal will pass through.</li>
          <li><strong>Channel 1</strong> shows the input x(n), <strong>Channel 2</strong> shows the impulse response h(n), <strong>Channel 3</strong> shows the convolution result y(n) — and <strong>Dual (All)</strong> overlays all three together, so you can see exactly how x(n) and h(n) combine to produce each y(n) point.</li>
          <li>Adjust V/div and Time/div so the waveform fits nicely. Hover on the screen to read exact values.</li>
        </ol>
      </div>

      <div className="vscope-block-diagram">
        <div className="vscope-block"><div>Signal</div><div>Generator x(n)</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">x(n) → Ch1</span></div>
        <div className="vscope-block"><div>Impulse Response</div><div>Block h(n)</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">h(n) → Ch2</span></div>
        <div className="vscope-block"><div>Virtual</div><div>Scope</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">y(n) → Ch3</span></div>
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
              <button className={`vscope-channel-btn ${channelMode === 'ch3' ? 'active' : ''}`} onClick={() => setChannelMode('ch3')}>Ch 3</button>
              <button className={`vscope-channel-btn ${channelMode === 'dual' ? 'active' : ''}`} onClick={() => setChannelMode('dual')}>Dual (All)</button>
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

            <div className="conv-input-label" style={{ marginBottom: '0.5rem' }}>Signal Type</div>
            <div className="vscope-channel-btns" style={{ marginBottom: '0.9rem' }}>
              {SIGNAL_TYPES.map(s => (
                <button key={s.key}
                  className={`vscope-channel-btn ${signalType === s.key ? 'active' : ''}`}
                  onClick={() => setSignalType(s.key)}>{s.label}</button>
              ))}
            </div>

            {isCustom ? (
              <div style={{ marginBottom: '0.9rem' }}>
                <label className="conv-input-label">x[n] values</label>
                <input
                  value={customSeqInput}
                  onChange={e => setCustomSeqInput(e.target.value)}
                  placeholder="e.g. 1 2 3 4 3 2 1"
                  className="conv-input-field"
                />
              </div>
            ) : (
              <div className="rknob-grid-2col" style={{ marginBottom: '0.9rem' }}>
                <ScrollKnob label="Amplitude (A)" value={amplitude} min={0.5} max={10} step={0.5} unit="V" decimals={1} onChange={setAmplitude} />
                <ScrollKnob label="Freq (fₘ)" value={freq} min={1} max={10} step={1} unit="kHz" onChange={setFreq} />
              </div>
            )}

            <div className="rknob-grid-2col" style={{ justifyContent: 'center' }}>
              <ScrollKnob label="Sampling (fₛ)" value={fs} min={2} max={20} step={1} unit="kHz" onChange={setFs} />
            </div>

            <div style={{ marginTop: '0.9rem' }}>
              <div className="conv-input-label" style={{ marginBottom: '0.4rem' }}>Impulse Response Block h(n)</div>
              <select
                className="vscope-preset-select"
                value={presetIndex}
                onChange={e => setPresetIndex(Number(e.target.value))}
              >
                {HW_PRESETS.map((p, i) => (
                  <option key={i} value={i}>{p.label}</option>
                ))}
              </select>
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
        <div className="vscope-output-list">
          <div className="vscope-group-title" style={{ color: '#c9640f' }}>
            🎯 Convolution output points — y(n) = x(n) * h(n)
          </div>
          <ValueChips label="y" values={ySamples} color="#c9640f" />
        </div>
      )}
    </div>
  );
}

// ── Top-level Simulation wrapper — tab switch between Math & Hardware ──
function ConvSimulation() {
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
export default function LinearConvolution() {
  return (
    <ExperimentLayout
      expNumber={2}
      expTitle="Linear Convolution of Two Sequences"
      badge="DSP — Exp 2"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 2"

      aim="To compute and visualize the linear convolution of two discrete-time sequences x[n] and h[n]."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Engine',
      ]}

      procedure={[
        'Enter the input sequence x[n] values separated by spaces',
        'Enter the impulse response h[n] values',
        'Click the Simulate button to compute the output',
        'Switch to "Step-by-Step" view and use Play/Next to watch h[n] flip and slide across x[n]',
        'Study the numerical calculation table to see exactly how each y[n] was built',
        'Check the Verify Result badge, which independently confirms the answer using Σx × Σh = Σy',
        'Verify: output length = length(x) + length(h) - 1',
        'Switch to Hardware Simulation to see the same operation using a real-style function generator (choose Sine, Cosine, Square, or a Custom Sequence) and oscilloscope',
      ]}

      theory={`**Convolution** is the fundamental operation used to determine the output of a Linear Time-Invariant (LTI) system when the input and impulse response are known.

**Formula:** y[n] = x[n] * h[n] = Σ x[k] · h[n-k]

This expression shows that the output at each instant is obtained by shifting, multiplying, and summing the overlapping samples of the two sequences.

**Output Length = N + M - 1**

For two finite-length sequences of lengths N and M, the output length is always N+M-1.

**Properties of Linear Convolution:**
- Commutative: x[n]*h[n] = h[n]*x[n]
- Associative: (x*h)*g = x*(h*g)
- Distributive: x*(h+g) = x*h + x*g

**Unit Impulse Property:** The unit impulse δ[n] (1 at n=0, 0 elsewhere) is the identity element of convolution: x[n]*δ[n] = x[n], exactly like multiplying by 1.

**Linear vs Circular Convolution:** Linear convolution produces N+M-1 output samples and never wraps around. Circular convolution operates on a fixed block size N and wraps indices modulo N — the two give the same result only when N ≥ (length of x) + (length of h) − 1.

**Applications:** FIR digital filtering, audio echo/reverb effects, image processing, communication channel modeling.`}

      pretest={[
        { q:'Linear convolution of x[n] and h[n] is denoted as?', opts:['x[n]+h[n]','x[n]*h[n]','x[n]/h[n]','x[n]-h[n]'], ans:1 },
        { q:'If x[n] has length N and h[n] has length M, output length is?', opts:['N+M','N+M-1','N*M','N-M+1'], ans:1 },
        { q:'Convolution is based on which system properties?', opts:['Causal & Stable','Linear & Time-Invariant','Memoryless & Causal','Stable & Passive'], ans:1 },
        { q:'MATLAB function for linear convolution is?', opts:['fft()','filter()','conv()','ifft()'], ans:2 },
        { q:'Convolving any sequence x[n] with the unit impulse δ[n] gives?', opts:['Zero','x[n] itself','δ[n]','A scaled-down version of x[n]'], ans:1 },
      ]}

      simulation={<ConvSimulation />}

      posttest={[
        { q:'Convolution is which type of operation?', opts:['Associative only','Commutative only','Commutative, Associative & Distributive','None'], ans:2 },
        { q:'For x=[1,2,3] and h=[1,1], output length is?', opts:['3','4','5','2'], ans:1 },
        { q:'If h[n] is impulse response, convolution gives?', opts:['Input signal','Filtered output','Frequency response','Phase response'], ans:1 },
        { q:'Linear convolution is used in?', opts:['FIR filtering','IIR filtering','Both','Neither'], ans:0 },
        { q:'The invariant Σx × Σh = Σy is used to?', opts:['Speed up computation','Independently verify a convolution result','Compute circular convolution','Find aliasing'], ans:1 },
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