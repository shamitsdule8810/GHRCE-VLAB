import React, { useState, useEffect, useRef } from 'react';
import '../../../../styles/electronics/DSPExperiment.css';

const sections = ['Aim','Theory','Pretest','Simulation','Posttest','References'];

const pretest = [
  { q:'What is a discrete-time signal?', opts:['Defined at all time instants','Defined only at integer values','Analog signal','Continuous signal'], ans:1 },
  { q:'Unit impulse δ[n] equals 1 when:', opts:['n>0','n<0','n=0','n=1'], ans:2 },
  { q:'Which MATLAB function plots discrete signals?', opts:['plot()','bar()','stem()','hist()'], ans:2 },
  { q:'Exponential x[n]=aⁿ decays when:', opts:['|a|>1','|a|=1','|a|<1','a=0'], ans:2 },
  { q:'Unit step u[n] equals 1 when:', opts:['n<0','n≥0','n=0','n>1'], ans:1 },
];

const posttest = [
  { q:'Ramp sequence r[n] is defined as:', opts:['n·u[n]','u[n]','δ[n]','aⁿ'], ans:0 },
  { q:'Discrete sinusoid is periodic when ω₀ is:', opts:['Any value','Rational multiple of 2π','Irrational','Zero'], ans:1 },
  { q:'δ[n] and u[n] are related by:', opts:['δ[n]=u[n]+u[n-1]','δ[n]=u[n]-u[n-1]','u[n]=δ[n]-δ[n-1]','No relation'], ans:1 },
  { q:'If a=-0.8, exponential sequence:', opts:['Decays only','Grows','Alternates and decays','Stays constant'], ans:2 },
  { q:'Foundation of DSP systems are:', opts:['Analog signals','Discrete-time signals','Continuous signals','Random signals'], ans:1 },
];

function generateSignal(type, n) {
  return n.map(i => {
    if (type === 'impulse')     return i === 0 ? 1 : 0;
    if (type === 'step')        return i >= 0 ? 1 : 0;
    if (type === 'ramp')        return i >= 0 ? i : 0;
    if (type === 'sine')        return Math.sin(0.2 * Math.PI * i);
    if (type === 'cosine')      return Math.cos(0.2 * Math.PI * i);
    if (type === 'exponential') return i >= 0 ? Math.pow(0.8, i) : 0;
    return 0;
  });
}

function StemChart({ data, n, color, title }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad = { l:35, r:15, t:30, b:35 };
    const chartW = W - pad.l - pad.r;
    const chartH = H - pad.t - pad.b;

    const maxVal = Math.max(...data.map(Math.abs), 1);
    const zeroY = pad.t + chartH * (maxVal / (2 * maxVal));
    const barW = chartW / data.length;

    // Grid
    ctx.strokeStyle = '#e0e8f0';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    }

    // Zero line
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, zeroY);
    ctx.lineTo(W - pad.r, zeroY);
    ctx.stroke();

    // Stems
    data.forEach((val, i) => {
      const x = pad.l + barW * i + barW / 2;
      const y = zeroY - (val / maxVal) * (chartH / 2) * 0.85;

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, zeroY);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();

      // n label every 5
      if (n[i] % 5 === 0) {
        ctx.fillStyle = '#888';
        ctx.font = '9px Poppins';
        ctx.textAlign = 'center';
        ctx.fillText(n[i], x, H - pad.b + 12);
      }
    });

    // Title
    ctx.fillStyle = '#1a2332';
    ctx.font = '11px Poppins';
    ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 16);

  }, [data, n, color, title]);

  return <canvas ref={canvasRef} width={280} height={180}
    style={{ background:'#fafbff', borderRadius:'8px', border:'1px solid #e0e8f0' }} />;
}

