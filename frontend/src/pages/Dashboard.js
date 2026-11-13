import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getProgress } from '../api';
import '../styles/Dashboard.css';

// Real experiments — must match the routes in App.js so progress records
// (keyed by route path) line up correctly.
const experiments = [
  { icon:'🔢', name:'Discrete Signals',     desc:'Visualize and manipulate discrete-time signals',        path:'/experiment/electronics/dsp/discrete-signals' },
  { icon:'➰', name:'Linear Convolution',   desc:'Convolve two discrete sequences step by step',          path:'/experiment/electronics/dsp/linear-convolution' },
  { icon:'📈', name:'Frequency Response',   desc:'Analyze magnitude & phase response of a system',        path:'/experiment/electronics/dsp/frequency-response' },
  { icon:'🔄', name:'DFT',                  desc:'Discrete Fourier Transform of a signal',                path:'/experiment/electronics/dsp/dft' },
  { icon:'🔁', name:'Circular Convolution', desc:'Convolve sequences using circular convolution',         path:'/experiment/electronics/dsp/circular-convolution' },
  { icon:'⚡', name:'FFT',                  desc:'Fast Fourier Transform — spectrum analysis',            path:'/experiment/electronics/dsp/fft' },
  { icon:'🧩', name:'Zero Padding',         desc:'Effect of zero padding on frequency resolution',        path:'/experiment/electronics/dsp/zero-padding' },
  { icon:'🎚️', name:'Butterworth Filter',   desc:'Design and simulate a Butterworth filter',              path:'/experiment/electronics/dsp/butterworth-filter' },
  { icon:'📶', name:'Up/Down Sampling',     desc:'Sample rate conversion — interpolation & decimation',   path:'/experiment/electronics/dsp/up-down-sampling' },
];

