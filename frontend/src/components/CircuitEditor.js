import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';

// ═══════════════════════════════════════════════════════════
//  src/components/CircuitEditor.js
//
//  Shared, reusable DLD circuit engine:
//    • CircuitEditor  – Tinkercad / Proteus-style drag-and-drop editor
//                       (searchable palette, wires, live simulation,
//                        resizable components, zoom, canvas presets)
//    • CircuitView    – read-only circuit picture (clickable switches)
//    • layoutSpec     – describe a gate network as data → auto-laid-out circuit
//    • simulate / analyseCircuit – the logic engine
//
//  Every DLD experiment (gates, adders, mux, …) imports from here.
// ═══════════════════════════════════════════════════════════

const PURPLE = '#5b2c8f';
const ORANGE = '#f5821f';
const BLUE   = '#2563eb';
const GRAY   = '#9aa0aa';

const BASE_STYLES = `
.lg-pills { display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:1rem; }
.lg-pill {
  padding:0.45rem 1rem; border:1.5px solid #e6dcef; background:#fff; color:#5b2c8f; border-radius:999px;
  font-family:'Poppins',sans-serif; font-size:0.78rem; font-weight:600; cursor:pointer; transition:all 0.2s;
}
.lg-pill:hover { border-color:#5b2c8f; }
.lg-pill.active { background:linear-gradient(90deg,#5b2c8f,#f5821f); color:#fff; border-color:transparent; }

.lg-chips { display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.9rem; }
.lg-chip {
  padding:0.35rem 0.85rem; border:1.5px solid #e6dcef; background:#fff; border-radius:8px; cursor:pointer;
  font-family:'Poppins',sans-serif; font-size:0.78rem; font-weight:700; color:#6b6b7d; transition:all 0.15s;
}
.lg-chip:hover { border-color:#5b2c8f; color:#5b2c8f; }
.lg-chip.active { background:#5b2c8f; border-color:#5b2c8f; color:#fff; }

.lg-two { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:1rem; align-items:start; }
.lg-gate-stage { background:#faf8fc; border:1px solid #e6dcef; border-radius:12px; padding:0.8rem; text-align:center; }
.lg-gate-stage svg { max-width:100%; height:auto; }

.lg-toggle {
  min-width:92px; padding:0.5rem 0.9rem; border-radius:8px; border:2px solid #cfc3de; background:#fff; cursor:pointer;
  font-family:'Courier New',monospace; font-weight:800; font-size:0.95rem; color:#6b6b7d; transition:all 0.15s;
}
.lg-toggle.high { background:#f5821f; border-color:#c9640f; color:#fff; }
.lg-toggle-row { display:flex; gap:0.7rem; flex-wrap:wrap; justify-content:center; margin-top:0.7rem; }
.lg-out-badge {
  display:inline-flex; align-items:center; gap:0.6rem; margin-top:0.8rem; padding:0.5rem 1rem; border-radius:10px;
  background:#fff; border:2px solid #e6dcef; font-family:'Courier New',monospace; font-weight:800; font-size:1.05rem; color:#1e1033;
}
.lg-led { width:22px; height:22px; border-radius:50%; background:#5c1a1a; border:2px solid #333; transition:all 0.15s; }
.lg-led.on { background:#ff3b30; box-shadow:0 0 12px 4px rgba(255,59,48,0.6); }

.lg-tt { width:100%; border-collapse:collapse; font-family:'Courier New',monospace; font-size:0.88rem; text-align:center; }
.lg-tt th { background:#f3ecfa; color:#5b2c8f; padding:0.45rem; }
.lg-tt td { padding:0.4rem; border-top:1px solid #e6dcef; }
.lg-tt tr.active td { background:#fff1e2; font-weight:800; color:#c9640f; }
.lg-tt td.good { background:#dcfce7; color:#166534; font-weight:800; }
.lg-tt td.bad  { background:#fee2e2; color:#991b1b; font-weight:800; }
.lg-cell-btn {
  width:46px; padding:0.25rem 0; border:1.5px dashed #b9a6d3; background:#fff; border-radius:6px; cursor:pointer;
  font-family:'Courier New',monospace; font-weight:800; font-size:0.95rem; color:#5b2c8f;
}
.lg-note {
  padding:0.7rem 0.9rem; background:#fff7ee; border-left:4px solid #f5821f; border-radius:6px;
  font-size:0.82rem; color:#5a3a12; line-height:1.6; margin-top:0.8rem;
}
.lg-expr-chip {
  padding:0.3rem 0.7rem; border:1px solid #e6dcef; background:#fff; border-radius:999px; cursor:pointer;
  font-family:'Courier New',monospace; font-size:0.78rem; color:#5b2c8f;
}
.lg-expr-chip:hover { border-color:#5b2c8f; background:#f3ecfa; }
.lg-badge { display:inline-block; padding:0.25rem 0.8rem; border-radius:999px; font-weight:700; font-size:0.8rem; background:#f3ecfa; color:#5b2c8f; }
`;

const EDITOR_STYLES = `
/* ── Circuit editor ── */
.lg-toolbar { display:flex; flex-wrap:wrap; gap:0.6rem; align-items:center; margin-bottom:0.7rem; }
.lg-btn {
  padding:0.42rem 0.9rem; border:1.5px solid #e6dcef; background:#fff; border-radius:8px; cursor:pointer;
  font-family:'Poppins',sans-serif; font-size:0.78rem; font-weight:600; color:#5b2c8f; transition:all 0.15s;
}
.lg-btn:hover { border-color:#5b2c8f; background:#f3ecfa; }
.lg-btn.danger { color:#b91c1c; }
.lg-btn.danger:hover { border-color:#b91c1c; background:#fef2f2; }
.lg-btn:disabled { opacity:0.45; cursor:not-allowed; }
.lg-select {
  padding:0.42rem 0.6rem; border:1.5px solid #e6dcef; background:#fff; border-radius:8px; outline:none;
  font-family:'Poppins',sans-serif; font-size:0.78rem; color:#3a3550;
}
.lg-editor { display:grid; grid-template-columns:250px minmax(0,1fr); gap:0.8rem; align-items:start; }
.lg-palette {
  border:1px solid #e6dcef; border-radius:10px; background:#faf8fc; padding:0.6rem;
  position:sticky; top:72px; max-height:calc(100vh - 92px); overflow-y:auto;
}
.lg-search {
  width:100%; padding:0.5rem 0.7rem; border:1.5px solid #e6dcef; border-radius:8px; outline:none; box-sizing:border-box;
  font-family:'Poppins',sans-serif; font-size:0.8rem; margin-bottom:0.4rem;
}
.lg-search:focus { border-color:#5b2c8f; box-shadow:0 0 0 3px rgba(91,44,143,0.1); }
.lg-pal-title { font-size:0.66rem; font-weight:700; color:#8a8a9a; text-transform:uppercase; letter-spacing:0.05em; margin:0.7rem 0 0.3rem; }
.lg-pal-item {
  display:flex; align-items:center; gap:0.5rem; padding:0.3rem 0.5rem; background:#fff; border:1px solid #e6dcef;
  border-radius:8px; margin-bottom:0.35rem; cursor:grab; user-select:none; transition:all 0.15s;
}
.lg-pal-item:hover { border-color:#5b2c8f; background:#f3ecfa; }
.lg-pal-item:active { cursor:grabbing; }
.lg-pal-name { font-size:0.76rem; font-weight:600; color:#1e1033; line-height:1.2; }
.lg-pal-sub { font-size:0.64rem; color:#8a8a9a; }
.lg-canvas-wrap {
  position:relative; border:2px solid #e6dcef; border-radius:10px; background:#fff; outline:none;
  overflow:auto; min-height:360px;
}
.lg-canvas-wrap.zoomed { max-height:85vh; }

/* The experiment page caps its content column at 900px (.dsp-content).
   The circuit editor breaks out of that cap and uses the full width
   to the right of the sidebar, like the Quantization / oscilloscope pages. */
@media (min-width: 769px) {
  .lg-wide {
    width: calc(100vw - 200px - 16px);
    max-width: calc(100vw - 200px - 16px);
    margin-left: -2rem;
    margin-right: -2rem;
    padding: 0 2rem;
    box-sizing: border-box;
  }
}
.lg-tool-label { font-size:0.74rem; font-weight:700; color:#6b6b7d; }
.lg-sq { width:32px; padding:0.35rem 0; text-align:center; font-size:1rem; line-height:1; }
.lg-zoom-val { min-width:44px; text-align:center; font-family:'Courier New',monospace; font-weight:700; font-size:0.82rem; color:#3a3550; }
.lg-resize { cursor:nwse-resize; }
.lg-canvas-wrap:focus { border-color:#5b2c8f; }
.lg-canvas-wrap svg { display:block; width:100%; height:auto; touch-action:none; user-select:none; -webkit-user-select:none; }
.lg-pin-hit { cursor:crosshair; }
.lg-pin-hit:hover + .lg-pin-dot, .lg-pin-dot.hot { stroke:#5b2c8f; stroke-width:3; }
.lg-comp { cursor:move; }
.lg-msg { font-size:0.78rem; color:#5b2c8f; font-weight:600; }
.lg-warn {
  margin-top:0.7rem; padding:0.55rem 0.9rem; background:#fff4e5; border:1px solid #f5d9a8; border-radius:8px;
  color:#8a5a00; font-size:0.8rem; line-height:1.55;
}
.lg-ok {
  margin-top:0.7rem; padding:0.55rem 0.9rem; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px;
  color:#166534; font-size:0.8rem; line-height:1.55;
}

@media (max-width:860px) {
  .lg-two, .lg-editor { grid-template-columns:1fr; }
  .lg-palette { position:static; max-height:240px; }
  .lg-canvas-wrap.zoomed { max-height:70vh; }
}
.lg-editor.with-aside { grid-template-columns:250px minmax(0,1fr) 300px; }
.lg-aside { position:sticky; top:72px; align-self:start; max-height:calc(100vh - 92px); overflow-y:auto; }
@media (max-width:1100px) { .lg-editor.with-aside { grid-template-columns:250px minmax(0,1fr); } .lg-aside { grid-column:1 / -1; position:static; max-height:none; } }
@media (max-width:860px) { .lg-editor.with-aside { grid-template-columns:1fr; } }
`;

