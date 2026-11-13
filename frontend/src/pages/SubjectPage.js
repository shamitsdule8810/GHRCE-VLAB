import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getSubjectById, getExperimentsBySubject } from '../api';
import '../styles/Branch.css';

export default function SubjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [experiments, setExperiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('intro');

  useEffect(() => {
    Promise.all([getSubjectById(id), getExperimentsBySubject(id)])
      .then(([sub, exps]) => {
        setSubject(sub);
        setExperiments(exps);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="branch-page">
      <div className="loading-wrap" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
        <span>Loading...</span>
      </div>
    </div>
  );

  return (
    <div className="branch-page">

      {/* Navbar */}
      <nav className="branch-navbar">
        <div className="branch-nav-left">
          <button className="btn-back"
            onClick={() => navigate(`/branch/${subject?.branch || 'electronics'}`)}>
            ← Back
          </button>
          <div className="branch-logo"><img src="/assets/ghrce-icon.png" alt="GHRCE" className="inline-logo-img" /> Virtual<span>Lab</span> GHRCE</div>
        </div>
      </nav>

      {/* Breadcrumb */}
      <div className="breadcrumb">
        <a href="/">Home</a>
        <span>»</span>
        <a href={`/branch/${subject?.branch}`}>
          {subject?.branch === 'electronics' ? 'Electronics' : 'Computer Science'}
        </a>
        <span>»</span>
        <span>{subject?.name}</span>
      </div>

      {/* Header */}
      <div className="branch-header">
        <h1>{subject?.icon} <span>{subject?.name}</span></h1>
        <p>{subject?.code} — GHRCE Virtual Lab</p>
      </div>

      {/* Content */}
      <div className="branch-content">

        {/* Tabs — exactly like vlab.co.in */}
        <div style={{ display:'flex', borderBottom:'2px solid #e0e8f0', marginBottom:'1.5rem' }}>
          {['intro', 'experiments'].map(tab => (
            <button key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '0.7rem 1.5rem',
                border: 'none',
                borderBottom: activeTab === tab ? '3px solid #5b2c8f' : '3px solid transparent',
                background: 'none',
                fontFamily: 'Poppins, sans-serif',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: activeTab === tab ? '#5b2c8f' : '#888',
                cursor: 'pointer',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '-2px',
                transition: 'all 0.2s'
              }}>
              {tab === 'intro' ? 'Introduction' : 'List of Experiments'}
            </button>
          ))}
        </div>

        {/* Introduction Tab */}
        {activeTab === 'intro' && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
            <h2 style={{ fontSize:'1.4rem', fontWeight:700, color:'#5b2c8f', marginBottom:'1rem' }}>
              {subject?.name}
            </h2>
            <p style={{ fontSize:'0.9rem', color:'#444', lineHeight:1.8 }}>
              {subject?.description}
            </p>
            <div style={{
              marginTop: '1.5rem',
              padding: '1rem 1.5rem',
              background: '#f0f9ff',
              borderLeft: '4px solid #5b2c8f',
              borderRadius: '4px'
            }}>
              <p style={{ fontSize:'0.85rem', color:'#0369a1', fontWeight:500 }}>
                🎓 This virtual lab is designed for {subject?.branch === 'electronics'
                  ? 'Electronics Engineering'
                  : 'Computer Science'} students of G.H. Raisoni College of Engineering, Nagpur.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('experiments')}
              style={{
                marginTop: '1.5rem',
                padding: '0.7rem 2rem',
                background: 'linear-gradient(135deg, #5b2c8f, #431f66)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontFamily: 'Poppins, sans-serif',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}>
              View Experiments →
            </button>
          </motion.div>
        )}

        {/* Experiments List Tab */}
        {activeTab === 'experiments' && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
            <h2 style={{ fontSize:'1.4rem', fontWeight:700, color:'#5b2c8f', marginBottom:'1.2rem' }}>
              {subject?.name}
            </h2>
            {experiments.length === 0 ? (
              <p style={{ color:'#888', fontSize:'0.9rem' }}>
                No experiments added yet.
              </p>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:'0.8rem' }}>
                {experiments.map((exp, i) => (
                  <motion.div
                    key={exp._id}
                    initial={{ opacity:0, x:-15 }}
                    animate={{ opacity:1, x:0 }}
                    transition={{ delay: i * 0.08 }}
                    onClick={() => navigate(exp.path)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '1rem 1.5rem',
                      background: 'white',
                      border: '1px solid #e0e8f0',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = '#5b2c8f';
                      e.currentTarget.style.transform = 'translateX(5px)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = '#e0e8f0';
                      e.currentTarget.style.transform = 'translateX(0)';
                    }}
                  >
                    <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
                      <div style={{
                        width:'32px', height:'32px',
                        background:'#e8f4ff',
                        borderRadius:'50%',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:'0.85rem', fontWeight:700, color:'#5b2c8f'
                      }}>
                        {/* CHANGED: show the experiment's own number (Exp 0 shows 0) */}
                        {typeof exp.order === 'number' ? exp.order : i + 1}
                      </div>
                      <span style={{ fontSize:'0.92rem', fontWeight:600, color:'#5b2c8f' }}>
                        {exp.name}
                      </span>
                    </div>
                    <span style={{ fontSize:'0.8rem', color:'#5b2c8f', fontWeight:600 }}>
                      Start →
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}