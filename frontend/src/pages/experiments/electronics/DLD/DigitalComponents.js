import React, { useState } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';

// ═══════════════════════════════════════════════════════════
//  DLD — Experiment 0
//  Study of Different Digital Electronic Components
//  Self-contained: uses only ExperimentLayout + existing CSS
//  classes (dsp-*, conv-*, sim-tabs, vscope-*). Extra styles
//  for this page are injected via the <style> block below.
// ═══════════════════════════════════════════════════════════

const PURPLE = '#5b2c8f';
const ORANGE = '#f5821f';
const GREEN  = '#1e8e5a';

const STYLES = `
.dc-pills { display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:1rem; }
.dc-pill {
  padding:0.45rem 1rem; border:1.5px solid #e6dcef; background:#fff; color:#5b2c8f;
  border-radius:999px; font-family:'Poppins',sans-serif; font-size:0.78rem; font-weight:600;
  cursor:pointer; transition:all 0.2s;
}
.dc-pill:hover { border-color:#5b2c8f; }
.dc-pill.active { background:linear-gradient(90deg,#5b2c8f,#f5821f); color:#fff; border-color:transparent; }

.dc-lib { display:grid; grid-template-columns:300px 1fr; gap:1rem; align-items:start; }
.dc-list { max-height:640px; overflow-y:auto; display:flex; flex-direction:column; gap:0.4rem; padding-right:4px; }
.dc-row {
  display:flex; align-items:center; gap:0.7rem; padding:0.45rem 0.6rem; background:#fff;
  border:1px solid #e6dcef; border-radius:8px; cursor:pointer; transition:all 0.15s; text-align:left;
  font-family:'Poppins',sans-serif;
}
.dc-row:hover { border-color:#5b2c8f; transform:translateX(3px); }
.dc-row.active { background:#f3ecfa; border-color:#5b2c8f; }
.dc-row-name { font-size:0.82rem; font-weight:600; color:#1e1033; }
.dc-row-cat  { font-size:0.68rem; color:#8a8a9a; }
.dc-row svg  { flex-shrink:0; background:#faf8fc; border-radius:6px; }

.dc-detail-head { display:flex; gap:1rem; align-items:center; flex-wrap:wrap; margin-bottom:0.8rem; }
.dc-detail-head svg { background:#faf8fc; border:1px solid #e6dcef; border-radius:10px; }
.dc-cat-tag {
  display:inline-block; font-size:0.68rem; font-weight:700; padding:0.15rem 0.6rem; border-radius:999px;
  background:#f3ecfa; color:#5b2c8f; margin-bottom:0.3rem;
}
.dc-spec-table { width:100%; border-collapse:collapse; font-size:0.82rem; margin:0.5rem 0 0.9rem; }
.dc-spec-table td { padding:0.4rem 0.6rem; border-top:1px solid #e6dcef; vertical-align:top; }
.dc-spec-table td:first-child { width:36%; font-weight:600; color:#5b2c8f; background:#faf8fc; }
.dc-lab-note {
  padding:0.7rem 0.9rem; background:#fff7ee; border-left:4px solid #f5821f; border-radius:6px;
  font-size:0.82rem; color:#5a3a12; line-height:1.6;
}
.dc-search {
  width:100%; padding:0.55rem 0.8rem; border:1.5px solid #e6dcef; border-radius:8px;
  font-family:'Poppins',sans-serif; font-size:0.82rem; outline:none; box-sizing:border-box; margin-bottom:0.6rem;
}
.dc-search:focus { border-color:#5b2c8f; box-shadow:0 0 0 3px rgba(91,44,143,0.1); }
.dc-cats { display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.6rem; }
.dc-cat-btn {
  padding:0.25rem 0.65rem; border:1px solid #e6dcef; background:#fff; border-radius:6px;
  font-size:0.72rem; font-weight:600; color:#6b6b7d; cursor:pointer; font-family:'Poppins',sans-serif;
}
.dc-cat-btn.active { background:#5b2c8f; color:#fff; border-color:#5b2c8f; }

.dc-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
.dc-grid-4 { display:grid; grid-template-columns:repeat(4,1fr); gap:0.8rem; }
.dc-select {
  width:100%; padding:0.6rem 0.7rem; border:1.5px solid #e6dcef; border-radius:8px; background:#fff;
  font-family:'Poppins',sans-serif; font-size:0.82rem; outline:none; box-sizing:border-box;
}
.dc-select:focus { border-color:#5b2c8f; }
.dc-result-box {
  margin-top:1rem; padding:1rem; background:#faf8fc; border:1px solid #e6dcef; border-radius:10px;
  text-align:center;
}
.dc-big-value { font-size:1.6rem; font-weight:800; color:#5b2c8f; font-family:'Courier New',monospace; }
.dc-formula-line { font-family:'Courier New',monospace; font-size:0.85rem; color:#3a3550; }

.dc-hw-grid { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:1rem; align-items:start; }
.dc-board { background:#e9f5ee; border:2px solid #b7dcc6; border-radius:12px; padding:0.6rem; }
.dc-board svg { width:100%; height:auto; display:block; }
.dc-status-row { display:flex; gap:0.6rem; flex-wrap:wrap; align-items:center; margin-top:0.8rem; }

.dc-led {
  width:34px; height:34px; border-radius:50%; background:#5c1a1a; border:3px solid #333;
  box-shadow:inset 0 0 6px rgba(0,0,0,0.6); transition:all 0.15s;
}
.dc-led.on { background:#ff3b30; box-shadow:0 0 18px 6px rgba(255,59,48,0.65), inset 0 0 6px rgba(255,255,255,0.6); }
.dc-meter {
  background:#10261a; color:#6dff9c; font-family:'Courier New',monospace; font-weight:700;
  font-size:1.5rem; padding:0.35rem 0.9rem; border-radius:8px; border:3px solid #333; min-width:92px; text-align:right;
}
.dc-meter.off { color:#2c4a38; }
.dc-switch-row { display:flex; align-items:center; gap:0.7rem; margin-bottom:0.7rem; }
.dc-switch-btn {
  min-width:92px; padding:0.45rem 0.8rem; border-radius:8px; border:2px solid #cfc3de; background:#fff;
  font-family:'Courier New',monospace; font-weight:700; font-size:0.9rem; cursor:pointer; color:#6b6b7d; transition:all 0.15s;
}
.dc-switch-btn.high { background:#f5821f; border-color:#c9640f; color:#fff; }
.dc-wire-row { display:flex; align-items:center; gap:0.5rem; font-size:0.82rem; margin-bottom:0.45rem; cursor:pointer; color:#3a3550; }
.dc-wire-row input { accent-color:#5b2c8f; width:16px; height:16px; }

.dc-tt { width:100%; border-collapse:collapse; font-family:'Courier New',monospace; font-size:0.88rem; text-align:center; }
.dc-tt th { background:#f3ecfa; color:#5b2c8f; padding:0.45rem; }
.dc-tt td { padding:0.4rem; border-top:1px solid #e6dcef; }
.dc-tt tr.active td { background:#fff1e2; font-weight:800; color:#c9640f; }

.dc-warn {
  margin-top:0.8rem; padding:0.6rem 0.9rem; background:#fff4e5; border:1px solid #f5d9a8;
  border-radius:8px; color:#8a5a00; font-size:0.82rem; line-height:1.55;
}
.dc-ok {
  margin-top:0.8rem; padding:0.6rem 0.9rem; background:#f0fdf4; border:1px solid #bbf7d0;
  border-radius:8px; color:#166534; font-size:0.82rem; line-height:1.55;
}
.dc-legend { display:flex; flex-wrap:wrap; gap:0.8rem; font-size:0.72rem; color:#6b6b7d; margin-top:0.5rem; }
.dc-legend span::before {
  content:''; display:inline-block; width:10px; height:10px; border-radius:2px; margin-right:5px; background:var(--c);
  vertical-align:middle;
}

@media (max-width:820px) {
  .dc-lib, .dc-hw-grid, .dc-grid-2 { grid-template-columns:1fr; }
  .dc-grid-4 { grid-template-columns:1fr 1fr; }
  .dc-list { max-height:260px; }
}
`;

// ═══════════════════════════════════════════════════════════
//  DATA — logic gates & pin maps (all 14-pin DIP)
// ═══════════════════════════════════════════════════════════
const GATE_ICS = {
  '7400': { gate: 'NAND', name: 'Quad 2-input NAND', inputs: 2, fn: (a, b) => (a && b ? 0 : 1) },
  '7402': { gate: 'NOR',  name: 'Quad 2-input NOR',  inputs: 2, fn: (a, b) => (a || b ? 0 : 1) },
  '7404': { gate: 'NOT',  name: 'Hex Inverter',      inputs: 1, fn: (a) => (a ? 0 : 1) },
  '7408': { gate: 'AND',  name: 'Quad 2-input AND',  inputs: 2, fn: (a, b) => (a && b ? 1 : 0) },
  '7432': { gate: 'OR',   name: 'Quad 2-input OR',   inputs: 2, fn: (a, b) => (a || b ? 1 : 0) },
  '7486': { gate: 'XOR',  name: 'Quad 2-input XOR',  inputs: 2, fn: (a, b) => (a !== b ? 1 : 0) },
};

const STD_MAP = {
  1: { a: 1,  b: 2,  y: 3 },
  2: { a: 4,  b: 5,  y: 6 },
  3: { a: 10, b: 9,  y: 8 },
  4: { a: 13, b: 12, y: 11 },
};
const NOR_MAP = {
  1: { y: 1,  a: 2,  b: 3 },
  2: { y: 4,  a: 5,  b: 6 },
  3: { y: 10, a: 8,  b: 9 },
  4: { y: 13, a: 11, b: 12 },
};
const NOT_MAP = {
  1: { a: 1,  y: 2 },
  2: { a: 3,  y: 4 },
  3: { a: 5,  y: 6 },
  4: { a: 9,  y: 8 },
  5: { a: 11, y: 10 },
  6: { a: 13, y: 12 },
};

function getPinMap(ic) {
  if (ic === '7402') return NOR_MAP;
  if (ic === '7404') return NOT_MAP;
  return STD_MAP;
}

// Builds { pin: { text, kind } } for a gate IC. activeGate highlights one gate.
function buildGatePinInfo(ic, activeGate) {
  const map = getPinMap(ic);
  const info = { 14: { text: 'VCC', kind: 'vcc' }, 7: { text: 'GND', kind: 'gnd' } };
  Object.keys(map).forEach((g) => {
    const gNum = Number(g);
    const active = activeGate === null || activeGate === gNum;
    ['a', 'b', 'y'].forEach((k) => {
      if (map[g][k]) {
        info[map[g][k]] = {
          text: `${g}${k.toUpperCase()}`,
          kind: !active ? 'other' : k === 'y' ? 'out' : 'in',
        };
      }
    });
  });
  return info;
}

