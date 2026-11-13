import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';

// ── Upsampling ───────────────────────────────────────
function upsample(x, L) {
  const y = [];
  for (let i = 0; i < x.length; i++) {
    y.push(x[i]);
    for (let j = 1; j < L; j++) y.push(0);
  }
  return y;
}

// ── Downsampling ─────────────────────────────────────
function downsample(x, M) {
  return x.filter((_, i) => i % M === 0);
}

// ── Simple LPF for anti-aliasing ─────────────────────
function applyLPF(x, cutoff = 0.5) {
  const N = x.length;
  const y = new Array(N).fill(0);
  const len = Math.floor(1 / cutoff);
  for (let i = 0; i < N; i++) {
    let sum = 0, count = 0;
    for (let j = Math.max(0, i - len); j <= Math.min(N-1, i + len); j++) {
      sum += x[j]; count++;
    }
    y[i] = sum / count;
  }
  return y;
}

// ── DFT Magnitude ────────────────────────────────────
function dftMag(x, nfft = 64) {
  const N = Math.min(x.length, nfft);
  return Array.from({ length: N }, (_, k) => {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const angle = (2 * Math.PI * k * n) / N;
      re += x[n] * Math.cos(angle);
      im -= x[n] * Math.sin(angle);
    }
    return Math.sqrt(re * re + im * im);
  });
}

// ── Stem Chart ───────────────────────────────────────
function StemChart({ data, color, title, maxShow = 40 }) {
  const canvasRef = useRef(null);
  const display   = data.slice(0, maxShow);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !display.length) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad  = { l:38, r:12, t:26, b:28 };
    const chartW = W - pad.l - pad.r;
    const chartH = H - pad.t - pad.b;
    const maxVal = Math.max(...display.map(Math.abs), 0.01);
    const zeroY  = pad.t + chartH * 0.75;
    const barW   = chartW / display.length;

    // Grid
    ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 0.5;
    [0.25, 0.5, 0.75, 1].forEach(r => {
      const y = pad.t + chartH * r;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    });

    // Zero line
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, zeroY); ctx.lineTo(W - pad.r, zeroY); ctx.stroke();

    // Stems
    display.forEach((val, i) => {
      const x   = pad.l + barW * i + barW / 2;
      const y   = zeroY - (val / maxVal) * (chartH * 0.7) * 0.9;
      const isZ = Math.abs(val) < 0.001;

      ctx.strokeStyle = isZ ? '#d1d5db' : color;
      ctx.lineWidth   = isZ ? 1 : 2;
      ctx.beginPath(); ctx.moveTo(x, zeroY); ctx.lineTo(x, y); ctx.stroke();

      ctx.fillStyle = isZ ? '#d1d5db' : color;
      ctx.beginPath(); ctx.arc(x, y, isZ ? 2 : 3, 0, Math.PI * 2); ctx.fill();

      if (display.length <= 20 || i % Math.ceil(display.length / 10) === 0) {
        ctx.fillStyle = '#888'; ctx.font = '8px Poppins'; ctx.textAlign = 'center';
        ctx.fillText(i, x, H - 3);
      }
    });

    // Y label
    ctx.fillStyle = '#888'; ctx.font = '8px Poppins'; ctx.textAlign = 'right';
    ctx.fillText(maxVal.toFixed(1), pad.l - 2, pad.t + 6);

    // Title
    ctx.fillStyle = '#1a2332'; ctx.font = 'bold 10px Poppins'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 13);

  }, [display, color, title]);

  return (
    <canvas ref={canvasRef} width={460} height={160}
      style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0', width:'100%' }} />
  );
}

// ── Spectrum Chart ───────────────────────────────────
function SpectrumChart({ data, color, title }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data.length) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad    = { l:38, r:12, t:26, b:28 };
    const chartW = W - pad.l - pad.r;
    const chartH = H - pad.t - pad.b;
    const maxVal = Math.max(...data, 0.01);
    const barW   = chartW / data.length;

    ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    }

    // Fill
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t + chartH);
    data.forEach((val, i) => {
      const x = pad.l + barW * i + barW / 2;
      const y = pad.t + chartH - (val / maxVal) * chartH * 0.88;
      ctx.lineTo(x, y);
    });
    ctx.lineTo(W - pad.r, pad.t + chartH);
    ctx.closePath();
    ctx.fillStyle = color + '25';
    ctx.fill();

    // Line
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach((val, i) => {
      const x = pad.l + barW * i + barW / 2;
      const y = pad.t + chartH - (val / maxVal) * chartH * 0.88;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();

    // X labels
    ctx.fillStyle = '#888'; ctx.font = '8px Poppins'; ctx.textAlign = 'center';
    ['0', 'π/2', 'π'].forEach((label, i) => {
      ctx.fillText(label, pad.l + (i / 2) * chartW, H - 3);
    });

    ctx.fillStyle = '#1a2332'; ctx.font = 'bold 10px Poppins'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 13);

  }, [data, color, title]);

  return (
    <canvas ref={canvasRef} width={460} height={160}
      style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0', width:'100%' }} />
  );
}

