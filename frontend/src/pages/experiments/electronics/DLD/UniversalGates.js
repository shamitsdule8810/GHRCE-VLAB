import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';
import {
  PURPLE, ORANGE, BASE_STYLES,
  GATE_FN, GATE_INFO, lvColor, GateShape,
  simulate, valueAt, analyseCircuit,
  CircuitEditor, CircuitView, layoutSpec, DEFAULT_SCALE,
} from '../../../../components/CircuitEditor';

// ═══════════════════════════════════════════════════════════
//  DLD — Experiment 2
//  To realise the basic gates (AND, OR, NOT) from the
//  universal gates (NAND and NOR)
//
//  📐 Math Simulation  : Gate Converter · Pick-the-Circuit game · Conversion Map
//  🔬 Hardware Simulation : MISSION MODE — build each gate from NAND / NOR in the
//                        drag-and-drop circuit editor, with a live scoreboard,
//                        hints, stars and a bonus level; plus a free Sandbox.
//
//  The circuit editor is the shared component in
//  src/components/CircuitEditor.js
// ═══════════════════════════════════════════════════════════

const STYLES = BASE_STYLES + `
.ug-mcards { display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.9rem; }
.ug-mcard {
  padding:0.45rem 0.8rem; border:1.5px solid #e6dcef; background:#fff; border-radius:10px; cursor:pointer; text-align:left;
  font-family:'Poppins',sans-serif; transition:all 0.15s; min-width:132px;
}
.ug-mcard:hover { border-color:#5b2c8f; transform:translateY(-2px); }
.ug-mcard.active { border-color:#5b2c8f; background:#f3ecfa; box-shadow:0 3px 10px rgba(91,44,143,0.18); }
.ug-mcard.done { border-color:#86d9a8; }
.ug-mcard-title { font-size:0.76rem; font-weight:700; color:#1e1033; }
.ug-mcard-sub { font-size:0.66rem; color:#8a8a9a; }
.ug-stars { letter-spacing:1px; font-size:0.85rem; }
.ug-stars .off { filter:grayscale(1); opacity:0.3; }
.ug-panel { background:#fff; border:1px solid #e6dcef; border-radius:10px; padding:0.8rem; margin-bottom:0.7rem; }
.ug-panel h4 { margin:0 0 0.4rem; font-size:0.85rem; color:#5b2c8f; font-family:'Poppins',sans-serif; }
.ug-bar { height:8px; background:#ece6f4; border-radius:999px; overflow:hidden; margin-top:0.35rem; }
.ug-bar > div { height:100%; background:linear-gradient(90deg,#5b2c8f,#f5821f); transition:width 0.4s; }
.ug-status { display:inline-block; padding:0.25rem 0.7rem; border-radius:999px; font-size:0.74rem; font-weight:700; }
.ug-status.setup  { background:#f1f0f5; color:#6b6b7d; }
.ug-status.trying { background:#fff4e5; color:#8a5a00; }
.ug-status.solved { background:#dcfce7; color:#166534; }
.ug-celebrate { position:relative; text-align:center; padding:0.8rem; background:linear-gradient(135deg,#f0fdf4,#fff7ee); border:2px solid #86d9a8; border-radius:12px; overflow:hidden; margin-bottom:0.7rem; }
.ug-celebrate h4 { color:#166534; margin:0 0 0.2rem; font-size:1rem; }
.ug-star-pop { display:inline-block; font-size:1.7rem; animation:ug-pop 0.55s ease both; }
.ug-confetti span { position:absolute; top:-14px; font-size:1.05rem; animation:ug-fall 1.9s ease-in forwards; pointer-events:none; }
@keyframes ug-pop { 0% { transform:scale(0) rotate(-40deg); } 70% { transform:scale(1.45) rotate(8deg); } 100% { transform:scale(1) rotate(0); } }
@keyframes ug-fall { to { transform:translateY(190px) rotate(540deg); opacity:0; } }
.ug-opts { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:0.8rem; }
.ug-opt { border:2px solid #e6dcef; border-radius:12px; background:#fff; padding:0.6rem; transition:all 0.2s; }
.ug-opt:hover { border-color:#b9a6d3; }
.ug-opt.correct { border-color:#22a65a; background:#f0fdf4; }
.ug-opt.wrong   { border-color:#e05252; background:#fef2f2; }
.ug-opt-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:0.3rem; font-size:0.78rem; font-weight:700; color:#5b2c8f; }
.ug-steps { list-style:none; margin:0; padding:0; }
.ug-steps li { display:flex; gap:0.6rem; align-items:flex-start; padding:0.5rem 0.7rem; margin-bottom:0.4rem; background:#faf8fc; border:1px solid #e6dcef; border-radius:8px; font-size:0.84rem; line-height:1.6; color:#2d2740; animation:ug-in 0.35s ease both; }
.ug-steps li b.n { flex-shrink:0; width:24px; height:24px; border-radius:50%; background:#5b2c8f; color:#fff; display:flex; align-items:center; justify-content:center; font-size:0.74rem; }
.ug-steps li.last { background:#f0fdf4; border-color:#bbf7d0; }
@keyframes ug-in { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }
.ug-goal { display:flex; align-items:center; justify-content:center; gap:0.8rem; flex-wrap:wrap; margin-top:0.7rem; }
.ug-map { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:0.8rem; }
.ug-map-card { border:1px solid #e6dcef; border-radius:12px; background:#fff; padding:0.6rem; }
.ug-score { display:flex; gap:1rem; flex-wrap:wrap; font-size:0.82rem; font-weight:700; color:#3a3550; margin-bottom:0.8rem; }
@media (max-width:860px) { .ug-opts, .ug-map { grid-template-columns:1fr; } }
`;