// ═══════════════════════════════════════════════════════════
//  LOGIC — 3-valued gates (0, 1, null = unknown / floating)
// ═══════════════════════════════════════════════════════════
const and3 = (...v) => (v.includes(0) ? 0 : v.includes(null) ? null : 1);
const or3  = (...v) => (v.includes(1) ? 1 : v.includes(null) ? null : 0);
const not1 = (a) => (a === null ? null : a ? 0 : 1);
const xor2 = (a, b) => (a === null || b === null ? null : a !== b ? 1 : 0);

const GATE_FN = {
  AND:  (a, b) => and3(a, b),
  OR:   (a, b) => or3(a, b),
  NOT:  (a)    => not1(a),
  NAND: (a, b) => not1(and3(a, b)),
  NOR:  (a, b) => not1(or3(a, b)),
  XOR:  (a, b) => xor2(a, b),
  XNOR: (a, b) => not1(xor2(a, b)),
};

const GATE_INFO = {
  AND:  { ic: '7408',  name: 'AND Gate',  expr: 'Y = A · B',           desc: 'Output is 1 only when ALL inputs are 1.' },
  OR:   { ic: '7432',  name: 'OR Gate',   expr: 'Y = A + B',           desc: 'Output is 1 when ANY input is 1.' },
  NOT:  { ic: '7404',  name: 'NOT Gate',  expr: 'Y = A′',              desc: 'Inverts the input — 0 becomes 1 and 1 becomes 0.' },
  NAND: { ic: '7400',  name: 'NAND Gate', expr: 'Y = (A · B)′',        desc: 'Complement of AND. Output is 0 only when ALL inputs are 1. A universal gate.' },
  NOR:  { ic: '7402',  name: 'NOR Gate',  expr: 'Y = (A + B)′',        desc: 'Complement of OR. Output is 1 only when ALL inputs are 0. A universal gate.' },
  XOR:  { ic: '7486',  name: 'XOR Gate',  expr: 'Y = A ⊕ B = A′B + AB′', desc: 'Output is 1 when the inputs are DIFFERENT (odd number of 1s).' },
  XNOR: { ic: '74266', name: 'XNOR Gate', expr: 'Y = (A ⊕ B)′ = AB + A′B′', desc: 'Output is 1 when the inputs are the SAME — an equality (coincidence) detector.' },
};
const GATE_ORDER = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'];
const TWO_INPUT = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];

const lvColor = (v, power = true) => (!power ? '#b9b4c6' : v === 1 ? ORANGE : v === 0 ? BLUE : GRAY);

// ═══════════════════════════════════════════════════════════
//  SVG — gate drawing in an 80 × 60 box (shared by both tabs)
// ═══════════════════════════════════════════════════════════
const AND_PATH = 'M18 6 H38 A24 24 0 0 1 38 54 H18 Z';
const OR_PATH  = 'M16 6 Q36 6 52 18 Q60 24 62 30 Q60 36 52 42 Q36 54 16 54 Q28 30 16 6 Z';

function GateShape({ type, ca = GRAY, cb = GRAY, cy = GRAY }) {
  const sw = { stroke: PURPLE, strokeWidth: 2.2, strokeLinejoin: 'round' };
  const lead = (x1, y1, x2, y2, c, k) => (
    <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth="3.2" strokeLinecap="round" />
  );
  const inverted = type === 'NAND' || type === 'NOR' || type === 'NOT' || type === 'XNOR';
  const orFamily = type === 'OR' || type === 'NOR' || type === 'XOR' || type === 'XNOR';
  const xorFamily = type === 'XOR' || type === 'XNOR';
  const two = type !== 'NOT';
  const outStart = type === 'NOT' ? 69 : inverted ? 71 : 62;

  let body;
  if (type === 'NOT') body = <path d="M18 8 L18 52 L60 30 Z" fill="#f3ecfa" {...sw} />;
  else if (orFamily) body = <path d={OR_PATH} fill="#f3ecfa" {...sw} />;
  else body = <path d={AND_PATH} fill="#f3ecfa" {...sw} />;

  const ic = GATE_INFO[type].ic;
  return (
    <g>
      {two ? (<>{lead(0, 18, 22, 18, ca, 'a')}{lead(0, 42, 22, 42, cb, 'b')}</>) : lead(0, 30, 18, 30, ca, 'a')}
      {lead(outStart, 30, 80, 30, cy, 'y')}
      {body}
      {xorFamily && <path d="M9 6 Q21 30 9 54" fill="none" {...sw} />}
      {inverted && <circle cx={type === 'NOT' ? 64.5 : 66.5} cy="30" r="4.5" fill="#fff" {...sw} />}
      <text x={type === 'NOT' ? 32 : orFamily ? 38 : 36} y="33.5" textAnchor="middle" fontSize={ic.length > 4 ? 7 : 8.5}
        fontWeight="700" fill={PURPLE} fontFamily="Poppins,sans-serif" style={{ pointerEvents: 'none' }}>{ic}</text>
    </g>
  );
}

// ═══════════════════════════════════════════════════════════
//  CIRCUIT EDITOR — component definitions
// ═══════════════════════════════════════════════════════════
const PINS2 = [
  { id: 'a', x: 0,  y: 18, dir: 'in' },
  { id: 'b', x: 0,  y: 42, dir: 'in' },
  { id: 'y', x: 80, y: 30, dir: 'out' },
];
const PINS1 = [
  { id: 'a', x: 0,  y: 30, dir: 'in' },
  { id: 'y', x: 80, y: 30, dir: 'out' },
];