function Quiz({ questions, onComplete }) {
  const [answers, setAnswers]   = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore]       = useState(0);

  const submit = () => {
    let s = 0;
    questions.forEach((q, i) => { if (answers[i] === q.ans) s++; });
    setScore(s);
    setSubmitted(true);
    if (onComplete) onComplete(s);
  };

  return (
    <div className="quiz-wrap">
      {questions.map((q, i) => (
        <div key={i} className="quiz-question">
          <div className="quiz-q-text">{i + 1}. {q.q}</div>
          <div className="quiz-options">
            {q.opts.map((opt, j) => (
              <label key={j} className={`quiz-option
                ${submitted && j === q.ans ? 'correct' : ''}
                ${submitted && answers[i] === j && j !== q.ans ? 'wrong' : ''}
              `}>
                <input type="radio" name={`q${i}`} disabled={submitted}
                  onChange={() => setAnswers({ ...answers, [i]: j })} />
                {opt}
              </label>
            ))}
          </div>
        </div>
      ))}
      {!submitted ? (
        <button className="quiz-submit-btn"
          disabled={Object.keys(answers).length < questions.length}
          onClick={submit}>
          Submit Answers
        </button>
      ) : (
        <div className="quiz-result">
          Score: {score} / {questions.length} —{' '}
          {score >= questions.length * 0.7 ? '✅ Well done!' : '📖 Review the theory and try again.'}
        </div>
      )}
    </div>
  );
}

