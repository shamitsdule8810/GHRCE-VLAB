import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import LogoCubeCanvas from '../components/LogoCubeCanvas';
import UserMenu from '../components/UserMenu';
import '../styles/Home.css';

// Real DSP experiments — must match routes in App.js
const experiments = [
  { icon:'🔢', name:'Discrete Signals',     desc:'Visualize and manipulate discrete-time signals',        type:'ec', path:'/experiment/electronics/dsp/discrete-signals' },
  { icon:'➰', name:'Linear Convolution',   desc:'Convolve two discrete sequences step by step',          type:'ec', path:'/experiment/electronics/dsp/linear-convolution' },
  { icon:'📈', name:'Frequency Response',   desc:'Analyze magnitude & phase response of a system',        type:'ec', path:'/experiment/electronics/dsp/frequency-response' },
  { icon:'🔄', name:'DFT',                  desc:'Discrete Fourier Transform of a signal',                type:'ec', path:'/experiment/electronics/dsp/dft' },
  { icon:'🔁', name:'Circular Convolution', desc:'Convolve sequences using circular convolution',         type:'ec', path:'/experiment/electronics/dsp/circular-convolution' },
  { icon:'⚡', name:'FFT',                  desc:'Fast Fourier Transform — spectrum analysis',            type:'ec', path:'/experiment/electronics/dsp/fft' },
  { icon:'🧩', name:'Zero Padding',         desc:'Effect of zero padding on frequency resolution',        type:'ec', path:'/experiment/electronics/dsp/zero-padding' },
  { icon:'🎚️', name:'Butterworth Filter',   desc:'Design and simulate a Butterworth filter',              type:'ec', path:'/experiment/electronics/dsp/butterworth-filter' },
  { icon:'📶', name:'Up/Down Sampling',     desc:'Sample rate conversion — interpolation & decimation',   type:'ec', path:'/experiment/electronics/dsp/up-down-sampling' },
];

const areas = [
  { icon:'⚡', name:'Electronics Engineering', slug:'electronics' },
  { icon:'💻', name:'Computer Science Engineering', slug:'cs' },
  { icon:'🖥️', name:'Information Technology Engineering', slug:'it' },
  { icon:'🤖', name:'Artificial Intelligence Engineering', slug:'ai' },
  { icon:'🧠', name:'Artificial Intelligence & Machine Learning Engineering', slug:'aiml' },
  { icon:'🧩', name:'CSE - Artificial Intelligence', slug:'cse-ai' },
  { icon:'🔒', name:'Cyber Security Engineering', slug:'cyber-security' },
  { icon:'📊', name:'Data Science Engineering', slug:'data-science' },
  { icon:'🌐', name:'Internet of Things Engineering', slug:'iot' },
  { icon:'📡', name:'Electronics & Telecommunication Engineering', slug:'entc' },
  { icon:'🔌', name:'Electrical Engineering', slug:'electrical' },
  { icon:'🔧', name:'Mechanical Engineering', slug:'mechanical' },
  { icon:'🏗️', name:'Civil Engineering', slug:'civil' },
  { icon:'🎓', name:'First Year Department Engineering', slug:'first-year' },
];

const features = [
  { icon:'🧪', title:'Virtual Experiments', desc:'Perform EC & CS experiments anytime without physical lab constraints' },
  { icon:'📝', title:'Pre & Post Tests', desc:'MCQ-based self assessment before and after each experiment' },
  { icon:'📊', title:'Track Progress', desc:'Monitor your learning journey with detailed score analytics' },
  { icon:'🎓', title:'GHRCE Curriculum', desc:'Experiments designed as per GHRCE college syllabus' },
  { icon:'🖥️', title:'No Installation', desc:'Runs entirely in browser — no software setup required' },
  { icon:'👨‍🏫', title:'Admin Control', desc:'Faculty can manage experiments, users and view results' },
];

function AnimatedCounter({ target, suffix = '' }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const end = parseInt(target);
    const duration = 1500;
    const step = end / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target]);
  return <>{count}{suffix}</>;
}