// ═══════════════════════════════════════════════════════════
//  DATA — the constructions (also the missions)
// ═══════════════════════════════════════════════════════════
const CONSTRUCTIONS = [
  {
    id: 'NAND-NOT', base: 'NAND', target: 'NOT', par: 1, bonus: false,
    spec: { inputs: ['A'], gates: [{ t: 'NAND', a: 'A', b: 'A' }], out: 0 },
    steps: [
      'A NAND gate gives Y = (A · B)′.',
      'Join both inputs together, so B = A.',
      'Then Y = (A · A)′. Since A · A = A, we get Y = A′.',
      '✓ A NAND gate with its inputs tied together is a NOT gate (1 gate).',
    ],
    hint: 'You need just ONE NAND gate. Connect switch A to BOTH inputs of the gate (two wires from the same switch), then connect the gate output to the LED.',
    fact: 'You can also tie the spare input to logic 1: (A · 1)′ = A′.',
  },
  {
    id: 'NAND-AND', base: 'NAND', target: 'AND', par: 2, bonus: false,
    spec: { inputs: ['A', 'B'], gates: [{ t: 'NAND', a: 'A', b: 'B' }, { t: 'NAND', a: 0, b: 0 }], out: 1 },
    steps: [
      'The first NAND gate gives P = (A · B)′.',
      'The second NAND gate has its inputs tied together, so it works as a NOT gate: Y = P′.',
      'Y = ((A · B)′)′ = A · B  — the double complement cancels.',
      '✓ AND = NAND followed by a NAND-as-NOT (2 gates).',
    ],
    hint: 'Gate 1 is NAND(A, B). Gate 2 is a NOT: connect the output of gate 1 to BOTH inputs of gate 2. The LED listens to gate 2.',
    fact: 'Remember: AND is simply NAND followed by NOT.',
  },
  {
    id: 'NAND-OR', base: 'NAND', target: 'OR', par: 3, bonus: false,
    spec: { inputs: ['A', 'B'], gates: [{ t: 'NAND', a: 'A', b: 'A' }, { t: 'NAND', a: 'B', b: 'B' }, { t: 'NAND', a: 0, b: 1 }], out: 2 },
    steps: [
      'Use two NAND gates as NOT gates to get A′ and B′.',
      'Feed A′ and B′ into a third NAND gate: Y = (A′ · B′)′.',
      'De Morgan’s law: (A′ · B′)′ = A + B.',
      '✓ OR = 3 NAND gates (two inverters + one NAND).',
    ],
    hint: 'Gates 1 and 2 invert A and B (tie each gate’s two inputs together). Gate 3 takes the two inverted signals as its inputs.',
    fact: 'This is De Morgan’s law in hardware: invert the inputs, NAND them, and you get OR.',
  },
  {
    id: 'NOR-NOT', base: 'NOR', target: 'NOT', par: 1, bonus: false,
    spec: { inputs: ['A'], gates: [{ t: 'NOR', a: 'A', b: 'A' }], out: 0 },
    steps: [
      'A NOR gate gives Y = (A + B)′.',
      'Join both inputs together, so B = A.',
      'Then Y = (A + A)′. Since A + A = A, we get Y = A′.',
      '✓ A NOR gate with its inputs tied together is a NOT gate (1 gate).',
    ],
    hint: 'Just ONE NOR gate. Wire switch A to both its inputs, and the output to the LED.',
    fact: 'You can also tie the spare input to logic 0: (A + 0)′ = A′.',
  },
  {
    id: 'NOR-OR', base: 'NOR', target: 'OR', par: 2, bonus: false,
    spec: { inputs: ['A', 'B'], gates: [{ t: 'NOR', a: 'A', b: 'B' }, { t: 'NOR', a: 0, b: 0 }], out: 1 },
    steps: [
      'The first NOR gate gives P = (A + B)′.',
      'The second NOR gate (inputs tied) acts as a NOT: Y = P′.',
      'Y = ((A + B)′)′ = A + B.',
      '✓ OR = NOR followed by a NOR-as-NOT (2 gates).',
    ],
    hint: 'Gate 1 is NOR(A, B). Gate 2 inverts it: connect the output of gate 1 to both inputs of gate 2, then to the LED.',
    fact: 'OR is simply NOR followed by NOT.',
  },
  {
    id: 'NOR-AND', base: 'NOR', target: 'AND', par: 3, bonus: false,
    spec: { inputs: ['A', 'B'], gates: [{ t: 'NOR', a: 'A', b: 'A' }, { t: 'NOR', a: 'B', b: 'B' }, { t: 'NOR', a: 0, b: 1 }], out: 2 },
    steps: [
      'Use two NOR gates (inputs tied) as NOT gates to get A′ and B′.',
      'Feed A′ and B′ into a third NOR gate: Y = (A′ + B′)′.',
      'De Morgan’s law: (A′ + B′)′ = A · B.',
      '✓ AND = 3 NOR gates (two inverters + one NOR).',
    ],
    hint: 'Gates 1 and 2 invert A and B (tie inputs). Gate 3 is a NOR that receives both inverted signals.',
    fact: 'Mirror image of OR-from-NAND: NAND and NOR are perfect opposites.',
  },
  {
    id: 'NAND-XOR', base: 'NAND', target: 'XOR', par: 4, bonus: true,
    spec: { inputs: ['A', 'B'], gates: [{ t: 'NAND', a: 'A', b: 'B' }, { t: 'NAND', a: 'A', b: 0 }, { t: 'NAND', a: 'B', b: 0 }, { t: 'NAND', a: 1, b: 2 }], out: 3 },
    steps: [
      'First NAND: P = (A · B)′.',
      'Second and third NAND: Q = (A · P)′ and R = (B · P)′.',
      'Final NAND: Y = (Q · R)′ = AB′ + A′B = A ⊕ B.',
      '✓ XOR = 4 NAND gates — the classic design (exactly one 7400 IC!).',
    ],
    hint: 'Gate 1 = NAND(A,B). Gate 2 = NAND(A, gate1). Gate 3 = NAND(B, gate1). Gate 4 = NAND(gate2, gate3) → LED.',
    fact: 'Four NAND gates fit exactly in one 7400 IC.',
  },
  {
    id: 'NOR-XNOR', base: 'NOR', target: 'XNOR', par: 4, bonus: true,
    spec: { inputs: ['A', 'B'], gates: [{ t: 'NOR', a: 'A', b: 'B' }, { t: 'NOR', a: 'A', b: 0 }, { t: 'NOR', a: 'B', b: 0 }, { t: 'NOR', a: 1, b: 2 }], out: 3 },
    steps: [
      'First NOR: P = (A + B)′.',
      'Second and third NOR: Q = (A + P)′ = A′B and R = (B + P)′ = AB′.',
      'Final NOR: Y = (Q + R)′ = (A′B + AB′)′ = XNOR.',
      '✓ XNOR = 4 NOR gates (exactly one 7402 IC!).',
    ],
    hint: 'Gate 1 = NOR(A,B). Gate 2 = NOR(A, gate1). Gate 3 = NOR(B, gate1). Gate 4 = NOR(gate2, gate3) → LED.',
    fact: 'Four NOR gates fit exactly in one 7402 IC.',
  },
];
const MAIN = CONSTRUCTIONS.filter((c) => !c.bonus);