export default function DiscreteSignals() {
  const [activeSection, setActiveSection] = useState('Aim');
  const [pretestDone, setPretestDone]     = useState(false);
  const [signalType, setSignalType]       = useState('impulse');

  const n = Array.from({ length: 21 }, (_, i) => i - 10);

  const signals = {
    impulse:     { color:'#3b82f6', label:'Unit Impulse δ[n]' },
    step:        { color:'#10b981', label:'Unit Step u[n]' },
    ramp:        { color:'#f59e0b', label:'Ramp r[n]' },
    sine:        { color:'#8b5cf6', label:'Sine sin(0.2πn)' },
    cosine:      { color:'#ef4444', label:'Cosine cos(0.2πn)' },
    exponential: { color:'#0891b2', label:'Exponential (0.8)ⁿ' },
  };

  return (
    <div className="dsp-exp-page">

      {/* Navbar */}
      <nav className="dsp-navbar">
        <button className="btn-back" onClick={() => window.history.back()}>← Back</button>
        <div className="dsp-nav-title">Generation of Discrete-Time Signals</div>
        <span className="dsp-badge">DSP</span>
      </nav>

      {/* Breadcrumb */}
      <div className="dsp-breadcrumb">
        Electronics & Communications » Digital Signal Processing » Experiment 1
      </div>

      {/* Layout */}
      <div className="dsp-layout">

        {/* Left Sidebar */}
        <div className="dsp-sidebar">
          {sections.map(sec => (
            <button key={sec}
              className={`dsp-sidebar-btn ${activeSection === sec ? 'active' : ''}`}
              onClick={() => setActiveSection(sec)}>
              {sec === 'Aim' && '🎯 '}
              {sec === 'Theory' && '📖 '}
              {sec === 'Pretest' && '📝 '}
              {sec === 'Simulation' && '⚡ '}
              {sec === 'Posttest' && '✅ '}
              {sec === 'References' && '📚 '}
              {sec}
            </button>
          ))}
        </div>

        {/* Main Content */}
        <div className="dsp-content">

          {/* AIM */}
          {activeSection === 'Aim' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">🎯 Aim</h2>
              <div className="dsp-card">
                <p>To generate and visualize basic discrete-time signals such as unit impulse, unit step, ramp, sine, cosine, and exponential sequences.</p>
              </div>
              <h3 className="dsp-sub-title">📦 Apparatus / Tools Required</h3>
              <div className="dsp-card">
                <ul className="dsp-list">
                  <li>Computer with Web Browser</li>
                  <li>Virtual Lab Simulation Platform</li>
                  <li>JavaScript Signal Processing Engine</li>
                </ul>
              </div>
              <button className="btn-next" onClick={() => setActiveSection('Theory')}>
                Next: Theory →
              </button>
            </div>
          )}

          {/* THEORY */}
          {activeSection === 'Theory' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">📖 Theory</h2>
              <div className="dsp-card">
                <p>A <strong>discrete-time signal</strong> is defined only at integer values of the independent variable and is written as x[n]. These signals form the foundation of digital signal processing.</p>

                <div className="formula-box">δ[n] = 1, n=0 &nbsp;|&nbsp; 0, n≠0</div>
                <p><strong>Unit Impulse (δ[n]):</strong> Equals 1 only at n=0 and 0 everywhere else. Any signal can be represented as weighted sum of shifted impulses.</p>

                <div className="formula-box">u[n] = 1, n≥0 &nbsp;|&nbsp; 0, n&lt;0</div>
                <p><strong>Unit Step (u[n]):</strong> Equals 1 for all n≥0. Used to describe signals that switch on at a certain instant.</p>

                <div className="formula-box">r[n] = n·u[n]</div>
                <p><strong>Ramp (r[n]):</strong> Increases linearly with index. Used in analysis of accumulators.</p>

                <div className="formula-box">x[n] = A·sin(ω₀n + φ)</div>
                <p><strong>Sinusoidal:</strong> Periodic only when ω₀ is a rational multiple of 2π.</p>

                <div className="formula-box">x[n] = aⁿ·u[n]</div>
                <p><strong>Exponential:</strong> Decays if |a|&lt;1, grows if |a|&gt;1, alternates if a&lt;0.</p>
              </div>
              <button className="btn-next" onClick={() => setActiveSection('Pretest')}>
                Next: Pretest →
              </button>
            </div>
          )}

          {/* PRETEST */}
          {activeSection === 'Pretest' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">📝 Pre-Test</h2>
              <p style={{ color:'#666', fontSize:'0.85rem', marginBottom:'1rem' }}>
                Answer these questions before starting the simulation.
              </p>
              <Quiz questions={pretest} onComplete={() => setPretestDone(true)} />
              {pretestDone && (
                <button className="btn-next" onClick={() => setActiveSection('Simulation')}>
                  Proceed to Simulation →
                </button>
              )}
            </div>
          )}

          {/* SIMULATION */}
          {activeSection === 'Simulation' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">⚡ Simulation</h2>

              {/* Signal selector */}
              <div className="sim-controls-bar">
                {Object.entries(signals).map(([key, val]) => (
                  <button key={key}
                    className={`sim-signal-btn ${signalType === key ? 'active' : ''}`}
                    style={{ '--btn-color': val.color }}
                    onClick={() => setSignalType(key)}>
                    {val.label}
                  </button>
                ))}
              </div>

              {/* Selected signal */}
              <div className="dsp-card" style={{ textAlign:'center', padding:'2rem' }}>
                <h3 style={{ color:'#1a2332', marginBottom:'1rem' }}>
                  {signals[signalType].label}
                </h3>
                <StemChart
                  data={generateSignal(signalType, n)}
                  n={n}
                  color={signals[signalType].color}
                  title={signals[signalType].label}
                />
              </div>

              {/* All 6 signals */}
              <h3 className="dsp-sub-title" style={{ marginTop:'1.5rem' }}>All 6 Signals</h3>
              <div className="all-signals-grid">
                {Object.entries(signals).map(([key, val]) => (
                  <div key={key} onClick={() => setSignalType(key)}
                    style={{ cursor:'pointer', textAlign:'center' }}>
                    <StemChart
                      data={generateSignal(key, n)}
                      n={n}
                      color={val.color}
                      title={val.label}
                    />
                  </div>
                ))}
              </div>

              <button className="btn-next" onClick={() => setActiveSection('Posttest')}>
                Next: Post-Test →
              </button>
            </div>
          )}

          {/* POSTTEST */}
          {activeSection === 'Posttest' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">✅ Post-Test</h2>
              <p style={{ color:'#666', fontSize:'0.85rem', marginBottom:'1rem' }}>
                Answer these questions after completing the simulation.
              </p>
              <Quiz questions={posttest} />
              <button className="btn-next" onClick={() => setActiveSection('References')}>
                Next: References →
              </button>
            </div>
          )}

          {/* REFERENCES */}
          {activeSection === 'References' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">📚 References</h2>
              <div className="dsp-card">
                <ul className="dsp-list">
                  <li>Proakis & Manolakis — Digital Signal Processing</li>
                  <li>Oppenheim & Schafer — Discrete-Time Signal Processing</li>
                  <li>R.P. Singh & S.D. Sapre — Communication Systems</li>
                  <li>GHRCE DSP Lab Manual — Department of Electronics</li>
                </ul>
              </div>
              <div className="completion-banner">
                🎉 Experiment 1 Complete! You can now proceed to Experiment 2.
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}