// ── Simulation ───────────────────────────────────────
function UpDownSimulation() {
  const [inputStr,   setInputStr]   = useState('1 2 3 4 3 2 1 0 -1 -2 -1 0');
  const [mode,       setMode]       = useState('upsample');
  const [factor,     setFactor]     = useState(2);
  const [antiAlias,  setAntiAlias]  = useState(false);
  const [result,     setResult]     = useState(null);

  const compute = useCallback(() => {
    const x = inputStr.trim().split(/\s+/).map(Number).filter(v => !isNaN(v));
    if (x.length < 2) return;

    let processed, label;
    if (mode === 'upsample') {
      processed = upsample(x, factor);
      label = `y[n] — Upsampled by L=${factor}`;
    } else {
      const xFiltered = antiAlias ? applyLPF(x, 1 / factor) : x;
      processed = downsample(xFiltered, factor);
      label = `y[n] — Downsampled by M=${factor}${antiAlias ? ' (with LPF)' : ''}`;
    }

    const specX = dftMag(x, 32);
    const specY = dftMag(processed, 32);

    setResult({ x, processed, specX, specY, label });
  }, [inputStr, mode, factor, antiAlias]);

  useEffect(() => { compute(); }, [compute]);

  return (
    <div>
      {/* Controls */}
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop:0 }}>Sampling Parameters</h3>

        {/* Mode toggle */}
        <div style={{ display:'flex', gap:'0.5rem', marginBottom:'1rem' }}>
          {[['upsample','⬆️ Upsampling'],['downsample','⬇️ Downsampling']].map(([val, label]) => (
            <button key={val} onClick={() => setMode(val)}
              style={{
                flex: 1, padding: '0.6rem',
                background: mode === val
                  ? val === 'upsample' ? '#0066ff' : '#dc2626'
                  : 'white',
                color: mode === val ? 'white' : '#444',
                border: `1.5px solid ${val === 'upsample' ? '#0066ff' : '#dc2626'}`,
                borderRadius: '8px',
                fontFamily: 'Poppins, sans-serif',
                fontSize: '0.85rem', fontWeight: 700,
                cursor: 'pointer', transition: 'all 0.2s'
              }}>
              {label}
            </button>
          ))}
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'1rem' }}>
          <div>
            <label style={{ fontSize:'0.8rem', fontWeight:600, color:'#444',
              display:'block', marginBottom:'0.4rem' }}>Input Sequence x[n]</label>
            <input value={inputStr} onChange={e => setInputStr(e.target.value)}
              style={{ width:'100%', padding:'0.65rem 0.8rem', border:'1.5px solid #e0e8f0',
                borderRadius:'8px', fontFamily:'Courier New', fontSize:'0.85rem', outline:'none' }} />
          </div>
          <div>
            <label style={{ fontSize:'0.8rem', fontWeight:600, color:'#444',
              display:'block', marginBottom:'0.4rem' }}>
              Factor: <span style={{ color: mode === 'upsample' ? '#0066ff' : '#dc2626' }}>
                {mode === 'upsample' ? `L=${factor}` : `M=${factor}`}
              </span>
            </label>
            <select value={factor} onChange={e => setFactor(Number(e.target.value))}
              style={{ width:'100%', padding:'0.65rem 0.8rem', border:'1.5px solid #e0e8f0',
                borderRadius:'8px', fontFamily:'Poppins', fontSize:'0.85rem', outline:'none' }}>
              {[2,3,4,5].map(f => <option key={f} value={f}>{f}x</option>)}
            </select>
          </div>
        </div>

        {/* Anti-aliasing toggle */}
        {mode === 'downsample' && (
          <div style={{ marginTop:'0.8rem', display:'flex', alignItems:'center', gap:'0.8rem' }}>
            <label style={{ display:'flex', alignItems:'center', gap:'0.5rem',
              fontSize:'0.85rem', fontWeight:600, color:'#444', cursor:'pointer' }}>
              <input type="checkbox" checked={antiAlias}
                onChange={e => setAntiAlias(e.target.checked)}
                style={{ width:'16px', height:'16px', accentColor:'#10b981' }} />
              Apply Anti-Aliasing LPF before downsampling
            </label>
            <span style={{ fontSize:'0.75rem', color: antiAlias ? '#10b981' : '#888',
              fontWeight:600 }}>
              {antiAlias ? '✅ Aliasing prevented' : '⚠️ Aliasing may occur'}
            </span>
          </div>
        )}
      </div>

      {result && (
        <>
          {/* Stats */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'0.8rem' }}>
            {[
              { label:'Input Length',  value: result.x.length,         color:'#6366f1' },
              { label:'Output Length', value: result.processed.length,  color: mode === 'upsample' ? '#0066ff' : '#dc2626' },
              { label:'Factor',        value: mode === 'upsample' ? `L = ${factor}` : `M = ${factor}`, color:'#f59e0b' },
            ].map((s, i) => (
              <div key={i} style={{ background:'white', border:`1.5px solid ${s.color}22`,
                borderRadius:'10px', padding:'0.8rem', textAlign:'center' }}>
                <div style={{ fontSize:'1.4rem', fontWeight:700, color:s.color }}>{s.value}</div>
                <div style={{ fontSize:'0.72rem', color:'#888', marginTop:'2px' }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Signal plots */}
          <div style={{ display:'grid', gap:'1rem' }}>
            <div className="dsp-card">
              <StemChart data={result.x} color="#6366f1"
                title={`x[n] — Original Signal (N=${result.x.length})`} />
            </div>

            <div className="dsp-card" style={{
              border: `1.5px solid ${mode === 'upsample' ? '#0066ff' : '#dc2626'}`
            }}>
              <StemChart data={result.processed}
                color={mode === 'upsample' ? '#0066ff' : '#dc2626'}
                title={result.label} />
              {mode === 'upsample' && (
                <div style={{ marginTop:'0.5rem', padding:'0.4rem 0.8rem',
                  background:'#f0f9ff', borderRadius:'6px', fontSize:'0.75rem', color:'#0369a1' }}>
                  💡 Gray stems = inserted zeros (to be removed by LPF in real system)
                </div>
              )}
            </div>
          </div>

          {/* Spectrum comparison */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
            <div className="dsp-card">
              <SpectrumChart data={result.specX} color="#6366f1"
                title="Spectrum of x[n]" />
            </div>
            <div className="dsp-card">
              <SpectrumChart
                data={result.specY}
                color={mode === 'upsample' ? '#0066ff' : '#dc2626'}
                title={`Spectrum of y[n]`} />
            </div>
          </div>

          {/* Info box */}
          <div className="dsp-card" style={{
            background: mode === 'upsample' ? '#f0f9ff' : '#fef2f2',
            border: `1px solid ${mode === 'upsample' ? '#bae6fd' : '#fecaca'}`
          }}>
            <h3 className="dsp-sub-title" style={{
              marginTop:0, color: mode === 'upsample' ? '#0369a1' : '#dc2626'
            }}>
              {mode === 'upsample' ? '⬆️ Upsampling Process' : '⬇️ Downsampling Process'}
            </h3>
            {mode === 'upsample' ? (
              <ul className="dsp-list">
                <li>Original signal x[n] has <strong>{result.x.length}</strong> samples</li>
                <li>Insert <strong>{factor - 1} zeros</strong> between each sample</li>
                <li>Output y[n] has <strong>{result.processed.length}</strong> samples</li>
                <li>Apply LPF to remove spectral images (in real system)</li>
                <li>Effective sampling rate increases by factor L={factor}</li>
              </ul>
            ) : (
              <ul className="dsp-list">
                <li>Original signal x[n] has <strong>{result.x.length}</strong> samples</li>
                <li>{antiAlias ? '✅ Anti-aliasing LPF applied first' : '⚠️ No anti-aliasing LPF applied'}</li>
                <li>Keep every <strong>{factor}th sample</strong>, discard rest</li>
                <li>Output y[n] has <strong>{result.processed.length}</strong> samples</li>
                <li>Effective sampling rate decreases by factor M={factor}</li>
              </ul>
            )}
          </div>

          {/* Comparison Table */}
          <div className="dsp-card" style={{ background:'#fffbeb', border:'1px solid #fde68a' }}>
            <h3 className="dsp-sub-title" style={{ marginTop:0, color:'#92400e' }}>
              ⚖️ Upsampling vs Downsampling
            </h3>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.82rem' }}>
              <thead>
                <tr style={{ background:'#fef3c7' }}>
                  {['Property','Upsampling','Downsampling'].map(h => (
                    <th key={h} style={{ padding:'0.5rem 0.8rem',
                      textAlign:'left', color:'#92400e', fontWeight:700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Also called',       'Interpolation',        'Decimation'],
                  ['Operation',         'Insert L-1 zeros',     'Keep every Mth sample'],
                  ['Output length',     'L × N',                'N/M'],
                  ['Sampling rate',     'Increases by L',       'Decreases by M'],
                  ['Risk',              'Spectral imaging',     'Aliasing'],
                  ['Filter needed',     'LPF after (smoothing)','LPF before (anti-alias)'],
                  ['MATLAB function',   'upsample(x,L)',        'downsample(x,M)'],
                ].map(([prop, up, down], i) => (
                  <tr key={i} style={{ borderTop:'1px solid #fde68a',
                    background: i % 2 === 0 ? 'white' : '#fffbeb' }}>
                    <td style={{ padding:'0.5rem 0.8rem', fontWeight:600, color:'#444' }}>{prop}</td>
                    <td style={{ padding:'0.5rem 0.8rem', color:'#0066ff', fontFamily:'Courier New' }}>{up}</td>
                    <td style={{ padding:'0.5rem 0.8rem', color:'#dc2626', fontFamily:'Courier New' }}>{down}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Export ──────────────────────────────────────
export default function UpDownSampling() {
  return (
    <ExperimentLayout
      expNumber={9}
      expTitle="Up Sampling and Down Sampling"
      badge="DSP — Exp 9"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 9"

      aim="To study and demonstrate the effects of upsampling (interpolation) and downsampling (decimation) on discrete-time signals and their spectra."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Engine',
      ]}

      procedure={[
        'Enter the input sequence x[n] values',
        'Select mode — Upsampling or Downsampling',
        'Set the sampling factor (L for up, M for down)',
        'For Upsampling: observe L-1 zeros inserted between samples',
        'For Downsampling: toggle anti-aliasing LPF and observe difference',
        'Compare input and output signal lengths',
        'Compare input and output spectra side by side',
        'Note: upsampling increases length, downsampling decreases it',
        'Record observations in comparison table',
      ]}

      theory={`**Sampling rate conversion** changes the effective sampling rate of a discrete-time signal.

**Upsampling (Interpolation):**
Increases the sampling rate by a factor L.
- Insert L-1 zeros between each sample
- Apply LPF to remove spectral images
- Output length = L × N

Mathematical representation:
y[n] = x[n/L] if n is multiple of L, else 0

**Downsampling (Decimation):**
Decreases the sampling rate by a factor M.
- Apply anti-aliasing LPF first (cutoff = π/M)
- Keep every Mth sample, discard rest
- Output length = N/M

Mathematical representation:
y[n] = x[nM]

**Aliasing in Downsampling:**
If signal contains frequencies > π/M, downsampling causes aliasing (frequency overlap). Anti-aliasing LPF prevents this.

**Spectral Effects:**
- Upsampling: spectrum compressed, images appear
- Downsampling: spectrum expanded, aliasing if not filtered

**Applications:**
- Audio resampling (44.1 kHz ↔ 48 kHz)
- Image scaling
- Multirate signal processing
- Digital communication systems`}

      pretest={[
        { q:'Upsampling is also called?', opts:['Decimation','Interpolation','Quantization','Modulation'], ans:1 },
        { q:'Downsampling is also called?', opts:['Interpolation','Decimation','Sampling','Filtering'], ans:1 },
        { q:'Upsampling by L inserts how many zeros?', opts:['L','L+1','L-1','L/2'], ans:2 },
        { q:'Before downsampling, apply?', opts:['HPF','BPF','Anti-aliasing LPF','No filter'], ans:2 },
        { q:'Downsampling by M keeps every?', opts:['2nd sample','Mth sample','M+1th sample','M-1th sample'], ans:1 },
      ]}

      simulation={<UpDownSimulation />}

      posttest={[
        { q:'Upsampling by L=3 makes output length?', opts:['N/3','N+3','3N','3N-1'], ans:2 },
        { q:'Aliasing occurs in downsampling when?', opts:['Signal freq < π/M','Signal freq > π/M','M=1','No zeros'], ans:1 },
        { q:'LPF after upsampling is used to?', opts:['Add noise','Remove spectral images','Increase frequency','Decrease amplitude'], ans:1 },
        { q:'MATLAB function for downsampling?', opts:['upsample()','resample()','downsample()','decimate()'], ans:2 },
        { q:'Multirate signal processing uses?', opts:['Only upsampling','Only downsampling','Both up and downsampling','Neither'], ans:2 },
      ]}

      references={[
        'Proakis & Manolakis — Digital Signal Processing',
        'Oppenheim & Schafer — Discrete-Time Signal Processing',
        'P.P. Vaidyanathan — Multirate Systems and Filter Banks',
        'GHRCE DSP Lab Manual — Electronics Department',
      ]}

      contributors={[
        'Prof. B. Patil — GHRCE Electronics Department',
        'Virtual Lab Team — GHRCE Nagpur',
      ]}
    />
  );
}