// wrong-but-tempting circuits for the “Pick the circuit” game
const DECOYS = {
  'NAND-NOT': [
    { inputs: ['A'], gates: [{ t: 'NAND', a: 'A', b: '0' }], out: 0 },
    { inputs: ['A'], gates: [{ t: 'NAND', a: 'A', b: 'A' }, { t: 'NAND', a: 0, b: 0 }], out: 1 },
  ],
  'NAND-AND': [
    { inputs: ['A', 'B'], gates: [{ t: 'NAND', a: 'A', b: 'B' }], out: 0 },
    { inputs: ['A', 'B'], gates: [{ t: 'NAND', a: 'A', b: 'A' }, { t: 'NAND', a: 'B', b: 'B' }, { t: 'NAND', a: 0, b: 1 }], out: 2 },
  ],
  'NAND-OR': [
    { inputs: ['A', 'B'], gates: [{ t: 'NAND', a: 'A', b: 'B' }, { t: 'NAND', a: 0, b: 0 }], out: 1 },
    { inputs: ['A', 'B'], gates: [{ t: 'NAND', a: 'A', b: 'A' }, { t: 'NAND', a: 0, b: 'B' }], out: 1 },
  ],
  'NOR-NOT': [
    { inputs: ['A'], gates: [{ t: 'NOR', a: 'A', b: '1' }], out: 0 },
    { inputs: ['A'], gates: [{ t: 'NOR', a: 'A', b: 'A' }, { t: 'NOR', a: 0, b: 0 }], out: 1 },
  ],
  'NOR-OR': [
    { inputs: ['A', 'B'], gates: [{ t: 'NOR', a: 'A', b: 'B' }], out: 0 },
    { inputs: ['A', 'B'], gates: [{ t: 'NOR', a: 'A', b: 'A' }, { t: 'NOR', a: 'B', b: 'B' }, { t: 'NOR', a: 0, b: 1 }], out: 2 },
  ],
  'NOR-AND': [
    { inputs: ['A', 'B'], gates: [{ t: 'NOR', a: 'A', b: 'B' }], out: 0 },
    { inputs: ['A', 'B'], gates: [{ t: 'NOR', a: 'A', b: 'B' }, { t: 'NOR', a: 0, b: 0 }], out: 1 },
  ],
};

const SANDBOX_EXAMPLES = Object.fromEntries(
  CONSTRUCTIONS.map((c) => [c.id, { name: `${c.target} from ${c.base} (${c.spec.gates.length} gate${c.spec.gates.length > 1 ? 's' : ''})`, spec: c.spec }])
);

const STORE_KEY = 'dld_exp2_stars_v1';
const loadStars = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch (e) { return {}; } };
const saveStars = (o) => { try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) { /* storage unavailable */ } };
const starsFor = (gates, par) => (gates <= par ? 3 : gates <= par + 1 ? 2 : 1);

const combosFor = (n) => {
  const out = [];
  for (let m = 0; m < (1 << n); m++) out.push(Array.from({ length: n }, (_, i) => (m >> (n - 1 - i)) & 1));
  return out;
};

function describeSpec(spec) {
  const c = layoutSpec(spec, { scale: 1 });
  const a = analyseCircuit(c.comps, c.wires);
  if (a.error) return 'unknown';
  if (a.likeText) return a.likeText;
  return `output column ${a.rows.map((r) => (r.outs[0] === null ? '?' : r.outs[0])).join('')} (not a standard gate)`;
}

// ═══════════════════════════════════════════════════════════
//  HARDWARE — mission checking
// ═══════════════════════════════════════════════════════════
function checkMission(c, comps, wires) {
  const n = c.spec.inputs.length;
  const combos = combosFor(n);
  const goal = combos.map((r) => GATE_FN[c.target](...r));
  const gatesUsed = comps.filter((x) => x.type === c.base).length;
  const a = analyseCircuit(comps, wires);
  if (a.error || a.switches.length !== n || a.leds.length !== 1 || gatesUsed === 0) {
    return { state: 'setup', combos, goal, got: null, gatesUsed };
  }
  const got = a.rows.map((r) => r.outs[0]);
  const ok = got.every((g, i) => g === goal[i]);
  return { state: ok && gatesUsed > 0 ? 'solved' : 'trying', combos, goal, got, gatesUsed };
}

const CONFETTI = ['🎉', '⭐', '✨', '🎊', '💜', '🧡', '⭐', '🎉', '✨', '🎊', '💜', '🧡'];

function Stars({ n, size }) {
  return (
    <span className="ug-stars" style={size ? { fontSize: size } : undefined}>
      {[1, 2, 3].map((i) => (<span key={i} className={i <= n ? '' : 'off'}>⭐</span>))}
    </span>
  );
}

