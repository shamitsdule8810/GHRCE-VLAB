import React, { useState, useEffect, useRef } from 'react';

// ── Scroll-wheel rotary knob ──────────────────────────
// Uses a native, non-passive 'wheel' listener (attached manually via
// useEffect) rather than React's onWheel — this reliably stops the
// page from scrolling while turning the knob, which React's synthetic
// onWheel can fail to do in some browsers.
export function ScrollKnob({ label, value, min, max, step, unit, onChange, decimals = 0 }) {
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

// ── Real oscilloscope screen ──────────────────────────
// Renders whatever channels are given it. Each channel object:
//   { key, dual, label, color, samples, dense?, pulse?, staircase? }
// - dense:     draw a smooth continuous line through `dense` (a finely
//              sampled array covering the same time span as `samples`)
// - pulse:     draw narrow sample-and-hold spikes at each sample instant
// - staircase: draw a zero-order-hold staircase between samples
// Exactly one of dense/pulse/staircase should be set per channel.
//
// The screen fills whatever height its container gives it (via
// ResizeObserver on both width and height), so it can sit next to a
// taller or shorter controls panel without leaving dead space either way.
export function RealisticScope({ channels, fs, vDiv, timeDiv, posX, posY, channelMode, powerOn }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [cw, setCw] = useState(700);
  const [ch, setCh] = useState(460);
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