// ═══════════════════════════════════════════════════════════
//  DATA — component library
// ═══════════════════════════════════════════════════════════
const CATEGORIES = ['All', 'Passive', 'Semiconductor', 'Logic Gate ICs', 'MSI & Sequential ICs', 'Interface & Wiring', 'Power & Instruments'];

const COMPONENTS = [
  // ── Passive ──
  {
    id: 'resistor', name: 'Resistor', cat: 'Passive', symbol: 'resistor',
    desc: 'A two-terminal component that opposes the flow of current. In digital circuits it limits current through LEDs and sets a defined logic level as a pull-up or pull-down.',
    specs: [['Unit', 'Ohm (Ω)'], ['Marking', '4-band or 5-band colour code'], ['Common rating', '¼ W carbon film, ±5 % tolerance'], ['Symbol letter', 'R']],
    lab: 'Use 220 Ω – 470 Ω in series with every LED, and 1 kΩ – 10 kΩ as pull-up / pull-down on switch inputs.',
  },
  {
    id: 'capacitor', name: 'Capacitor', cat: 'Passive', symbol: 'capacitor',
    desc: 'Stores electric charge between two plates. A 0.1 µF ceramic capacitor placed across VCC and GND near an IC filters supply noise (decoupling). Electrolytic capacitors are polarised and larger in value.',
    specs: [['Unit', 'Farad (F) — usually µF, nF, pF'], ['Types', 'Ceramic (non-polar), Electrolytic (polar)'], ['Typical use', '0.1 µF bypass, 10 µF – 1000 µF filter'], ['Symbol letter', 'C']],
    lab: 'Fit a 0.1 µF ceramic capacitor close to the supply pins of an IC. Never connect an electrolytic capacitor with reversed polarity.',
  },
  {
    id: 'potentiometer', name: 'Potentiometer', cat: 'Passive', symbol: 'pot',
    desc: 'A three-terminal variable resistor. Turning the shaft moves a wiper along the resistive track, giving an adjustable voltage divider.',
    specs: [['Terminals', '3 (two ends + wiper)'], ['Typical values', '1 kΩ, 10 kΩ, 100 kΩ'], ['Taper', 'Linear (B) or logarithmic (A)'], ['Symbol letter', 'VR / RV']],
    lab: 'Used to vary the input voltage slowly and observe where an input changes from LOW to HIGH, and to tune the 555 timer frequency.',
  },

  // ── Semiconductor ──
  {
    id: 'led', name: 'LED (Light Emitting Diode)', cat: 'Semiconductor', symbol: 'led',
    desc: 'A diode that emits light when forward biased. It is the standard output indicator for logic levels: glowing = logic 1, dark = logic 0. It must always be used with a series resistor.',
    specs: [['Forward voltage (Vf)', 'Red ≈ 1.8 – 2.2 V, Blue / White ≈ 3.0 – 3.4 V'], ['Forward current (If)', '10 – 20 mA typical, 30 mA absolute max'], ['Polarity', 'Longer lead = Anode (+), flat edge = Cathode (−)'], ['Symbol letter', 'D / LED']],
    lab: 'Output indicator for every gate, adder, decoder and flip-flop experiment. Use the LED Resistor Calculator in this page to choose the series resistor.',
  },
  {
    id: 'diode', name: 'Diode (1N4007 / 1N4148)', cat: 'Semiconductor', symbol: 'diode',
    desc: 'A PN-junction device that conducts current in one direction only. A silicon diode drops about 0.7 V when conducting. 1N4007 is a rectifier diode, 1N4148 is a fast small-signal diode.',
    specs: [['1N4007', '1 A forward current, 1000 V peak inverse voltage'], ['1N4148', 'Small signal, fast switching (~4 ns)'], ['Forward drop', '≈ 0.7 V (silicon)'], ['Polarity', 'Band marks the cathode']],
    lab: 'Used for reverse-polarity protection of a supply and to build simple diode logic (AND / OR) gates.',
  },
  {
    id: 'bjt', name: 'Transistor (BC547 NPN BJT)', cat: 'Semiconductor', symbol: 'bjt',
    desc: 'A three-terminal switching and amplifying device. In digital electronics it works as an electronic switch — saturated (ON) for logic 1 at the base and cut-off (OFF) for logic 0. Every logic gate is internally built from transistors.',
    specs: [['Terminals', 'Collector (C), Base (B), Emitter (E)'], ['BC547 ratings', 'IC max 100 mA, VCEO 45 V'], ['Switch states', 'Cut-off = OFF, Saturation = ON'], ['Symbol letter', 'Q / T']],
    lab: 'Use a BC547 with a base resistor (≈ 10 kΩ) to build a NOT gate (inverter) and to drive loads that need more current than an IC pin can give.',
  },

  // ── Logic gate ICs ──
  { id: 'ic7400', ic: '7400', name: 'IC 7400 — Quad NAND', cat: 'Logic Gate ICs', symbol: 'dip', pins: 14,
    desc: 'Contains four independent 2-input NAND gates in a 14-pin DIP. NAND is a universal gate: any other gate can be built from it.',
    specs: [['Function', 'Y = (A·B)′'], ['Package / power', '14-pin DIP, VCC = pin 14, GND = pin 7'], ['Gates inside', '4']],
    lab: 'Main IC for Experiment 2 (realising AND, OR, NOT from universal gates).' },
  { id: 'ic7402', ic: '7402', name: 'IC 7402 — Quad NOR', cat: 'Logic Gate ICs', symbol: 'dip', pins: 14,
    desc: 'Contains four independent 2-input NOR gates. NOR is also a universal gate. Note its pin-out is different: the output is pin 1 for the first gate, not pin 3.',
    specs: [['Function', 'Y = (A + B)′'], ['Package / power', '14-pin DIP, VCC = pin 14, GND = pin 7'], ['Gates inside', '4']],
    lab: 'Used to realise basic gates from NOR. Always check the pin diagram — the 7402 pin-out differs from 7400 / 7408 / 7432 / 7486.' },
  { id: 'ic7404', ic: '7404', name: 'IC 7404 — Hex Inverter', cat: 'Logic Gate ICs', symbol: 'dip', pins: 14,
    desc: 'Contains six independent NOT gates (inverters). The output is the complement of the input.',
    specs: [['Function', 'Y = A′'], ['Package / power', '14-pin DIP, VCC = pin 14, GND = pin 7'], ['Gates inside', '6']],
    lab: 'Provides complemented inputs in decoder, multiplexer and comparator circuits.' },
  { id: 'ic7408', ic: '7408', name: 'IC 7408 — Quad AND', cat: 'Logic Gate ICs', symbol: 'dip', pins: 14,
    desc: 'Contains four independent 2-input AND gates. Output is HIGH only when both inputs are HIGH.',
    specs: [['Function', 'Y = A·B'], ['Package / power', '14-pin DIP, VCC = pin 14, GND = pin 7'], ['Gates inside', '4']],
    lab: 'Used in half adder (carry), full adder and comparator circuits.' },
  { id: 'ic7432', ic: '7432', name: 'IC 7432 — Quad OR', cat: 'Logic Gate ICs', symbol: 'dip', pins: 14,
    desc: 'Contains four independent 2-input OR gates. Output is HIGH when at least one input is HIGH.',
    specs: [['Function', 'Y = A + B'], ['Package / power', '14-pin DIP, VCC = pin 14, GND = pin 7'], ['Gates inside', '4']],
    lab: 'Used to combine carry terms in the full adder.' },
  { id: 'ic7486', ic: '7486', name: 'IC 7486 — Quad XOR', cat: 'Logic Gate ICs', symbol: 'dip', pins: 14,
    desc: 'Contains four independent 2-input exclusive-OR gates. Output is HIGH when the inputs are different.',
    specs: [['Function', 'Y = A ⊕ B'], ['Package / power', '14-pin DIP, VCC = pin 14, GND = pin 7'], ['Gates inside', '4']],
    lab: 'Generates the SUM output of half and full adders and the difference output of a subtractor.' },

  // ── MSI & sequential ICs ──
  { id: 'ic74138', name: 'IC 74LS138 — 3-to-8 Decoder / Demux', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 16, label: '74138', vcc: 16, gnd: 8,
    desc: 'Decodes a 3-bit binary input into one of 8 active-LOW outputs. With one enable used as data input it works as a 1-to-8 demultiplexer.',
    specs: [['Inputs', 'A, B, C (select) + enables G1, G2A, G2B'], ['Outputs', 'Y0 – Y7, active LOW'], ['Package / power', '16-pin DIP, VCC = 16, GND = 8']],
    lab: 'Experiment 5 (decoder) and Experiment 6 (demultiplexer).' },
  { id: 'ic74148', name: 'IC 74LS148 — 8-to-3 Priority Encoder', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 16, label: '74148', vcc: 16, gnd: 8,
    desc: 'Encodes the highest-priority active input among 8 lines into a 3-bit binary code. Inputs and outputs are active LOW.',
    specs: [['Inputs', '0 – 7 (active LOW) + enable EI'], ['Outputs', 'A0, A1, A2 + GS, EO'], ['Package / power', '16-pin DIP, VCC = 16, GND = 8']],
    lab: 'Experiment 5 (encoder).' },
  { id: 'ic74151', name: 'IC 74LS151 — 8-to-1 Multiplexer', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 16, label: '74151', vcc: 16, gnd: 8,
    desc: 'Selects one of 8 data inputs and passes it to the output, as decided by 3 select lines. It can also implement any 3-variable Boolean function.',
    specs: [['Data inputs', 'D0 – D7'], ['Select lines', 'A, B, C'], ['Outputs', 'Y and W (complement), strobe active LOW'], ['Package / power', '16-pin DIP, VCC = 16, GND = 8']],
    lab: 'Experiment 6 (multiplexer).' },
  { id: 'ic7483', name: 'IC 7483 — 4-bit Binary Adder', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 16, label: '7483', vcc: 5, gnd: 12,
    desc: 'Adds two 4-bit binary numbers with a carry input and produces a 4-bit sum and carry output. Note: its power pins are NOT 16 / 8.',
    specs: [['Inputs', 'A1 – A4, B1 – B4, C0 (carry in)'], ['Outputs', 'Σ1 – Σ4, C4 (carry out)'], ['Package / power', '16-pin DIP, VCC = pin 5, GND = pin 12']],
    lab: 'Extension of the full adder (Experiment 4) to multi-bit addition.' },
  { id: 'ic7485', name: 'IC 7485 — 4-bit Magnitude Comparator', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 16, label: '7485', vcc: 16, gnd: 8,
    desc: 'Compares two 4-bit numbers and indicates A > B, A = B or A < B. Cascade inputs allow comparison of longer words.',
    specs: [['Inputs', 'A0 – A3, B0 – B3 + cascade inputs'], ['Outputs', 'A>B, A=B, A<B'], ['Package / power', '16-pin DIP, VCC = 16, GND = 8']],
    lab: 'Experiment 7 (comparator).' },
  { id: 'ic7474', name: 'IC 7474 — Dual D Flip-Flop', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 14, label: '7474', vcc: 14, gnd: 7,
    desc: 'Two independent positive-edge-triggered D flip-flops, each with asynchronous preset and clear. Q follows D at the rising edge of the clock.',
    specs: [['Inputs', 'D, CLK, PRE (active LOW), CLR (active LOW)'], ['Outputs', 'Q and Q′'], ['Package / power', '14-pin DIP, VCC = 14, GND = 7']],
    lab: 'Experiment 8 (flip-flops) and sequential circuits.' },
  { id: 'ic7476', name: 'IC 7476 — Dual JK Flip-Flop', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 16, label: '7476', vcc: 5, gnd: 13,
    desc: 'Two independent JK flip-flops with preset and clear. J = K = 1 makes the output toggle on every clock. Note: power pins are 5 and 13.',
    specs: [['Inputs', 'J, K, CLK, PRE, CLR'], ['Outputs', 'Q and Q′'], ['Package / power', '16-pin DIP, VCC = pin 5, GND = pin 13']],
    lab: 'Experiment 8 (JK and T flip-flops) and counters.' },
  { id: 'ic7447', name: 'IC 7447 — BCD to 7-Segment Driver', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 16, label: '7447', vcc: 16, gnd: 8,
    desc: 'Converts a 4-bit BCD input into the seven segment signals a–g. Its outputs are active LOW, so it drives a common-anode display.',
    specs: [['Inputs', 'A, B, C, D (BCD) + LT, RBI, BI'], ['Outputs', 'a – g, active LOW'], ['Package / power', '16-pin DIP, VCC = 16, GND = 8']],
    lab: 'Shows decoder action on a real 7-segment display.' },
  { id: 'ic555', name: 'IC 555 — Timer', cat: 'MSI & Sequential ICs', symbol: 'dip', pins: 8, label: 'NE555', vcc: 8, gnd: 1,
    desc: 'A versatile timer IC. In astable mode it produces a continuous square wave, which makes it a convenient clock source for flip-flops and counters.',
    specs: [['Supply', '4.5 V – 16 V'], ['Astable frequency', 'f ≈ 1.44 / ((R1 + 2·R2)·C)'], ['Package / power', '8-pin DIP, VCC = pin 8, GND = pin 1']],
    lab: 'Used as a clock generator for sequential circuits (Experiments 8 – 10).' },

  // ── Interface & wiring ──
  {
    id: 'switch', name: 'Switches (SPST, Push Button, DIP)', cat: 'Interface & Wiring', symbol: 'switch',
    desc: 'Switches give logic inputs. A toggle (SPST) switch holds its state, a push button is momentary, and a DIP switch packs 4 or 8 small switches in one IC-sized block. With a pull-up or pull-down resistor they give a clean 1 or 0.',
    specs: [['SPST', 'Single pole, single throw — ON / OFF'], ['Push button', 'Momentary contact'], ['DIP switch', '4 or 8 switches in a DIP package']],
    lab: 'Logic switches on the trainer kit supply the inputs A, B, C … of every circuit.',
  },
  {
    id: 'sevenseg', name: '7-Segment Display', cat: 'Interface & Wiring', symbol: 'sevenseg',
    desc: 'Eight LEDs (segments a – g and decimal point) arranged to show digits 0 – 9. Common-cathode types need HIGH to light a segment; common-anode types need LOW.',
    specs: [['Segments', 'a, b, c, d, e, f, g, dp'], ['Types', 'Common cathode / common anode'], ['Series resistor', '220 Ω – 470 Ω per segment']],
    lab: 'Used with the 7447 BCD-to-7-segment decoder.',
  },
  {
    id: 'breadboard', name: 'Breadboard', cat: 'Interface & Wiring', symbol: 'breadboard',
    desc: 'A solderless board for building temporary circuits. The five holes in each short row are connected together; the long rails on the sides carry VCC and GND. ICs straddle the centre gap.',
    specs: [['Rows', '5 holes connected per half-row (a–e, f–j)'], ['Power rails', 'Run along the long edges'], ['Centre gap', 'Place DIP ICs across it']],
    lab: 'Every circuit in this lab is wired on a breadboard or on the IC trainer kit.',
  },
  {
    id: 'wires', name: 'Jumper / Connecting Wires', cat: 'Interface & Wiring', symbol: 'wires',
    desc: 'Solid-core wires used to connect points on a breadboard. By convention red goes to VCC (+5 V) and black to GND.',
    specs: [['Wire', 'Single-strand 22 AWG, stripped ends'], ['Colour code', 'Red = +5 V, Black = GND'], ['Tip', 'Keep wires short and flat']],
    lab: 'Loose or wrongly placed wires are the most common reason for a circuit not working.',
  },

  // ── Power & instruments ──
  {
    id: 'supply', name: 'DC Regulated Power Supply', cat: 'Power & Instruments', symbol: 'supply',
    desc: 'Provides a steady DC voltage. TTL ICs (74xx) need a regulated +5 V supply, in the range 4.75 V – 5.25 V. Higher voltage can destroy them.',
    specs: [['Typical range', '0 – 30 V, with current limit'], ['For TTL ICs', '+5 V ± 5 %'], ['Terminals', 'Red (+), Black (−), Green (earth)']],
    lab: 'Set 5 V on the display BEFORE connecting it to the circuit.',
  },
  {
    id: 'reg7805', name: 'IC 7805 — +5 V Voltage Regulator', cat: 'Power & Instruments', symbol: 'regulator',
    desc: 'A three-terminal regulator that converts a higher unregulated DC input (about 7 V – 25 V) into a steady +5 V output, up to 1 A.',
    specs: [['Output', '+5 V fixed'], ['Input range', 'about 7 V – 25 V'], ['Max current', '1 A (with heat-sink)'], ['Pins', 'Input, Ground, Output']],
    lab: 'Builds the +5 V supply for TTL circuits from a battery or adapter.',
  },
  {
    id: 'trainer', name: 'Digital IC Trainer Kit', cat: 'Power & Instruments', symbol: 'trainer',
    desc: 'A ready-made experiment board with a built-in +5 V supply, logic switches, LED indicators, a pulse (clock) generator, a breadboard area and often a 7-segment display.',
    specs: [['Supply', 'Built-in regulated +5 V'], ['Inputs', 'Logic switches, push-button pulse'], ['Outputs', 'LED indicators, 7-segment display']],
    lab: 'The Hardware Simulation tab of this experiment is a virtual IC trainer kit.',
  },
  {
    id: 'dmm', name: 'Digital Multimeter', cat: 'Power & Instruments', symbol: 'meter',
    desc: 'Measures voltage, current and resistance and tests continuity. Used to confirm the logic voltage at an IC pin.',
    specs: [['Measures', 'DC / AC volts, current, resistance, continuity'], ['Probes', 'Red (+), Black (COM)'], ['Logic check', 'HIGH ≈ 3.4 V, LOW ≈ 0.2 V (typical TTL)']],
    lab: 'Switch to the DC volts range and place the black probe on GND before measuring.',
  },
  {
    id: 'cro', name: 'Cathode Ray Oscilloscope (CRO)', cat: 'Power & Instruments', symbol: 'cro',
    desc: 'Displays voltage against time. It lets you see clock waveforms and measure period, frequency and the small delay between input and output of a gate.',
    specs: [['Controls', 'Volts/div, Time/div, trigger, position'], ['Channels', 'Usually 2'], ['Use', 'Clock, timing, propagation delay']],
    lab: 'Used in Experiment 11 to measure propagation delay.',
  },
  {
    id: 'funcgen', name: 'Function Generator', cat: 'Power & Instruments', symbol: 'funcgen',
    desc: 'Produces sine, square and triangular waveforms of adjustable frequency and amplitude. Its TTL output gives a 0 – 5 V square wave for use as a clock.',
    specs: [['Waveforms', 'Sine, square, triangle'], ['TTL output', '0 – 5 V square wave'], ['Controls', 'Frequency, amplitude, offset']],
    lab: 'Feeds the clock input of flip-flops and counters.',
  },
  {
    id: 'probe', name: 'Logic Probe', cat: 'Power & Instruments', symbol: 'probe',
    desc: 'A pen-shaped tester that shows whether a node is at logic HIGH, LOW, or is pulsing, using indicator LEDs. It is powered from the circuit under test.',
    specs: [['Indicates', 'HIGH, LOW, pulse'], ['Power', 'From the circuit VCC and GND clips'], ['Use', 'Quick debugging of ICs']],
    lab: 'Touch the tip to an IC pin to see its logic state without a multimeter.',
  },
];

