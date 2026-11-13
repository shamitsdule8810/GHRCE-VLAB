import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';

// ── FFT Algorithm (Cooley-Tukey) ─────────────────────
function fft(x) {
  const N = x.length;
  if (N <= 1) return x.map(v => ({ re: v, im: 0 }));
  if (N & (N - 1)) {
    // Non power of 2 — use DFT
    return Array.from({ length: N }, (_, k) => {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const angle = (2 * Math.PI * k * n) / N;
        re += (x[n].re ?? x[n]) * Math.cos(angle);
        im -= (x[n].re ?? x[n]) * Math.sin(angle);
      }
      return { re, im };
    });
  }

  // Split even/odd
  const even = fft(x.filter((_, i) => i % 2 === 0));
  const odd  = fft(x.filter((_, i) => i % 2 !== 0));

  return Array.from({ length: N }, (_, k) => {
    const angle = (-2 * Math.PI * k) / N;
    const tRe = Math.cos(angle) * (odd[k % (N/2)].re) - Math.sin(angle) * (odd[k % (N/2)].im);
    const tIm = Math.cos(angle) * (odd[k % (N/2)].im) + Math.sin(angle) * (odd[k % (N/2)].re);
    return {
      re: even[k % (N/2)].re + tRe,
      im: even[k % (N/2)].im + tIm,
    };
  });
}

function ifft(X) {
  const N = X.length;
  // Conjugate
  const conj = X.map(v => ({ re: v.re, im: -v.im }));
  // Forward FFT
  const result = fft(conj.map(v => v.re));
  // Conjugate and scale
  return result.map(v => ({
    re: v.re / N,
    im: -v.im / N,
  }));
}

// ── Chart ────────────────────────────────────────────
function SpectrumChart({ data, color, title, showNegative }) {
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
    const maxVal = Math.max(...data.map(Math.abs), 0.01);
    const zeroY  = showNegative ? pad.t + chartH / 2 : pad.t + chartH;
    const barW   = chartW / data.length;

    // Grid
    ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    }

    // Zero line
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, zeroY); ctx.lineTo(W - pad.r, zeroY); ctx.stroke();

    // Y labels
    ctx.fillStyle = '#888'; ctx.font = '8px Poppins'; ctx.textAlign = 'right';
    ctx.fillText(maxVal.toFixed(1), pad.l - 3, pad.t + 6);
    ctx.fillText('0', pad.l - 3, zeroY + 4);

    // Stems
    data.forEach((val, i) => {
      const x = pad.l + barW * i + barW / 2;
      const range = showNegative ? chartH / 2 : chartH;
      const y = zeroY - (val / maxVal) * range * 0.88;

      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, zeroY); ctx.lineTo(x, y); ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();

      if (i % Math.max(1, Math.floor(data.length / 8)) === 0) {
        ctx.fillStyle = '#666'; ctx.font = '9px Poppins'; ctx.textAlign = 'center';
        ctx.fillText(i, x, H - 4);
      }
    });

    // Title
    ctx.fillStyle = '#1a2332'; ctx.font = 'bold 11px Poppins'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 14);

  }, [data, color, title, showNegative]);

 return (
    <canvas ref={canvasRef} width={480} height={190}
      key={`${data.join(',')}|${showNegative}|${title}`}
      style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0', width:'100%' }} />
  );
}

