import React, { useState, useEffect, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';

// ── Butterworth Filter Design ────────────────────────
function butterworthMagnitude(omega, omegaC, order, filterType) {
  const ratio = omega / omegaC;
  const mag = 1 / Math.sqrt(1 + Math.pow(ratio, 2 * order));
  return filterType === 'lpf' ? mag : 1 - mag;
}

function computeResponse(omegaC, order, filterType) {
  const N = 512;
  const mag = [], phase = [], omega = [];
  for (let k = 0; k < N; k++) {
    const w = (k / N) * Math.PI;
    omega.push(w);
    const m = butterworthMagnitude(w, omegaC, order, filterType);
    mag.push(m);
    // Approximate phase
    const phaseVal = -order * Math.atan(Math.pow(w / omegaC, order));
    phase.push(filterType === 'lpf' ? phaseVal : -phaseVal);
  }
  return { mag, phase, omega };
}

// ── Chart ────────────────────────────────────────────
function ResponseChart({ magData, phaseData, omegaC, filterType, order }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !magData.length) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad = { l:45, r:20, t:28, b:35 };
    const chartW = W - pad.l - pad.r;
    const halfH  = (H - pad.t - pad.b) / 2 - 5;
    const gap    = 15;

    const drawPlot = (data, yOffset, color, label, maxVal) => {
      // Grid
      ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const y = yOffset + (halfH / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      }

      // Cutoff line
      const cutoffX = pad.l + (omegaC / Math.PI) * chartW;
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(cutoffX, yOffset); ctx.lineTo(cutoffX, yOffset + halfH); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f59e0b'; ctx.font = '9px Poppins'; ctx.textAlign = 'center';
      ctx.fillText('ωc', cutoffX, yOffset + halfH + 12);

      // Label
      ctx.fillStyle = '#555'; ctx.font = 'bold 10px Poppins'; ctx.textAlign = 'left';
      ctx.fillText(label, pad.l + 5, yOffset + 14);

      // Y labels
      ctx.fillStyle = '#888'; ctx.font = '8px Poppins'; ctx.textAlign = 'right';
      ctx.fillText(maxVal.toFixed(1), pad.l - 3, yOffset + 5);
      ctx.fillText('0', pad.l - 3, yOffset + halfH + 4);

      // Fill
      const absData = data.map(Math.abs);
      const aMax = Math.max(...absData, 0.01);
      ctx.beginPath();
      ctx.moveTo(pad.l, yOffset + halfH);
      absData.forEach((val, i) => {
        const x = pad.l + (i / (absData.length - 1)) * chartW;
        const y = yOffset + halfH - (val / aMax) * halfH * 0.88;
        ctx.lineTo(x, y);
      });
      ctx.lineTo(W - pad.r, yOffset + halfH);
      ctx.closePath();
      ctx.fillStyle = color + '18';
      ctx.fill();

      // Line
      ctx.strokeStyle = color; ctx.lineWidth = 2.5;
      ctx.beginPath();
      absData.forEach((val, i) => {
        const x = pad.l + (i / (absData.length - 1)) * chartW;
        const y = yOffset + halfH - (val / aMax) * halfH * 0.88;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();

      // -3dB point marker
      const mag3db = 1 / Math.sqrt(2);
      const y3db   = yOffset + halfH - (mag3db / aMax) * halfH * 0.88;
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pad.l, y3db); ctx.lineTo(W - pad.r, y3db); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ef4444'; ctx.font = '8px Poppins'; ctx.textAlign = 'left';
      ctx.fillText('-3dB', W - pad.r + 2, y3db + 3);
    };

    drawPlot(magData,   pad.t,              '#3b82f6', 'Magnitude Response', 1);
    drawPlot(phaseData, pad.t + halfH + gap,'#8b5cf6', 'Phase Response (rad)', Math.max(...phaseData.map(Math.abs), 0.01));

    // X axis labels
    ctx.fillStyle = '#888'; ctx.font = '9px Poppins'; ctx.textAlign = 'center';
    ['0', 'π/4', 'π/2', '3π/4', 'π'].forEach((label, i) => {
      const x = pad.l + (i / 4) * chartW;
      ctx.fillText(label, x, H - 4);
    });

    // Title
    const title = `Butterworth ${filterType === 'lpf' ? 'LPF' : 'HPF'} — Order=${order}, ωc=${omegaC.toFixed(2)}`;
    ctx.fillStyle = '#1a2332'; ctx.font = 'bold 11px Poppins'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 14);

  }, [magData, phaseData, omegaC, filterType, order]);

   return (
    <canvas ref={canvasRef} width={520} height={320}
      key={`${magData.join(',')}|${omegaC}|${filterType}|${order}`}
      style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0', width:'100%' }} />
  );
}