export default function Home() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('objectives');
  const [currentDate, setCurrentDate] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch { setUser(null); }
    }
  }, []);

  useEffect(() => {
    const now = new Date();
    setCurrentDate(now.toLocaleDateString('en-IN', {
      day:'2-digit', month:'long', year:'numeric'
    }) + ' | ' + now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' }));
  }, []);

  return (
    <div>

     {/* ── Navbar ── */}
<nav className="navbar">
  <div className="navbar-logo">
    <img src="/assets/ghrce-icon.png" alt="GHRCE Logo" className="navbar-logo-img" />
    <div className="logo-text">
      <div className="logo-title">Virtual Lab <span style={{color:'#5b2c8f'}}>GHRCE</span></div>
      <div className="logo-subtitle">G.H. Raisoni College of Engineering · Nagpur</div>
    </div>
  </div>

  {/* Desktop links */}
  <ul className="navbar-links">
    {['Home','About','Experiments','Contact'].map((item,i) => (
      <li key={i}>
        <a href={item === 'Experiments' ? '#experiments' : '#top'}
           className={item === 'Home' ? 'active' : ''}
           onClick={item === 'Experiments' ? (e) => {
             e.preventDefault();
             document.getElementById('experiments').scrollIntoView({ behavior:'smooth' });
           } : undefined}
        >{item}</a>
      </li>
    ))}
  </ul>

  <div className="navbar-right">
    <span className="navbar-date">{currentDate}</span>
    {user ? (
      <UserMenu user={user} />
    ) : (
      <button className="btn-login" onClick={() => window.location.href='/login'}>
        Login
      </button>
    )}
    {/* Hamburger */}
    <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
      {menuOpen ? '✕' : '☰'}
    </button>
  </div>

  {/* Mobile Menu */}
  {menuOpen && (
    <motion.div className="mobile-menu"
      initial={{ opacity:0, y:-10 }}
      animate={{ opacity:1, y:0 }}
      exit={{ opacity:0, y:-10 }}>
      {['Home','Experiments'].map((item,i) => (
        <a key={i} href="#top"
           onClick={() => {
             setMenuOpen(false);
             if(item === 'Experiments') document.getElementById('experiments').scrollIntoView({ behavior:'smooth' });
           }}>
          {item}
        </a>
      ))}
      {user ? (
        <>
          <a href="/dashboard" onClick={() => setMenuOpen(false)}>Student Dashboard</a>
          <a href="/edit-profile" onClick={() => setMenuOpen(false)}>Edit Profile</a>
          <a href="#top" onClick={() => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/';
          }}>Logout</a>
        </>
      ) : (
        <a href="/login" onClick={() => setMenuOpen(false)}>Login</a>
      )}
    </motion.div>
  )}
</nav>

      {/* ── Hero Banner ── */}
      <section className="hero-banner">
        <div className="hero-bg-grid" />

        <div className="hero-content">
          <motion.div className="hero-tag"
            initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }}>
            🎓 G.H. Raisoni College of Engineering — Nagpur
          </motion.div>

          <motion.h1 className="hero-title"
            initial={{ opacity:0, y:30 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6, delay:0.15 }}>
            Virtual <span className="blue">Lab</span><br />
            for Electronics Engineering<br />
            <span style={{ fontSize:'1.8rem', fontWeight:500, color:'#5a6472' }}>
              Experiments
            </span>
          </motion.h1>

          <motion.p className="hero-subtitle"
            initial={{ opacity:0, y:30 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6, delay:0.3 }}>
            Perform simulation-based Electronics & Computer Science experiments anytime, anywhere —
            no physical lab required.
          </motion.p>

          <motion.div className="hero-btns"
            initial={{ opacity:0, y:30 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6, delay:0.45 }}>
            <button className="btn-hero-primary"
              onClick={() => document.getElementById('experiments').scrollIntoView({ behavior:'smooth' })}>
              Start Experimenting →
            </button>
            <button className="btn-hero-secondary"
              onClick={() => document.getElementById('experiments').scrollIntoView({ behavior:'smooth' })}>
              View Experiments
            </button>
          </motion.div>
        </div>

        {/* 3D Logo Cube */}
        <div className="hero-3d">
          <LogoCubeCanvas />
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <div className="stats-bar">
        {[
          { number:experiments.length, suffix:'+', label:'Experiments' },
          { number:14, suffix:'', label:'Departments' },
          { number:100, suffix:'%', label:'Free Access' },
          { number:24, suffix:'/7', label:'Available' },
        ].map((s, i) => (
          <motion.div key={i} className="stat-item"
            initial={{ opacity:0, y:15 }}
            whileInView={{ opacity:1, y:0 }}
            transition={{ delay: i * 0.1 }}
            viewport={{ once:true }}>
            <div className="stat-number">
              <AnimatedCounter target={s.number} suffix={s.suffix} />
            </div>
            <div className="stat-label">{s.label}</div>
          </motion.div>
        ))}
      </div>

      {/* ── Objectives ── */}
      <section className="objectives-section">
        <div className="tab-bar">
          <button className={`tab-btn ${activeTab === 'objectives' ? 'active' : ''}`}
            onClick={() => setActiveTab('objectives')}>Objectives</button>
          <button className={`tab-btn ${activeTab === 'philosophy' ? 'active' : ''}`}
            onClick={() => setActiveTab('philosophy')}>The Philosophy</button>
        </div>

        {activeTab === 'objectives' && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.4 }}>
            <h2 className="objectives-title">Objectives</h2>
            {[
              'To provide remote-access to simulation-based Labs for Electronics & Computer Science disciplines at GHRCE.',
              'To enthuse students to conduct experiments by arousing their curiosity — enabling learning of basic and advanced concepts through virtual experimentation.',
              'To provide a complete Learning Management System where students and teachers can access theory, simulations, video resources, and self-evaluation tools.',
            ].map((text, i) => (
              <motion.div key={i} className="objective-item"
                initial={{ opacity:0, x:-20 }}
                whileInView={{ opacity:1, x:0 }}
                transition={{ delay: i * 0.15 }}
                viewport={{ once:true }}>
                <div className="objective-num">{i+1}.</div>
                <div className="objective-text">{text}</div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {activeTab === 'philosophy' && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.4 }}>
            <h2 className="objectives-title">The Philosophy</h2>
            {[
              'Learning by doing is the most effective form of education. Virtual Lab enables students to actively engage with concepts rather than passively observe.',
              'Every student deserves equal access to quality lab education — regardless of time, location, or available physical equipment.',
              'Virtual experiments encourage fearless exploration — students can repeat, modify, and analyse without worrying about damaging real equipment.',
            ].map((text, i) => (
              <motion.div key={i} className="objective-item"
                initial={{ opacity:0, x:-20 }}
                whileInView={{ opacity:1, x:0 }}
                transition={{ delay: i * 0.15 }}
                viewport={{ once:true }}>
                <div className="objective-num">✦</div>
                <div className="objective-text">{text}</div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {/* ── Broad Areas ── */}
      <section className="broad-areas">
        <h2 className="broad-areas-title">Broad Areas of Virtual Lab</h2>
        <div className="areas-grid">
          {areas.map((area, i) => (
            <motion.div key={i} className="area-item"
              initial={{ opacity:0, y:20 }}
              whileInView={{ opacity:1, y:0 }}
              transition={{ delay: i * 0.08 }}
              viewport={{ once:true }}
              whileHover={{ scale:1.03 }}
              onClick={() => navigate(`/branch/${area.slug}`)}
              style={{ cursor:'pointer' }}>
              <div className="area-icon">{area.icon}</div>
              <div className="area-name">{area.name}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Experiments ── */}
      <section className="experiments-section" id="experiments">
        <div className="section-header">
          <div className="section-tag">🔬 Our Experiments</div>
          <h2 className="section-title">{experiments.length} Interactive Simulations</h2>
          <p className="section-desc">Electronics & Computer Science experiments designed for GHRCE students</p>
        </div>

        <div className="experiments-grid">
          {experiments.map((exp, i) => (
            <motion.div key={exp.path} className="exp-card"
              initial={{ opacity:0, y:25 }}
              whileInView={{ opacity:1, y:0 }}
              transition={{ delay: i * 0.08 }}
              viewport={{ once:true }}
              whileHover={{ y:-5 }}
              onClick={() => navigate(exp.path)}
              style={{ cursor:'pointer' }}>
              <div className={`exp-icon-wrap ${exp.type}`}>{exp.icon}</div>
              <span className={`exp-badge ${exp.type}`}>{exp.type.toUpperCase()}</span>
              <div className="exp-name">{exp.name}</div>
              <div className="exp-desc">{exp.desc}</div>
              <div className="exp-link">Start Experiment →</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="features-section">
        <div className="section-header">
          <div className="section-tag">✨ Why Virtual Lab?</div>
          <h2 className="section-title">Everything You Need</h2>
          <p className="section-desc">A complete learning platform built for GHRCE students</p>
        </div>
        <div className="features-grid">
          {features.map((f, i) => (
            <motion.div key={i} className="feature-card"
              initial={{ opacity:0, y:20 }}
              whileInView={{ opacity:1, y:0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once:true }}>
              <div className="feature-icon">{f.icon}</div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="logo-title"><img src="/assets/ghrce-icon.png" alt="GHRCE" className="inline-logo-img" /> VirtualLab GHRCE</div>
            <p>An interactive simulation-based virtual laboratory platform for Engineering students of G.H. Raisoni College of Engineering, Nagpur.</p>
          </div>
          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="#top">Home</a></li>
              <li><a href="#experiments">Experiments</a></li>
              <li><a href={user ? "/dashboard" : "/login"}>{user ? "Dashboard" : "Login"}</a></li>
              <li><a href="#top">Contact</a></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Get In Touch</h4>
            <ul>
              <li><a href="#top">📧 ghrce@raisoni.net</a></li>
              <li><a href="#top">📞 0712-123456</a></li>
              <li><a href="#top">📍 GHRCE, Nagpur</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2026 Virtual Lab — G.H. Raisoni College of Engineering, Nagpur</p>
          <p>Electronics Engineering</p>
        </div>
      </footer>

    </div>
  );
}