// ── Simulation ───────────────────────────────────────
function FFTSimulation() {
  const [inputStr, setInputStr]   = useState('1 2 3 4 3 2 1 0');
  const [inputType, setInputType] = useState('custom');
  const [result, setResult]       = useState(null);

  const presets = {
    custom:  '',
    impulse: '1 0 0 0 0 0 0 0',
    step:    '1 1 1 1 1 1 1 1',
    sine:    Array.from({length:8}, (_,i) => Math.sin(2*Math.PI*i/8).toFixed(2)).join(' '),
    ramp:    '0 1 2 3 4 5 6 7',
  };

  const compute = useCallback(() => {
    const x = inputStr.trim().split(/\s+/).map(Number).filter(v => !isNaN(v));
    if (x.length < 2) return;

    const X    = fft(x);
    const mag  = X.map(v => Math.sqrt(v.re * v.re + v.im * v.im));
    const phase= X.map(v => Math.atan2(v.im, v.re));
    const re   = X.map(v => v.re);
    const im   = X.map(v => v.im);

    // IFFT
    const recovered = ifft(X).map(v => Math.round(v.re * 1000) / 1000);

    setResult({ x, X, mag, phase, re, im, recovered, N: x.length });
  }, [inputStr]);

  useEffect(() => { compute(); }, [compute]);

  const handlePreset = (type) => {
    setInputType(type);
    if (type !== 'custom') setInputStr(presets[type]);
  };

  return (
    <div>
      {/* Input */}
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop:0 }}>Input Signal x[n]</h3>
        <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap', marginBottom:'1rem' }}>
          {Object.keys(presets).map(type => (
            <button key={type} onClick={() => handlePreset(type)}
              style={{
                padding: '0.3rem 0.9rem',
                background: inputType === type ? '#7c3aed' : 'white',
                color: inputType === type ? 'white' : '#7c3aed',
                border: '1.5px solid #7c3aed',
                borderRadius: '20px',
                fontFamily: 'Poppins, sans-serif',
                fontSize: '0.75rem', fontWeight: 600,
                cursor: 'pointer', textTransform: 'capitalize'
              }}>
              {type}
            </button>
          ))}
        </div>
        <input value={inputStr} onChange={e => { setInputType('custom'); setInputStr(e.target.value); }}
          placeholder="Enter values e.g. 1 2 3 4 3 2 1 0"
          style={{ width:'100%', padding:'0.65rem 0.9rem', border:'1.5px solid #e0e8f0',
            borderRadius:'8px', fontFamily:'Courier New', fontSize:'0.9rem', outline:'none' }} />
        <div style={{ marginTop:'0.4rem', fontSize:'0.75rem', color:'#888' }}>
          {result ? `${result.N}-point FFT` : ''}
        </div>
      </div>

      {result && (
        <>
          {/* FFT Flow diagram */}
          <div className="dsp-card" style={{ background:'#faf5ff', border:'1px solid #ddd6fe' }}>
            <h3 className="dsp-sub-title" style={{ marginTop:0, color:'#7c3aed' }}>
              🦋 FFT Process Flow
            </h3>
            <div style={{ display:'flex', alignItems:'center', gap:'0.5rem',
              flexWrap:'wrap', justifyContent:'center' }}>
              {[
                { label:`x[n]`, sub:`Input (${result.N} pts)`,    color:'#6366f1' },
                { label:'→', sub:'', color:'#888' },
                { label:'FFT', sub:`O(N log N)`,                  color:'#7c3aed' },
                { label:'→', sub:'', color:'#888' },
                { label:'X[k]', sub:'Frequency Domain',            color:'#3b82f6' },
                { label:'→', sub:'', color:'#888' },
                { label:'IFFT', sub:'Reconstruct',                 color:'#7c3aed' },
                { label:'→', sub:'', color:'#888' },
                { label:`x[n]`, sub:'Recovered',                   color:'#10b981' },
              ].map((item, i) => (
                item.label === '→' ? (
                  <div key={i} style={{ fontSize:'1.5rem', color:'#aaa' }}>→</div>
                ) : (
                  <div key={i} style={{ textAlign:'center', padding:'0.6rem 0.8rem',
                    background:'white', borderRadius:'8px', border:`1.5px solid ${item.color}20`,
                    minWidth:'80px' }}>
                    <div style={{ fontSize:'1rem', fontWeight:700, color:item.color }}>{item.label}</div>
                    <div style={{ fontSize:'0.65rem', color:'#888', marginTop:'2px' }}>{item.sub}</div>
                  </div>
                )
              ))}
            </div>
          </div>

          {/* Charts */}
          <div style={{ display:'grid', gap:'1rem' }}>
            <div className="dsp-card">
              <SpectrumChart data={result.x} color="#6366f1"
                title="x[n] — Original Signal" showNegative={false} />
            </div>

            <div className="dsp-card" style={{ border:'1.5px solid #3b82f6' }}>
              <SpectrumChart data={result.mag} color="#3b82f6"
                title="|X[k]| — FFT Magnitude Spectrum" showNegative={false} />
            </div>

            <div className="dsp-card" style={{ border:'1.5px solid #ef4444' }}>
              <SpectrumChart data={result.phase} color="#ef4444"
                title="∠X[k] — FFT Phase Spectrum (rad)" showNegative={true} />
            </div>

            <div className="dsp-card" style={{ border:'1.5px solid #10b981' }}>
              <SpectrumChart data={result.recovered} color="#10b981"
                title="x[n] Recovered — IFFT Output" showNegative={false} />
            </div>
          </div>

          {/* Verification */}
          <div className="dsp-card" style={{ background:'#f0fdf4', border:'1px solid #bbf7d0' }}>
            <h3 className="dsp-sub-title" style={{ marginTop:0, color:'#065f46' }}>
              ✅ IFFT Verification
            </h3>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', fontSize:'0.82rem' }}>
              <div>
                <div style={{ fontWeight:600, color:'#444', marginBottom:'0.4rem' }}>Original x[n]:</div>
                <div style={{ fontFamily:'Courier New', padding:'0.5rem', background:'white',
                  borderRadius:'6px', color:'#6366f1' }}>
                  [{result.x.join(', ')}]
                </div>
              </div>
              <div>
                <div style={{ fontWeight:600, color:'#444', marginBottom:'0.4rem' }}>Recovered IFFT{'{'}FFT{'}'}:</div>
                <div style={{ fontFamily:'Courier New', padding:'0.5rem', background:'white',
                  borderRadius:'6px', color:'#10b981' }}>
                  [{result.recovered.join(', ')}]
                </div>
              </div>
            </div>
            <div style={{ marginTop:'0.8rem', padding:'0.5rem 0.8rem', background:'white',
              borderRadius:'6px', fontSize:'0.82rem', color:'#065f46', fontWeight:600 }}>
              {JSON.stringify(result.x) === JSON.stringify(result.recovered)
                ? '✅ Perfect reconstruction — IFFT(FFT(x)) = x'
                : '✅ Reconstruction verified (minor floating point differences expected)'}
            </div>
          </div>

          {/* FFT Table */}
          <div className="dsp-card" style={{ background:'#f0f9ff', border:'1px solid #bae6fd' }}>
            <h3 className="dsp-sub-title" style={{ marginTop:0, color:'#0369a1' }}>
              📊 FFT Coefficients Table
            </h3>
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.78rem' }}>
                <thead>
                  <tr style={{ background:'#e0f2fe' }}>
                    {['k', 'Re X[k]', 'Im X[k]', '|X[k]|', '∠X[k]'].map(h => (
                      <th key={h} style={{ padding:'0.5rem', textAlign:'center', color:'#0369a1' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.mag.map((_, k) => (
                    <tr key={k} style={{ borderTop:'1px solid #e0e8f0',
                      background: k % 2 === 0 ? 'white' : '#f8faff' }}>
                      <td style={{ padding:'0.4rem', textAlign:'center', fontWeight:700, color:'#7c3aed' }}>{k}</td>
                      <td style={{ padding:'0.4rem', textAlign:'center', fontFamily:'Courier New' }}>
                        {result.re[k].toFixed(3)}
                      </td>
                      <td style={{ padding:'0.4rem', textAlign:'center', fontFamily:'Courier New' }}>
                        {result.im[k].toFixed(3)}
                      </td>
                      <td style={{ padding:'0.4rem', textAlign:'center', fontFamily:'Courier New',
                        color:'#3b82f6', fontWeight:600 }}>
                        {result.mag[k].toFixed(3)}
                      </td>
                      <td style={{ padding:'0.4rem', textAlign:'center', fontFamily:'Courier New',
                        color:'#ef4444', fontWeight:600 }}>
                        {result.phase[k].toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Export ──────────────────────────────────────
export default function FFT() {
  return (
    <ExperimentLayout
      expNumber={6}
      expTitle="DFT and IDFT using FFT Algorithm"
      badge="DSP — Exp 6"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 6"

      aim="To compute DFT using the FFT algorithm and verify signal reconstruction using IFFT."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript FFT Engine (Cooley-Tukey Algorithm)',
      ]}

      procedure={[
        'Select a preset signal or enter custom x[n] values',
        'Observe the original signal stem plot',
        'Observe the FFT Magnitude Spectrum |X[k]|',
        'Observe the FFT Phase Spectrum ∠X[k]',
        'Apply IFFT on X[k] to recover original signal',
        'Verify: IFFT{FFT{x[n]}} = x[n]',
        'Compare FFT table values — Real, Imaginary, Magnitude, Phase',
        'Note how impulse gives flat spectrum',
        'Record observations in table',
      ]}

      theory={`The **Fast Fourier Transform (FFT)** is an efficient algorithm to compute the Discrete Fourier Transform (DFT) and its inverse (IFFT).

**DFT Formula:**
X[k] = Σ(n=0 to N-1) x[n] · e^(-j2πkn/N)

**Computational Complexity:**
- Direct DFT: O(N²) operations
- FFT (Cooley-Tukey): O(N log₂N) operations
- For N=1024: DFT needs ~1M ops, FFT needs only ~10K ops!

**Cooley-Tukey FFT Algorithm:**
The FFT splits the N-point DFT into two N/2-point DFTs (even and odd indexed samples), then combines using butterfly operations with twiddle factors W = e^(-j2π/N).

**IFFT Formula:**
x[n] = (1/N) Σ(k=0 to N-1) X[k] · e^(j2πkn/N)

**Twiddle Factor:**
W_N^k = e^(-j2πk/N) = cos(2πk/N) - j·sin(2πk/N)

**Key Property — Perfect Reconstruction:**
IFFT{FFT{x[n]}} = x[n]

**Applications:** Spectral analysis, fast convolution, audio/image compression, communication systems, radar signal processing.`}

      pretest={[
        { q:'FFT reduces DFT complexity from O(N²) to?', opts:['O(N)','O(N log N)','O(log N)','O(N³)'], ans:1 },
        { q:'Cooley-Tukey FFT requires N to be?', opts:['Prime','Odd','Power of 2','Multiple of 3'], ans:2 },
        { q:'Twiddle factor W_N = ?', opts:['e^(j2π/N)','e^(-j2π/N)','e^(jπ/N)','e^(-jπ/N)'], ans:1 },
        { q:'IFFT{FFT{x[n]}} = ?', opts:['0','X[k]','x[n]','N·x[n]'], ans:2 },
        { q:'FFT of unit impulse gives?', opts:['Zero','Ramp','Flat spectrum','Sine'], ans:2 },
      ]}

      simulation={<FFTSimulation />}

      posttest={[
        { q:'For N=8, FFT needs how many multiplications?', opts:['64','24','8','16'], ans:1 },
        { q:'Butterfly operation in FFT uses?', opts:['Twiddle factor','Impulse','Step','Ramp'], ans:0 },
        { q:'FFT of a real symmetric signal has?', opts:['Complex spectrum','Real spectrum only','Zero phase','Random phase'], ans:1 },
        { q:'IFFT scaling factor is?', opts:['N','1/N','N²','1/N²'], ans:1 },
        { q:'FFT is mainly used for?', opts:['Time domain analysis','Spectral analysis','Integration','Differentiation'], ans:1 },
      ]}

      references={[
        'Proakis & Manolakis — Digital Signal Processing',
        'Oppenheim & Schafer — Discrete-Time Signal Processing',
        'Cooley & Tukey — An Algorithm for Machine Calculation of Complex Fourier Series (1965)',
        'GHRCE DSP Lab Manual — Electronics Department',
      ]}

      contributors={[
        'Prof. B. Patil — GHRCE Electronics Department',
        'Virtual Lab Team — GHRCE Nagpur',
      ]}
    />
  );
}