// ── dB Chart ─────────────────────────────────────────
function DBChart({ magData, omegaC, filterType }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !magData.length) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad  = { l:50, r:20, t:28, b:35 };
    const chartW = W - pad.l - pad.r;
    const chartH = H - pad.t - pad.b;

    const dbData = magData.map(m => 20 * Math.log10(Math.max(m, 1e-10)));
    const minDb  = -60, maxDb = 5;

    // Grid
    [-60,-40,-20,-3,0].forEach(db => {
      const y = pad.t + ((maxDb - db) / (maxDb - minDb)) * chartH;
      ctx.strokeStyle = db === -3 ? '#ef444455' : '#e0e8f0';
      ctx.lineWidth = db === -3 ? 1.5 : 0.5;
      ctx.setLineDash(db === -3 ? [4,3] : []);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = db === -3 ? '#ef4444' : '#888';
      ctx.font = '8px Poppins'; ctx.textAlign = 'right';
      ctx.fillText(`${db}dB`, pad.l - 3, y + 3);
    });

    // Cutoff line
    const cutoffX = pad.l + (omegaC / Math.PI) * chartW;
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.5; ctx.setLineDash([4,3]);
    ctx.beginPath(); ctx.moveTo(cutoffX, pad.t); ctx.lineTo(cutoffX, pad.t + chartH); ctx.stroke();
    ctx.setLineDash([]);

    // Line
    ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    dbData.forEach((val, i) => {
      const x = pad.l + (i / (dbData.length - 1)) * chartW;
      const y = pad.t + ((maxDb - Math.max(val, minDb)) / (maxDb - minDb)) * chartH;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();

    // X labels
    ctx.fillStyle = '#888'; ctx.font = '9px Poppins'; ctx.textAlign = 'center';
    ['0', 'π/4', 'π/2', '3π/4', 'π'].forEach((label, i) => {
      const x = pad.l + (i / 4) * chartW;
      ctx.fillText(label, x, H - 4);
    });

    ctx.fillStyle = '#1a2332'; ctx.font = 'bold 11px Poppins'; ctx.textAlign = 'center';
    ctx.fillText('Magnitude Response in dB', W / 2, 14);

  }, [magData, omegaC, filterType]);

  return (
       <canvas ref={canvasRef} width={520} height={220}
      key={`${magData.join(',')}|${omegaC}|${filterType}`}
      style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0', width:'100%' }} />
  );
}