const DEFS = {
  SWITCH: { name: 'Logic Switch',   cat: 'Inputs',     w: 64, h: 44, pins: [{ id: 'q', x: 64, y: 22, dir: 'out' }], kw: 'input toggle manual 0 1 dip' },
  VCC:    { name: 'Logic 1 (+5 V)', cat: 'Inputs',     w: 44, h: 44, pins: [{ id: 'q', x: 44, y: 22, dir: 'out' }], kw: 'high power supply vcc constant one' },
  GND:    { name: 'Logic 0 (GND)',  cat: 'Inputs',     w: 44, h: 44, pins: [{ id: 'q', x: 44, y: 22, dir: 'out' }], kw: 'low ground zero constant' },
  AND:    { name: 'AND Gate',  cat: 'Logic Gates', w: 80, h: 60, pins: PINS2, kw: '7408 product multiply' },
  OR:     { name: 'OR Gate',   cat: 'Logic Gates', w: 80, h: 60, pins: PINS2, kw: '7432 sum add' },
  NOT:    { name: 'NOT Gate',  cat: 'Logic Gates', w: 80, h: 60, pins: PINS1, kw: '7404 inverter invert complement' },
  NAND:   { name: 'NAND Gate', cat: 'Logic Gates', w: 80, h: 60, pins: PINS2, kw: '7400 universal' },
  NOR:    { name: 'NOR Gate',  cat: 'Logic Gates', w: 80, h: 60, pins: PINS2, kw: '7402 universal' },
  XOR:    { name: 'XOR Gate',  cat: 'Logic Gates', w: 80, h: 60, pins: PINS2, kw: '7486 exclusive' },
  XNOR:   { name: 'XNOR Gate', cat: 'Logic Gates', w: 80, h: 60, pins: PINS2, kw: '74266 exclusive equality coincidence' },
  LED:    { name: 'LED (Output)', cat: 'Outputs',  w: 56, h: 56, pins: [{ id: 'd', x: 0, y: 28, dir: 'in' }], kw: 'indicator light output lamp' },
};
const PALETTE_ORDER = ['SWITCH', 'VCC', 'GND', 'AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR', 'LED'];

const SIZE_PRESETS = {
  std:   { label: 'Standard (1200 × 680)',      w: 1200, h: 680 },
  large: { label: 'Large (1600 × 900)',         w: 1600, h: 900 },
  xl:    { label: 'Extra large (2000 × 1100)',  w: 2000, h: 1100 },
  huge:  { label: 'Huge (2800 × 1500)',         w: 2800, h: 1500 },
};
const MIN_SCALE = 0.6;
const MAX_SCALE = 3;
const SCALE_STEP = 0.2;
const DEFAULT_SCALE = 1.4;   // size of newly placed components and of example circuits
const roundScale = (v) => Math.round(v * 20) / 20;
const GRID = 10;
const snap  = (v) => Math.round(v / GRID) * GRID;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ═══════════════════════════════════════════════════════════
//  CIRCUIT EDITOR — simulation engine
//  Every input pin has at most one wire, and every wire runs
//  output → input, so each pin's value is simply the value of
//  the output pin that drives it. Feedback loops are iterated.
// ═══════════════════════════════════════════════════════════
function simulate(comps, wires, power, overrides) {
  const src = {};
  wires.forEach((w) => { src[`${w.to.id}:${w.to.pin}`] = `${w.from.id}:${w.from.pin}`; });

  let out = {};
  comps.forEach((c) => {
    DEFS[c.type].pins.filter((p) => p.dir === 'out').forEach((p) => { out[`${c.id}:${p.id}`] = null; });
  });
  if (!power) return { out, src, stable: true };

  let stable = false;
  for (let it = 0; it < 60; it++) {
    const prev = out;
    const next = {};
    comps.forEach((c) => {
      if (c.type === 'SWITCH') {
        next[`${c.id}:q`] = overrides && overrides[c.id] !== undefined ? overrides[c.id] : c.value;
      } else if (c.type === 'VCC') {
        next[`${c.id}:q`] = 1;
      } else if (c.type === 'GND') {
        next[`${c.id}:q`] = 0;
      } else if (GATE_FN[c.type]) {
        const ins = DEFS[c.type].pins.filter((p) => p.dir === 'in').map((p) => {
          const s = src[`${c.id}:${p.id}`];
          return s === undefined ? null : (prev[s] === undefined ? null : prev[s]);
        });
        next[`${c.id}:y`] = GATE_FN[c.type](...ins);
      }
    });
    stable = Object.keys(next).every((k) => next[k] === prev[k]);
    out = next;
    if (stable) break;
  }
  return { out, src, stable };
}

function valueAt(sim, cid, pin, dir) {
  if (dir === 'out') { const v = sim.out[`${cid}:${pin}`]; return v === undefined ? null : v; }
  const s = sim.src[`${cid}:${pin}`];
  if (s === undefined) return null;
  const v = sim.out[s];
  return v === undefined ? null : v;
}

const SIGNATURES_2 = {
  '0001': 'AND gate', '0111': 'OR gate', '1110': 'NAND gate', '1000': 'NOR gate', '0110': 'XOR gate', '1001': 'XNOR gate',
  '0011': 'Y = A (input A passed through)', '0101': 'Y = B (input B passed through)',
  '1100': 'Y = A′ (NOT of A)', '1010': 'Y = B′ (NOT of B)', '0000': 'constant 0', '1111': 'constant 1',
};
const SIGNATURES_1 = { '01': 'Buffer (Y = A)', '10': 'NOT gate', '00': 'constant 0', '11': 'constant 1' };

function analyseCircuit(comps, wires) {
  const byLabel = (a, b) => a.label.localeCompare(b.label, undefined, { numeric: true });
  const switches = comps.filter((c) => c.type === 'SWITCH').sort(byLabel);
  const leds = comps.filter((c) => c.type === 'LED').sort(byLabel);
  if (!switches.length || !leds.length) return { error: 'Place at least one Logic Switch (input) and one LED (output) and connect them through gates.' };
  if (switches.length > 4) return { error: 'The truth-table generator supports up to 4 input switches.' };

  const n = switches.length;
  const rows = [];
  for (let m = 0; m < (1 << n); m++) {
    const overrides = {};
    const bits = switches.map((s, i) => { const b = (m >> (n - 1 - i)) & 1; overrides[s.id] = b; return b; });
    const sim = simulate(comps, wires, true, overrides);
    const outs = leds.map((l) => valueAt(sim, l.id, 'd', 'in'));
    rows.push({ ins: bits, outs });
  }

  let likeText = null;
  if (leds.length === 1 && rows.every((r) => r.outs[0] !== null)) {
    const sig = rows.map((r) => r.outs[0]).join('');
    if (n === 2) likeText = SIGNATURES_2[sig] || null;
    if (n === 1) likeText = SIGNATURES_1[sig] || null;
  }
  return { switches, leds, rows, likeText };
}

// ═══════════════════════════════════════════════════════════
//  CIRCUIT EDITOR — part drawing
// ═══════════════════════════════════════════════════════════
function PartShape({ type, value, vals, power }) {
  if (GATE_FN[type]) {
    return <GateShape type={type} ca={lvColor(vals.a, power)} cb={lvColor(vals.b, power)} cy={lvColor(vals.y, power)} />;
  }
  if (type === 'SWITCH') {
    const on = value === 1;
    return (
      <g>
        <line x1="54" y1="22" x2="64" y2="22" stroke={lvColor(vals.q, power)} strokeWidth="3.2" strokeLinecap="round" />
        <rect x="2" y="4" width="52" height="36" rx="7" fill="#fff" stroke={PURPLE} strokeWidth="2.2" />
        <rect x="10" y="15" width="36" height="14" rx="7" fill={on ? ORANGE : '#d9d2e6'} />
        <circle cx={on ? 38 : 18} cy="22" r="9" fill="#fff" stroke={PURPLE} strokeWidth="2" />
      </g>
    );
  }
  if (type === 'VCC' || type === 'GND') {
    const isV = type === 'VCC';
    return (
      <g>
        <line x1="34" y1="22" x2="44" y2="22" stroke={lvColor(vals.q, power)} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="18" cy="22" r="16" fill={isV ? '#fff0e0' : '#e8f0ff'} stroke={isV ? ORANGE : BLUE} strokeWidth="2.4" />
        <text x="18" y="28" textAnchor="middle" fontSize="17" fontWeight="800" fill={isV ? '#c9640f' : BLUE} fontFamily="'Courier New',monospace">{isV ? '1' : '0'}</text>
      </g>
    );
  }
  if (type === 'LED') {
    const on = power && vals.d === 1;
    return (
      <g>
        <line x1="0" y1="28" x2="20" y2="28" stroke={lvColor(vals.d, power)} strokeWidth="3.2" strokeLinecap="round" />
        {on && <circle cx="34" cy="28" r="23" fill="rgba(255,59,48,0.28)" />}
        <circle cx="34" cy="28" r="14" fill={on ? '#ff3b30' : '#5c1a1a'} stroke="#333" strokeWidth="3" />
        {on && <circle cx="29" cy="23" r="4" fill="rgba(255,255,255,0.65)" />}
      </g>
    );
  }
  return null;
}