function MissionWorkspace({ c, onStars }) {
  const [circuit, setCircuit] = useState({ comps: [], wires: [] });
  const [loadReq, setLoadReq] = useState(null);
  const [hint, setHint] = useState(0);
  const [shown, setShown] = useState(false);
  const token = useRef(0);

  const starter = useMemo(
    () => layoutSpec({ inputs: c.spec.inputs, gates: [], out: null }, { scale: DEFAULT_SCALE, ox: 30, oy: 80, ledDepth: 3, snap: true }),
    [c]
  );
  const onChange = useCallback((comps, wires) => setCircuit({ comps, wires }), []);
  const check = useMemo(() => checkMission(c, circuit.comps, circuit.wires), [c, circuit]);

  const solved = check.state === 'solved' && !shown;
  const stars = solved ? starsFor(check.gatesUsed, c.par) : 0;
  useEffect(() => { if (solved) onStars(c.id, stars); }, [solved, stars]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => {
    token.current += 1;
    setShown(false);
    setLoadReq({ token: token.current, circuit: starter, message: 'Mission reset — start building!' });
  };
  const showSolution = () => {
    token.current += 1;
    setShown(true);
    setLoadReq({
      token: token.current,
      circuit: layoutSpec(c.spec, { scale: DEFAULT_SCALE, ox: 30, oy: 60, snap: true }),
      message: 'Solution loaded. Study it, then press Reset and build it yourself for stars!',
    });
  };

  const aside = (
    <div>
      <div className="ug-panel">
        <h4>🎯 Mission: {c.target} from {c.base} {c.bonus && <span className="lg-badge" style={{ marginLeft: 4 }}>⭐ Bonus</span>}</h4>
        <div style={{ fontSize: '0.78rem', color: '#444', lineHeight: 1.6 }}>
          Use <strong>only {c.base} gates</strong> to build a {c.target} gate. Par: <strong>{c.par} gate{c.par > 1 ? 's' : ''}</strong>.
        </div>
        <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className={`ug-status ${check.state}`}>
            {check.state === 'setup' ? '🔧 Drag a gate to start' : check.state === 'trying' ? '🛠 Keep building…' : '✅ Matches the goal!'}
          </span>
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#5b2c8f' }}>{check.gatesUsed} / {c.par} gates</span>
        </div>
      </div>

      {solved && (
        <div className="ug-celebrate" key={`${c.id}-${stars}`}>
          <div className="ug-confetti">
            {CONFETTI.map((e, i) => (<span key={i} style={{ left: `${6 + i * 8}%`, animationDelay: `${(i % 4) * 0.12}s` }}>{e}</span>))}
          </div>
          <h4>🎉 Mission complete!</h4>
          <div>{[1, 2, 3].map((i) => (<span key={i} className="ug-star-pop" style={{ animationDelay: `${i * 0.18}s`, filter: i <= stars ? 'none' : 'grayscale(1)', opacity: i <= stars ? 1 : 0.25 }}>⭐</span>))}</div>
          <div style={{ fontSize: '0.78rem', color: '#166534', marginTop: '0.3rem' }}>
            {stars === 3 ? 'Perfect — minimum number of gates!' : `Solved with ${check.gatesUsed} gates. Can you do it in ${c.par}?`}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#5a3a12', marginTop: '0.4rem' }}>💡 {c.fact}</div>
        </div>
      )}
      {check.state === 'solved' && shown && (
        <div className="lg-ok" style={{ marginTop: 0, marginBottom: '0.7rem' }}>This is the solution circuit. Press <strong>Reset</strong> and build it yourself to earn stars!</div>
      )}

      <div className="ug-panel">
        <h4>📋 Live scoreboard</h4>
        <table className="lg-tt" style={{ fontSize: '0.8rem' }}>
          <thead>
            <tr>{c.spec.inputs.map((n) => (<th key={n}>{n}</th>))}<th>Goal</th><th>Yours</th><th></th></tr>
          </thead>
          <tbody>
            {check.combos.map((r, i) => {
              const got = check.got ? check.got[i] : null;
              const ok = got !== null && got === check.goal[i];
              return (
                <tr key={i}>
                  {r.map((b, j) => (<td key={j}>{b}</td>))}
                  <td style={{ fontWeight: 800, color: '#c9640f' }}>{check.goal[i]}</td>
                  <td style={{ fontWeight: 800, color: got === null ? '#9aa0aa' : ok ? '#1e8e5a' : '#d33' }}>{got === null ? '?' : got}</td>
                  <td>{got === null ? '' : ok ? '✓' : '✗'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div style={{ fontSize: '0.7rem', color: '#8a8a9a', marginTop: '0.4rem' }}>Updates live as you wire. All ✓ = mission complete.</div>
      </div>

      <div className="ug-panel">
        {hint >= 1 && (
          <div className="lg-note" style={{ marginTop: 0, marginBottom: '0.6rem' }}>
            💡 <strong>Hint {Math.min(hint, 2)}:</strong>{' '}
            {hint === 1 ? c.steps[1] : c.hint}
          </div>
        )}
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button className="lg-btn" onClick={() => setHint((h) => Math.min(h + 1, 2))} disabled={hint >= 2}>💡 {hint === 0 ? 'Hint' : 'More hint'}</button>
          <button className="lg-btn" onClick={reset}>↺ Reset</button>
          <button className="lg-btn danger" onClick={showSolution}>👀 Show solution</button>
        </div>
        <div style={{ fontSize: '0.68rem', color: '#8a8a9a', marginTop: '0.5rem', lineHeight: 1.5 }}>
          Stars: 3⭐ = minimum gates, 2⭐ = one extra gate, 1⭐ = more. Viewing the solution gives no stars.
        </div>
      </div>
    </div>
  );

  const instructions = (
    <div className="vscope-instructions">
      <div className="vscope-instructions-title">🎮 Mission: build a {c.target} gate using only {c.base} gates</div>
      <ol>
        <li>The <strong>switch{c.spec.inputs.length > 1 ? 'es' : ''}</strong> and the <strong>LED</strong> are already on the screen. Drag <strong>{c.base}</strong> gates from the left panel onto the circuit screen.</li>
        <li>Connect wires from an <strong>output</strong> pin (right side) to an <strong>input</strong> pin (left side). To make a gate behave as a NOT gate, connect <strong>both inputs</strong> to the same signal.</li>
        <li>Click the switches to test. Watch the <strong>Live scoreboard</strong> on the right — when every row shows ✓ you win!</li>
        <li>Use fewer gates for more ⭐. Stuck? Press <strong>Hint</strong>.</li>
      </ol>
    </div>
  );

  return (
    <CircuitEditor
      palette={['SWITCH', 'LED', c.base]}
      initialCircuit={starter}
      onChange={onChange}
      loadRequest={loadReq}
      aside={aside}
      showTruthTable={false}
      instructions={instructions}
    />
  );
}

function HardwareLab({ stars, onStars }) {
  const [mission, setMission] = useState('NAND-NOT');
  const done = MAIN.filter((c) => (stars[c.id] || 0) > 0).length;
  const totalStars = CONSTRUCTIONS.reduce((s, c) => s + (stars[c.id] || 0), 0);
  const c = CONSTRUCTIONS.find((x) => x.id === mission);

  return (
    <div>
      <div className="dsp-card" style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <h3 className="dsp-sub-title" style={{ margin: 0 }}>🎮 Choose a mission</h3>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#3a3550' }}>
            Progress: {done}/{MAIN.length} missions · ⭐ {totalStars}/{CONSTRUCTIONS.length * 3}
            {done === MAIN.length && <span className="lg-badge" style={{ marginLeft: 8, background: '#fff1e2', color: '#c9640f' }}>🏆 Universal Gate Master!</span>}
          </div>
        </div>
        <div className="ug-bar"><div style={{ width: `${(done / MAIN.length) * 100}%` }} /></div>
        <div className="ug-mcards" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
          {CONSTRUCTIONS.map((x, i) => (
            <button key={x.id} className={`ug-mcard ${mission === x.id ? 'active' : ''} ${(stars[x.id] || 0) > 0 ? 'done' : ''}`} onClick={() => setMission(x.id)}>
              <div className="ug-mcard-title">{x.bonus ? '⭐ ' : `${i + 1}. `}{x.target} ← {x.base}</div>
              <div className="ug-mcard-sub">Par {x.par} gate{x.par > 1 ? 's' : ''}{x.bonus ? ' · Bonus' : ''}</div>
              <Stars n={stars[x.id] || 0} />
            </button>
          ))}
          <button className={`ug-mcard ${mission === 'sandbox' ? 'active' : ''}`} onClick={() => setMission('sandbox')}>
            <div className="ug-mcard-title">🧪 Sandbox</div>
            <div className="ug-mcard-sub">Free build · all gates</div>
          </button>
        </div>
      </div>

      {mission === 'sandbox' ? (
        <CircuitEditor key="sandbox" examples={SANDBOX_EXAMPLES} />
      ) : (
        <MissionWorkspace key={c.id} c={c} onStars={onStars} />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH — 1) Gate Converter
// ═══════════════════════════════════════════════════════════
function useBuilt(spec, vals) {
  const circ = useMemo(() => layoutSpec(spec, { scale: 1 }), [spec]);
  const comps = useMemo(
    () => circ.comps.map((x) => (x.type === 'SWITCH' ? { ...x, value: vals[x.label] || 0 } : x)),
    [circ, vals]
  );
  const sim = useMemo(() => simulate(comps, circ.wires, true), [comps, circ]);
  const led = comps.find((x) => x.type === 'LED');
  const y = valueAt(sim, led.id, 'd', 'in');
  const analysis = useMemo(() => analyseCircuit(circ.comps, circ.wires), [circ]);
  return { circ, comps, y, analysis };
}

function GateConverter({ sel, setSel }) {
  const c = CONSTRUCTIONS.find((x) => x.base === sel.base && x.target === sel.target) || CONSTRUCTIONS[0];
  const two = c.spec.inputs.length === 2;
  const [vals, setVals] = useState({ A: 0, B: 0 });
  const [step, setStep] = useState(1);
  useEffect(() => { setStep(1); }, [c.id]);

  const { circ, comps, y, analysis } = useBuilt(c.spec, vals);
  const goalY = GATE_FN[c.target](vals.A, two ? vals.B : 0);
  const targets = CONSTRUCTIONS.filter((x) => x.base === sel.base);
  const n = c.spec.gates.length;

  const toggle = (comp) => setVals((v) => ({ ...v, [comp.label]: v[comp.label] ? 0 : 1 }));

  return (
    <>
      <div className="dsp-card" style={{ marginTop: 0 }}>
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#444', lineHeight: 1.75 }}>
          <strong>NAND</strong> and <strong>NOR</strong> are called <em>universal gates</em> — with just one of them you can build every other gate.
          Pick a universal gate and the gate you want to create, then click the <strong>switches</strong> to test the circuit.
        </p>
      </div>

      <div className="lg-chips">
        <span style={{ alignSelf: 'center', fontSize: '0.78rem', fontWeight: 700, color: '#6b6b7d' }}>Build using:</span>
        {['NAND', 'NOR'].map((b) => (
          <button key={b} className={`lg-chip ${sel.base === b ? 'active' : ''}`}
            onClick={() => setSel({ base: b, target: CONSTRUCTIONS.some((x) => x.base === b && x.target === sel.target) ? sel.target : 'NOT' })}>{b}</button>
        ))}
        <span style={{ alignSelf: 'center', fontSize: '0.78rem', fontWeight: 700, color: '#6b6b7d', marginLeft: '0.8rem' }}>to make:</span>
        {targets.map((x) => (
          <button key={x.id} className={`lg-chip ${sel.target === x.target ? 'active' : ''}`} onClick={() => setSel({ base: sel.base, target: x.target })}>
            {x.bonus ? '⭐ ' : ''}{x.target}
          </button>
        ))}
      </div>

      <div className="lg-two">
        <div className="lg-gate-stage">
          <div style={{ fontWeight: 700, color: PURPLE, marginBottom: '0.3rem' }}>{c.target} gate built from {n} {c.base} gate{n > 1 ? 's' : ''}</div>
          <CircuitView comps={comps} pos={circ.pos} wires={circ.wires} onToggle={toggle} />
          <p style={{ fontSize: '0.72rem', color: '#8a8a9a', margin: '0.3rem 0 0' }}>👆 Click a switch to change its value. Orange = 1, blue = 0.</p>

          <div className="ug-goal">
            <div style={{ textAlign: 'center' }}>
              <svg viewBox="-4 4 88 52" width="120"><GateShape type={c.target} ca={lvColor(vals.A)} cb={lvColor(two ? vals.B : null)} cy={lvColor(goalY)} /></svg>
              <div style={{ fontSize: '0.72rem', color: '#6b6b7d' }}>Goal: real {c.target} gate → Y = <b>{goalY}</b></div>
            </div>
            <div style={{ fontSize: '1.4rem' }}>{y === goalY ? '✅' : '❌'}</div>
            <div style={{ textAlign: 'center' }}>
              <div className={`lg-led ${y ? 'on' : ''}`} style={{ margin: '0 auto' }} />
              <div style={{ fontSize: '0.72rem', color: '#6b6b7d', marginTop: 4 }}>Your circuit → Y = <b>{y}</b></div>
            </div>
          </div>
        </div>

        <div>
          <div className="dsp-card" style={{ marginTop: 0 }}>
            <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>🧠 How does it work?</h3>
            <ol className="ug-steps">
              {c.steps.slice(0, step).map((s, i) => (
                <li key={`${c.id}-${i}`} className={i === c.steps.length - 1 ? 'last' : ''}><b className="n">{i + 1}</b><span>{s}</span></li>
              ))}
            </ol>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button className="conv-simulate-btn" style={{ marginTop: 0 }} disabled={step >= c.steps.length} onClick={() => setStep((s) => s + 1)}>Next step ▶</button>
              <button className="lg-btn" onClick={() => setStep(c.steps.length)}>Show all</button>
              <button className="lg-btn" onClick={() => setStep(1)}>↺ Restart</button>
            </div>
            <div className="lg-note">{c.fact}</div>
          </div>
        </div>
      </div>

      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>✅ Does it match? Truth-table comparison</h3>
        <div style={{ overflowX: 'auto', maxWidth: 520 }}>
          <table className="lg-tt">
            <thead><tr>{c.spec.inputs.map((x) => (<th key={x}>{x}</th>))}<th>Goal {c.target}</th><th>Built circuit</th><th>Match</th></tr></thead>
            <tbody>
              {analysis.rows && analysis.rows.map((r, i) => {
                const g = GATE_FN[c.target](...r.ins);
                const cur = r.ins[0] === vals.A && (!two || r.ins[1] === vals.B);
                return (
                  <tr key={i} className={cur ? 'active' : ''}>
                    {r.ins.map((b, j) => (<td key={j}>{b}</td>))}<td>{g}</td><td>{r.outs[0]}</td><td>{g === r.outs[0] ? '✓' : '✗'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="lg-ok">
          Gates used: <strong>{n}</strong> × {c.base} (IC <strong>{GATE_INFO[c.base].ic}</strong> has 4 gates — this circuit uses {n} of them{n === 4 ? ', exactly one full IC!' : '.'}).
        </div>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH — 2) Pick the circuit (game)
// ═══════════════════════════════════════════════════════════
function newQuestion(prevId) {
  const pool = MAIN.filter((c) => c.id !== prevId);
  const c = pool[Math.floor(Math.random() * pool.length)];
  const opts = [{ spec: c.spec, correct: true }, ...DECOYS[c.id].map((s) => ({ spec: s, correct: false }))];
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return { c, opts: opts.map((o) => ({ ...o, behaviour: describeSpec(o.spec) })) };
}

function OptionCard({ idx, opt, vals, onToggle, picked, reveal, onPick }) {
  const { circ, comps } = useBuilt(opt.spec, vals);
  const cls = reveal ? (opt.correct ? 'correct' : picked === idx ? 'wrong' : '') : '';
  return (
    <div className={`ug-opt ${cls}`}>
      <div className="ug-opt-head"><span>Circuit {idx + 1}</span>{reveal && <span>{opt.correct ? '✅ correct' : picked === idx ? '❌ your pick' : ''}</span>}</div>
      <CircuitView comps={comps} pos={circ.pos} wires={circ.wires} onToggle={onToggle} labels={false} />
      {reveal ? (
        <div style={{ fontSize: '0.76rem', color: '#3a3550', marginTop: '0.4rem' }}>It behaves like: <strong>{opt.behaviour}</strong></div>
      ) : (
        <button className="conv-simulate-btn" style={{ marginTop: '0.5rem', width: '100%' }} onClick={() => onPick(idx)}>Pick this circuit</button>
      )}
    </div>
  );
}

function PickTheCircuit() {
  const [q, setQ] = useState(() => newQuestion(null));
  const [vals, setVals] = useState({ A: 0, B: 0 });
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0, best: 0 });

  const two = q.c.spec.inputs.length === 2;
  const goalY = GATE_FN[q.c.target](vals.A, two ? vals.B : 0);
  const reveal = picked !== null;
  const toggle = (comp) => setVals((v) => ({ ...v, [comp.label]: v[comp.label] ? 0 : 1 }));

  const pick = (i) => {
    setPicked(i);
    const ok = q.opts[i].correct;
    setScore((s) => {
      const streak = ok ? s.streak + 1 : 0;
      return { right: s.right + (ok ? 1 : 0), total: s.total + 1, streak, best: Math.max(s.best, streak) };
    });
  };
  const next = () => { setQ(newQuestion(q.c.id)); setPicked(null); setVals({ A: 0, B: 0 }); };

  return (
    <div className="dsp-card" style={{ marginTop: 0 }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>🧩 Pick the Circuit</h3>
      <div className="ug-score">
        <span>✅ Score: {score.right}/{score.total}</span>
        <span>{score.streak >= 3 ? '🔥' : '⚡'} Streak: {score.streak}</span>
        <span>🏅 Best streak: {score.best}</span>
      </div>

      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1e1033', marginBottom: '0.4rem' }}>
        Which circuit makes a <span style={{ color: ORANGE }}>{q.c.target}</span> gate using only <span style={{ color: PURPLE }}>{q.c.base}</span> gates?
      </div>
      <p style={{ fontSize: '0.8rem', color: '#6b6b7d', marginTop: 0 }}>
        Test-drive first! Click the switches — all three circuits get the same inputs. Compare each LED with the goal gate, then pick.
      </p>

      <div className="lg-toggle-row" style={{ justifyContent: 'flex-start', alignItems: 'center', marginBottom: '0.8rem' }}>
        <button className={`lg-toggle ${vals.A ? 'high' : ''}`} onClick={() => setVals((v) => ({ ...v, A: v.A ? 0 : 1 }))}>A = {vals.A}</button>
        {two && <button className={`lg-toggle ${vals.B ? 'high' : ''}`} onClick={() => setVals((v) => ({ ...v, B: v.B ? 0 : 1 }))}>B = {vals.B}</button>}
        <div className="lg-out-badge" style={{ margin: 0 }}><svg viewBox="-4 4 88 52" width="70"><GateShape type={q.c.target} ca={lvColor(vals.A)} cb={lvColor(two ? vals.B : null)} cy={lvColor(goalY)} /></svg> Goal Y = {goalY}</div>
      </div>

      <div className="ug-opts">
        {q.opts.map((o, i) => (
          <OptionCard key={`${q.c.id}-${i}-${o.behaviour}`} idx={i} opt={o} vals={vals} onToggle={toggle} picked={picked} reveal={reveal} onPick={pick} />
        ))}
      </div>

      {reveal && (
        <div style={{ marginTop: '1rem' }}>
          <div className={q.opts[picked].correct ? 'lg-ok' : 'lg-warn'} style={{ marginTop: 0 }}>
            {q.opts[picked].correct ? '🎉 Correct! ' : `Not quite — that circuit behaves like ${q.opts[picked].behaviour}. `}
            Here is why the right one works:
            <ol className="ug-steps" style={{ marginTop: '0.5rem' }}>
              {q.c.steps.map((s, i) => (<li key={i} className={i === q.c.steps.length - 1 ? 'last' : ''}><b className="n">{i + 1}</b><span>{s}</span></li>))}
            </ol>
          </div>
          <button className="conv-simulate-btn" onClick={next}>Next question ▶</button>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH — 3) Conversion map
// ═══════════════════════════════════════════════════════════
function MapCard({ c, onOpen }) {
  const { circ, comps } = useBuilt(c.spec, { A: 0, B: 0 });
  return (
    <div className="ug-map-card">
      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: PURPLE }}>{c.target} ← {c.base}</div>
      <div style={{ fontSize: '0.7rem', color: '#8a8a9a', marginBottom: '0.3rem' }}>{c.spec.gates.length} gate{c.spec.gates.length > 1 ? 's' : ''} · IC {GATE_INFO[c.base].ic}</div>
      <CircuitView comps={comps} pos={circ.pos} wires={circ.wires} labels={false} />
      <button className="lg-btn" style={{ width: '100%', marginTop: '0.4rem' }} onClick={() => onOpen(c)}>Open in Converter →</button>
    </div>
  );
}

function ConversionMap({ onOpen }) {
  return (
    <div className="dsp-card" style={{ marginTop: 0 }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>🗺 Conversion Map — all six constructions</h3>
      <div className="ug-map">
        {MAIN.map((c) => (<MapCard key={c.id} c={c} onOpen={onOpen} />))}
      </div>
      <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
        <table className="lg-tt">
          <thead><tr><th>Gate wanted</th><th>NAND gates needed</th><th>NOR gates needed</th><th>Key idea</th></tr></thead>
          <tbody>
            <tr><td>NOT</td><td>1</td><td>1</td><td>tie the inputs together</td></tr>
            <tr><td>AND</td><td>2</td><td>3</td><td>NAND + NOT   |   NOT-inputs + NOR</td></tr>
            <tr><td>OR</td><td>3</td><td>2</td><td>NOT-inputs + NAND   |   NOR + NOT</td></tr>
          </tbody>
        </table>
      </div>
      <div className="lg-note"><strong>De Morgan’s laws</strong> are the secret behind it all: (A · B)′ = A′ + B′ and (A + B)′ = A′ · B′.</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH — wrapper
// ═══════════════════════════════════════════════════════════
function MathSimulation() {
  const [view, setView] = useState('convert');
  const [sel, setSel] = useState({ base: 'NAND', target: 'AND' });
  const tabs = [['convert', '🔄 Gate Converter'], ['game', '🧩 Pick the Circuit'], ['map', '🗺 Conversion Map']];
  return (
    <>
      <div className="lg-pills">
        {tabs.map(([k, l]) => (<button key={k} className={`lg-pill ${view === k ? 'active' : ''}`} onClick={() => setView(k)}>{l}</button>))}
      </div>
      {view === 'convert' && <GateConverter sel={sel} setSel={setSel} />}
      {view === 'game' && <PickTheCircuit />}
      {view === 'map' && <ConversionMap onOpen={(c) => { setSel({ base: c.base, target: c.target }); setView('convert'); }} />}
    </>
  );
}

// ═══════════════════════════════════════════════════════════
//  Top-level Simulation wrapper — Math / Hardware tabs
// ═══════════════════════════════════════════════════════════
function UniversalGatesSimulation() {
  const [simView, setSimView] = useState('math');
  const [stars, setStars] = useState(loadStars);
  const recordStars = useCallback((id, n) => {
    setStars((prev) => {
      if ((prev[id] || 0) >= n) return prev;
      const next = { ...prev, [id]: n };
      saveStars(next);
      return next;
    });
  }, []);

  return (
    <div>
      <style>{STYLES}</style>
      <div className="sim-tabs">
        <button className={`sim-tab ${simView === 'math' ? 'active' : ''}`} onClick={() => setSimView('math')}>📐 Math Simulation</button>
        <button className={`sim-tab ${simView === 'hardware' ? 'active' : ''}`} onClick={() => setSimView('hardware')}>🔬 Hardware Simulation</button>
      </div>
      {simView === 'hardware' ? <HardwareLab stars={stars} onStars={recordStars} /> : <MathSimulation />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  Main Export
// ═══════════════════════════════════════════════════════════
export default function UniversalGates() {
  return (
    <ExperimentLayout
      expNumber={2}
      expTitle="Realisation of Basic Gates (AND, OR, NOT) using Universal Gates (NAND & NOR)"
      badge="DLD — Exp 2"
      breadcrumb="Electronics » Digital Logic Design » Experiment 2"

      aim="To realise the basic gates AND, OR and NOT using only the universal gates NAND and NOR, and to verify their truth tables."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'Virtual Circuit Editor (drag-and-drop NAND / NOR gates, switches, LEDs)',
        'Logic ICs: 7400 (quad 2-input NAND) and 7402 (quad 2-input NOR) (virtual)',
      ]}

      procedure={[
        'Open the Math Simulation tab and select the Gate Converter. Choose NAND as the universal gate and NOT as the gate to be made.',
        'Click the switch in the circuit, observe the output and compare it with the real gate; step through “How does it work?” to see the Boolean proof.',
        'Repeat for AND and OR, and then for NOR as the universal gate. Note the number of gates needed in each case.',
        'Play the Pick the Circuit game and identify the correct circuit for random questions. Use the Conversion Map to revise all six constructions.',
        'Switch to Hardware Simulation and start Mission 1 (NOT from NAND). The switch and LED are already placed.',
        'Drag a NAND gate onto the circuit screen. Connect switch A to both inputs of the gate, and the gate output to the LED.',
        'Click the switch to apply 0 and 1 and watch the Live scoreboard. When all rows show ✓ the mission is complete.',
        'Complete the remaining missions: AND from NAND, OR from NAND, NOT from NOR, OR from NOR and AND from NOR. Try to use the minimum number of gates.',
        'Attempt the bonus missions (XOR from NAND, XNOR from NOR) and record the truth table for each realised gate.',
      ]}

      theory={`**Universal gates:** A gate is called *universal* when any Boolean function can be implemented using only that gate. **NAND** and **NOR** are universal gates. They are widely used in practice because both can be built with fewer transistors, and a single type of IC (7400 for NAND, 7402 for NOR) can implement a whole circuit.

**NAND gate (IC 7400):** Y = (A · B)′. **NOR gate (IC 7402):** Y = (A + B)′. Each IC contains four independent 2-input gates.

**Realisation using NAND gates.** (1) **NOT:** join both inputs of a NAND gate: Y = (A · A)′ = A′. (2) **AND:** NAND followed by a NAND acting as NOT: Y = ((A · B)′)′ = A · B (2 gates). (3) **OR:** invert both inputs with two NAND-NOT gates and apply them to a third NAND: Y = (A′ · B′)′ = A + B by De Morgan’s law (3 gates).

**Realisation using NOR gates.** (1) **NOT:** join both inputs of a NOR gate: Y = (A + A)′ = A′. (2) **OR:** NOR followed by a NOR acting as NOT: Y = ((A + B)′)′ = A + B (2 gates). (3) **AND:** invert both inputs with two NOR-NOT gates and apply them to a third NOR: Y = (A′ + B′)′ = A · B (3 gates).

**De Morgan’s theorems:** (A · B)′ = A′ + B′ and (A + B)′ = A′ · B′. These two laws explain every construction above: a NAND is an OR of complemented inputs, and a NOR is an AND of complemented inputs.

**Unused inputs:** In practice, the inputs of a NAND-NOT can be joined together, or the spare input can be tied to logic 1 (VCC). For a NOR-NOT the spare input is tied to logic 0 (GND). Never leave an input floating.

**Gate count summary:** NOT needs 1 gate, AND needs 2 NAND (3 NOR), OR needs 3 NAND (2 NOR). An XOR gate needs 4 NAND gates, which is exactly one 7400 IC; an XNOR gate needs 4 NOR gates, exactly one 7402 IC.`}

      pretest={[
        { q: 'Which two gates are called universal gates?', opts: ['AND and OR', 'XOR and XNOR', 'NAND and NOR', 'NOT and OR'], ans: 2 },
        { q: 'A NAND gate with both inputs joined together behaves as a?', opts: ['AND gate', 'NOT gate', 'OR gate', 'XOR gate'], ans: 1 },
        { q: 'The output of a 2-input NOR gate is 1 when?', opts: ['Any input is 1', 'Both inputs are 1', 'Both inputs are 0', 'Inputs are different'], ans: 2 },
        { q: 'Which IC contains four 2-input NOR gates?', opts: ['7400', '7402', '7408', '7432'], ans: 1 },
        { q: 'Double complement of a variable, (A′)′, is equal to?', opts: ['A′', '0', '1', 'A'], ans: 3 },
      ]}

      simulation={<UniversalGatesSimulation />}

      posttest={[
        { q: 'What is the minimum number of 2-input NAND gates needed to make an AND gate?', opts: ['1', '2', '3', '4'], ans: 1 },
        { q: 'How many 2-input NAND gates are needed to make an OR gate?', opts: ['2', '3', '4', '1'], ans: 1 },
        { q: 'According to De Morgan’s law, (A′ · B′)′ equals?', opts: ['A · B', 'A′ + B′', 'A + B', '(A + B)′'], ans: 2 },
        { q: 'How many NOR gates are needed to make an AND gate?', opts: ['1', '2', '3', '4'], ans: 2 },
        { q: 'How many NAND gates are there inside one IC 7400?', opts: ['2', '3', '4', '6'], ans: 2 },
      ]}

      references={[
        'M. Morris Mano & Michael D. Ciletti — Digital Design',
        'R. P. Jain — Modern Digital Electronics',
        'Thomas L. Floyd — Digital Fundamentals',
        'Texas Instruments — SN7400 and SN7402 data sheets',
        'GHRCE Digital Logic Design (UNECP101) Lab Manual',
      ]}

      contributors={[
        'Prof. Trushna Deotale — GHRCE Nagpur',
        'Prof. Payal Ghutke — GHRCE Nagpur',
      ]}
    />
  );
}
