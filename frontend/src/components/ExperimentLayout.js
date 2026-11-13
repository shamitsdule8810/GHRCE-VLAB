import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Quiz from './Quiz';
import { savePretestScore, savePosttestScore } from '../api';
import "../styles/electronics/DSPExperiment.css";

const sectionIcons = {
  Aim:        '🎯',
  Theory:     '📖',
  Procedure:  '📋',
  Pretest:    '📝',
  Simulation: '⚡',
  Posttest:   '✅',
  References: '📚',
};

const sections = ['Aim', 'Theory', 'Procedure', 'Pretest', 'Simulation', 'Posttest', 'References'];

// ── Aim Section ─────────────────────────────────────
function AimSection({ aim, apparatus, onNext }) {
  return (
    <div className="dsp-section">
      <h2 className="dsp-section-title">🎯 Aim</h2>
      <div className="dsp-card">
        <p>{aim}</p>
      </div>

      {apparatus?.length > 0 && (
        <>
          <h3 className="dsp-sub-title">📦 Apparatus / Tools Required</h3>
          <div className="dsp-card">
            <ul className="dsp-list">
              {apparatus.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </div>
        </>
      )}

      <button className="btn-next" onClick={onNext}>Next: Theory →</button>
    </div>
  );
}

// ── Theory Section ───────────────────────────────────
function TheorySection({ theory, onNext }) {
  return (
    <div className="dsp-section">
      <h2 className="dsp-section-title">📖 Theory</h2>
      <div className="dsp-card">
        {typeof theory === 'string' ? (
          theory.split('\n\n').map((para, i) => (
            <p key={i} style={{ marginBottom: '0.8rem' }}
              dangerouslySetInnerHTML={{ __html: para.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
          ))
        ) : theory}
      </div>
      <button className="btn-next" onClick={onNext}>Next: Procedure →</button>
    </div>
  );
}

//----Procedure----------------------------
function ProcedureSection({ procedure, onNext }) {
  return (
    <div className="dsp-section">
      <h2 className="dsp-section-title">📋 Procedure</h2>
      <div className="dsp-card">
        <ol className="dsp-list">
          {procedure?.map((step, i) => (
            <li key={i} style={{ marginBottom:'0.6rem', lineHeight:1.7 }}>
              {step}
            </li>
          ))}
        </ol>
      </div>
      <button className="btn-next" onClick={onNext}>Next: Pretest →</button>
    </div>
  );
}

// ── References Section ───────────────────────────────
function ReferencesSection({ references, contributors, expNumber }) {
  return (
    <div className="dsp-section">
      <h2 className="dsp-section-title">📚 References</h2>
      <div className="dsp-card">
        <ul className="dsp-list">
          {references?.map((ref, i) => <li key={i}>{ref}</li>)}
        </ul>
      </div>

      {contributors?.length > 0 && (
        <>
          <h3 className="dsp-sub-title">👨‍🏫 Contributors</h3>
          <div className="dsp-card">
            <ul className="dsp-list">
              {contributors.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
        </>
      )}

      <div className="completion-banner">
        🎉 Experiment {expNumber} Complete! Proceed to next experiment.
      </div>
    </div>
  );
}

// ── Main Layout ──────────────────────────────────────
export default function ExperimentLayout({
  expNumber,
  expTitle,
  badge,
  breadcrumb,
  aim,
  apparatus,
  procedure,
  theory,
  pretest,
  simulation,
  posttest,
  references,
  contributors,
}) {
  const [activeSection, setActiveSection] = useState('Aim');
  const [pretestDone, setPretestDone]     = useState(false);
  const [posttestDone, setPosttestDone]   = useState(false);

  const location = useLocation();
  const experimentSlug = location.pathname; // unique per experiment page, e.g. /experiment/electronics/dsp/dft

  const handlePretestComplete = (score) => {
    setPretestDone(true);
    savePretestScore({
      experimentSlug,
      experimentName: expTitle,
      score,
      total: pretest?.length || 0,
    }).catch(() => {}); // tracking should never block the student's flow
  };

  const handlePosttestComplete = (score) => {
    setPosttestDone(true);
    savePosttestScore({
      experimentSlug,
      experimentName: expTitle,
      score,
      total: posttest?.length || 0,
    }).catch(() => {});
  };

  const sections = ['Aim', 'Theory', 'Procedure', 'Pretest', 'Simulation', 'Posttest', 'References'];
  const goTo = (section) => setActiveSection(section);

  return (
    <div className="dsp-exp-page">

      {/* Navbar */}
      <nav className="dsp-navbar">
        <button className="btn-back" onClick={() => window.history.back()}>← Back</button>
        <div className="dsp-nav-title">{expTitle}</div>
        <span className="dsp-badge">{badge}</span>
      </nav>

      {/* Breadcrumb */}
      <div className="dsp-breadcrumb">{breadcrumb}</div>

      <div className="dsp-layout">

        {/* Sidebar */}
        <div className="dsp-sidebar">
          {sections.map(sec => (
            <button key={sec}
              className={`dsp-sidebar-btn ${activeSection === sec ? 'active' : ''}`}
              onClick={() => goTo(sec)}>
              {sectionIcons[sec]} {sec}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="dsp-content">

          {activeSection === 'Aim' && (
            <AimSection
              aim={aim}
              apparatus={apparatus}
              procedure={procedure}
              onNext={() => goTo('Theory')}/>)}      
{activeSection === 'Theory' && (
  <TheorySection
    theory={theory}
    onNext={() => goTo('Procedure')}  // ← Procedure pe jaaye
  />
)}

{activeSection === 'Procedure' && (
  <ProcedureSection
    procedure={procedure}
    onNext={() => goTo('Pretest')}
  />
)}

          {activeSection === 'Pretest' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">📝 Pre-Test</h2>
              <p style={{ color:'#666', fontSize:'0.85rem', marginBottom:'1rem' }}>
                Answer these questions before starting the simulation.
              </p>
              <Quiz questions={pretest} onComplete={handlePretestComplete} />
              {pretestDone && (
                <button className="btn-next" onClick={() => goTo('Simulation')}>
                  Proceed to Simulation →
                </button>
              )}
            </div>
          )}

          {activeSection === 'Simulation' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">⚡ Simulation</h2>
              {simulation}
              <button className="btn-next"
                style={{ marginTop:'1.5rem' }}
                onClick={() => goTo('Posttest')}>
                Next: Post-Test →
              </button>
            </div>
          )}

          {activeSection === 'Posttest' && (
            <div className="dsp-section">
              <h2 className="dsp-section-title">✅ Post-Test</h2>
              <p style={{ color:'#666', fontSize:'0.85rem', marginBottom:'1rem' }}>
                Answer after completing the simulation.
              </p>
              <Quiz questions={posttest} onComplete={handlePosttestComplete} />
              {posttestDone && (
                <div className="completion-banner" style={{ marginTop: '1rem' }}>
                  ✅ Post-test submitted! Your progress has been saved to your dashboard.
                </div>
              )}
              <button className="btn-next" onClick={() => goTo('References')}>
                Next: References →
              </button>
            </div>
          )}

          {activeSection === 'References' && (
            <ReferencesSection
              references={references}
              contributors={contributors}
              expNumber={expNumber}
            />
          )}

        </div>
      </div>
    </div>
  );
}