// ═══════════════════════════════════════════════════════════
//  SVG — component symbols / illustrations
// ═══════════════════════════════════════════════════════════
function ComponentSymbol({ symbol, label, pins = 14, width = 120, height = 80 }) {
  const stroke = PURPLE;
  const sw = 2.4;
  const common = { fill: 'none', stroke, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round' };
  let body = null;

  switch (symbol) {
    case 'resistor':
      body = <path {...common} d="M5 40 H25 L30 26 L40 54 L50 26 L60 54 L70 26 L80 54 L90 26 L95 40 H115" />;
      break;
    case 'capacitor':
      body = (<g {...common}><path d="M5 40 H50" /><path d="M50 20 V60" /><path d="M70 20 V60" /><path d="M70 40 H115" /></g>);
      break;
    case 'pot':
      body = (<g {...common}>
        <path d="M5 50 H25 L30 38 L40 62 L50 38 L60 62 L70 38 L80 62 L90 38 L95 50 H115" />
        <path d="M60 8 V34" /><polygon points="54,26 60,36 66,26" fill={stroke} />
      </g>);
      break;
    case 'led':
    case 'diode':
      body = (<g {...common}>
        <path d="M5 40 H45" /><polygon points="45,22 45,58 75,40" fill="#f3ecfa" />
        <path d="M75 22 V58" /><path d="M75 40 H115" />
        {symbol === 'led' && (<>
          <path d="M60 20 L74 6" stroke={ORANGE} /><path d="M72 22 L86 8" stroke={ORANGE} />
          <polygon points="74,6 68,8 72,12" fill={ORANGE} stroke={ORANGE} /><polygon points="86,8 80,10 84,14" fill={ORANGE} stroke={ORANGE} />
        </>)}
      </g>);
      break;
    case 'bjt':
      body = (<g {...common}>
        <circle cx="62" cy="40" r="26" />
        <path d="M8 40 H44" /><path d="M44 24 V56" />
        <path d="M44 33 L70 15 V6" /><path d="M44 47 L70 65 V74" />
        <polygon points="62,60 70,65 64,53" fill={stroke} />
      </g>);
      break;
    case 'switch':
      body = (<g {...common}>
        <path d="M5 52 H34" /><circle cx="37" cy="52" r="3" fill="#fff" />
        <path d="M37 52 L78 28" /><circle cx="82" cy="52" r="3" fill="#fff" /><path d="M85 52 H115" />
      </g>);
      break;
    case 'sevenseg': {
      const on = ORANGE, off = '#e6dcef';
      body = (<g stroke="none">
        <rect x="44" y="6" width="32" height="6" rx="2" fill={on} />
        <rect x="38" y="13" width="6" height="26" rx="2" fill={on} />
        <rect x="76" y="13" width="6" height="26" rx="2" fill={on} />
        <rect x="44" y="40" width="32" height="6" rx="2" fill={off} />
        <rect x="38" y="47" width="6" height="26" rx="2" fill={on} />
        <rect x="76" y="47" width="6" height="26" rx="2" fill={off} />
        <rect x="44" y="74" width="32" height="5" rx="2" fill={on} />
        <circle cx="92" cy="75" r="3" fill={off} />
      </g>);
      break;
    }
    case 'breadboard': {
      const dots = [];
      [14, 21].forEach((y) => { for (let x = 18; x <= 102; x += 7) dots.push(<circle key={`t${x}${y}`} cx={x} cy={y} r="1.6" fill="#555" />); });
      [32, 38].forEach((y) => { for (let x = 18; x <= 102; x += 7) dots.push(<circle key={`u${x}${y}`} cx={x} cy={y} r="1.6" fill="#555" />); });
      [50, 56].forEach((y) => { for (let x = 18; x <= 102; x += 7) dots.push(<circle key={`l${x}${y}`} cx={x} cy={y} r="1.6" fill="#555" />); });
      [67, 74].forEach((y) => { for (let x = 18; x <= 102; x += 7) dots.push(<circle key={`b${x}${y}`} cx={x} cy={y} r="1.6" fill="#555" />); });
      body = (<g>
        <rect x="8" y="6" width="104" height="73" rx="5" fill="#f5f1e6" stroke={stroke} strokeWidth="2" />
        <rect x="14" y="43" width="92" height="3" fill="#c9c3b3" />
        <line x1="12" y1="10" x2="108" y2="10" stroke="#d33" strokeWidth="1.2" />
        <line x1="12" y1="26" x2="108" y2="26" stroke="#36c" strokeWidth="1.2" />
        {dots}
      </g>);
      break;
    }
    case 'wires':
      body = (<g fill="none" strokeWidth="3.4" strokeLinecap="round">
        <path d="M10 62 C40 8 70 8 110 20" stroke="#d33" />
        <path d="M10 70 C40 30 80 30 110 44" stroke="#222" />
        <path d="M10 52 C50 70 70 70 110 62" stroke={ORANGE} />
      </g>);
      break;
    case 'supply':
      body = (<g>
        <rect x="12" y="10" width="96" height="60" rx="6" fill="#efe9f7" stroke={stroke} strokeWidth="2" />
        <rect x="20" y="18" width="46" height="20" rx="3" fill="#10261a" />
        <text x="43" y="33" textAnchor="middle" fontSize="13" fontFamily="'Courier New',monospace" fill="#6dff9c" fontWeight="700">5.00</text>
        <circle cx="88" cy="28" r="10" fill="#fff" stroke={stroke} strokeWidth="2" /><line x1="88" y1="28" x2="88" y2="20" stroke={stroke} strokeWidth="2" />
        <circle cx="36" cy="56" r="5" fill="#d33" /><circle cx="60" cy="56" r="5" fill="#222" /><circle cx="84" cy="56" r="5" fill="#2e8b57" />
      </g>);
      break;
    case 'regulator':
      body = (<g>
        <rect x="35" y="6" width="50" height="10" rx="2" fill="#b9b9c4" stroke="#666" strokeWidth="1.5" />
        <circle cx="60" cy="11" r="3" fill="#fff" stroke="#666" />
        <rect x="35" y="16" width="50" height="34" fill="#2a2a33" />
        <text x="60" y="38" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="Poppins,sans-serif">7805</text>
        <g stroke="#999" strokeWidth="3"><line x1="45" y1="50" x2="45" y2="76" /><line x1="60" y1="50" x2="60" y2="76" /><line x1="75" y1="50" x2="75" y2="76" /></g>
      </g>);
      break;
    case 'trainer':
      body = (<g>
        <rect x="6" y="8" width="108" height="66" rx="5" fill="#efe9f7" stroke={stroke} strokeWidth="2" />
        {[18, 30, 42, 54].map((x) => <circle key={x} cx={x} cy="20" r="4" fill="#ff5a4d" />)}
        {[14, 26, 38, 50].map((x) => <rect key={x} x={x} y="56" width="8" height="12" rx="2" fill="#fff" stroke={stroke} />)}
        <rect x="66" y="14" width="40" height="28" rx="3" fill="#f5f1e6" stroke="#999" />
        <rect x="70" y="50" width="32" height="18" rx="3" fill="#10261a" />
        <text x="86" y="63" textAnchor="middle" fontSize="11" fontFamily="'Courier New',monospace" fill="#6dff9c" fontWeight="700">8.8</text>
      </g>);
      break;
    case 'meter':
      body = (<g>
        <rect x="34" y="4" width="52" height="72" rx="8" fill="#ffe9c9" stroke={stroke} strokeWidth="2" />
        <rect x="40" y="10" width="40" height="18" rx="2" fill="#cfe8cf" stroke="#555" />
        <text x="76" y="24" textAnchor="end" fontSize="12" fontWeight="700" fontFamily="'Courier New',monospace" fill="#111">3.40</text>
        <circle cx="60" cy="50" r="14" fill="#fff" stroke={stroke} strokeWidth="2" /><line x1="60" y1="50" x2="68" y2="42" stroke={stroke} strokeWidth="2.4" />
        <circle cx="44" cy="70" r="2.5" fill="#d33" /><circle cx="76" cy="70" r="2.5" fill="#222" />
      </g>);
      break;
    case 'cro':
      body = (<g>
        <rect x="8" y="6" width="104" height="68" rx="6" fill="#3a3a44" stroke="#222" strokeWidth="2" />
        <rect x="14" y="12" width="68" height="56" rx="3" fill="#0b1a14" />
        <path d="M14 40 Q22 14 30 40 T46 40 T62 40 T78 40" fill="none" stroke="#39ff88" strokeWidth="2" />
        <circle cx="96" cy="26" r="7" fill="#aaa" /><circle cx="96" cy="50" r="7" fill="#aaa" />
      </g>);
      break;
    case 'funcgen':
      body = (<g>
        <rect x="8" y="14" width="104" height="52" rx="6" fill="#efe9f7" stroke={stroke} strokeWidth="2" />
        <rect x="16" y="22" width="40" height="18" rx="2" fill="#10261a" />
        <path d="M20 32 Q26 22 32 32 T44 32 T52 32" fill="none" stroke="#6dff9c" strokeWidth="1.6" />
        <circle cx="76" cy="31" r="9" fill="#fff" stroke={stroke} strokeWidth="2" /><line x1="76" y1="31" x2="82" y2="25" stroke={stroke} strokeWidth="2" />
        <circle cx="26" cy="54" r="4" fill="#d33" /><circle cx="42" cy="54" r="4" fill="#222" /><circle cx="96" cy="54" r="5" fill="#fff" stroke={stroke} strokeWidth="2" />
      </g>);
      break;
    case 'probe':
      body = (<g>
        <polygon points="30,54 92,22 98,32 36,64" fill="#ffd58a" stroke={stroke} strokeWidth="2" />
        <line x1="30" y1="54" x2="10" y2="66" stroke="#555" strokeWidth="3" strokeLinecap="round" />
        <circle cx="76" cy="34" r="4" fill="#ff5a4d" /><circle cx="66" cy="40" r="4" fill="#2e8b57" />
      </g>);
      break;
    case 'dip':
    default: {
      const n = pins / 2;
      const bodyTop = 8, bodyBottom = 72;
      const sp = (bodyBottom - bodyTop - 10) / (n - 1);
      const pinEls = [];
      for (let i = 0; i < n; i++) {
        const y = bodyTop + 5 + i * sp;
        pinEls.push(<rect key={`l${i}`} x="24" y={y - 1.6} width="8" height="3.2" fill="#888" />);
        pinEls.push(<rect key={`r${i}`} x="88" y={y - 1.6} width="8" height="3.2" fill="#888" />);
      }
      body = (<g>
        {pinEls}
        <rect x="32" y={bodyTop} width="56" height={bodyBottom - bodyTop} rx="3" fill="#2a2a33" />
        <path d="M54 8 A6 6 0 0 0 66 8" fill="#fff" />
        <text x="60" y="44" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" fontFamily="Poppins,sans-serif">{label || 'IC'}</text>
      </g>);
    }
  }

  return (
    <svg width={width} height={height} viewBox="0 0 120 80" role="img" aria-label={label || symbol}>
      {body}
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════
//  SVG — large DIP package with pin numbers, labels and wires
// ═══════════════════════════════════════════════════════════
const PIN_COLORS = {
  vcc: '#c0392b', gnd: '#222222', in: ORANGE, out: GREEN, other: '#8a8a9a', none: '#6b6b7d',
};

function DipPackage({ pins = 14, label, subLabel, pinInfo = {}, wires = {} }) {
  const n = pins / 2;
  const top = 32;
  const spacing = 140 / (n - 1 || 1);
  const bodyX = 140, bodyW = 100;
  const bodyY = 12, bodyH = top + 140 + 20 - bodyY;
  const els = [];

  const drawPin = (pinNo, side, i) => {
    const y = top + i * spacing;
    const info = pinInfo[pinNo];
    const kind = info ? info.kind : 'none';
    const color = PIN_COLORS[kind] || PIN_COLORS.none;
    const x = side === 'L' ? bodyX - 22 : bodyX + bodyW;
    const wire = wires[pinNo];

    if (wire) {
      const x1 = side === 'L' ? x : x + 22;
      const x2 = side === 'L' ? x - 52 : x + 22 + 52;
      els.push(<line key={`w${pinNo}`} x1={x1} y1={y} x2={x2} y2={y} stroke={wire.color} strokeWidth="4" strokeLinecap="round" />);
      els.push(<circle key={`wc${pinNo}`} cx={x2} cy={y} r="4.5" fill={wire.color} />);
      els.push(
        <text key={`wt${pinNo}`} x={side === 'L' ? x2 - 9 : x2 + 9} y={y + 4} textAnchor={side === 'L' ? 'end' : 'start'}
          fontSize="11" fontWeight="700" fontFamily="'Courier New',monospace" fill={wire.textColor || wire.color}>{wire.label}</text>
      );
    }

    els.push(<rect key={`p${pinNo}`} x={x} y={y - 6} width="22" height="12" rx="2" fill={color} stroke="#222" strokeWidth="0.8" />);
    els.push(<text key={`pn${pinNo}`} x={x + 11} y={y + 3.6} textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" fontFamily="Poppins,sans-serif">{pinNo}</text>);

    if (info) {
      els.push(
        <text key={`pl${pinNo}`} x={side === 'L' ? bodyX + 8 : bodyX + bodyW - 8} y={y + 3.6}
          textAnchor={side === 'L' ? 'start' : 'end'} fontSize="9.5" fontWeight="600" fontFamily="'Courier New',monospace"
          fill={kind === 'other' ? '#8c8c99' : '#fff'}>{info.text}</text>
      );
    }
  };

  for (let i = 0; i < n; i++) {
    drawPin(i + 1, 'L', i);
    drawPin(pins - i, 'R', i);
  }

  return (
    <svg viewBox={`0 0 380 ${bodyY + bodyH + 14}`} role="img" aria-label={`${label} pin diagram`}>
      <rect x={bodyX} y={bodyY} width={bodyW} height={bodyH} rx="5" fill="#2a2a33" stroke="#111" strokeWidth="2" />
      <path d={`M${bodyX + bodyW / 2 - 10} ${bodyY} A10 10 0 0 0 ${bodyX + bodyW / 2 + 10} ${bodyY}`} fill="#e9f5ee" stroke="#111" strokeWidth="1.5" />
      <circle cx={bodyX + 9} cy={bodyY + 8} r="2.6" fill="#e9f5ee" />
      <text x={bodyX + bodyW / 2} y={bodyY + bodyH / 2 - 2} textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="Poppins,sans-serif" transform={`rotate(-90 ${bodyX + bodyW / 2} ${bodyY + bodyH / 2})`} dy="5">
        {label}
      </text>
      {subLabel && (
        <text x={bodyX + bodyW / 2 + 18} y={bodyY + bodyH / 2} textAnchor="middle" fontSize="8.5" fill="#cfc3de" fontFamily="Poppins,sans-serif" transform={`rotate(-90 ${bodyX + bodyW / 2 + 18} ${bodyY + bodyH / 2})`}>
          {subLabel}
        </text>
      )}
      {els}
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════
//  SVG — logic gate symbol
// ═══════════════════════════════════════════════════════════
function GateSymbol({ gate, size = 90 }) {
  const c = { fill: '#f3ecfa', stroke: PURPLE, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' };
  const line = { fill: 'none', stroke: PURPLE, strokeWidth: 2.4, strokeLinecap: 'round' };
  const bubble = <circle cx="86" cy="30" r="4.5" fill="#fff" stroke={PURPLE} strokeWidth="2.2" />;
  let shape;
  switch (gate) {
    case 'AND':
    case 'NAND':
      shape = (<><path {...c} d="M22 10 H44 A20 20 0 0 1 44 50 H22 Z" />
        <path {...line} d="M2 21 H22" /><path {...line} d="M2 39 H22" />
        {gate === 'NAND' ? <><path {...line} d="M91 30 H100" />{bubble}</> : <path {...line} d="M64 30 H100" />}</>);
      break;
    case 'OR':
    case 'NOR':
    case 'XOR':
      shape = (<><path {...c} d="M22 10 Q36 10 52 20 Q62 26 64 30 Q62 34 52 40 Q36 50 22 50 Q32 30 22 10 Z" transform={gate === 'XOR' ? 'translate(4,0)' : undefined} />
        {gate === 'XOR' && <path {...line} d="M20 10 Q30 30 20 50" />}
        <path {...line} d="M2 21 H27" /><path {...line} d="M2 39 H27" />
        {gate === 'NOR' ? <><path {...line} d="M69 30 H100" />{bubble}</> : <path {...line} d="M68 30 H100" />}</>);
      break;
    case 'NOT':
    default:
      shape = (<><path {...c} d="M24 10 L24 50 L64 30 Z" /><circle cx="68.5" cy="30" r="4.5" fill="#fff" stroke={PURPLE} strokeWidth="2.2" />
        <path {...line} d="M2 30 H24" /><path {...line} d="M73 30 H100" /></>);
  }
  return (
    <svg width={size} height={size * 0.6} viewBox="0 0 102 60" role="img" aria-label={`${gate} gate symbol`}>
      {shape}
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — 1) Component library
// ═══════════════════════════════════════════════════════════
function GateTruthTable({ ic, highlight }) {
  const g = GATE_ICS[ic];
  const rows = g.inputs === 1 ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
  return (
    <table className="dc-tt">
      <thead>
        <tr>
          <th>A</th>{g.inputs === 2 && <th>B</th>}<th>Y ({g.gate})</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={highlight && highlight.a === r[0] && (g.inputs === 1 || highlight.b === r[1]) ? 'active' : ''}>
            <td>{r[0]}</td>{g.inputs === 2 && <td>{r[1]}</td>}<td>{g.fn(r[0], r[1])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ComponentDetail({ comp }) {
  let pinInfo = null;
  if (comp.ic) {
    pinInfo = buildGatePinInfo(comp.ic, null);
  } else if (comp.pins) {
    pinInfo = { [comp.vcc]: { text: 'VCC', kind: 'vcc' }, [comp.gnd]: { text: 'GND', kind: 'gnd' } };
  }

  return (
    <div className="dsp-card">
      <div className="dc-detail-head">
        <ComponentSymbol symbol={comp.symbol} label={comp.label || comp.ic} pins={comp.pins} width={150} height={100} />
        <div style={{ flex: 1, minWidth: 180 }}>
          <span className="dc-cat-tag">{comp.cat}</span>
          <h3 className="dsp-sub-title" style={{ margin: 0 }}>{comp.name}</h3>
        </div>
        {comp.ic && <GateSymbol gate={GATE_ICS[comp.ic].gate} size={100} />}
      </div>

      <p style={{ fontSize: '0.86rem', color: '#444', lineHeight: 1.75, margin: '0 0 0.6rem' }}>{comp.desc}</p>

      <table className="dc-spec-table">
        <tbody>
          {comp.specs.map(([k, v]) => (<tr key={k}><td>{k}</td><td>{v}</td></tr>))}
        </tbody>
      </table>

      {pinInfo && (
        <div style={{ marginBottom: '0.9rem' }}>
          <div className="conv-input-label">📍 Pin diagram (top view, notch at top — pin 1 is at top-left, pins count anticlockwise)</div>
          <div className="dc-board" style={{ maxWidth: 440 }}>
            <DipPackage pins={comp.pins} label={comp.label || comp.ic} pinInfo={pinInfo} />
          </div>
          <div className="dc-legend">
            <span style={{ '--c': PIN_COLORS.vcc }}>VCC (+5 V)</span>
            <span style={{ '--c': PIN_COLORS.gnd }}>GND</span>
            {comp.ic && <span style={{ '--c': PIN_COLORS.in }}>Gate inputs</span>}
            {comp.ic && <span style={{ '--c': PIN_COLORS.out }}>Gate outputs</span>}
          </div>
        </div>
      )}

      {comp.ic && (
        <div style={{ marginBottom: '0.9rem', maxWidth: 360 }}>
          <div className="conv-input-label">Truth table of one {GATE_ICS[comp.ic].gate} gate</div>
          <GateTruthTable ic={comp.ic} />
        </div>
      )}

      <div className="dc-lab-note"><strong>🔧 In the DLD lab:</strong> {comp.lab}</div>
    </div>
  );
}

function ComponentLibrary() {
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('resistor');

  const q = query.trim().toLowerCase();
  const filtered = COMPONENTS.filter((c) =>
    (cat === 'All' || c.cat === cat) &&
    (!q || c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q))
  );
  const selected = COMPONENTS.find((c) => c.id === selectedId) || COMPONENTS[0];

  return (
    <div className="dc-lib">
      <div>
        <input className="dc-search" placeholder="🔍 Search component (e.g. 7408, LED, mux)…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="dc-cats">
          {CATEGORIES.map((c) => (
            <button key={c} className={`dc-cat-btn ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
        <div className="dc-list">
          {filtered.length === 0 && <div style={{ fontSize: '0.8rem', color: '#8a8a9a', padding: '0.5rem' }}>No component matches your search.</div>}
          {filtered.map((c) => (
            <button key={c.id} className={`dc-row ${selected.id === c.id ? 'active' : ''}`} onClick={() => setSelectedId(c.id)}>
              <ComponentSymbol symbol={c.symbol} label={c.label || c.ic} pins={c.pins} width={54} height={36} />
              <div>
                <div className="dc-row-name">{c.name}</div>
                <div className="dc-row-cat">{c.cat}</div>
              </div>
            </button>
          ))}
        </div>
        <p style={{ fontSize: '0.74rem', color: '#8a8a9a', marginTop: '0.6rem' }}>
          {COMPONENTS.length} components in the library. Click any item to study its symbol, specification and use in the lab.
        </p>
      </div>
      <ComponentDetail comp={selected} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — 2) Resistor colour-code calculator
// ═══════════════════════════════════════════════════════════
const DIGIT_COLORS = [
  { name: 'Black', hex: '#111111', d: 0 }, { name: 'Brown', hex: '#7b4a1e', d: 1 },
  { name: 'Red', hex: '#d62828', d: 2 },   { name: 'Orange', hex: '#f77f00', d: 3 },
  { name: 'Yellow', hex: '#f4d03f', d: 4 },{ name: 'Green', hex: '#2e9e4f', d: 5 },
  { name: 'Blue', hex: '#2563eb', d: 6 },  { name: 'Violet', hex: '#8e44ad', d: 7 },
  { name: 'Grey', hex: '#808080', d: 8 },  { name: 'White', hex: '#f5f5f5', d: 9 },
];
const MULTIPLIERS = [
  ...DIGIT_COLORS.map((c) => ({ name: c.name, hex: c.hex, mult: Math.pow(10, c.d), label: `×10${c.d === 0 ? '⁰' : c.d === 1 ? '¹' : c.d === 2 ? '²' : c.d === 3 ? '³' : c.d === 4 ? '⁴' : c.d === 5 ? '⁵' : c.d === 6 ? '⁶' : c.d === 7 ? '⁷' : c.d === 8 ? '⁸' : '⁹'}` })),
  { name: 'Gold', hex: '#d4af37', mult: 0.1, label: '×0.1' },
  { name: 'Silver', hex: '#c0c0c0', mult: 0.01, label: '×0.01' },
];
const TOLERANCES = [
  { name: 'Brown', hex: '#7b4a1e', tol: 1 }, { name: 'Red', hex: '#d62828', tol: 2 },
  { name: 'Gold', hex: '#d4af37', tol: 5 },  { name: 'Silver', hex: '#c0c0c0', tol: 10 },
];

function formatOhms(v) {
  const clean = (x) => parseFloat(x.toPrecision(4));
  if (v >= 1e6) return `${clean(v / 1e6)} MΩ`;
  if (v >= 1e3) return `${clean(v / 1e3)} kΩ`;
  return `${clean(v)} Ω`;
}

function BandSelect({ label, value, onChange, options }) {
  return (
    <div>
      <label className="conv-input-label">{label}</label>
      <select className="dc-select" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((o, i) => (<option key={i} value={i}>{o}</option>))}
      </select>
    </div>
  );
}

function ResistorCalculator() {
  const [b1, setB1] = useState(2);   // red
  const [b2, setB2] = useState(2);   // red
  const [bm, setBm] = useState(1);   // brown  (×10)
  const [bt, setBt] = useState(2);   // gold   (±5 %)
  const [result, setResult] = useState(null);

  const calculate = () => {
    const base = DIGIT_COLORS[b1].d * 10 + DIGIT_COLORS[b2].d;
    const m = MULTIPLIERS[bm];
    const value = base * m.mult;
    const tol = TOLERANCES[bt].tol;
    setResult({
      base, mult: m, value, tol,
      min: value * (1 - tol / 100), max: value * (1 + tol / 100),
      bands: [DIGIT_COLORS[b1], DIGIT_COLORS[b2], m, TOLERANCES[bt]],
    });
  };

  React.useEffect(() => { calculate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="dsp-card">
      <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>🎨 Resistor Colour Code Calculator (4-band)</h3>
      <p style={{ fontSize: '0.82rem', color: '#444', lineHeight: 1.7 }}>
        Choose the four colour bands as printed on the resistor (start from the band nearest to one end; the gold / silver band is the last), then click <strong>Calculate</strong>.
      </p>
      <div className="dc-grid-4">
        <BandSelect label="Band 1 (1st digit)" value={b1} onChange={setB1} options={DIGIT_COLORS.map((c) => `${c.name} (${c.d})`)} />
        <BandSelect label="Band 2 (2nd digit)" value={b2} onChange={setB2} options={DIGIT_COLORS.map((c) => `${c.name} (${c.d})`)} />
        <BandSelect label="Band 3 (multiplier)" value={bm} onChange={setBm} options={MULTIPLIERS.map((c) => `${c.name} (${c.label})`)} />
        <BandSelect label="Band 4 (tolerance)" value={bt} onChange={setBt} options={TOLERANCES.map((c) => `${c.name} (±${c.tol}%)`)} />
      </div>
      <button className="conv-simulate-btn" onClick={calculate}>▶ Calculate</button>

      {result && (
        <div className="dc-result-box">
          <svg width="260" height="70" viewBox="0 0 260 70" role="img" aria-label="Resistor colour bands">
            <line x1="0" y1="35" x2="260" y2="35" stroke="#999" strokeWidth="4" />
            <rect x="40" y="12" width="180" height="46" rx="22" fill="#e8d3a8" stroke="#a88a54" strokeWidth="2" />
            {result.bands.map((b, i) => (
              <rect key={i} x={[68, 96, 124, 178][i]} y="12" width="14" height="46" fill={b.hex} stroke="#00000033" />
            ))}
          </svg>
          <div className="dc-big-value">{formatOhms(result.value)} ±{result.tol}%</div>
          <div className="dc-formula-line" style={{ marginTop: '0.5rem' }}>
            R = ({DIGIT_COLORS[b1].d}{DIGIT_COLORS[b2].d}) × {result.mult.label.replace('×', '')} = {result.base} × {result.mult.mult} = {formatOhms(result.value)}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#6b6b7d', marginTop: '0.4rem' }}>
            Actual value lies between <strong>{formatOhms(result.min)}</strong> and <strong>{formatOhms(result.max)}</strong>.
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — 3) LED series-resistor calculator
// ═══════════════════════════════════════════════════════════
const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2, 10];

function nextStandardValue(r) {
  const decade = Math.pow(10, Math.floor(Math.log10(r)));
  const m = r / decade;
  const pick = E12.find((e) => e >= m * (1 - 1e-9));
  return pick * decade;
}

function LedResistorCalculator() {
  const [vs, setVs]   = useState('5');
  const [vf, setVf]   = useState('2');
  const [ifm, setIfm] = useState('10');
  const [result, setResult] = useState(null);
  const [error, setError]   = useState('');

  const calculate = () => {
    const Vs = parseFloat(vs), Vf = parseFloat(vf), If = parseFloat(ifm);
    if ([Vs, Vf, If].some((x) => isNaN(x))) { setError('Please enter valid numbers in all three boxes.'); setResult(null); return; }
    if (Vs <= Vf) { setError('Supply voltage must be greater than the LED forward voltage, otherwise the LED will not light.'); setResult(null); return; }
    if (If <= 0)  { setError('LED current must be greater than zero.'); setResult(null); return; }
    setError('');
    const VR = Vs - Vf;
    const R  = VR / (If / 1000);
    const Rstd = nextStandardValue(R);
    const Iactual = (VR / Rstd) * 1000;
    const P = (VR * VR) / Rstd;
    setResult({ Vs, Vf, If, VR, R, Rstd, Iactual, P });
  };

  React.useEffect(() => { calculate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>💡 LED Series Resistor Calculator</h3>
        <p style={{ fontSize: '0.82rem', color: '#444', lineHeight: 1.7 }}>
          An LED must never be connected directly to a supply. Enter the supply voltage, the LED forward voltage and the current you want, then click <strong>Calculate</strong>.
        </p>
        <div className="conv-input-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
          <div><label className="conv-input-label">Supply voltage Vs (V)</label><input className="conv-input-field" value={vs} onChange={(e) => setVs(e.target.value)} /></div>
          <div><label className="conv-input-label">LED forward voltage Vf (V)</label><input className="conv-input-field" value={vf} onChange={(e) => setVf(e.target.value)} /></div>
          <div><label className="conv-input-label">Desired LED current If (mA)</label><input className="conv-input-field" value={ifm} onChange={(e) => setIfm(e.target.value)} /></div>
        </div>
        <button className="conv-simulate-btn" onClick={calculate}>▶ Calculate</button>
        {error && <div className="conv-error-msg">⚠️ {error}</div>}
      </div>

      {result && (
        <>
          <div className="dsp-card conv-steps-card">
            <h3 className="dsp-sub-title" style={{ marginTop: 0, color: PURPLE }}>🧮 Step-by-step working</h3>
            <div className="conv-step-row"><span className="conv-step-num">1</span>
              <span>Voltage across the resistor: V<sub>R</sub> = V<sub>s</sub> − V<sub>f</sub> = {result.Vs} − {result.Vf} = <strong>{result.VR.toFixed(2)} V</strong></span></div>
            <div className="conv-step-row"><span className="conv-step-num">2</span>
              <span>Ohm's law: R = V<sub>R</sub> / I<sub>f</sub> = {result.VR.toFixed(2)} / {(result.If / 1000).toFixed(4)} = <strong>{formatOhms(result.R)}</strong></span></div>
            <div className="conv-step-row"><span className="conv-step-num">3</span>
              <span>Next standard (E12) value that is not smaller: <strong>{formatOhms(result.Rstd)}</strong></span></div>
            <div className="conv-step-row"><span className="conv-step-num">4</span>
              <span>Actual current with this resistor: {result.VR.toFixed(2)} / {result.Rstd.toFixed(1)} = <strong>{result.Iactual.toFixed(2)} mA</strong></span></div>
            <div className="conv-step-row"><span className="conv-step-num">5</span>
              <span>Power in the resistor: P = V<sub>R</sub>² / R = <strong>{(result.P * 1000).toFixed(1)} mW</strong> (a ¼ W resistor handles 250 mW)</span></div>
          </div>

          {(() => {
            const safe = result.Iactual <= result.If + 1e-9 && result.P <= 0.25;
            return (
              <div className="dsp-card" style={{ background: safe ? '#f0fdf4' : '#fef2f2', border: `1px solid ${safe ? '#bbf7d0' : '#fecaca'}` }}>
                <h3 className="dsp-sub-title" style={{ marginTop: 0, color: safe ? '#16a34a' : '#dc2626' }}>
                  {safe ? '✓ Circuit is safe' : '✗ Check the values'}
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#444', marginBottom: 0, lineHeight: 1.7 }}>
                  Independent check: actual current {result.Iactual.toFixed(2)} mA {result.Iactual <= result.If + 1e-9 ? '≤' : '>'} desired {result.If} mA,
                  and power {(result.P * 1000).toFixed(1)} mW {result.P <= 0.25 ? '≤' : '>'} 250 mW.
                  {result.If > 30 ? ' Note: most small LEDs are rated for at most about 30 mA.' : ''}
                </p>
              </div>
            );
          })()}
        </>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — 4) Logic level checker
// ═══════════════════════════════════════════════════════════
const FAMILIES = {
  ttl: { label: 'TTL (74xx, 5 V)',   vil: 0.8, vih: 2.0, vol: 0.4, voh: 2.4, vmax: 5.5 },
  hc:  { label: 'CMOS (74HC, 5 V)',  vil: 1.5, vih: 3.5, vol: 0.1, voh: 4.4, vmax: 5.5 },
};

function LogicLevelChecker() {
  const [family, setFamily] = useState('ttl');
  const [volt, setVolt] = useState(1.4);
  const f = FAMILIES[family];

  const state = volt <= f.vil ? 'LOW' : volt >= f.vih ? 'HIGH' : 'UNDEFINED';
  const stateColor = state === 'LOW' ? '#2563eb' : state === 'HIGH' ? GREEN : '#dc2626';
  const W = 520, pad = 14;
  const x = (v) => pad + (v / f.vmax) * (W - 2 * pad);

  return (
    <div className="dsp-card">
      <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>📏 Logic Level Checker</h3>
      <p style={{ fontSize: '0.82rem', color: '#444', lineHeight: 1.7 }}>
        A digital input does not read exact numbers — it reads a voltage <em>range</em> as LOW or HIGH. Choose a logic family and move the slider to see how an input voltage is interpreted.
      </p>

      <div className="dc-grid-2">
        <div>
          <label className="conv-input-label">Logic family</label>
          <select className="dc-select" value={family} onChange={(e) => setFamily(e.target.value)}>
            {Object.entries(FAMILIES).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
          </select>
        </div>
        <div>
          <label className="conv-input-label">Input voltage: <strong style={{ color: PURPLE }}>{volt.toFixed(1)} V</strong></label>
          <input type="range" min="0" max={f.vmax} step="0.1" value={volt} onChange={(e) => setVolt(Number(e.target.value))}
            style={{ width: '100%', accentColor: PURPLE }} />
        </div>
      </div>

      <div style={{ overflowX: 'auto', marginTop: '0.8rem' }}>
        <svg viewBox={`0 0 ${W} 96`} style={{ width: '100%', minWidth: 420 }} role="img" aria-label="Voltage regions">
          <rect x={x(0)} y="22" width={x(f.vil) - x(0)} height="30" fill="#bfdbfe" />
          <rect x={x(f.vil)} y="22" width={x(f.vih) - x(f.vil)} height="30" fill="#fecaca" />
          <rect x={x(f.vih)} y="22" width={x(f.vmax) - x(f.vih)} height="30" fill="#bbf7d0" />
          <text x={(x(0) + x(f.vil)) / 2} y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e3a8a">LOW</text>
          <text x={(x(f.vil) + x(f.vih)) / 2} y="42" textAnchor="middle" fontSize="10" fontWeight="700" fill="#991b1b">UNDEFINED</text>
          <text x={(x(f.vih) + x(f.vmax)) / 2} y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#166534">HIGH</text>
          {[0, 1, 2, 3, 4, 5].map((t) => (
            <g key={t}><line x1={x(t)} y1="52" x2={x(t)} y2="58" stroke="#555" /><text x={x(t)} y="70" textAnchor="middle" fontSize="10" fill="#555">{t} V</text></g>
          ))}
          <polygon points={`${x(volt) - 6},8 ${x(volt) + 6},8 ${x(volt)},20`} fill={stateColor} />
          <line x1={x(volt)} y1="20" x2={x(volt)} y2="52" stroke={stateColor} strokeWidth="2" />
          <text x={x(f.vil)} y="88" textAnchor="middle" fontSize="9.5" fill="#6b6b7d">V<tspan fontSize="7" dy="2">IL</tspan><tspan dy="-2"> = {f.vil} V</tspan></text>
          <text x={x(f.vih)} y="88" textAnchor="middle" fontSize="9.5" fill="#6b6b7d">V<tspan fontSize="7" dy="2">IH</tspan><tspan dy="-2"> = {f.vih} V</tspan></text>
        </svg>
      </div>

      <div className="dc-result-box" style={{ borderColor: stateColor }}>
        <div className="dc-big-value" style={{ color: stateColor }}>{volt.toFixed(1)} V → {state}</div>
        <div style={{ fontSize: '0.8rem', color: '#6b6b7d', marginTop: '0.4rem', lineHeight: 1.6 }}>
          {state === 'UNDEFINED'
            ? `Between V_IL (${f.vil} V) and V_IH (${f.vih} V) the gate may read either level — the output is unpredictable. Avoid this region.`
            : `An input ${state === 'LOW' ? `at or below ${f.vil} V` : `at or above ${f.vih} V`} is read reliably as logic ${state === 'LOW' ? '0' : '1'}.`}
        </div>
      </div>

      <table className="dc-spec-table" style={{ marginTop: '1rem' }}>
        <tbody>
          <tr><td>V<sub>IL</sub> (max LOW input)</td><td>{f.vil} V</td></tr>
          <tr><td>V<sub>IH</sub> (min HIGH input)</td><td>{f.vih} V</td></tr>
          <tr><td>V<sub>OL</sub> (max LOW output)</td><td>{f.vol} V</td></tr>
          <tr><td>V<sub>OH</sub> (min HIGH output)</td><td>{f.voh} V</td></tr>
        </tbody>
      </table>
      <p style={{ fontSize: '0.74rem', color: '#8a8a9a', marginBottom: 0 }}>Typical datasheet limits at a 5 V supply; exact values vary by series (LS, HC, etc.).</p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — wrapper
// ═══════════════════════════════════════════════════════════
function MathSimulation() {
  const [view, setView] = useState('library');
  const tabs = [
    ['library', '📚 Component Library'],
    ['resistor', '🎨 Resistor Colour Code'],
    ['led', '💡 LED Resistor'],
    ['levels', '📏 Logic Levels'],
  ];
  return (
    <>
      <div className="dc-pills">
        {tabs.map(([k, l]) => (
          <button key={k} className={`dc-pill ${view === k ? 'active' : ''}`} onClick={() => setView(k)}>{l}</button>
        ))}
      </div>
      {view === 'library'  && <ComponentLibrary />}
      {view === 'resistor' && <ResistorCalculator />}
      {view === 'led'      && <LedResistorCalculator />}
      {view === 'levels'   && <LogicLevelChecker />}
    </>
  );
}

// ═══════════════════════════════════════════════════════════
//  HARDWARE SIMULATION — virtual IC trainer kit
// ═══════════════════════════════════════════════════════════
function HardwareSimulation() {
  const [powerOn, setPowerOn]     = useState(false);
  const [ic, setIc]               = useState('7408');
  const [gate, setGate]           = useState(1);
  const [a, setA]                 = useState(0);
  const [b, setB]                 = useState(0);
  const [vccWired, setVccWired]   = useState(false);
  const [gndWired, setGndWired]   = useState(false);

  const spec = GATE_ICS[ic];
  const map = getPinMap(ic);
  const gateCount = Object.keys(map).length;
  const pm = map[gate];

  const ready = powerOn && vccWired && gndWired;
  const out = ready ? spec.fn(a, b) : null;
  const voltage = ready ? (out ? 3.4 : 0.2) : 0;

  const changeIc = (v) => {
    setIc(v);
    setGate(1);
  };

  const pinInfo = buildGatePinInfo(ic, gate);
  const wires = {};
  if (vccWired) wires[14] = { color: '#d33', label: '+5 V' };
  if (gndWired) wires[7]  = { color: '#222', label: 'GND' };
  wires[pm.a] = { color: a ? ORANGE : '#9aa0aa', label: `A = ${a}`, textColor: '#3a3550' };
  if (spec.inputs === 2) wires[pm.b] = { color: b ? ORANGE : '#9aa0aa', label: `B = ${b}`, textColor: '#3a3550' };
  wires[pm.y] = { color: ready ? (out ? GREEN : '#2563eb') : '#9aa0aa', label: ready ? `Y = ${out}` : 'Y = ?', textColor: '#3a3550' };

  let message = null;
  if (!powerOn) message = { type: 'warn', text: '⚠️ Power supply is OFF. Turn the Power switch ON — a logic IC does nothing without supply.' };
  else if (!vccWired || !gndWired) {
    const missing = [!vccWired && 'VCC (+5 V → pin 14)', !gndWired && 'GND (pin 7)'].filter(Boolean).join(' and ');
    message = { type: 'warn', text: `⚠️ ${missing} not connected. An IC without both supply connections gives no valid output — always connect VCC and GND first.` };
  } else {
    message = { type: 'ok', text: `✓ IC is powered. Gate ${gate} of IC ${ic} (${spec.gate}) is working: inputs on pins ${spec.inputs === 2 ? `${pm.a}, ${pm.b}` : pm.a}, output on pin ${pm.y}.` };
  }

  return (
    <div className="vscope-wrap">
      <div className="vscope-instructions">
        <div className="vscope-instructions-title">📖 How to get the result</div>
        <ol>
          <li>Turn the <strong>Power</strong> switch ON — this connects the +5 V supply of the trainer kit.</li>
          <li>Select an <strong>IC</strong> (7400, 7402, 7404, 7408, 7432 or 7486) and one of its gates. Study the pin diagram: note the notch, pin 1 and the VCC / GND pins.</li>
          <li>Tick <strong>VCC → pin 14</strong> and <strong>GND → pin 7</strong> to place the supply wires on the IC. Without both, the IC will not work.</li>
          <li>Click the logic switches <strong>A</strong> and <strong>B</strong> to apply 0 or 1. Watch the output LED, the multimeter reading and the highlighted row of the truth table.</li>
        </ol>
      </div>

      <div className="vscope-block-diagram">
        <div className="vscope-block"><div>DC Power</div><div>Supply +5 V</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">VCC / GND</span></div>
        <div className="vscope-block"><div>Logic Switches</div><div>A, B</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">inputs</span></div>
        <div className="vscope-block"><div>Logic IC</div><div>{ic}</div></div>
        <div className="vscope-arrow"><span className="vscope-arrow-label">Y → LED</span></div>
        <div className="vscope-block"><div>LED /</div><div>Multimeter</div></div>
      </div>

      <div className="vscope-power-row">
        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#3a3550' }}>Power</span>
        <button className={`vscope-power-toggle ${powerOn ? 'on' : ''}`} onClick={() => setPowerOn(!powerOn)}>
          <span className="vscope-power-knob" />
        </button>
        <span className={`vscope-power-label ${powerOn ? 'on' : 'off'}`}>{powerOn ? 'Circuit ON' : 'Circuit OFF'}</span>
      </div>

      <div className="dc-hw-grid">
        {/* Left — IC on the board */}
        <div>
          <div className="dc-board">
            <DipPackage pins={14} label={`SN${ic}`} subLabel={spec.name} pinInfo={pinInfo} wires={wires} />
          </div>
          <div className="dc-legend">
            <span style={{ '--c': PIN_COLORS.vcc }}>VCC</span>
            <span style={{ '--c': PIN_COLORS.gnd }}>GND</span>
            <span style={{ '--c': PIN_COLORS.in }}>Selected gate input</span>
            <span style={{ '--c': PIN_COLORS.out }}>Selected gate output</span>
            <span style={{ '--c': PIN_COLORS.other }}>Other gates</span>
          </div>

          <div className="dc-status-row">
            <div style={{ textAlign: 'center' }}>
              <div className={`dc-led ${out === 1 ? 'on' : ''}`} />
              <div style={{ fontSize: '0.7rem', color: '#6b6b7d', marginTop: 4 }}>Output LED</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div className={`dc-meter ${ready ? '' : 'off'}`}>{voltage.toFixed(2)} V</div>
              <div style={{ fontSize: '0.7rem', color: '#6b6b7d', marginTop: 4 }}>Multimeter at pin {pm.y}</div>
            </div>
            <div style={{ textAlign: 'center', marginLeft: 'auto' }}>
              <GateSymbol gate={spec.gate} size={110} />
              <div style={{ fontSize: '0.7rem', color: '#6b6b7d' }}>{spec.gate} gate</div>
            </div>
          </div>
        </div>

        {/* Right — controls */}
        <div>
          <div className="vscope-control-group">
            <div className="vscope-group-title">IC Selection</div>
            <select className="vscope-preset-select" value={ic} onChange={(e) => changeIc(e.target.value)}>
              {Object.entries(GATE_ICS).map(([k, v]) => (<option key={k} value={k}>IC {k} — {v.name}</option>))}
            </select>
            <div className="conv-input-label" style={{ margin: '0.8rem 0 0.4rem' }}>Gate number</div>
            <div className="vscope-channel-btns">
              {Array.from({ length: gateCount }, (_, i) => i + 1).map((g) => (
                <button key={g} className={`vscope-channel-btn ${gate === g ? 'active' : ''}`} onClick={() => setGate(g)}>Gate {g}</button>
              ))}
            </div>
          </div>

          <div className="vscope-control-group" style={{ marginTop: '0.8rem' }}>
            <div className="vscope-group-title">Supply Wiring</div>
            <label className="dc-wire-row">
              <input type="checkbox" checked={vccWired} onChange={(e) => setVccWired(e.target.checked)} />
              <span>Connect <strong style={{ color: '#c0392b' }}>VCC (+5 V)</strong> → pin 14</span>
            </label>
            <label className="dc-wire-row">
              <input type="checkbox" checked={gndWired} onChange={(e) => setGndWired(e.target.checked)} />
              <span>Connect <strong>GND (0 V)</strong> → pin 7</span>
            </label>
          </div>

          <div className="vscope-control-group" style={{ marginTop: '0.8rem' }}>
            <div className="vscope-group-title">Logic Switches</div>
            <div className="dc-switch-row">
              <button className={`dc-switch-btn ${a ? 'high' : ''}`} onClick={() => setA(a ? 0 : 1)}>A = {a}</button>
              <span style={{ fontSize: '0.75rem', color: '#6b6b7d' }}>→ pin {pm.a}</span>
            </div>
            {spec.inputs === 2 ? (
              <div className="dc-switch-row" style={{ marginBottom: 0 }}>
                <button className={`dc-switch-btn ${b ? 'high' : ''}`} onClick={() => setB(b ? 0 : 1)}>B = {b}</button>
                <span style={{ fontSize: '0.75rem', color: '#6b6b7d' }}>→ pin {pm.b}</span>
              </div>
            ) : (
              <div style={{ fontSize: '0.75rem', color: '#8a8a9a' }}>The inverter has only one input.</div>
            )}
          </div>
        </div>
      </div>

      <div className={message.type === 'ok' ? 'dc-ok' : 'dc-warn'}>{message.text}</div>

      <div className="vscope-output-list" style={{ marginTop: '1rem' }}>
        <div className="vscope-group-title" style={{ color: '#c9640f' }}>
          🎯 Truth table of IC {ic} — the highlighted row is your current input
        </div>
        <div style={{ maxWidth: 360 }}>
          <GateTruthTable ic={ic} highlight={ready ? { a, b } : null} />
        </div>
        <p style={{ fontSize: '0.78rem', color: '#6b6b7d', marginBottom: 0 }}>
          Measured output levels are typical TTL values: logic 1 ≈ 3.4 V, logic 0 ≈ 0.2 V.
        </p>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  Top-level Simulation wrapper — Math / Hardware tabs
// ═══════════════════════════════════════════════════════════
function DigitalComponentsSimulation() {
  const [simView, setSimView] = useState('math');
  return (
    <div>
      <style>{STYLES}</style>
      <div className="sim-tabs">
        <button className={`sim-tab ${simView === 'math' ? 'active' : ''}`} onClick={() => setSimView('math')}>📐 Math Simulation</button>
        <button className={`sim-tab ${simView === 'hardware' ? 'active' : ''}`} onClick={() => setSimView('hardware')}>🔬 Hardware Simulation</button>
      </div>
      {simView === 'hardware' ? <HardwareSimulation /> : <MathSimulation />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  Main Export
// ═══════════════════════════════════════════════════════════
export default function DigitalComponents() {
  return (
    <ExperimentLayout
      expNumber={0}
      expTitle="Study of Different Digital Electronic Components"
      badge="DLD — Exp 0"
      breadcrumb="Electronics » Digital Logic Design » Experiment 0"

      aim="To study the different electronic components, logic ICs, instruments and accessories used in the Digital Logic Design laboratory, and to identify their symbols, pin configurations and ratings."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'Virtual Component Library (30+ components)',
        'Virtual IC Trainer Kit',
      ]}

      procedure={[
        'Open the Math Simulation tab and browse the Component Library. Use the category buttons or the search box to find a component.',
        'Click a component and note its symbol, description, ratings and its use in the DLD laboratory.',
        'For each logic IC, study the pin diagram: locate the notch, pin 1, the VCC pin and the GND pin.',
        'Open the Resistor Colour Code tab, select four colour bands and click Calculate to read the resistance value.',
        'Open the LED Resistor tab, enter Vs, Vf and If, click Calculate and note the series resistor and the safety check.',
        'Open the Logic Levels tab and move the voltage slider to see which input voltages are read as LOW, HIGH or undefined.',
        'Switch to Hardware Simulation. Turn the Power switch ON and select IC 7408 (AND).',
        'Connect VCC to pin 14 and GND to pin 7, then apply all combinations of A and B using the logic switches. Note the LED, multimeter voltage and truth-table row.',
        'Repeat for the 7400, 7402, 7404, 7432 and 7486 ICs and different gates inside each IC. Observe what happens when VCC or GND is not connected.',
      ]}

      theory={`**Digital electronic components** are the building blocks of every digital system. Before building any logic circuit, an engineer must be able to recognise each component, know its symbol, its rating, and how to connect it safely.

**Passive components** do not amplify or switch a signal. The **resistor** (unit: ohm, Ω) limits current; its value is read from the colour bands. The **capacitor** (unit: farad, F) stores charge — a 0.1 µF ceramic capacitor across VCC and GND near an IC removes supply noise. The **potentiometer** is a variable resistor with three terminals.

**Semiconductor devices** are made from silicon. The **diode** conducts in one direction only and drops about 0.7 V. The **LED** is a diode that emits light and is used as a logic-level indicator; it always needs a series resistor, R = (Vs − Vf) / If. The **transistor** (BJT) works as a switch: it is OFF (cut-off) for logic 0 and ON (saturation) for logic 1. Every logic gate is built from transistors.

**Integrated Circuits (ICs)** put many transistors and resistors on a single chip. Most laboratory ICs come in a **DIP** (Dual In-line Package). To identify the pins, hold the IC with the notch (or dot) at the top; pin 1 is at the top-left and the numbers increase anticlockwise — down the left side, then up the right side. A 14-pin IC such as the 7400 series normally uses **pin 14 for VCC and pin 7 for GND**; a 16-pin IC such as the 74138 uses pin 16 and pin 8. Some ICs (7483, 7476) use different pins, so always check the datasheet.

**Basic gate ICs:** 7400 (quad NAND), 7402 (quad NOR), 7404 (hex NOT), 7408 (quad AND), 7432 (quad OR), 7486 (quad XOR). **MSI ICs** perform a complete function: 74138 (decoder / demultiplexer), 74148 (priority encoder), 74151 (multiplexer), 7483 (4-bit adder), 7485 (comparator), 7474 and 7476 (flip-flops), 7447 (BCD to seven-segment driver). The **555** timer generates clock pulses.

**Logic families and voltage levels:** The standard TTL family (74xx / 74LSxx) works from a regulated **+5 V** supply (4.75 V to 5.25 V). An input below V_IL (0.8 V) is read as logic 0 and above V_IH (2.0 V) as logic 1; between them the level is undefined and must be avoided. A typical TTL output is about 0.2 V for logic 0 and about 3.4 V for logic 1. CMOS (74HC) uses different thresholds.

**Laboratory accessories and instruments:** the **breadboard** is used to build circuits without soldering (the 5 holes in a short row are connected; long rails carry VCC and GND); **jumper wires** connect points (red = +5 V, black = GND); **switches** provide logic inputs; the **7-segment display** shows digits; the **DC power supply** or **IC trainer kit** gives +5 V; the **digital multimeter** measures voltage and continuity; the **CRO** and **function generator** are used for timing and clock signals; the **logic probe** quickly shows HIGH, LOW or pulse.

**Precautions:** (1) Never exceed 5.25 V on a TTL IC. (2) Switch the supply OFF while changing connections. (3) Connect VCC and GND first. (4) Never connect an LED without a series resistor. (5) Respect polarity of electrolytic capacitors and diodes. (6) Do not leave inputs floating — tie them to VCC or GND (or through a resistor).`}

      pretest={[
        { q: 'Which component is used to limit the current through an LED?', opts: ['Capacitor', 'Resistor', 'Diode', 'Transistor'], ans: 1 },
        { q: 'What supply voltage is required by standard TTL (74xx) ICs?', opts: ['+3 V', '+5 V', '+12 V', '+24 V'], ans: 1 },
        { q: 'IC 7408 contains which type of gates?', opts: ['Quad 2-input NAND', 'Quad 2-input OR', 'Quad 2-input AND', 'Hex inverter'], ans: 2 },
        { q: 'Which of the following is a polarised component?', opts: ['Ceramic capacitor', 'Electrolytic capacitor', 'Carbon resistor', 'Jumper wire'], ans: 1 },
        { q: 'The longer lead of an LED is the?', opts: ['Cathode', 'Anode', 'Gate', 'Emitter'], ans: 1 },
      ]}

      simulation={<DigitalComponentsSimulation />}

      posttest={[
        { q: 'In a 14-pin DIP IC such as the 7400, which pins are VCC and GND?', opts: ['Pin 1 and pin 14', 'Pin 14 and pin 7', 'Pin 7 and pin 14', 'Pin 8 and pin 1'], ans: 1 },
        { q: 'A resistor with bands Red – Red – Brown – Gold has the value?', opts: ['22 Ω ± 5 %', '220 Ω ± 5 %', '2.2 kΩ ± 5 %', '221 Ω ± 10 %'], ans: 1 },
        { q: 'For TTL, an input voltage of 1.4 V is read as?', opts: ['Logic 0', 'Logic 1', 'Undefined (forbidden) region', 'Always logic 1'], ans: 2 },
        { q: 'Which IC is a hex inverter (six NOT gates)?', opts: ['7400', '7404', '7432', '7486'], ans: 1 },
        { q: 'What happens to a logic IC if its VCC or GND pin is not connected?', opts: ['It works normally', 'It gives no valid output', 'The output is always 1', 'Its gates change to NAND'], ans: 1 },
      ]}

      references={[
        'M. Morris Mano & Michael D. Ciletti — Digital Design',
        'R. P. Jain — Modern Digital Electronics',
        'Thomas L. Floyd — Digital Fundamentals',
        'Texas Instruments — SN74xx series data sheets',
        'GHRCE Digital Logic Design (UNECP101) Lab Manual',
      ]}

      contributors={[
        'Prof. Trushna Deotale — GHRCE Nagpur',
        'Prof. Payal Ghutke — GHRCE Nagpur',
      ]}
    />
  );
}
