import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import '../../styles/Experiment.css';

// ── Sorting Algorithms ──────────────────────────────
function getBubbleSortSteps(arr) {
  const steps = []; const a = [...arr]; const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      steps.push({ array:[...a], comparing:[j, j+1], swapping:[], sorted: Array.from({length:i}, (_,k)=>n-1-k) });
      if (a[j] > a[j+1]) {
        [a[j], a[j+1]] = [a[j+1], a[j]];
        steps.push({ array:[...a], comparing:[], swapping:[j, j+1], sorted: Array.from({length:i}, (_,k)=>n-1-k) });
      }
    }
  }
  steps.push({ array:[...a], comparing:[], swapping:[], sorted: Array.from({length:n}, (_,k)=>k) });
  return steps;
}

function getMergeSortSteps(arr) {
  const steps = []; const a = [...arr];
  function merge(a, l, m, r) {
    const left = a.slice(l, m+1); const right = a.slice(m+1, r+1);
    let i=0, j=0, k=l;
    while(i<left.length && j<right.length) {
      steps.push({ array:[...a], comparing:[l+i, m+1+j], swapping:[], sorted:[] });
      if(left[i]<=right[j]) { a[k++]=left[i++]; }
      else { a[k++]=right[j++]; }
      steps.push({ array:[...a], comparing:[], swapping:[k-1], sorted:[] });
    }
    while(i<left.length) { a[k++]=left[i++]; steps.push({ array:[...a], comparing:[], swapping:[k-1], sorted:[] }); }
    while(j<right.length) { a[k++]=right[j++]; steps.push({ array:[...a], comparing:[], swapping:[k-1], sorted:[] }); }
  }
  function mergeSort(a, l, r) {
    if(l>=r) return;
    const m = Math.floor((l+r)/2);
    mergeSort(a, l, m); mergeSort(a, m+1, r);
    merge(a, l, m, r);
  }
  mergeSort(a, 0, a.length-1);
  steps.push({ array:[...a], comparing:[], swapping:[], sorted: Array.from({length:a.length}, (_,k)=>k) });
  return steps;
}

function getQuickSortSteps(arr) {
  const steps = []; const a = [...arr];
  function partition(a, low, high) {
    const pivot = a[high]; let i = low-1;
    for(let j=low; j<high; j++) {
      steps.push({ array:[...a], comparing:[j, high], swapping:[], sorted:[] });
      if(a[j]<=pivot) {
        i++;
        [a[i], a[j]] = [a[j], a[i]];
        steps.push({ array:[...a], comparing:[], swapping:[i,j], sorted:[] });
      }
    }
    [a[i+1], a[high]] = [a[high], a[i+1]];
    steps.push({ array:[...a], comparing:[], swapping:[i+1, high], sorted:[] });
    return i+1;
  }
  function quickSort(a, low, high) {
    if(low<high) {
      const pi = partition(a, low, high);
      quickSort(a, low, pi-1);
      quickSort(a, pi+1, high);
    }
  }
  quickSort(a, 0, a.length-1);
  steps.push({ array:[...a], comparing:[], swapping:[], sorted: Array.from({length:a.length}, (_,k)=>k) });
  return steps;
}

// ── Theories ────────────────────────────────────────
const theories = {
  bubble: {
    title: 'Bubble Sort',
    desc: 'Repeatedly compares adjacent elements and swaps them if they are in wrong order. After each pass, the largest element "bubbles up" to its correct position.',
    complexity: [
      { case:'Best Case', time:'O(n)', space:'O(1)' },
      { case:'Average',   time:'O(n²)', space:'O(1)' },
      { case:'Worst Case',time:'O(n²)', space:'O(1)' },
    ]
  },
  merge: {
    title: 'Merge Sort',
    desc: 'Divides array into two halves, recursively sorts them, then merges the sorted halves. Uses divide and conquer approach.',
    complexity: [
      { case:'Best Case', time:'O(n log n)', space:'O(n)' },
      { case:'Average',   time:'O(n log n)', space:'O(n)' },
      { case:'Worst Case',time:'O(n log n)', space:'O(n)' },
    ]
  },
  quick: {
    title: 'Quick Sort',
    desc: 'Picks a pivot element and partitions the array around it. Elements smaller than pivot go left, larger go right. Then recursively sorts sub-arrays.',
    complexity: [
      { case:'Best Case', time:'O(n log n)', space:'O(log n)' },
      { case:'Average',   time:'O(n log n)', space:'O(log n)' },
      { case:'Worst Case',time:'O(n²)',      space:'O(n)' },
    ]
  }
};

