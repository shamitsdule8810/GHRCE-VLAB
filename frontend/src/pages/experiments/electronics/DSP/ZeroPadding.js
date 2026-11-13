import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';

// ── DFT ─────────────────────────────────────────────
function computeDFT(x) {
  const N = x.length;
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

// ── Chart ────────────────────────────────────────────
function SpectrumChart({ data, color, title }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data.length) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad = { l:42, r:15, t:28, b:32 };
    const chartW = W - pad.l - pad.r;
    const chartH = H - pad.t - pad.b;
    const maxVal = Math.max(...data, 0.01);
    const barW   = chartW / data.length;

    // Grid
    ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    }

    // Zero line
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t + chartH);
    ctx.lineTo(W - pad.r, pad.t + chartH);
    ctx.stroke();

    // Y labels
    ctx.fillStyle = '#888'; ctx.font = '8px Poppins'; ctx.textAlign = 'right';
    ctx.fillText(maxVal.toFixed(1), pad.l - 3, pad.t + 6);
    ctx.fillText('0', pad.l - 3, pad.t + chartH + 4);

    // Fill area under curve
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t + chartH);
    data.forEach((val, i) => {
      const x = pad.l + barW * i + barW / 2;
      const y = pad.t + chartH - (val / maxVal) * chartH * 0.88;
      ctx.lineTo(x, y);
    });
    ctx.lineTo(pad.l + chartW, pad.t + chartH);
    ctx.closePath();
    ctx.fillStyle = color + '22';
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

    // Dots
    data.forEach((val, i) => {
      const x = pad.l + barW * i + barW / 2;
      const y = pad.t + chartH - (val / maxVal) * chartH * 0.88;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    });

    // X labels
    ctx.fillStyle = '#888'; ctx.font = '9px Poppins'; ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(data.length / 8));
    data.forEach((_, i) => {
      if (i % step === 0) {
        const x = pad.l + barW * i + barW / 2;
        ctx.fillText(i, x, H - 4);
      }
    });

    // Title
    ctx.fillStyle = '#1a2332'; ctx.font = 'bold 11px Poppins'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 14);

  }, [data, color, title]);

return(
<canvas ref={canvasRef} width={480} height={200}
      key={`${data.join(',')}|${title}`}
      style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0', width:'100%' }} />
  );
}

// ── Signal Chart ─────────────────────────────────────

// ── Signal Chart ─────────────────────────────────────
function SignalChart({ original, padded, title }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad = { l:42, r:15, t:28, b:32 };
    const chartW = W - pad.l - pad.r;
    const chartH = H - pad.t - pad.b;
    const N = padded.length;
    const maxVal = Math.max(...padded.map(Math.abs), 0.01);
    const zeroY  = pad.t + chartH / 2;
    const barW   = chartW / N;

    // Grid
    ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    }

    // Zero line
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, zeroY); ctx.lineTo(W - pad.r, zeroY); ctx.stroke();

    // Divider — original vs padded
    const divX = pad.l + (original.length / N) * chartW;
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(divX, pad.t); ctx.lineTo(divX, pad.t + chartH); ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.fillStyle = '#10b981'; ctx.font = 'bold 9px Poppins'; ctx.textAlign = 'center';
    ctx.fillText('Original', pad.l + (original.length / N) * chartW / 2, pad.t + 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('Zero Padded', divX + (chartW - (original.length / N) * chartW) / 2, pad.t + 12);

    // Stems
    padded.forEach((val, i) => {
      const x = pad.l + barW * i + barW / 2;
      const y = zeroY - (val / maxVal) * (chartH / 2) * 0.85;
      const isOriginal = i < original.length;

      ctx.strokeStyle = isOriginal ? '#10b981' : '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, zeroY); ctx.lineTo(x, y); ctx.stroke();

      ctx.fillStyle = isOriginal ? '#10b981' : '#f59e0b';
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#666'; ctx.font = '8px Poppins'; ctx.textAlign = 'center';
      ctx.fillText(i, x, H - 4);
    });

    ctx.fillStyle = '#1a2332'; ctx.font = 'bold 11px Poppins'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 14);

  }, [original, padded, title]);

  return (
  <canvas ref={canvasRef} width={480} height={200}
      key={`${original.join(',')}|${padded.join(',')}|${title}`}
      style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0', width:'100%' }} />
  );
}