export default function Dashboard() {
  const [user, setUser]       = useState(null);
  const [progress, setProgress] = useState([]);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Get user from localStorage
    const stored = localStorage.getItem('user');
    if (!stored) { window.location.href = '/login'; return; }
    setUser(JSON.parse(stored));

    // Get real progress from backend (pretest/posttest scores per experiment)
    getProgress()
      .then(data => setProgress(Array.isArray(data) ? data : []))
      .catch(() => setProgress([]))
      .finally(() => setLoadingProgress(false));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  // Look up a progress record for a given experiment path
  const findRecord = (path) => progress.find(p => p.experimentSlug === path);

  // Only show experiments the student has actually attempted (has a progress record)
  const performedExperiments = experiments.filter(exp => !!findRecord(exp.path));

  const filteredExperiments = performedExperiments.filter(exp =>
    exp.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const completedCount = progress.filter(p => p.completed).length;
  const attemptedCount = progress.filter(p => p.pretestScore !== null || p.completed).length;
  const inProgressCount = attemptedCount - completedCount;

  const totalPosttestScore = progress.reduce((sum, p) => sum + (p.posttestScore || 0), 0);
  const totalPosttestMax   = progress.reduce((sum, p) => sum + (p.posttestTotal || 0), 0);

  const getInitials = (name) => {
    if (!name) return 'S';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (!user) return null;

  return (
    <div className="dashboard">

      {/* ── Navbar ── */}
      <nav className="dash-navbar">
        <div className="dash-logo"><img src="/assets/ghrce-icon.png" alt="GHRCE" className="inline-logo-img" /> Virtual<span>Lab</span> GHRCE</div>
        <div className="dash-nav-right">
          <div className="dash-user">
            <div className="dash-avatar">{getInitials(user.name)}</div>
            <span className="dash-username">{user.name}</span>
          </div>
          <a href="/edit-profile" className="btn-logout" style={{ textDecoration:'none' }}>✏️ Edit Profile</a>
          <button className="btn-logout" onClick={handleLogout}>Logout</button>
        </div>
      </nav>

      {/* ── Main ── */}
      <div className="dash-content">

        {/* Welcome Banner */}
        <motion.div className="welcome-banner"
          initial={{ opacity:0, y:20 }}
          animate={{ opacity:1, y:0 }}
          transition={{ duration:0.5 }}>
          <div className="welcome-text">
            <h2>Welcome back, <span>{user.name.split(' ')[0]}</span>! 👋</h2>
            <p>Continue your virtual lab experiments — {experiments.length - completedCount} experiments remaining</p>
          </div>
          <div className="welcome-emoji">🧪</div>
        </motion.div>

        {/* Profile summary */}
        {(user.rollNumber || user.branch || user.section) && (
          <div className="section-heading" style={{ marginBottom:'0.6rem' }}>👤 Your Details</div>
        )}
        {(user.rollNumber || user.branch || user.section) && (
          <div style={{ display:'flex', gap:'0.75rem', flexWrap:'wrap', marginBottom:'1.5rem' }}>
            {user.rollNumber && <span className="dsp-badge" style={{ background:'#f3ecfa', color:'#5b2c8f' }}>Roll No: {user.rollNumber}</span>}
            {user.branch && <span className="dsp-badge" style={{ background:'#f3ecfa', color:'#5b2c8f' }}>{user.branch}</span>}
            {user.section && <span className="dsp-badge" style={{ background:'#f3ecfa', color:'#5b2c8f' }}>Section {user.section}</span>}
          </div>
        )}

        {/* Stats */}
        <div className="stats-grid">
          {[
            { icon:'🔬', label:'Total Experiments', value: experiments.length,  color:'blue'   },
            { icon:'✅', label:'Completed',          value: completedCount,     color:'green'  },
            { icon:'⏳', label:'In Progress',        value: inProgressCount,    color:'amber'  },
            { icon:'📝', label:'Post-test Score',    value: totalPosttestMax ? `${totalPosttestScore}/${totalPosttestMax}` : '—', color:'purple' },
          ].map((s, i) => (
            <motion.div key={i} className="stat-card"
              initial={{ opacity:0, y:20 }}
              animate={{ opacity:1, y:0 }}
              transition={{ delay: i * 0.1 }}>
              <div className={`stat-card-icon ${s.color}`}>{s.icon}</div>
              <div className="stat-card-info">
                <h3>{s.value}</h3>
                <p>{s.label}</p>
              </div>
            </motion.div>
          ))}
        </div>



        {/* Experiments */}
        <div className="section-heading">🔬 Your Performed Experiments</div>

        {!loadingProgress && progress.length > 0 && (
          <div className="dash-search-wrap">
            <span className="dash-search-icon">🔍</span>
            <input
              type="text"
              className="dash-search-input"
              placeholder="Search your performed experiments..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        {loadingProgress ? (
          <p style={{ color:'#888', fontSize:'0.9rem' }}>Loading your progress...</p>
        ) : performedExperiments.length === 0 ? (
          <div className="dash-empty-state">
            <span style={{ fontSize:'2rem' }}>🧪</span>
            <p>You haven't performed any experiments yet.</p>
            <a href="/#experiments" className="btn-start-exp start" style={{ textDecoration:'none', display:'inline-block' }}>
              Browse Experiments
            </a>
          </div>
        ) : filteredExperiments.length === 0 ? (
          <div className="dash-empty-state">
            <span style={{ fontSize:'2rem' }}>🔍</span>
            <p>No experiments match "{searchQuery}"</p>
          </div>
        ) : (
        <div className="experiments-grid">
          {filteredExperiments.map((exp, i) => {
            const record = findRecord(exp.path);
            const done = !!record?.completed;
            const started = !!record;
            const prog = done ? 100 : (started ? 50 : 0);

            return (
              <motion.div key={exp.path} className="exp-card"
                initial={{ opacity:0, y:25 }}
                animate={{ opacity:1, y:0 }}
                transition={{ delay: i * 0.08 }}>

                <div className="exp-card-top">
                  <div className="exp-card-icon ec">{exp.icon}</div>
                  <span className={`exp-status ${done ? 'done' : 'pending'}`}>
                    {done ? '✅ Done' : '⏳ In Progress'}
                  </span>
                </div>

                <span className="exp-card-badge ec">DSP</span>
                <div className="exp-card-name">{exp.name}</div>
                <div className="exp-card-desc">{exp.desc}</div>

                {record && (
                  <div style={{ display:'flex', gap:'0.5rem', margin:'0.6rem 0', flexWrap:'wrap' }}>
                    {record.pretestScore !== null && (
                      <span className="dsp-badge" style={{ background:'#f3ecfa', color:'#5b2c8f', fontSize:'0.72rem' }}>
                        Pretest: {record.pretestScore}/{record.pretestTotal}
                      </span>
                    )}
                    {record.posttestScore !== null && (
                      <span className="dsp-badge" style={{ background:'#fdf0e4', color:'#c9640f', fontSize:'0.72rem' }}>
                        Posttest: {record.posttestScore}/{record.posttestTotal}
                      </span>
                    )}
                  </div>
                )}

                <div className="progress-wrap">
                  <div className="progress-label">
                    <span>Progress</span>
                    <span>{prog}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress-fill ${done ? 'done' : ''}`}
                         style={{ width: `${prog}%` }} />
                  </div>
                </div>

                <button
                  className={`btn-start-exp ${done ? 'review' : 'start'}`}
                  onClick={() => window.location.href = exp.path}>
                  {done ? '🔁 Review Experiment' : '▶ Continue Experiment'}
                </button>
              </motion.div>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
}