// ── Generate random array ────────────────────────────
function generateArray(size = 20) {
  return Array.from({ length: size }, () => Math.floor(Math.random() * 90) + 10);
}

export default function Sorting() {
  const [algorithm, setAlgorithm] = useState('bubble');
  const [arraySize, setArraySize] = useState(20);
  const [speed, setSpeed]         = useState(3);
  const [array, setArray]         = useState(() => generateArray(20));
  const [steps, setSteps]         = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDone, setIsDone]       = useState(false);
  const [status, setStatus]       = useState('Press Play to start sorting!');
  const [stepLogs, setStepLogs]   = useState([]);
  const intervalRef = useRef(null);

  // Generate steps when algorithm or array changes
  const generateSteps = useCallback((arr, algo) => {
    if (algo === 'bubble') return getBubbleSortSteps(arr);
    if (algo === 'merge')  return getMergeSortSteps(arr);
    if (algo === 'quick')  return getQuickSortSteps(arr);
    return [];
  }, []);

  const reset = useCallback(() => {
    clearInterval(intervalRef.current);
    const newArr = generateArray(arraySize);
    setArray(newArr);
    setSteps(generateSteps(newArr, algorithm));
    setStepIndex(0);
    setIsPlaying(false);
    setIsDone(false);
    setStatus('Press Play to start sorting!');
    setStepLogs([]);
  }, [arraySize, algorithm, generateSteps]);

  useEffect(() => { reset(); }, [algorithm, arraySize]);

  // Play animation
  useEffect(() => {
    if (!isPlaying) { clearInterval(intervalRef.current); return; }
    const delay = Math.max(50, 600 - speed * 100);
    intervalRef.current = setInterval(() => {
      setStepIndex(prev => {
        if (prev >= steps.length - 1) {
          clearInterval(intervalRef.current);
          setIsPlaying(false);
          setIsDone(true);
          setStatus('✅ Sorting complete!');
          return prev;
        }
        const s = steps[prev + 1];
        if (s.comparing.length > 0) setStatus(`🔍 Comparing index ${s.comparing[0]} and ${s.comparing[1]}`);
        else if (s.swapping.length > 0) setStatus(`🔄 Swapping elements at index ${s.swapping[0]} and ${s.swapping[1]}`);
        else if (s.sorted.length === steps[0].array.length) setStatus('✅ Sorting complete!');
        setStepLogs(logs => {
          const msg = s.comparing.length > 0
            ? `Comparing [${s.comparing.join(', ')}]`
            : s.swapping.length > 0 ? `Swapping [${s.swapping.join(', ')}]` : 'Sorted!';
          const newLog = [...logs, { msg, done: s.sorted.length === steps[0]?.array?.length }];
          return newLog.slice(-15);
        });
        return prev + 1;
      });
    }, delay);
    return () => clearInterval(intervalRef.current);
  }, [isPlaying, steps, speed]);

  // Current frame
  const currentStep = steps[stepIndex] || { array, comparing:[], swapping:[], sorted:[] };
  const maxVal = Math.max(...currentStep.array, 1);

  const getBarClass = (i) => {
    if (currentStep.sorted.includes(i)) return 'bar sorted';
    if (currentStep.swapping.includes(i)) return 'bar swapping';
    if (currentStep.comparing.includes(i)) return 'bar comparing';
    return 'bar default';
  };

  const theory = theories[algorithm];

  return (
    <div className="experiment-page">

      {/* Navbar */}
      <nav className="exp-navbar">
        <div className="exp-nav-left">
          <button className="btn-back" onClick={() => window.location.href='/dashboard'}>
            ← Back
          </button>
          <span className="exp-nav-title">Sorting Algorithm Visualizer</span>
          <span className="exp-nav-badge">CS</span>
        </div>
      </nav>

      <div className="exp-layout">

        {/* ── Simulation Box ── */}
        <div className="sim-box">
          <div className="sim-header">
            <div className="sim-title">🔄 {theory.title} Visualization</div>
            <div className="sim-controls">
              {/* Algorithm Select */}
              <select value={algorithm} onChange={e => { setAlgorithm(e.target.value); }}
                disabled={isPlaying}>
                <option value="bubble">Bubble Sort</option>
                <option value="merge">Merge Sort</option>
                <option value="quick">Quick Sort</option>
              </select>

              {/* Array Size */}
              <select value={arraySize}
                onChange={e => setArraySize(Number(e.target.value))}
                disabled={isPlaying}>
                <option value={10}>10 bars</option>
                <option value={20}>20 bars</option>
                <option value={30}>30 bars</option>
                <option value={40}>40 bars</option>
              </select>

              {/* Speed */}
              <div className="speed-wrap">
                <span>Speed:</span>
                <input type="range" min="1" max="5" value={speed}
                  onChange={e => setSpeed(Number(e.target.value))} />
                <span>{speed}x</span>
              </div>

              {/* Buttons */}
              <button className="btn-control play"
                disabled={isPlaying || isDone}
                onClick={() => setIsPlaying(true)}>
                ▶ Play
              </button>
              <button className="btn-control pause"
                disabled={!isPlaying}
                onClick={() => setIsPlaying(false)}>
                ⏸ Pause
              </button>
              <button className="btn-control reset" onClick={reset}>
                🔁 Reset
              </button>
            </div>
          </div>

          {/* Bars */}
          <div className="sim-canvas-area">
            <div className="bars-container">
              {currentStep.array.map((val, i) => (
                <motion.div
                  key={i}
                  className={getBarClass(i)}
                  style={{
                    height: `${(val / maxVal) * 100}%`,
                    flex: 1,
                    maxWidth: `${Math.floor(100 / currentStep.array.length) - 1}%`
                  }}
                  layout
                />
              ))}
            </div>
            <div className="sim-status">{status}</div>
          </div>

          {/* Legend */}
          <div className="legend">
            {[
              { color:'#3b82f6', label:'Unsorted'  },
              { color:'#f59e0b', label:'Comparing' },
              { color:'#ef4444', label:'Swapping'  },
              { color:'#10b981', label:'Sorted'    },
            ].map((l,i) => (
              <div key={i} className="legend-item">
                <div className="legend-dot" style={{ background: l.color }} />
                <span>{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right Panel ── */}
        <div className="exp-right-panel">

          {/* Theory */}
          <div className="theory-card">
            <div className="card-header">📖 Theory</div>
            <div className="theory-content">
              <p>{theory.desc}</p>
              <table className="complexity-table">
                <thead>
                  <tr>
                    <th>Case</th>
                    <th>Time</th>
                    <th>Space</th>
                  </tr>
                </thead>
                <tbody>
                  {theory.complexity.map((c,i) => (
                    <tr key={i}>
                      <td>{c.case}</td>
                      <td style={{color:'#0066ff',fontWeight:600}}>{c.time}</td>
                      <td>{c.space}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Steps Log */}
          <div className="steps-card">
            <div className="card-header">📋 Steps Log</div>
            <div className="steps-list">
              {stepLogs.length === 0 && (
                <div className="step-item">Press Play to see steps...</div>
              )}
              {stepLogs.map((log, i) => (
                <div key={i} className={`step-item ${i === stepLogs.length-1 ? 'active' : 'done'}`}>
                  {log.msg}
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}