// ── Simulation ───────────────────────────────────────
function ZeroPadSimulation() {
  const [inputStr,  setInputStr]  = useState('1 2 3 4');
  const [padFactor, setPadFactor] = useState(4);
  const [result,    setResult]    = useState(null);

  const compute = useCallback(() => {
    const x = inputStr.trim().split(/\s+/).map(Number).filter(v => !isNaN(v));
    if (x.length < 2) return;

    const N1 = x.length;
    const N2 = N1 * padFactor;

    const mag1 = computeDFT(x);
    const xPad = [...x, ...Array(N2 - N1).fill(0)];
    const mag2 = computeDFT(xPad);

    setResult({ x, xPad, mag1, mag2, N1, N2 });
  }, [inputStr, padFactor]);

  useEffect(() => { compute(); }, [compute]);

  return (
    <div>
      {/* Controls */}
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop:0 }}>Input & Zero Padding Control</h3>
        <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'1rem' }}>
          <div>
            <label style={{ fontSize:'0.8rem', fontWeight:600, color:'#444',
              display:'block', marginBottom:'0.4rem' }}>
              Input Sequence x[n]
            </label>
            <input value={inputStr} onChange={e => setInputStr(e.target.value)}
              placeholder="e.g. 1 2 3 4"
              style={{ width:'100%', padding:'0.65rem 0.8rem', border:'1.5px solid #e0e8f0',
                borderRadius:'8px', fontFamily:'Courier New', fontSize:'0.9rem', outline:'none' }} />
          </div>
          <div>
            <label style={{ fontSize:'0.8rem', fontWeight:600, color:'#444',
              display:'block', marginBottom:'0.4rem' }}>
              Padding Factor
            </label>
            <select value={padFactor} onChange={e => setPadFactor(Number(e.target.value))}
              style={{ width:'100%', padding:'0.65rem 0.8rem', border:'1.5px solid #e0e8f0',
                borderRadius:'8px', fontFamily:'Poppins', fontSize:'0.85rem', outline:'none' }}>
              {[2, 4, 8, 16].map(f => (
                <option key={f} value={f}>×{f} ({result ? result.N1 * f : '?'} pts)</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {result && (
        <>
          {/* Info cards */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
            <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0',
              borderRadius:'10px', padding:'1rem', textAlign:'center' }}>
              <div style={{ fontSize:'1.6rem', fontWeight:700, color:'#10b981' }}>{result.N1}</div>
              <div style={{ fontSize:'0.78rem', color:'#065f46', fontWeight:600 }}>Original N points</div>
              <div style={{ fontSize:'0.72rem', color:'#888', marginTop:'2px' }}>
                x[n] = [{result.x.join(', ')}]
              </div>
            </div>
            <div style={{ background:'#fffbeb', border:'1px solid #fde68a',
              borderRadius:'10px', padding:'1rem', textAlign:'center' }}>
              <div style={{ fontSize:'1.6rem', fontWeight:700, color:'#f59e0b' }}>{result.N2}</div>
              <div style={{ fontSize:'0.78rem', color:'#92400e', fontWeight:600 }}>
                Zero Padded ×{padFactor} points
              </div>
              <div style={{ fontSize:'0.72rem', color:'#888', marginTop:'2px' }}>
                {result.N2 - result.N1} zeros appended
              </div>
            </div>
          </div>

          {/* Signal comparison */}
          <div className="dsp-card">
            <SignalChart
              original={result.x}
              padded={result.xPad}
              title={`Signal — Original (green) vs Zero Padded (yellow) — ${result.N2} pts`}
            />
          </div>

          {/* Spectrum without padding */}
          <div className="dsp-card" style={{ border:'1.5px solid #10b981' }}>
            <SpectrumChart data={result.mag1} color="#10b981"
              title={`Without Zero Padding — ${result.N1}-point DFT (coarse)`} />
          </div>

          {/* Spectrum with padding */}
          <div className="dsp-card" style={{ border:'1.5px solid #f59e0b' }}>
            <SpectrumChart data={result.mag2} color="#f59e0b"
              title={`With Zero Padding — ${result.N2}-point DFT (smoother)`} />
          </div>

          {/* Key observations */}
          <div className="dsp-card" style={{ background:'#f0f9ff', border:'1px solid #bae6fd' }}>
            <h3 className="dsp-sub-title" style={{ marginTop:0, color:'#0369a1' }}>
              📊 Key Observations
            </h3>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.82rem' }}>
              <thead>
                <tr style={{ background:'#e0f2fe' }}>
                  {['Parameter', 'Without Padding', 'With Zero Padding'].map(h => (
                    <th key={h} style={{ padding:'0.5rem 0.8rem',
                      textAlign:'left', color:'#0369a1', fontWeight:700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['DFT Points',       `${result.N1}`,           `${result.N2}`],
                  ['Spectral Samples', `${result.N1} samples`,   `${result.N2} samples`],
                  ['Frequency Resolution', `2π/${result.N1}`,   `2π/${result.N2}`],
                  ['Appearance',        'Coarse / Jagged',        'Smooth / Interpolated'],
                  ['True Resolution',   'Original',               'Same as original'],
                  ['Zeros Added',       '0',                      `${result.N2 - result.N1}`],
                ].map(([param, without, with_], i) => (
                  <tr key={i} style={{ borderTop:'1px solid #e0e8f0' }}>
                    <td style={{ padding:'0.5rem 0.8rem', fontWeight:600, color:'#444' }}>{param}</td>
                    <td style={{ padding:'0.5rem 0.8rem', color:'#10b981', fontFamily:'Courier New' }}>{without}</td>
                    <td style={{ padding:'0.5rem 0.8rem', color:'#f59e0b', fontFamily:'Courier New' }}>{with_}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop:'0.8rem', padding:'0.6rem 1rem', background:'#fff9c4',
              borderRadius:'6px', fontSize:'0.82rem', color:'#92400e', fontWeight:500 }}>
              ⚠️ Important: Zero padding improves spectral appearance but does NOT improve true frequency resolution!
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Export ──────────────────────────────────────
export default function ZeroPadding() {
  return (
    <ExperimentLayout
      expNumber={7}
      expTitle="Zero Padding and its Effect on DFT"
      badge="DSP — Exp 7"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 7"

      aim="To illustrate the effect of zero padding on the DFT spectrum and understand how it affects spectral resolution and appearance."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Engine',
      ]}

      procedure={[
        'Enter the input sequence x[n] values',
        'Select padding factor (×2, ×4, ×8, ×16)',
        'Observe original signal and zero-padded signal',
        'Compare DFT without zero padding (coarse spectrum)',
        'Compare DFT with zero padding (smoother spectrum)',
        'Note the number of DFT points before and after padding',
        'Observe: padding improves appearance but not true resolution',
        'Try different padding factors and compare results',
        'Record observations in the comparison table',
      ]}

      theory={`**Zero Padding** means appending zeros to the end of a finite-length sequence before computing its DFT.

**Why Zero Pad?**
- To get more DFT samples (denser frequency grid)
- To make spectrum look smoother
- To use radix-2 FFT (needs power-of-2 length)

**Effect on Spectrum:**
If x[n] has N samples, zero-padding to M samples gives M-point DFT with:
- More frequency samples: denser spectral plot
- Smoother appearance: interpolated between true DFT values

**Important Distinction:**
- Zero padding improves spectral APPEARANCE (interpolation)
- Zero padding does NOT improve true frequency RESOLUTION
- True resolution depends only on original signal length N

**Frequency Resolution:**
- Without padding: Δf = fs/N
- With M-point padding: Δf = fs/M (appears better, but same true resolution)

**Applications:**
- Achieving power-of-2 length for FFT
- Smoother spectral plots for display
- Frequency interpolation
- Overlap-add and overlap-save filtering`}

      pretest={[
        { q:'Zero padding means?', opts:['Removing zeros','Appending zeros','Multiplying by zero','Dividing by zero'], ans:1 },
        { q:'Zero padding improves spectral?', opts:['True resolution','Appearance only','Signal energy','Noise'], ans:1 },
        { q:'Main reason to zero pad for FFT?', opts:['Increase energy','Get power-of-2 length','Reduce noise','Change frequency'], ans:1 },
        { q:'After zero padding N to M points, DFT gives?', opts:['N samples','M samples','N+M samples','N-M samples'], ans:1 },
        { q:'True frequency resolution depends on?', opts:['Padding length','Original signal length','DFT points','Sampling rate only'], ans:1 },
      ]}

      simulation={<ZeroPadSimulation />}

      posttest={[
        { q:'Zero padding from N to 4N points gives how many DFT samples?', opts:['N','2N','4N','N/4'], ans:2 },
        { q:'Zero padding does NOT improve?', opts:['Spectral smoothness','Peak visibility','True resolution','Plot appearance'], ans:2 },
        { q:'Frequency resolution formula is?', opts:['fs×N','fs/N','N/fs','1/fs'], ans:1 },
        { q:'Zero padding is used before FFT to achieve?', opts:['Odd length','Power-of-2 length','Prime length','Any length'], ans:1 },
        { q:'Adding zeros changes?', opts:['Signal information','Signal length only','Both','Neither'], ans:1 },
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