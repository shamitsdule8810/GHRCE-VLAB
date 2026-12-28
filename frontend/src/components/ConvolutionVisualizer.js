import React, { useEffect, useRef, useState } from 'react';
import { renderFrame, getCanvasHeight } from '../utils/convolutionRenderer';

function linearConvolve(x, h) {
  const y = new Array(x.length + h.length - 1).fill(0);
  for (let n = 0; n < y.length; n++)
    for (let k = 0; k < x.length; k++)
      if (n - k >= 0 && n - k < h.length) y[n] += x[k] * h[n - k];
  return y;
}

export default function ConvolutionVisualizer({ x, h }) {
  const y = linearConvolve(x, h);
  const Ny = y.length;
  const maxStep = Ny + 1; // 0=setup, 1=flip preview, 2..Ny+1 = n=0..Ny-1

  const [mode, setMode] = useState('signals'); // 'signals' | 'animate'
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [animN, setAnimN] = useState(0);

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [cw, setCw] = useState(700);
  const rafRef = useRef(null);
  const fromRef = useRef(0);
  const startRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) setCw(Math.round(w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reset to step 0 whenever the sequences themselves change. Compared by value,
  // because callers may pass new arrays with the same samples on each render.
  const xKey = x.join(',');
  const hKey = h.join(',');
  useEffect(() => { setStep(0); setPlaying(false); }, [xKey, hKey]);

  // Ease animN toward the target n whenever `step` changes
  useEffect(() => {
    const target = step <= 1 ? 0 : step - 2;
    cancelAnimationFrame(rafRef.current);
    fromRef.current = animN;
    startRef.current = performance.now();
    const duration = 380;
    const tick = (now) => {
      const t = Math.min(1, (now - startRef.current) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimN(fromRef.current + (target - fromRef.current) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Autoplay
  useEffect(() => {
    if (!playing) return;
    if (step >= maxStep) { setPlaying(false); return; }
    const id = setTimeout(() => setStep((s) => Math.min(maxStep, s + 1)), 1100);
    return () => clearTimeout(id);
  }, [playing, step, maxStep]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const H = getCanvasHeight(mode);
    canvas.width = cw * dpr;
    canvas.height = H * dpr;
    canvas.style.width = cw + 'px';
    canvas.style.height = H + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderFrame(ctx, { W: cw, H, x, h, y, mode, step, animN, showEnv: true });
  }, [cw, mode, step, animN, x, h, y]);

  const n = step <= 1 ? 0 : step - 2;

  return (
    <div className="dsp-card conv-visualizer-card">
      <div className="conv-viz-tabs">
        <button
          className={`conv-viz-tab ${mode === 'signals' ? 'active' : ''}`}
          onClick={() => setMode('signals')}
        >
          📊 x[n], h[n], y[n]
        </button>
        <button
          className={`conv-viz-tab ${mode === 'animate' ? 'active' : ''}`}
          onClick={() => setMode('animate')}
        >
          🎬 Step-by-Step: Flip → Slide → Multiply → Add
        </button>
      </div>

      <div ref={containerRef} style={{ width: '100%' }}>
        <canvas ref={canvasRef} key={mode} style={{ display: 'block', width: '100%', borderRadius: '10px' }} />
      </div>

      {mode === 'animate' && (
        <>
          <div className="conv-viz-status">
            {step === 0 && <span>Setup — x[k] and h[k] shown on their original axis, before flipping.</span>}
            {step === 1 && <span>h[k] is <strong>flipped</strong> to h[−k] and positioned at n = 0.</span>}
            {step >= 2 && (
              <span>
                <strong>n = {n}</strong> — overlapping samples are multiplied and summed → <strong style={{ color: '#b774c4' }}>y[{n}] = {y[n].toFixed(2)}</strong>
              </span>
            )}
          </div>

          <div className="conv-viz-controls">
            <button className="conv-viz-btn" onClick={() => { setPlaying(false); setStep(0); }}>⟲ Reset</button>
            <button className="conv-viz-btn" disabled={step === 0} onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }}>◀ Prev</button>
            <button className="conv-viz-btn conv-viz-btn-primary" onClick={() => setPlaying((p) => !p)}>
              {playing ? '⏸ Pause' : '▶ Play'}
            </button>
            <button className="conv-viz-btn" disabled={step === maxStep} onClick={() => { setPlaying(false); setStep((s) => Math.min(maxStep, s + 1)); }}>Next ▶</button>
          </div>
        </>
      )}
    </div>
  );
}