// ═══════════════════════════════════════════════════════════
//  DLD — Experiment 1
//  To study Logic Gates and verify their Truth Tables
//
//  📐 Math Simulation  : Gate Explorer · Truth-Table Challenge ·
//                        Boolean Expression Evaluator
//  🔬 Hardware Simulation : Tinkercad / Proteus-style circuit editor
//                        (searchable component panel → drag & drop →
//                         wire pins → live logic simulation)
//
//  The circuit editor lives in src/components/CircuitEditor.js (shared
//  by every DLD experiment).
// ═══════════════════════════════════════════════════════════

import React, { useState, useEffect } from 'react';
import ExperimentLayout from '../../../../components/ExperimentLayout';
import {
  PURPLE, ORANGE, BASE_STYLES,
  GATE_FN, GATE_INFO, GATE_ORDER, TWO_INPUT, lvColor, GateShape,
  SIGNATURES_1, SIGNATURES_2, CircuitEditor,
} from '../../../../components/CircuitEditor';

const STYLES = BASE_STYLES;

// ═══════════════════════════════════════════════════════════
//  CIRCUIT EDITOR — example circuits
// ═══════════════════════════════════════════════════════════
const EXAMPLES = {
  and: {
    name: 'AND gate test',
    items: [['a', 'SWITCH', 70, 170, 0], ['b', 'SWITCH', 70, 290, 0], ['g', 'AND', 330, 220], ['l', 'LED', 560, 222]],
    links: [['a', 'q', 'g', 'a'], ['b', 'q', 'g', 'b'], ['g', 'y', 'l', 'd']],
  },
  bench: {
    name: 'All gates test bench (A, B → 7 gates)',
    items: [
      ['a', 'SWITCH', 40, 150, 0], ['b', 'SWITCH', 40, 330, 0],
      ...['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR', 'NOT'].flatMap((t, i) => [[`g${i}`, t, 380, 16 + i * 78], [`l${i}`, 'LED', 620, 18 + i * 78]]),
    ],
    links: ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR', 'NOT'].flatMap((t, i) => [
      ['a', 'q', `g${i}`, 'a'],
      ...(t === 'NOT' ? [] : [['b', 'q', `g${i}`, 'b']]),
      [`g${i}`, 'y', `l${i}`, 'd'],
    ]),
  },
  demorgan: {
    name: "De Morgan's law check (NAND = A′ + B′)",
    items: [
      ['a', 'SWITCH', 60, 100, 0], ['b', 'SWITCH', 60, 340, 0],
      ['nand', 'NAND', 330, 60], ['l1', 'LED', 580, 62],
      ['na', 'NOT', 220, 230], ['nb', 'NOT', 220, 370], ['or', 'OR', 430, 300], ['l2', 'LED', 650, 302],
    ],
    links: [
      ['a', 'q', 'nand', 'a'], ['b', 'q', 'nand', 'b'], ['nand', 'y', 'l1', 'd'],
      ['a', 'q', 'na', 'a'], ['b', 'q', 'nb', 'a'], ['na', 'y', 'or', 'a'], ['nb', 'y', 'or', 'b'], ['or', 'y', 'l2', 'd'],
    ],
  },
  xorbasic: {
    name: 'XOR built from AND, OR, NOT',
    items: [
      ['a', 'SWITCH', 40, 100, 0], ['b', 'SWITCH', 40, 380, 0],
      ['na', 'NOT', 200, 260], ['nb', 'NOT', 200, 420],
      ['and1', 'AND', 400, 120], ['and2', 'AND', 400, 340],
      ['or', 'OR', 600, 230], ['l', 'LED', 800, 232],
    ],
    links: [
      ['a', 'q', 'na', 'a'], ['b', 'q', 'nb', 'a'],
      ['a', 'q', 'and1', 'a'], ['nb', 'y', 'and1', 'b'],
      ['na', 'y', 'and2', 'a'], ['b', 'q', 'and2', 'b'],
      ['and1', 'y', 'or', 'a'], ['and2', 'y', 'or', 'b'], ['or', 'y', 'l', 'd'],
    ],
  },
};


// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — 1) Gate Explorer
// ═══════════════════════════════════════════════════════════
function TimingDiagram({ gate, a, b }) {
  const two = gate !== 'NOT';
  const A = [0, 0, 1, 1, 0, 0, 1, 1];
  const B = [0, 1, 0, 1, 0, 1, 0, 1];
  const Y = A.map((v, i) => GATE_FN[gate](v, B[i]));
  const rows = [{ n: 'A', seq: A, c: '#6b6bd1' }];
  if (two) rows.push({ n: 'B', seq: B, c: '#6b6bd1' });
  rows.push({ n: 'Y', seq: Y, c: ORANGE });

  const X0 = 44, SW = 58, H = 30, GAP = 22;
  const total = rows.length * (H + GAP) + 10;
  const x = (i) => X0 + i * SW;

  const stepPath = (seq, y0) => {
    const yv = (v) => (v ? y0 : y0 + H);
    let d = `M ${x(0)} ${yv(seq[0])}`;
    seq.forEach((v, i) => {
      d += ` H ${x(i + 1)}`;
      if (i < seq.length - 1 && seq[i + 1] !== v) d += ` V ${yv(seq[i + 1])}`;
    });
    return d;
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${X0 + 8 * SW + 10} ${total}`} style={{ width: '100%', minWidth: 420 }} role="img" aria-label="Timing diagram">
        {A.map((_, i) => (A[i] === a && (!two || B[i] === b)) ? (
          <rect key={i} x={x(i)} y="0" width={SW} height={total} fill="rgba(245,130,31,0.12)" />
        ) : null)}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={x(i)} y1="0" x2={x(i)} y2={total} stroke="#ece6f4" strokeDasharray="3 3" />
        ))}
        {rows.map((r, i) => {
          const y0 = 12 + i * (H + GAP);
          return (
            <g key={r.n}>
              <text x="10" y={y0 + H / 2 + 5} fontSize="14" fontWeight="800" fill="#3a3550" fontFamily="'Courier New',monospace">{r.n}</text>
              <path d={stepPath(r.seq, y0)} fill="none" stroke={r.c} strokeWidth="2.6" strokeLinejoin="round" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function GateExplorer() {
  const [gate, setGate] = useState('AND');
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);

  const info = GATE_INFO[gate];
  const two = gate !== 'NOT';
  const y = GATE_FN[gate](a, b);
  const rows = two ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0], [1]];

  return (
    <>
      <div className="lg-chips">
        {GATE_ORDER.map((g) => (
          <button key={g} className={`lg-chip ${gate === g ? 'active' : ''}`} onClick={() => setGate(g)}>{g}</button>
        ))}
      </div>

      <div className="lg-two">
        <div className="lg-gate-stage">
          <svg viewBox="-4 4 88 52" width="360" role="img" aria-label={`${gate} gate`}>
            <GateShape type={gate} ca={lvColor(a)} cb={lvColor(b)} cy={lvColor(y)} />
          </svg>
          <div className="lg-toggle-row">
            <button className={`lg-toggle ${a ? 'high' : ''}`} onClick={() => setA(a ? 0 : 1)}>A = {a}</button>
            {two && <button className={`lg-toggle ${b ? 'high' : ''}`} onClick={() => setB(b ? 0 : 1)}>B = {b}</button>}
          </div>
          <div className="lg-out-badge"><div className={`lg-led ${y ? 'on' : ''}`} /> Y = {y}</div>
          <p style={{ fontSize: '0.74rem', color: '#8a8a9a', marginBottom: 0 }}>Click A and B to change the inputs — the wires turn orange for 1 and blue for 0.</p>
        </div>

        <div>
          <div className="dsp-card" style={{ marginTop: 0 }}>
            <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>{info.name} <span className="lg-badge" style={{ marginLeft: 6 }}>IC {info.ic}</span></h3>
            <div className="formula-box" style={{ marginBottom: '0.6rem' }}>{info.expr}</div>
            <p style={{ fontSize: '0.84rem', color: '#444', lineHeight: 1.7, margin: '0 0 0.8rem' }}>{info.desc}</p>
            <table className="lg-tt">
              <thead><tr><th>A</th>{two && <th>B</th>}<th>Y</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={r[0] === a && (!two || r[1] === b) ? 'active' : ''}>
                    <td>{r[0]}</td>{two && <td>{r[1]}</td>}<td>{GATE_FN[gate](r[0], r[1])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>⏱ Timing Diagram</h3>
        <p style={{ fontSize: '0.8rem', color: '#6b6b7d', marginTop: 0 }}>
          The inputs count through all combinations (shaded columns = your current input). The output Y is plotted below them.
        </p>
        <TimingDiagram gate={gate} a={a} b={b} />
      </div>

      <div className="dsp-card">
        <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>🧾 All gates at a glance</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="lg-tt">
            <thead>
              <tr><th>A</th><th>B</th>{TWO_INPUT.map((g) => (<th key={g}>{g}</th>))}</tr>
            </thead>
            <tbody>
              {[[0, 0], [0, 1], [1, 0], [1, 1]].map((r, i) => (
                <tr key={i} className={r[0] === a && r[1] === b ? 'active' : ''}>
                  <td>{r[0]}</td><td>{r[1]}</td>
                  {TWO_INPUT.map((g) => (<td key={g}>{GATE_FN[g](r[0], r[1])}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: '0.78rem', color: '#6b6b7d', marginBottom: 0 }}>
          NOT gate: A = 0 → Y = 1, and A = 1 → Y = 0. The highlighted row follows the A and B switches above.
        </p>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — 2) Truth-table challenge
// ═══════════════════════════════════════════════════════════
function TruthTableChallenge() {
  const [gate, setGate] = useState('NAND');
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);

  const two = gate !== 'NOT';
  const rows = two ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0], [1]];
  const correct = rows.map((r) => GATE_FN[gate](r[0], r[1]));

  const cycle = (i) => {
    if (checked) return;
    const cur = answers[i];
    const nxt = cur === undefined ? 0 : cur === 0 ? 1 : undefined;
    setAnswers((prev) => { const n = { ...prev }; if (nxt === undefined) delete n[i]; else n[i] = nxt; return n; });
  };

  const newGate = () => {
    const others = GATE_ORDER.filter((g) => g !== gate);
    setGate(others[Math.floor(Math.random() * others.length)]);
    setAnswers({}); setChecked(false);
  };

  const score = rows.reduce((s, _, i) => s + (answers[i] === correct[i] ? 1 : 0), 0);
  const answeredAll = rows.every((_, i) => answers[i] !== undefined);

  return (
    <div className="dsp-card" style={{ marginTop: 0 }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>✍️ Truth-Table Challenge</h3>
      <p style={{ fontSize: '0.82rem', color: '#444', lineHeight: 1.7, marginTop: 0 }}>
        Study the gate symbol, then fill the output column. Click a <strong>?</strong> cell to cycle it through 0 and 1. Click <strong>Check</strong> when you are done.
      </p>

      <div className="lg-two">
        <div className="lg-gate-stage">
          <svg viewBox="-4 4 88 52" width="300" role="img" aria-label={`${gate} gate`}>
            <GateShape type={gate} />
          </svg>
          <div style={{ fontWeight: 700, color: PURPLE, marginTop: '0.4rem' }}>{GATE_INFO[gate].name}</div>
          <div className="formula-box" style={{ marginTop: '0.5rem' }}>{GATE_INFO[gate].expr}</div>
        </div>

        <div>
          <table className="lg-tt">
            <thead><tr><th>A</th>{two && <th>B</th>}<th>Y</th></tr></thead>
            <tbody>
              {rows.map((r, i) => {
                const cls = checked ? (answers[i] === correct[i] ? 'good' : 'bad') : '';
                return (
                  <tr key={i}>
                    <td>{r[0]}</td>{two && <td>{r[1]}</td>}
                    <td className={cls}>
                      {checked ? (
                        <span>{answers[i] === undefined ? '—' : answers[i]}{answers[i] !== correct[i] && <span style={{ fontSize: '0.75rem' }}> (ans: {correct[i]})</span>}</span>
                      ) : (
                        <button className="lg-cell-btn" onClick={() => cycle(i)}>{answers[i] === undefined ? '?' : answers[i]}</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.9rem' }}>
            <button className="conv-simulate-btn" style={{ marginTop: 0 }} disabled={!answeredAll || checked}
              onClick={() => setChecked(true)}>✔ Check</button>
            <button className="lg-btn" onClick={newGate}>🔀 New random gate</button>
            <button className="lg-btn" onClick={() => { setAnswers({}); setChecked(false); }}>↺ Reset</button>
          </div>

          {checked && (
            <div className={score === rows.length ? 'lg-ok' : 'lg-warn'}>
              {score === rows.length
                ? `🎉 Perfect — ${score}/${rows.length} correct. ${GATE_INFO[gate].desc}`
                : `Score: ${score}/${rows.length}. Remember: ${GATE_INFO[gate].desc}`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — 3) Boolean expression evaluator
//  (safe recursive-descent parser — no eval)
// ═══════════════════════════════════════════════════════════
const WORD_OPS = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'];

function tokenize(s) {
  const t = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[A-Za-z]/.test(ch)) {
      let j = i;
      while (j < s.length && /[A-Za-z]/.test(s[j])) j++;
      const w = s.slice(i, j).toUpperCase();
      if (WORD_OPS.includes(w)) t.push({ t: 'op', v: w });
      else if (w.length === 1 && 'ABCD'.includes(w)) t.push({ t: 'var', v: w });
      else throw new Error(`Unknown word “${s.slice(i, j)}”. Use variables A, B, C, D and put an operator (&, |, AND, OR …) between them.`);
      i = j; continue;
    }
    if ('&*.'.includes(ch)) { t.push({ t: 'op', v: 'AND' }); i++; continue; }
    if ('|+'.includes(ch)) { t.push({ t: 'op', v: 'OR' }); i++; continue; }
    if ('^⊕'.includes(ch)) { t.push({ t: 'op', v: 'XOR' }); i++; continue; }
    if ('!~'.includes(ch)) { t.push({ t: 'op', v: 'NOT' }); i++; continue; }
    if (ch === "'" || ch === '′') { t.push({ t: 'post' }); i++; continue; }
    if (ch === '(' || ch === ')') { t.push({ t: ch }); i++; continue; }
    throw new Error(`Unexpected character “${ch}”.`);
  }
  return t;
}

function parseExpr(tokens) {
  let p = 0;
  const peek = () => tokens[p];
  const isOp = (names) => peek() && peek().t === 'op' && names.includes(peek().v);

  function parseOr() {
    let left = parseXor();
    while (isOp(['OR', 'NOR'])) { const op = tokens[p++].v; left = { k: op, l: left, r: parseXor() }; }
    return left;
  }
  function parseXor() {
    let left = parseAnd();
    while (isOp(['XOR', 'XNOR'])) { const op = tokens[p++].v; left = { k: op, l: left, r: parseAnd() }; }
    return left;
  }
  function parseAnd() {
    let left = parseUnary();
    while (isOp(['AND', 'NAND'])) { const op = tokens[p++].v; left = { k: op, l: left, r: parseUnary() }; }
    return left;
  }
  function parseUnary() {
    if (isOp(['NOT'])) { p++; return { k: 'NOT', l: parseUnary() }; }
    let node = parsePrimary();
    while (peek() && peek().t === 'post') { p++; node = { k: 'NOT', l: node }; }
    return node;
  }
  function parsePrimary() {
    const tk = peek();
    if (!tk) throw new Error('The expression ended unexpectedly.');
    if (tk.t === 'var') { p++; return { k: 'VAR', v: tk.v }; }
    if (tk.t === '(') {
      p++;
      const e = parseOr();
      if (!peek() || peek().t !== ')') throw new Error('Missing closing bracket “)”.');
      p++;
      return e;
    }
    throw new Error('Expected a variable (A–D) or an opening bracket.');
  }

  if (!tokens.length) throw new Error('Please type an expression first.');
  const tree = parseOr();
  if (p < tokens.length) throw new Error('Unexpected symbol in the expression — check operators and brackets.');
  return tree;
}

function evalTree(node, env) {
  switch (node.k) {
    case 'VAR':  return env[node.v];
    case 'NOT':  return evalTree(node.l, env) ? 0 : 1;
    case 'AND':  return evalTree(node.l, env) && evalTree(node.r, env) ? 1 : 0;
    case 'OR':   return evalTree(node.l, env) || evalTree(node.r, env) ? 1 : 0;
    case 'NAND': return evalTree(node.l, env) && evalTree(node.r, env) ? 0 : 1;
    case 'NOR':  return evalTree(node.l, env) || evalTree(node.r, env) ? 0 : 1;
    case 'XOR':  return evalTree(node.l, env) !== evalTree(node.r, env) ? 1 : 0;
    case 'XNOR': return evalTree(node.l, env) !== evalTree(node.r, env) ? 0 : 1;
    default: return 0;
  }
}

function collectVars(node, set) {
  if (node.k === 'VAR') set.add(node.v);
  if (node.l) collectVars(node.l, set);
  if (node.r) collectVars(node.r, set);
}


function ExpressionEvaluator() {
  const [text, setText] = useState('(A & B) | !C');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const run = (src) => {
    const input = typeof src === 'string' ? src : text;
    try {
      const tree = parseExpr(tokenize(input));
      const set = new Set();
      collectVars(tree, set);
      const vars = Array.from(set).sort();
      const n = vars.length;
      if (!n) throw new Error('Use at least one variable (A, B, C or D).');
      const rows = [];
      for (let m = 0; m < (1 << n); m++) {
        const env = {};
        vars.forEach((v, i) => { env[v] = (m >> (n - 1 - i)) & 1; });
        rows.push({ ins: vars.map((v) => env[v]), y: evalTree(tree, env) });
      }
      const minterms = rows.map((r, i) => (r.y ? i : null)).filter((v) => v !== null);
      const sig = rows.map((r) => r.y).join('');
      let like = null;
      if (n === 2 && vars[0] === 'A' && vars[1] === 'B') like = SIGNATURES_2[sig] || null;
      if (n === 1) like = SIGNATURES_1[sig] ? `${SIGNATURES_1[sig]} of ${vars[0]}` : null;
      setError('');
      setResult({ vars, rows, minterms, like, expr: input });
    } catch (err) {
      setError(err.message);
      setResult(null);
    }
  };

  useEffect(() => { run(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="dsp-card" style={{ marginTop: 0 }}>
      <h3 className="dsp-sub-title" style={{ marginTop: 0 }}>🧮 Boolean Expression → Truth Table</h3>
      <p style={{ fontSize: '0.82rem', color: '#444', lineHeight: 1.7, marginTop: 0 }}>
        Type an expression using the variables <strong>A, B, C, D</strong>. Operators: <code>&amp;</code> or <code>AND</code>, <code>|</code> or <code>OR</code>, <code>!</code> or <code>NOT</code> (also <code>A′</code>), <code>^</code> or <code>XOR</code>, <code>NAND</code>, <code>NOR</code>, <code>XNOR</code>, and brackets. Then click <strong>Generate</strong>.
      </p>
      <label className="conv-input-label">Expression Y =</label>
      <input className="conv-input-field" value={text} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') run(); }} placeholder="e.g. (A & B) | !C" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.6rem' }}>
        {['A & B', 'A | B', "(A & B)'", 'A ^ B', '(A & !B) | (!A & B)', '(A | B) & !C', 'A NAND B', '!(A | B)'].map((ex) => (
          <button key={ex} className="lg-expr-chip" onClick={() => { setText(ex); run(ex); }}>{ex}</button>
        ))}
      </div>
      <button className="conv-simulate-btn" onClick={() => run()}>▶ Generate Truth Table</button>
      {error && <div className="conv-error-msg">⚠️ {error}</div>}

      {result && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ overflowX: 'auto', maxWidth: 460 }}>
            <table className="lg-tt">
              <thead><tr>{result.vars.map((v) => (<th key={v}>{v}</th>))}<th style={{ color: '#c9640f' }}>Y</th></tr></thead>
              <tbody>
                {result.rows.map((r, i) => (
                  <tr key={i}>
                    {r.ins.map((b, j) => (<td key={j}>{b}</td>))}
                    <td style={{ fontWeight: 800, color: r.y ? '#1e8e5a' : '#6b6b7d' }}>{r.y}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lg-note">
            <strong>Sum of minterms:</strong> Y = Σm({result.minterms.length ? result.minterms.join(', ') : '—'}) &nbsp;·&nbsp; {result.rows.length} rows (2<sup>{result.vars.length}</sup>)
            {result.like && (<><br /><strong>This is the same as a standard function:</strong> {result.like}</>)}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MATH SIMULATION — wrapper
// ═══════════════════════════════════════════════════════════
function MathSimulation() {
  const [view, setView] = useState('explorer');
  const tabs = [['explorer', '🔍 Gate Explorer'], ['challenge', '✍️ Truth-Table Challenge'], ['expr', '🧮 Boolean Expression']];
  return (
    <>
      <div className="lg-pills">
        {tabs.map(([k, l]) => (
          <button key={k} className={`lg-pill ${view === k ? 'active' : ''}`} onClick={() => setView(k)}>{l}</button>
        ))}
      </div>
      {view === 'explorer'  && <GateExplorer />}
      {view === 'challenge' && <TruthTableChallenge />}
      {view === 'expr'      && <ExpressionEvaluator />}
    </>
  );
}

// ═══════════════════════════════════════════════════════════
//  Top-level Simulation wrapper — Math / Hardware tabs
// ═══════════════════════════════════════════════════════════
function LogicGatesSimulation() {
  const [simView, setSimView] = useState('math');
  return (
    <div>
      <style>{STYLES}</style>
      <div className="sim-tabs">
        <button className={`sim-tab ${simView === 'math' ? 'active' : ''}`} onClick={() => setSimView('math')}>📐 Math Simulation</button>
        <button className={`sim-tab ${simView === 'hardware' ? 'active' : ''}`} onClick={() => setSimView('hardware')}>🔬 Hardware Simulation</button>
      </div>
      {simView === 'hardware' ? <CircuitEditor examples={EXAMPLES} /> : <MathSimulation />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  Main Export
// ═══════════════════════════════════════════════════════════
export default function LogicGates() {
  return (
    <ExperimentLayout
      expNumber={1}
      expTitle="Study of Logic Gates and Verification of Truth Tables"
      badge="DLD — Exp 1"
      breadcrumb="Electronics » Digital Logic Design » Experiment 1"

      aim="To study the logic gates AND, OR, NOT, NAND, NOR, XOR and XNOR, understand their symbols, Boolean expressions and ICs, and verify their truth tables."

      apparatus={[
        'Computer with Web Browser',
        'Virtual Lab Simulation Platform',
        'Virtual Circuit Editor (drag-and-drop logic gates, switches, LEDs)',
        'Logic gate ICs: 7408, 7432, 7404, 7400, 7402, 7486 (virtual)',
      ]}

      procedure={[
        'Open the Math Simulation tab and select the Gate Explorer. Choose a gate and toggle inputs A and B; note the output Y, the Boolean expression and the IC number.',
        'Compare the highlighted row of the truth table and the timing diagram with the output you observe.',
        'Open the Truth-Table Challenge, fill the output column for the gate shown and click Check.',
        'Open the Boolean Expression tab, type an expression such as (A & B) | !C and click Generate to obtain its truth table.',
        'Switch to Hardware Simulation. Keep the Power switch ON.',
        'Search for “AND” in the component panel, drag an AND gate onto the circuit screen. Drag two Logic Switches and one LED in the same way.',
        'Connect the wires: Switch A → AND input A, Switch B → AND input B, AND output → LED. Always join an output pin to an input pin.',
        'Click the switches to apply 00, 01, 10 and 11 and note whether the LED glows. Record the output for each combination.',
        'Click Generate Truth Table and confirm that the simulator output matches the theoretical truth table of the gate.',
        'Repeat for OR, NOT, NAND, NOR, XOR and XNOR gates. Load the “All gates test bench” example to compare all gates at once.',
      ]}

      theory={`**Logic gates** are the basic building blocks of digital circuits. A gate has one or more binary inputs and one output. The relation between the inputs and the output is shown by a **truth table**, which lists the output for every possible input combination. A gate with n inputs has 2ⁿ rows in its truth table.

**AND gate (IC 7408):** Y = A · B. The output is 1 only when all inputs are 1. **OR gate (IC 7432):** Y = A + B. The output is 1 when at least one input is 1. **NOT gate (IC 7404):** Y = A′. It has a single input and inverts it, so it is also called an inverter.

**NAND gate (IC 7400):** Y = (A · B)′, the AND gate followed by a NOT. **NOR gate (IC 7402):** Y = (A + B)′, the OR gate followed by a NOT. NAND and NOR are called **universal gates** because any other gate or Boolean function can be built using only NAND gates or only NOR gates.

**XOR gate (IC 7486):** Y = A ⊕ B = A′B + AB′. The output is 1 when the inputs are different. **XNOR gate (IC 74266):** Y = (A ⊕ B)′ = AB + A′B′. The output is 1 when the inputs are the same, so it is also called an equality or coincidence gate.

**Truth tables of the two-input gates (rows AB = 00, 01, 10, 11):** AND = 0001, OR = 0111, NAND = 1110, NOR = 1000, XOR = 0110, XNOR = 1001. NOT: A = 0 gives Y = 1 and A = 1 gives Y = 0.

**Logic levels:** In positive logic, logic 1 is represented by a HIGH voltage (about 5 V for TTL) and logic 0 by a LOW voltage (about 0 V). Logic gate ICs need a +5 V supply on VCC (pin 14) and 0 V on GND (pin 7) for the 14-pin 74-series packages. Unused inputs of a gate must not be left floating — connect them to VCC or GND.

**Applications:** Logic gates are used in adders, comparators, multiplexers, decoders, memory elements, control circuits and in every digital system from a calculator to a computer.`}

      pretest={[
        { q: 'The output of a 2-input AND gate is 1 when?', opts: ['Any one input is 1', 'Both inputs are 1', 'Both inputs are 0', 'Inputs are different'], ans: 1 },
        { q: 'Which gate gives the complement of the AND operation?', opts: ['NOR', 'XOR', 'NAND', 'XNOR'], ans: 2 },
        { q: 'Which two gates are called universal gates?', opts: ['AND and OR', 'NAND and NOR', 'XOR and XNOR', 'NOT and AND'], ans: 1 },
        { q: 'What is the output of a NOT gate when the input is 0?', opts: ['0', '1', 'Undefined', 'Same as previous'], ans: 1 },
        { q: 'Which IC contains four 2-input OR gates?', opts: ['7408', '7404', '7432', '7486'], ans: 2 },
      ]}

      simulation={<LogicGatesSimulation />}

      posttest={[
        { q: 'For a 2-input XOR gate with A = 1 and B = 1, the output is?', opts: ['0', '1', 'Undefined', 'A + B'], ans: 0 },
        { q: 'A 2-input NOR gate gives output 1 only when?', opts: ['Both inputs are 1', 'Inputs are different', 'Both inputs are 0', 'Any input is 1'], ans: 2 },
        { q: 'How many rows are there in the truth table of a 3-input gate?', opts: ['3', '6', '8', '9'], ans: 2 },
        { q: 'IC 7486 contains which gates?', opts: ['Quad 2-input XOR', 'Quad 2-input NAND', 'Hex inverter', 'Quad 2-input AND'], ans: 0 },
        { q: 'The XNOR gate is also known as?', opts: ['Inverter', 'Equality (coincidence) gate', 'Universal gate', 'Buffer'], ans: 1 },
      ]}

      references={[
        'M. Morris Mano & Michael D. Ciletti — Digital Design',
        'R. P. Jain — Modern Digital Electronics',
        'Thomas L. Floyd — Digital Fundamentals',
        'Texas Instruments — SN7400, SN7402, SN7404, SN7408, SN7432, SN7486 data sheets',
        'GHRCE Digital Logic Design (UNECP101) Lab Manual',
      ]}

      contributors={[
        'Prof. Trushna Deotale — GHRCE Nagpur',
        'Prof. Payal Ghutke — GHRCE Nagpur',
      ]}
    />
  );
}