// ── Simulation ───────────────────────────────────────
function ButterworthSimulation() {
  const [filterType, setFilterType] = useState('lpf');
  const [order,      setOrder]      = useState(2);
  const [omegaC,     setOmegaC]     = useState(Math.PI / 2);
  const [result,     setResult]     = useState(null);

  const compute = useCallback(() => {
    const { mag, phase } = computeResponse(omegaC, order, filterType);
    const mag3db  = 1 / Math.sqrt(2);
    const idx3db  = mag.findIndex(m => m <= mag3db);
    const omega3db = idx3db >= 0 ? (idx3db / 512) * Math.PI : omegaC;

    const passband = filterType === 'lpf'
      ? mag.slice(0, Math.floor(omegaC / Math.PI * 512)).reduce((a,b) => a+b, 0) /
        Math.floor(omegaC / Math.PI * 512)
      : mag.slice(Math.floor(omegaC / Math.PI * 512)).reduce((a,b) => a+b, 0) /
        (512 - Math.floor(omegaC / Math.PI * 512));

    setResult({ mag, phase, omega3db, passband });
  }, [filterType, order, omegaC]);

  useEffect(() => { compute(); }, [compute]);

  return (
    <div>
      {/* Controls */}
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop:0 }}>Filter Design Parameters</h3>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'1rem' }}>

          {/* Filter Type */}
          <div>
            <label style={{ fontSize:'0.8rem', fontWeight:600, color:'#444',
              display:'block', marginBottom:'0.5rem' }}>Filter Type</label>
            <div style={{ display:'flex', gap:'0.5rem' }}>
              {[['lpf','LPF'],['hpf','HPF']].map(([val, label]) => (
                <button key={val} onClick={() => setFilterType(val)}
                  style={{
                    flex:1, padding:'0.5rem',
                    background: filterType === val ? '#0066ff' : 'white',
                    color: filterType === val ? 'white' : '#0066ff',
                    border: '1.5px solid #0066ff',
                    borderRadius: '8px',
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: '0.85rem', fontWeight: 700,
                    cursor: 'pointer'
                  }}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Order */}
          <div>
            <label style={{ fontSize:'0.8rem', fontWeight:600, color:'#444',
              display:'block', marginBottom:'0.4rem' }}>
              Filter Order: <span style={{ color:'#0066ff' }}>{order}</span>
            </label>
            <input type="range" min="1" max="10" step="1" value={order}
              onChange={e => setOrder(Number(e.target.value))}
              style={{ width:'100%', accentColor:'#0066ff' }} />
            <div style={{ display:'flex', justifyContent:'space-between',
              fontSize:'0.7rem', color:'#888' }}>
              <span>1 (gentle)</span><span>10 (sharp)</span>
            </div>
          </div>

          {/* Cutoff */}
          <div>
            <label style={{ fontSize:'0.8rem', fontWeight:600, color:'#444',
              display:'block', marginBottom:'0.4rem' }}>
              Cutoff ωc: <span style={{ color:'#f59e0b' }}>{omegaC.toFixed(2)} rad</span>
            </label>
            <input type="range" min="0.1" max={Math.PI - 0.1} step="0.05"
              value={omegaC}
              onChange={e => setOmegaC(parseFloat(e.target.value))}
              style={{ width:'100%', accentColor:'#f59e0b' }} />
            <div style={{ display:'flex', justifyContent:'space-between',
              fontSize:'0.7rem', color:'#888' }}>
              <span>0.1</span><span>π/2</span><span>π</span>
            </div>
          </div>
        </div>
      </div>

      {result && (
        <>
          {/* Info cards */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'0.8rem' }}>
            {[
              { label:'Filter Type',  value: filterType === 'lpf' ? '🔵 LPF' : '🔴 HPF', color:'#0066ff' },
              { label:'Order',        value: order,                                          color:'#7c3aed' },
              { label:'Cutoff ωc',    value: omegaC.toFixed(3),                             color:'#f59e0b' },
              { label:'Roll-off',     value: `${20 * order} dB/dec`,                        color:'#10b981' },
            ].map((card, i) => (
              <div key={i} style={{ background:'white', border:`1.5px solid ${card.color}22`,
                borderRadius:'10px', padding:'0.8rem', textAlign:'center' }}>
                <div style={{ fontSize:'1.2rem', fontWeight:700, color:card.color }}>{card.value}</div>
                <div style={{ fontSize:'0.72rem', color:'#888', marginTop:'2px' }}>{card.label}</div>
              </div>
            ))}
          </div>

          {/* Response Chart */}
          <div className="dsp-card">
            <ResponseChart
              magData={result.mag}
              phaseData={result.phase}
              omegaC={omegaC}
              filterType={filterType}
              order={order}
            />
          </div>

          {/* dB Chart */}
          <div className="dsp-card">
            <DBChart magData={result.mag} omegaC={omegaC} filterType={filterType} />
          </div>

          {/* Preset examples */}
          <div className="dsp-card">
            <h3 className="dsp-sub-title" style={{ marginTop:0 }}>💡 Try These Presets</h3>
            <div style={{ display:'flex', gap:'0.7rem', flexWrap:'wrap' }}>
              {[
                { label:'1st Order LPF', order:1, fc: Math.PI/2, type:'lpf' },
                { label:'2nd Order LPF', order:2, fc: Math.PI/2, type:'lpf' },
                { label:'5th Order LPF', order:5, fc: Math.PI/2, type:'lpf' },
                { label:'1st Order HPF', order:1, fc: Math.PI/2, type:'hpf' },
                { label:'5th Order HPF', order:5, fc: Math.PI/2, type:'hpf' },
                { label:'Ideal-like',    order:10, fc: Math.PI/2, type:'lpf' },
              ].map((preset, i) => (
                <button key={i}
                  onClick={() => { setOrder(preset.order); setOmegaC(preset.fc); setFilterType(preset.type); }}
                  style={{
                    padding:'0.4rem 0.9rem',
                    background:'white', color:'#1a5276',
                    border:'1.5px solid #bee3f8',
                    borderRadius:'20px',
                    fontFamily:'Poppins,sans-serif',
                    fontSize:'0.75rem', fontWeight:600,
                    cursor:'pointer', transition:'all 0.2s'
                  }}
                  onMouseEnter={e => { e.target.style.background='#1a5276'; e.target.style.color='white'; }}
                  onMouseLeave={e => { e.target.style.background='white'; e.target.style.color='#1a5276'; }}>
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Observations */}
          <div className="dsp-card" style={{ background:'#f0f9ff', border:'1px solid #bae6fd' }}>
            <h3 className="dsp-sub-title" style={{ marginTop:0, color:'#0369a1' }}>
              📊 Observations
            </h3>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.82rem' }}>
              <thead>
                <tr style={{ background:'#e0f2fe' }}>
                  {['Parameter','Value'].map(h => (
                    <th key={h} style={{ padding:'0.5rem 0.8rem', textAlign:'left', color:'#0369a1' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Filter Type',        filterType === 'lpf' ? 'Low Pass Filter' : 'High Pass Filter'],
                  ['Filter Order (n)',    order],
                  ['Cutoff Frequency',   `${omegaC.toFixed(3)} rad/sample`],
                  ['Roll-off Rate',      `${20 * order} dB/decade`],
                  ['At ωc, |H| =',       `${(1/Math.sqrt(2)).toFixed(4)} (≈ -3dB)`],
                  ['Passband flatness',  'Maximally flat (Butterworth property)'],
                  ['Filter response',    order === 1 ? 'Gradual roll-off' : order >= 5 ? 'Sharp roll-off' : 'Moderate roll-off'],
                ].map(([label, val], i) => (
                  <tr key={i} style={{ borderTop:'1px solid #e0e8f0' }}>
                    <td style={{ padding:'0.5rem 0.8rem', fontWeight:600, color:'#444' }}>{label}</td>
                    <td style={{ padding:'0.5rem 0.8rem', color:'#0066ff', fontWeight:600 }}>{val}</td>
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
export default function ButterworthFilter() {
  return (
    <ExperimentLayout
      expNumber={8}
      expTitle="Butterworth Low Pass and High Pass Filter"
      badge="DSP — Exp 8"
      breadcrumb="Electronics » Digital Signal Processing » Experiment 8"

      aim="To design Butterworth Low Pass Filter (LPF) and High Pass Filter (HPF) and study their magnitude and phase responses for different orders and cutoff frequencies."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'JavaScript DSP Filter Design Engine',
      ]}

      procedure={[
        'Select filter type — LPF (Low Pass) or HPF (High Pass)',
        'Set filter order using the slider (1 to 10)',
        'Set cutoff frequency ωc using the slider',
        'Observe magnitude response — top plot',
        'Observe phase response — bottom plot',
        'Observe dB plot and note -3dB point',
        'Increase filter order and observe sharper roll-off',
        'Try preset examples (1st, 2nd, 5th order)',
        'Record observations — roll-off rate = 20n dB/decade',
      ]}

      theory={`The **Butterworth filter** is a type of signal processing filter designed to have a frequency response that is as flat as possible in the passband. It is also called a **maximally flat magnitude filter**.

**Transfer Function:**
|H(jω)|² = 1 / (1 + (ω/ωc)^(2n))

Where:
- n = filter order
- ωc = cutoff frequency (−3dB point)

**Key Characteristics:**
- At ω = ωc: |H| = 1/√2 ≈ 0.707 (-3dB point)
- Higher order → sharper transition band
- Roll-off rate = 20n dB/decade (or 6n dB/octave)
- Maximally flat passband — no ripple

**LPF vs HPF:**
- Low Pass Filter (LPF): passes frequencies below ωc
- High Pass Filter (HPF): passes frequencies above ωc

**Order Effect:**
- n=1: Gradual -20 dB/decade roll-off
- n=2: -40 dB/decade roll-off
- n=5: -100 dB/decade (near ideal)
- n→∞: Ideal brick-wall filter

**Stability:** All poles of Butterworth filter lie on left half of s-plane, ensuring stability.`}

      pretest={[
        { q:'Butterworth filter passband is?', opts:['Rippled','Maximally flat','Equiripple','Random'], ans:1 },
        { q:'At cutoff frequency, magnitude drops by?', opts:['1dB','3dB','6dB','10dB'], ans:1 },
        { q:'Roll-off rate for nth order Butterworth?', opts:['10n dB/dec','20n dB/dec','40n dB/dec','6n dB/dec'], ans:1 },
        { q:'Higher filter order means?', opts:['Gradual roll-off','Sharper roll-off','No roll-off','Flat response'], ans:1 },
        { q:'LPF passes frequencies?', opts:['Above ωc','Below ωc','All','None'], ans:1 },
      ]}

      simulation={<ButterworthSimulation />}

      posttest={[
        { q:'At ωc, |H(jωc)| = ?', opts:['1','0','1/√2','√2'], ans:2 },
        { q:'2nd order Butterworth roll-off is?', opts:['20 dB/dec','40 dB/dec','60 dB/dec','80 dB/dec'], ans:1 },
        { q:'Butterworth filter has no ripple in?', opts:['Stopband','Passband','Transition band','All bands'], ans:1 },
        { q:'Ideal brick-wall filter is achieved when order?', opts:['n=1','n=2','n=5','n→∞'], ans:3 },
        { q:'HPF passes frequencies?', opts:['Below ωc','Above ωc','Equal to ωc','None'], ans:1 },
      ]}

      references={[
        'Proakis & Manolakis — Digital Signal Processing',
        'Oppenheim & Schafer — Discrete-Time Signal Processing',
        'Schaumann & Van Valkenburg — Design of Analog Filters',
        'GHRCE DSP Lab Manual — Electronics Department',
      ]}

      contributors={[
        'Prof. B. Patil — GHRCE Electronics Department',
        'Virtual Lab Team — GHRCE Nagpur',
      ]}
    />
  );
}