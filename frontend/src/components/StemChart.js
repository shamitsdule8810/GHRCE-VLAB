import React, { useEffect, useRef, useState } from 'react';

export default function StemChart({
  data,
  n,
  color = '#5b2c8f',
  title = '',
  xLabel = 'n →',
  yLabel = 'Amplitude',
  height = 220,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [width, setWidth] = useState(400);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) setWidth(Math.round(w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || !data.length) return;

    const dpr = window.devicePixelRatio || 1;
    const cssW = width;
    const cssH = height;

    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const indices = n && n.length === data.length ? n : data.map((_, i) => i);

    const pad = { l: 54, r: 20, t: 34, b: 46 };
    const chartW = cssW - pad.l - pad.r;
    const chartH = cssH - pad.t - pad.b;

    const rawMax = Math.max(...data, 0);
    const rawMin = Math.min(...data, 0);
    const absMax = Math.max(Math.abs(rawMax), Math.abs(rawMin), 1);

    const niceStep = (roughStep) => {
      const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
      const norm = roughStep / mag;
      let step;
      if (norm <= 1) step = 1;
      else if (norm <= 2) step = 2;
      else if (norm <= 5) step = 5;
      else step = 10;
      return step * mag;
    };

    const step = niceStep(absMax / 4) || 1;
    const yMax = Math.ceil(absMax / step) * step;
    const yMin = rawMin < 0 ? -yMax : 0;
    const yRange = yMax - yMin || 1;

    const scaleY = (val) => pad.t + chartH - ((val - yMin) / yRange) * chartH;
    const zeroY = scaleY(0);

    ctx.fillStyle = '#fdfcff';
    ctx.fillRect(pad.l, pad.t, chartW, chartH);

    ctx.font = '10px Poppins, sans-serif';
    ctx.fillStyle = '#8a8a9a';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const numTicks = Math.round(yRange / step);
    for (let i = 0; i <= numTicks; i++) {
      const val = yMin + step * i;
      const y = scaleY(val);
      ctx.strokeStyle = Math.abs(val) < 1e-9 ? '#c9c2d6' : '#ece7f3';
      ctx.lineWidth = Math.abs(val) < 1e-9 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + chartW, y);
      ctx.stroke();

      ctx.fillText(
        Number.isInteger(val) ? val.toString() : val.toFixed(1),
        pad.l - 10, y
      );
    }

    ctx.strokeStyle = '#d8d2e6';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.l, pad.t, chartW, chartH);

    const slotW = chartW / data.length;
    const maxStemPxWidth = 34;
    const stemLW = Math.max(1.5, Math.min(2.5, slotW / 10));

    const labelEvery = data.length <= 12 ? 1 : data.length <= 24 ? 2 : Math.ceil(data.length / 15);

    data.forEach((val, i) => {
      const x = pad.l + slotW * i + slotW / 2;
      const y = scaleY(val);

      ctx.strokeStyle = color;
      ctx.lineWidth = stemLW;
      ctx.beginPath();
      ctx.moveTo(x, zeroY);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, Math.min(4.5, maxStemPxWidth / 6), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (i % labelEvery === 0) {
        ctx.fillStyle = '#6b6b7d';
        ctx.font = '10px Poppins, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(indices[i], x, pad.t + chartH + 8);
      }
    });

    ctx.fillStyle = '#3a3550';
    ctx.font = '600 11px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(xLabel, pad.l + chartW / 2, cssH - 6);

    ctx.save();
    ctx.translate(14, pad.t + chartH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    if (title) {
      ctx.fillStyle = '#1e1033';
      ctx.font = '600 12.5px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, pad.l + chartW / 2, 18);
    }
  }, [data, n, color, title, xLabel, yLabel, width, height]);

    // Force a brand-new canvas element whenever the plotted values change,
  // so a stale/stuck GPU-rendered surface never lingers on screen —
  // this is what fixes the "graph doesn't update" issue on machines
  // with limited or buggy hardware acceleration.
  const dataKey = `${(data || []).join(',')}|${(n || []).join(',')}|${title}`;

  return (
      <div ref={containerRef} style={{ width: '100%' }}>
      <canvas
        key={dataKey}
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          background: '#fdfcff',
          borderRadius: '10px',
          border: '1px solid #e6dcef',
        }}
      />
    </div>
  );
}