function PaletteIcon({ type }) {
  const d = DEFS[type];
  return (
    <svg width="58" height="44" viewBox={`-4 -4 ${d.w + 8} ${d.h + 8}`} style={{ flexShrink: 0, background: '#faf8fc', borderRadius: 6 }}>
      <PartShape type={type} value={1} vals={{}} power />
    </svg>
  );
}

function wirePath(p1, p2) {
  const dx = Math.max(40, Math.abs(p2.x - p1.x) / 2);
  return `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
}


// ═══════════════════════════════════════════════════════════
//  HARDWARE SIMULATION — Tinkercad / Proteus style editor
// ═══════════════════════════════════════════════════════════
function CircuitEditor({
  palette = PALETTE_ORDER,        // component types shown in the left panel
  examples = null,                // { key: { name, items, links } | { name, spec } }
  initialCircuit = null,          // { comps, pos, wires, nextId } to start with
  onChange = null,                // (comps, wires) => void   — called whenever the circuit changes
  loadRequest = null,             // { token, circuit, message } — load a circuit from outside
  aside = null,                   // React node shown in a right-hand column (mission panel etc.)
  showTruthTable = true,          // show the "Generate Truth Table" card
  instructions = null,            // custom instructions node (null = default text)
  defaultCanvas = 'large',
}) {
  const [comps, setComps] = useState(initialCircuit ? initialCircuit.comps : []);       // { id, type, label, value }
  const [pos, setPos]     = useState(initialCircuit ? initialCircuit.pos : {});       // id -> { x, y, s }  (s = size scale)
  const [wires, setWires] = useState(initialCircuit ? initialCircuit.wires : []);       // { id, from:{id,pin}, to:{id,pin} }
  const [power, setPower] = useState(true);
  const [selected, setSelected] = useState(null); // { kind:'comp'|'wire', id }
  const [wiring, setWiring] = useState(null);   // { from, x, y }
  const [query, setQuery] = useState('');
  const [msg, setMsg] = useState('Drag a component from the left panel and drop it on the circuit screen.');
  const [analysis, setAnalysis] = useState(null);
  const [canvasKey, setCanvasKey] = useState(defaultCanvas);
  const [zoom, setZoom] = useState(null);          // null = fit to width
  const CANVAS_W = SIZE_PRESETS[canvasKey].w;
  const CANVAS_H = SIZE_PRESETS[canvasKey].h;

  const svgRef  = useRef(null);
  const wrapRef = useRef(null);
  const idRef   = useRef(initialCircuit && initialCircuit.nextId ? initialCircuit.nextId : 1);
  const compsRef = useRef(comps);
  const posRef   = useRef(pos);
  compsRef.current = comps;
  posRef.current = pos;

  const sim = useMemo(() => simulate(comps, wires, power), [comps, wires, power]);

  // ── helpers ──
  const toSvg = useCallback((e) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }, []);

  const pinWorld = (cid, pinId) => {
    const c = comps.find((x) => x.id === cid);
    const p = pos[cid];
    if (!c || !p) return { x: 0, y: 0 };
    const pin = DEFS[c.type].pins.find((q) => q.id === pinId);
    const sc = p.s || 1;
    return { x: p.x + pin.x * sc, y: p.y + pin.y * sc };
  };

  const nextLabel = (type) => {
    const existing = compsRef.current.filter((c) => c.type === type).map((c) => c.label);
    if (type === 'SWITCH') {
      for (let i = 0; i < 26; i++) { const l = String.fromCharCode(65 + i); if (!existing.includes(l)) return l; }
      return `S${existing.length + 1}`;
    }
    if (type === 'LED') {
      for (let i = 1; i < 99; i++) { const l = `Y${i}`; if (!existing.includes(l)) return l; }
    }
    return '';
  };

  const addComponent = (type, x, y) => {
    if (!palette.includes(type)) { setMsg('That component is not allowed in this experiment.'); return; }
    const d = DEFS[type];
    const id = idRef.current++;
    const label = nextLabel(type);
    setComps((prev) => [...prev, { id, type, label, value: 0 }]);
    const sc = DEFAULT_SCALE;
    setPos((prev) => ({ ...prev, [id]: { x: clamp(snap(x), 0, CANVAS_W - d.w * sc), y: clamp(snap(y), 14, CANVAS_H - d.h * sc - 24), s: sc } }));
    setSelected({ kind: 'comp', id });
    setMsg(`${d.name} added. Drag its pins to connect wires.`);
  };

  const addByClick = (type) => {
    const n = compsRef.current.length;
    addComponent(type, 300 + (n % 8) * 50, 80 + (n % 8) * 70);
  };

  const toggleSwitch = (id) => {
    setComps((prev) => prev.map((c) => (c.id === id ? { ...c, value: c.value ? 0 : 1 } : c)));
  };

  const deleteSelected = () => {
    if (!selected) return;
    if (selected.kind === 'wire') {
      setWires((prev) => prev.filter((w) => w.id !== selected.id));
    } else {
      setComps((prev) => prev.filter((c) => c.id !== selected.id));
      setWires((prev) => prev.filter((w) => w.from.id !== selected.id && w.to.id !== selected.id));
      setPos((prev) => { const n = { ...prev }; delete n[selected.id]; return n; });
    }
    setSelected(null);
    setMsg('Deleted.');
  };

  const clearAll = () => {
    setComps([]); setPos({}); setWires([]); setSelected(null); setAnalysis(null);
    setMsg('Circuit screen cleared.');
  };

  const applyCircuit = (circuit, message) => {
    const maxId = Math.max(0, ...circuit.comps.map((c) => c.id), ...circuit.wires.map((w) => w.id));
    idRef.current = Math.max(circuit.nextId || 0, maxId + 1);
    setComps(circuit.comps); setPos(circuit.pos); setWires(circuit.wires);
    setSelected(null); setAnalysis(null); setPower(true);
    if (message) setMsg(message);
  };

  const loadExample = (key) => {
    if (!key || !examples) return;
    const ex = examples[key];
    const K = DEFAULT_SCALE;
    const circuit = ex.spec
      ? layoutSpec(ex.spec, { scale: K, ox: 40, oy: 40, snap: true })
      : circuitFromItems(ex.items, ex.links, K);
    if (canvasKey === 'std') setCanvasKey('large');
    applyCircuit(circuit, `Loaded example: ${ex.name}. Click the switches to change inputs.`);
  };

  // ── component size (scale) ──
  const applyScale = (id, s) => {
    const c = compsRef.current.find((x) => x.id === id);
    if (!c) return;
    const d = DEFS[c.type];
    const ns = clamp(roundScale(s), MIN_SCALE, MAX_SCALE);
    setPos((prev) => {
      const cur = prev[id];
      if (!cur) return prev;
      return { ...prev, [id]: { x: clamp(cur.x, 0, CANVAS_W - d.w * ns), y: clamp(cur.y, 14, CANVAS_H - d.h * ns - 24), s: ns } };
    });
  };
  const resizeSelected = (delta) => {
    if (!selected || selected.kind !== 'comp') return;
    const cur = posRef.current[selected.id];
    applyScale(selected.id, (cur.s || 1) + delta);
  };
  const resetSelectedSize = () => {
    if (selected && selected.kind === 'comp') applyScale(selected.id, 1);
  };
  const resizeAll = (delta) => {
    compsRef.current.forEach((c) => applyScale(c.id, (posRef.current[c.id].s || 1) + delta));
    setMsg(delta > 0 ? 'All components enlarged.' : 'All components reduced.');
  };

  // keep components inside the screen when the canvas is made smaller
  const changeCanvas = (key) => {
    const nw = SIZE_PRESETS[key].w, nh = SIZE_PRESETS[key].h;
    setPos((prev) => {
      const n = {};
      Object.keys(prev).forEach((id) => {
        const c = compsRef.current.find((x) => x.id === Number(id));
        const d = c ? DEFS[c.type] : { w: 80, h: 60 };
        const sc = prev[id].s || 1;
        n[id] = { ...prev[id], x: clamp(prev[id].x, 0, nw - d.w * sc), y: clamp(prev[id].y, 14, nh - d.h * sc - 24) };
      });
      return n;
    });
    setCanvasKey(key);
    setMsg(`Circuit screen set to ${SIZE_PRESETS[key].label}.`);
  };

  const connect = (a, b) => {
    if (a.id === b.id) { setMsg('A component cannot be wired to itself.'); return; }
    if (a.dir === b.dir) {
      setMsg(a.dir === 'out' ? 'Two outputs cannot be joined — connect an output pin to an input pin.' : 'Connect an output pin to an input pin.');
      return;
    }
    const from = a.dir === 'out' ? a : b;
    const to   = a.dir === 'out' ? b : a;
    const id = idRef.current++;
    setWires((prev) => [
      ...prev.filter((w) => !(w.to.id === to.id && w.to.pin === to.pin)),
      { id, from: { id: from.id, pin: from.pin }, to: { id: to.id, pin: to.pin } },
    ]);
    setMsg('✓ Wire connected.');
  };

  // ── drag a placed component (rAF-throttled for smoothness) ──
  const startDrag = (e, comp) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    if (wrapRef.current) wrapRef.current.focus({ preventScroll: true });
    setSelected({ kind: 'comp', id: comp.id });
    const p0 = toSvg(e);
    const cur = posRef.current[comp.id];
    const off = { x: p0.x - cur.x, y: p0.y - cur.y };
    const d = DEFS[comp.type];
    const sc = cur.s || 1;
    let moved = false, raf = null, last = null;

    const move = (ev) => {
      const q = toSvg(ev);
      if (!moved && Math.hypot(q.x - p0.x, q.y - p0.y) > 3) moved = true;
      if (!moved) return;
      last = q;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = null;
          const nx = clamp(snap(last.x - off.x), 0, CANVAS_W - d.w * sc);
          const ny = clamp(snap(last.y - off.y), 14, CANVAS_H - d.h * sc - 24);
          setPos((prev) => (prev[comp.id] && prev[comp.id].x === nx && prev[comp.id].y === ny ? prev : { ...prev, [comp.id]: { ...prev[comp.id], x: nx, y: ny } }));
        });
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (raf) cancelAnimationFrame(raf);
      if (!moved && comp.type === 'SWITCH') toggleSwitch(comp.id);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ── drag the corner handle to resize a component ──
  const startResize = (e, comp) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const d = DEFS[comp.type];
    let raf = null, latest = null;
    const move = (ev) => {
      latest = toSvg(ev);
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = null;
          const cur = posRef.current[comp.id];
          if (!cur || !latest) return;
          const ns = clamp(roundScale((latest.x - cur.x) / d.w), MIN_SCALE, MAX_SCALE);
          const fit = Math.min(ns, (CANVAS_W - cur.x) / d.w, (CANVAS_H - 24 - cur.y) / d.h);
          setPos((prev) => (prev[comp.id] && prev[comp.id].s === fit ? prev : { ...prev, [comp.id]: { ...prev[comp.id], s: Math.max(MIN_SCALE, fit) } }));
        });
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (raf) cancelAnimationFrame(raf);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ── drag a wire out of a pin ──
  const startWire = (e, comp, pin) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    if (wrapRef.current) wrapRef.current.focus({ preventScroll: true });
    const from = { id: comp.id, pin: pin.id, dir: pin.dir };
    const p0 = toSvg(e);
    let raf = null, latest = p0;
    setWiring({ from, x: p0.x, y: p0.y });
    setSelected(null);

    const move = (ev) => {
      latest = toSvg(ev);
      if (!raf) raf = requestAnimationFrame(() => { raf = null; setWiring((w) => (w ? { ...w, x: latest.x, y: latest.y } : w)); });
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (raf) cancelAnimationFrame(raf);
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const t = el && el.closest ? el.closest('[data-pin]') : null;
      setWiring(null);
      if (t) {
        connect(from, { id: Number(t.getAttribute('data-cid')), pin: t.getAttribute('data-pin'), dir: t.getAttribute('data-dir') });
      } else {
        setMsg('Wire dropped on empty space — drag from one pin and release on another pin.');
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ── drop from the palette ──
  const onDrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('text/plain');
    if (!DEFS[type]) return;
    const p = toSvg(e);
    const d = DEFS[type];
    addComponent(type, p.x - (d.w * DEFAULT_SCALE) / 2, p.y - (d.h * DEFAULT_SCALE) / 2);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelected(); }
  };

  // clear stale analysis when circuit changes
  useEffect(() => { setAnalysis(null); }, [comps.length, wires.length]);

  // tell the parent whenever the circuit (not just positions) changes
  useEffect(() => { if (onChange) onChange(comps, wires); }, [comps, wires]); // eslint-disable-line react-hooks/exhaustive-deps

  // load a circuit requested by the parent (e.g. “Show solution”, “Reset mission”)
  const lastLoad = useRef(loadRequest ? loadRequest.token : null);
  useEffect(() => {
    if (loadRequest && loadRequest.token !== lastLoad.current) {
      lastLoad.current = loadRequest.token;
      applyCircuit(loadRequest.circuit, loadRequest.message);
    }
    /* eslint-disable-next-line */
  }, [loadRequest]);

  // ── derived info ──
  const floating = [];
  comps.forEach((c) => {
    DEFS[c.type].pins.filter((p) => p.dir === 'in').forEach((p) => {
      if (sim.src[`${c.id}:${p.id}`] === undefined) floating.push(`${c.label ? c.label : DEFS[c.type].name} (${p.id.toUpperCase()})`);
    });
  });

  const selectedComp = selected && selected.kind === 'comp' && pos[selected.id] ? comps.find((c) => c.id === selected.id) : null;

  const q = query.trim().toLowerCase();
  const filteredTypes = palette.filter((t) => {
    const d = DEFS[t];
    return !q || d.name.toLowerCase().includes(q) || d.kw.toLowerCase().includes(q) || d.cat.toLowerCase().includes(q) || t.toLowerCase().includes(q);
  });
  const cats = ['Inputs', 'Logic Gates', 'Outputs'];

  return (
    <div className="lg-wide">
      <style>{BASE_STYLES + EDITOR_STYLES}</style>
      {instructions ? instructions : (
      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to build and test a circuit</div>
        <ol>
          <li><strong>Drag</strong> components from the left panel (use the search box to find a gate quickly) and <strong>drop</strong> them on the circuit screen. You can also just click a component to add it.</li>
          <li><strong>Connect wires:</strong> press on a pin (small circle), drag, and release on another pin. Always join an <strong>output</strong> pin (right side) to an <strong>input</strong> pin (left side).</li>
          <li>Keep the <strong>Power</strong> switch ON. <strong>Click a Logic Switch</strong> to toggle it between 0 and 1 and watch the wires turn <span style={{ color: ORANGE, fontWeight: 700 }}>orange (1)</span> or <span style={{ color: BLUE, fontWeight: 700 }}>blue (0)</span>, and the LED glow.</li>
          <li>Drag a component to move it. <strong>Select</strong> a component to resize it — use <strong>Component size − / +</strong>, or drag the purple square at its bottom-right corner. Press <strong>Delete</strong> to remove a selected component or wire.</li>
          <li>Need more room? Change the <strong>Circuit screen</strong> size (up to Huge) and use <strong>Zoom</strong>; the screen scrolls when it is larger than the window. Finally click <strong>Generate Truth Table</strong> to verify your circuit against the theory.</li>
        </ol>
      </div>
      )}

      {/* Toolbar */}
      <div className="lg-toolbar">
        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#3a3550' }}>Power</span>
        <button className={`vscope-power-toggle ${power ? 'on' : ''}`} onClick={() => setPower(!power)} aria-label="Toggle power">
          <span className="vscope-power-knob" />
        </button>
        <span className={`vscope-power-label ${power ? 'on' : 'off'}`}>{power ? 'Circuit ON' : 'Circuit OFF'}</span>
        <span style={{ width: 1, height: 22, background: '#e6dcef', margin: '0 0.2rem' }} />
        <button className="lg-btn danger" onClick={deleteSelected} disabled={!selected}>🗑 Delete selected</button>
        <button className="lg-btn danger" onClick={clearAll} disabled={!comps.length}>Clear all</button>
        {examples && (
          <select className="lg-select" value="" onChange={(e) => loadExample(e.target.value)}>
            <option value="">📂 Load example circuit…</option>
            {Object.entries(examples).map(([k, v]) => (<option key={k} value={k}>{v.name}</option>))}
          </select>
        )}
      </div>

      <div className="lg-toolbar">
        <span className="lg-tool-label">Circuit screen</span>
        <select className="lg-select" value={canvasKey} onChange={(e) => changeCanvas(e.target.value)}>
          {Object.entries(SIZE_PRESETS).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
        </select>
        <span className="lg-tool-label">Zoom</span>
        <button className="lg-btn lg-sq" onClick={() => setZoom((z) => clamp(roundScale((z === null ? 0.7 : z) - 0.1), 0.3, 2))} aria-label="Zoom out">−</button>
        <span className="lg-zoom-val">{zoom === null ? 'Fit' : `${Math.round(zoom * 100)}%`}</span>
        <button className="lg-btn lg-sq" onClick={() => setZoom((z) => clamp(roundScale((z === null ? 0.7 : z) + 0.1), 0.3, 2))} aria-label="Zoom in">+</button>
        <button className="lg-btn" onClick={() => setZoom(null)}>Fit</button>
        <button className="lg-btn" onClick={() => setZoom(1)}>100%</button>
        <span style={{ width: 1, height: 22, background: '#e6dcef', margin: '0 0.2rem' }} />
        <span className="lg-tool-label">Component size</span>
        <button className="lg-btn lg-sq" onClick={() => resizeSelected(-SCALE_STEP)} disabled={!selectedComp} aria-label="Smaller">−</button>
        <span className="lg-zoom-val">{selectedComp ? `${Math.round((pos[selectedComp.id].s || 1) * 100)}%` : '—'}</span>
        <button className="lg-btn lg-sq" onClick={() => resizeSelected(SCALE_STEP)} disabled={!selectedComp} aria-label="Bigger">+</button>
        <button className="lg-btn" onClick={resetSelectedSize} disabled={!selectedComp}>Reset</button>
        <button className="lg-btn" onClick={() => resizeAll(SCALE_STEP)} disabled={!comps.length}>All ＋</button>
        <button className="lg-btn" onClick={() => resizeAll(-SCALE_STEP)} disabled={!comps.length}>All −</button>
      </div>

      <div className={`lg-editor ${aside ? 'with-aside' : ''}`}>
        {/* ── Component panel ── */}
        <div className="lg-palette">
          <input className="lg-search" placeholder="🔍 Search (e.g. nand, 7408, led)…" value={query} onChange={(e) => setQuery(e.target.value)} />
          {filteredTypes.length === 0 && <div style={{ fontSize: '0.78rem', color: '#8a8a9a', padding: '0.4rem' }}>No component found.</div>}
          {cats.map((cat) => {
            const items = filteredTypes.filter((t) => DEFS[t].cat === cat);
            if (!items.length) return null;
            return (
              <div key={cat}>
                <div className="lg-pal-title">{cat}</div>
                {items.map((t) => (
                  <div key={t} className="lg-pal-item" draggable
                    onDragStart={(e) => { e.dataTransfer.setData('text/plain', t); e.dataTransfer.effectAllowed = 'copy'; }}
                    onClick={() => addByClick(t)} title="Drag to the circuit screen, or click to add">
                    <PaletteIcon type={t} />
                    <div>
                      <div className="lg-pal-name">{DEFS[t].name}</div>
                      <div className="lg-pal-sub">{GATE_INFO[t] ? `IC ${GATE_INFO[t].ic}` : t === 'LED' ? 'Output indicator' : t === 'SWITCH' ? 'Click to toggle 0 / 1' : 'Constant source'}</div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
          <div style={{ fontSize: '0.68rem', color: '#8a8a9a', marginTop: '0.6rem', lineHeight: 1.5 }}>
            Tip: drag a component onto the screen, or click it to place it automatically.
          </div>
        </div>

        {/* ── Circuit screen ── */}
        <div>
          <div className={`lg-canvas-wrap ${zoom !== null ? 'zoomed' : ''}`} ref={wrapRef} tabIndex={0} onKeyDown={onKeyDown}
            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }} onDrop={onDrop}>
            <svg ref={svgRef} viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              style={zoom === null ? undefined : { width: CANVAS_W * zoom, height: CANVAS_H * zoom, maxWidth: 'none' }}
              onPointerDown={() => { setSelected(null); if (wrapRef.current) wrapRef.current.focus({ preventScroll: true }); }}>
              <defs>
                <pattern id="lg-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="1" fill="#d9d2e6" />
                </pattern>
              </defs>
              <rect width={CANVAS_W} height={CANVAS_H} fill="#fff" />
              <rect width={CANVAS_W} height={CANVAS_H} fill="url(#lg-grid)" />

              {comps.length === 0 && (
                <g style={{ pointerEvents: 'none' }}>
                  <text x={CANVAS_W / 2} y={CANVAS_H / 2 - 8} textAnchor="middle" fontSize="22" fill="#c9bfd9" fontFamily="Poppins,sans-serif" fontWeight="600">Circuit screen</text>
                  <text x={CANVAS_W / 2} y={CANVAS_H / 2 + 22} textAnchor="middle" fontSize="15" fill="#c9bfd9" fontFamily="Poppins,sans-serif">Drag components here from the left panel</text>
                </g>
              )}

              {/* wires */}
              {wires.map((w) => {
                const p1 = pinWorld(w.from.id, w.from.pin);
                const p2 = pinWorld(w.to.id, w.to.pin);
                const d = wirePath(p1, p2);
                const lv = valueAt(sim, w.from.id, w.from.pin, 'out');
                const isSel = selected && selected.kind === 'wire' && selected.id === w.id;
                return (
                  <g key={w.id}>
                    {isSel && <path d={d} fill="none" stroke={PURPLE} strokeOpacity="0.25" strokeWidth="11" strokeLinecap="round" />}
                    <path d={d} fill="none" stroke={lvColor(lv, power)} strokeWidth="3.6" strokeLinecap="round" />
                    <path d={d} fill="none" stroke="transparent" strokeWidth="16" style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => { e.stopPropagation(); setSelected({ kind: 'wire', id: w.id }); if (wrapRef.current) wrapRef.current.focus({ preventScroll: true }); }} />
                  </g>
                );
              })}

              {/* components */}
              {comps.map((c) => {
                const d = DEFS[c.type];
                const p = pos[c.id];
                if (!p) return null;
                const vals = {};
                d.pins.forEach((pin) => { vals[pin.id] = valueAt(sim, c.id, pin.id, pin.dir); });
                const isSel = selected && selected.kind === 'comp' && selected.id === c.id;
                const sc = p.s || 1;
                let title = '';
                if (c.type === 'SWITCH') title = `${c.label} = ${c.value}`;
                else if (c.type === 'LED') title = c.label;
                else if (c.type === 'VCC') title = '+5 V';
                else if (c.type === 'GND') title = 'GND';
                return (
                  <g key={c.id} transform={`translate(${p.x},${p.y}) scale(${sc})`}>
                    <g className="lg-comp" onPointerDown={(e) => startDrag(e, c)}>
                      <rect x="-2" y="-2" width={d.w + 4} height={d.h + 4} fill="transparent" />
                      {isSel && <rect x="-6" y="-6" width={d.w + 12} height={d.h + 12} rx="8" fill="rgba(91,44,143,0.05)" stroke={PURPLE} strokeWidth={1.5 / sc} strokeDasharray="5 4" />}
                      <PartShape type={c.type} value={c.value} vals={vals} power={power} />
                    </g>
                    {title && (
                      <text x={d.w / 2} y="-9" textAnchor="middle" fontSize="12" fontWeight="700" fill="#3a3550" fontFamily="'Courier New',monospace" style={{ pointerEvents: 'none' }}>{title}</text>
                    )}
                    {GATE_FN[c.type] && (
                      <text x={d.w / 2} y={d.h + 14} textAnchor="middle" fontSize="10" fill="#8a8a9a" fontFamily="Poppins,sans-serif" style={{ pointerEvents: 'none' }}>{c.type}</text>
                    )}
                    {isSel && (
                      <g className="lg-resize" onPointerDown={(e) => startResize(e, c)}>
                        <rect x={d.w - 4} y={d.h - 4} width={40 / Math.min(sc, 1.6)} height={40 / Math.min(sc, 1.6)} fill="transparent" />
                        <rect x={d.w + 2} y={d.h + 2} width={20 / Math.min(sc, 1.6)} height={20 / Math.min(sc, 1.6)} rx="4" fill={PURPLE} stroke="#fff" strokeWidth="1.5" />
                        <path d={`M ${d.w + 6} ${d.h + 2 + 16 / Math.min(sc, 1.6)} L ${d.w + 2 + 16 / Math.min(sc, 1.6)} ${d.h + 6}`} stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                      </g>
                    )}
                    {d.pins.map((pin) => {
                      const connected = pin.dir === 'out'
                        ? wires.some((w) => w.from.id === c.id && w.from.pin === pin.id)
                        : sim.src[`${c.id}:${pin.id}`] !== undefined;
                      const isFloat = power && pin.dir === 'in' && !connected;
                      return (
                        <g key={pin.id}>
                          <circle className="lg-pin-hit" cx={pin.x} cy={pin.y} r="10" fill="transparent"
                            data-pin={pin.id} data-cid={c.id} data-dir={pin.dir}
                            onPointerDown={(e) => startWire(e, c, pin)} />
                          <circle className="lg-pin-dot" cx={pin.x} cy={pin.y} r="4.6" fill={connected ? lvColor(vals[pin.id], power) : '#fff'}
                            stroke={isFloat ? '#d33' : '#5b5470'} strokeWidth={isFloat ? 2.2 : 1.6} style={{ pointerEvents: 'none' }} />
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* rubber-band wire */}
              {wiring && (() => {
                const p1 = pinWorld(wiring.from.id, wiring.from.pin);
                const p2 = { x: wiring.x, y: wiring.y };
                const [s, e] = wiring.from.dir === 'out' ? [p1, p2] : [p2, p1];
                return <path d={wirePath(s, e)} fill="none" stroke={PURPLE} strokeWidth="3" strokeDasharray="7 5" strokeLinecap="round" style={{ pointerEvents: 'none' }} />;
              })()}

              {!power && (
                <g style={{ pointerEvents: 'none' }}>
                  <rect x="12" y="12" width="250" height="30" rx="8" fill="#fff4e5" stroke="#f5d9a8" />
                  <text x="24" y="32" fontSize="13" fontWeight="700" fill="#8a5a00" fontFamily="Poppins,sans-serif">⚡ Power OFF — switch ON to simulate</text>
                </g>
              )}
            </svg>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
            <span className="lg-msg">{msg}</span>
            <span style={{ fontSize: '0.72rem', color: '#8a8a9a' }}>{comps.length} components · {wires.length} wires</span>
          </div>
          <div className="dc-legend-lg" style={{ display: 'flex', gap: '1rem', fontSize: '0.72rem', color: '#6b6b7d', marginTop: '0.4rem', flexWrap: 'wrap' }}>
            <span><b style={{ color: ORANGE }}>━</b> Logic 1 (HIGH)</span>
            <span><b style={{ color: BLUE }}>━</b> Logic 0 (LOW)</span>
            <span><b style={{ color: GRAY }}>━</b> Unknown / not driven</span>
            <span><b style={{ color: '#d33' }}>◯</b> Unconnected input</span>
          </div>
        </div>
        {aside && <div className="lg-aside">{aside}</div>}
      </div>

      {power && floating.length > 0 && (
        <div className="lg-warn">⚠️ {floating.length} input pin{floating.length > 1 ? 's are' : ' is'} not connected (red ring): {floating.slice(0, 6).join(', ')}{floating.length > 6 ? '…' : ''}. A gate with an open input gives an unknown output.</div>
      )}
      {power && !sim.stable && (
        <div className="lg-warn">⚠️ The circuit is unstable (a feedback loop keeps changing the outputs). Remove the loop to read a fixed logic level.</div>
      )}

      {/* ── Circuit analysis ── */}
      {showTruthTable && (
      <div className="dsp-card" style={{ marginTop: '1rem' }}>
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>📊 Verify Your Circuit — Truth Table</h3>
        <p style={{ fontSize: '0.82rem', color: '#444', lineHeight: 1.7, marginTop: 0 }}>
          The simulator tries every combination of your Logic Switches and records what each LED does — exactly what you would do on a hardware kit. Compare the result with the theoretical truth table.
        </p>
        <button className="conv-simulate-btn" style={{ marginTop: 0 }} onClick={() => setAnalysis(analyseCircuit(comps, wires))}>▶ Generate Truth Table</button>

        {analysis && analysis.error && <div className="conv-error-msg">⚠️ {analysis.error}</div>}

        {analysis && !analysis.error && (
          <div style={{ marginTop: '1rem' }}>
            <div style={{ overflowX: 'auto', maxWidth: 520 }}>
              <table className="lg-tt">
                <thead>
                  <tr>
                    {analysis.switches.map((s) => (<th key={s.id}>{s.label}</th>))}
                    {analysis.leds.map((l) => (<th key={l.id} style={{ color: '#c9640f' }}>{l.label}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {analysis.rows.map((r, i) => (
                    <tr key={i}>
                      {r.ins.map((b, j) => (<td key={j}>{b}</td>))}
                      {r.outs.map((o, j) => (<td key={j} style={{ fontWeight: 800, color: o === null ? '#999' : '#1e8e5a' }}>{o === null ? '?' : o}</td>))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {analysis.likeText && (
              <div className="lg-ok">✓ Your circuit behaves like: <strong>{analysis.likeText}</strong></div>
            )}
            {analysis.rows.some((r) => r.outs.some((o) => o === null)) && (
              <div className="lg-warn">⚠️ A “?” means the LED input is not connected or is driven by an open gate input. Complete the wiring and generate the table again.</div>
            )}
          </div>
        )}
      </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════
//  Build circuits from data
// ═══════════════════════════════════════════════════════════

// items: [key, type, x, y, value?]   links: [fromKey, fromPin, toKey, toPin]
function circuitFromItems(items, links, K = 1) {
  const idMap = {};
  const comps = [];
  const pos = {};
  let next = 1;
  const counters = { SWITCH: 0, LED: 0 };
  items.forEach(([k, type, x, y, value]) => {
    const id = next++;
    idMap[k] = id;
    let label = '';
    if (type === 'SWITCH') label = String.fromCharCode(65 + counters.SWITCH++);
    if (type === 'LED') label = `Y${++counters.LED}`;
    comps.push({ id, type, label, value: value || 0 });
    pos[id] = { x: snap(x * K), y: snap(y * K), s: K };
  });
  const wires = links.map(([f, fp, t, tp]) => ({ id: next++, from: { id: idMap[f], pin: fp }, to: { id: idMap[t], pin: tp } }));
  return { comps, pos, wires, nextId: next };
}

// Auto-layout of a small gate network.
//   spec = { inputs: ['A','B'],
//            gates:  [ { t:'NAND', a:'A', b:'B' }, { t:'NAND', a:0, b:0 } ],   // a / b = input name, gate index, '1' or '0'
//            out: 1 }                                                         // what the LED listens to (null = unconnected)
function layoutSpec(spec, opts = {}) {
  const { scale = 1, ox = 20, oy = 20, colW = 170, rowH = 86, ledDepth = null, snap: doSnap = false } = opts;
  const comps = [];
  const wires = [];
  let next = 1;
  const nodes = {};
  const gateNodes = [];
  const byDepth = {};
  const place = (node, depth) => { node.depth = depth; (byDepth[depth] = byDepth[depth] || []).push(node); };

  const consts = [];
  (spec.gates || []).forEach((g) => [g.a, g.b].forEach((s) => { if ((s === '1' || s === '0') && !consts.includes(s)) consts.push(s); }));

  (spec.inputs || []).forEach((name) => {
    const n = { id: next++, type: 'SWITCH', label: name }; nodes[name] = n; comps.push({ id: n.id, type: 'SWITCH', label: name, value: 0 }); place(n, 0);
  });
  consts.forEach((c) => {
    const n = { id: next++, type: c === '1' ? 'VCC' : 'GND' }; nodes[c] = n; comps.push({ id: n.id, type: n.type, label: '', value: 0 }); place(n, 0);
  });

  const ref = (s) => (typeof s === 'number' ? gateNodes[s] : nodes[s]);
  (spec.gates || []).forEach((g, i) => {
    const srcs = [g.a, g.b].filter((s) => s !== undefined && s !== null).map(ref);
    const depth = 1 + Math.max(0, ...srcs.map((n) => n.depth));
    const n = { id: next++, type: g.t }; gateNodes[i] = n; comps.push({ id: n.id, type: g.t, label: '', value: 0 }); place(n, depth);
    const pins = DEFS[g.t].pins.filter((p) => p.dir === 'in').map((p) => p.id);
    [g.a, g.b].forEach((s, k) => {
      if (s === undefined || s === null || !pins[k]) return;
      const from = ref(s);
      wires.push({ id: next++, from: { id: from.id, pin: typeof s === 'number' ? 'y' : 'q' }, to: { id: n.id, pin: pins[k] } });
    });
  });

  const led = { id: next++, type: 'LED' };
  comps.push({ id: led.id, type: 'LED', label: 'Y1', value: 0 });
  const outNode = spec.out === null || spec.out === undefined ? null : ref(spec.out);
  place(led, ledDepth !== null ? ledDepth : (outNode ? outNode.depth + 1 : 1));
  if (outNode) wires.push({ id: next++, from: { id: outNode.id, pin: typeof spec.out === 'number' ? 'y' : 'q' }, to: { id: led.id, pin: 'd' } });

  const maxCount = Math.max(...Object.values(byDepth).map((a) => a.length));
  const centerY = oy + (maxCount * rowH) / 2;
  const pos = {};
  Object.keys(byDepth).forEach((d) => {
    const list = byDepth[d];
    list.forEach((n, i) => {
      const h = DEFS[n.type].h;
      const x = (ox + Number(d) * colW) * scale;
      const y = (centerY + (i - (list.length - 1) / 2) * rowH - h / 2) * scale;
      pos[n.id] = { x: doSnap ? snap(x) : x, y: doSnap ? snap(y) : y, s: scale };
    });
  });
  return { comps, pos, wires, nextId: next };
}

// ═══════════════════════════════════════════════════════════
//  Read-only circuit picture (used in the Math tabs)
// ═══════════════════════════════════════════════════════════
function CircuitView({ comps, pos, wires, power = true, onToggle = null, labels = true }) {
  const sim = useMemo(() => simulate(comps, wires, power), [comps, wires, power]);
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  comps.forEach((c) => {
    const d = DEFS[c.type]; const p = pos[c.id]; const s = p.s || 1;
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + d.w * s); maxY = Math.max(maxY, p.y + d.h * s);
  });
  const pad = 26;
  const vb = `${minX - pad} ${minY - pad - 10} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2 + 20}`;
  const pinWorld = (cid, pinId) => {
    const c = comps.find((x) => x.id === cid); const p = pos[cid]; const s = p.s || 1;
    const pin = DEFS[c.type].pins.find((q) => q.id === pinId);
    return { x: p.x + pin.x * s, y: p.y + pin.y * s };
  };
  return (
    <svg viewBox={vb} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }} role="img" aria-label="Logic circuit">
      {wires.map((w) => {
        const d = wirePath(pinWorld(w.from.id, w.from.pin), pinWorld(w.to.id, w.to.pin));
        return <path key={w.id} d={d} fill="none" stroke={lvColor(valueAt(sim, w.from.id, w.from.pin, 'out'), power)} strokeWidth="3.6" strokeLinecap="round" />;
      })}
      {comps.map((c) => {
        const d = DEFS[c.type]; const p = pos[c.id]; const s = p.s || 1;
        const vals = {};
        d.pins.forEach((pin) => { vals[pin.id] = valueAt(sim, c.id, pin.id, pin.dir); });
        const title = c.type === 'SWITCH' ? `${c.label} = ${c.value}` : c.type === 'LED' ? c.label : c.type === 'VCC' ? '+5 V' : c.type === 'GND' ? 'GND' : '';
        const clickable = c.type === 'SWITCH' && onToggle;
        return (
          <g key={c.id} transform={`translate(${p.x},${p.y}) scale(${s})`}>
            <g onClick={clickable ? () => onToggle(c) : undefined} style={{ cursor: clickable ? 'pointer' : 'default' }}>
              <rect x="-2" y="-2" width={d.w + 4} height={d.h + 4} fill="transparent" />
              <PartShape type={c.type} value={c.value} vals={vals} power={power} />
            </g>
            {title && <text x={d.w / 2} y="-9" textAnchor="middle" fontSize="12" fontWeight="700" fill="#3a3550" fontFamily="'Courier New',monospace" style={{ pointerEvents: 'none' }}>{title}</text>}
            {labels && GATE_FN[c.type] && <text x={d.w / 2} y={d.h + 14} textAnchor="middle" fontSize="10" fill="#8a8a9a" fontFamily="Poppins,sans-serif" style={{ pointerEvents: 'none' }}>{c.type}</text>}
            {d.pins.map((pin) => {
              const connected = pin.dir === 'out' ? wires.some((w) => w.from.id === c.id && w.from.pin === pin.id) : sim.src[`${c.id}:${pin.id}`] !== undefined;
              return <circle key={pin.id} cx={pin.x} cy={pin.y} r="4.6" fill={connected ? lvColor(vals[pin.id], power) : '#fff'} stroke="#5b5470" strokeWidth="1.6" style={{ pointerEvents: 'none' }} />;
            })}
          </g>
        );
      })}
    </svg>
  );
}

export {
  PURPLE, ORANGE, BLUE, GRAY, BASE_STYLES, EDITOR_STYLES,
  GATE_FN, GATE_INFO, GATE_ORDER, TWO_INPUT, lvColor, GateShape, DEFS, PALETTE_ORDER,
  simulate, valueAt, analyseCircuit, SIGNATURES_1, SIGNATURES_2, PartShape,
  CircuitEditor, CircuitView, layoutSpec, circuitFromItems, DEFAULT_SCALE, snap,
};
