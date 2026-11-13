import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getSubjectsByBranch } from '../api';
import '../styles/Branch.css';

const branchInfo = {
  electronics: {
    label: 'Electronics',
    icon: '⚡',
    desc: 'Virtual experiments for Electronics students of GHRCE'
  },
  cs: {
    label: 'Computer Science',
    icon: '💻',
    desc: 'Virtual experiments for Computer Science & Engineering students of GHRCE'
  },
  it: {
    label: 'Information Technology',
    icon: '🖥️',
    desc: 'Virtual experiments for Information Technology students of GHRCE'
  },
  ai: {
    label: 'Artificial Intelligence',
    icon: '🤖',
    desc: 'Virtual experiments for Artificial Intelligence students of GHRCE'
  },
  aiml: {
    label: 'Artificial Intelligence & Machine Learning',
    icon: '🧠',
    desc: 'Virtual experiments for AIML students of GHRCE'
  },
  'cse-ai': {
    label: 'CSE - Artificial Intelligence',
    icon: '🧩',
    desc: 'Virtual experiments for CSE (AI) students of GHRCE'
  },
  'cyber-security': {
    label: 'Cyber Security',
    icon: '🔒',
    desc: 'Virtual experiments for Cyber Security students of GHRCE'
  },
  'data-science': {
    label: 'Data Science',
    icon: '📊',
    desc: 'Virtual experiments for Data Science students of GHRCE'
  },
  'iot': {
    label: 'Internet of Things',
    icon: '🌐',
    desc: 'Virtual experiments for IoT students of GHRCE'
  },
  'entc': {
    label: 'Electronics',
    icon: '📡',
    desc: 'Virtual experiments for E&TC students of GHRCE'
  },
  electrical: {
    label: 'Electrical',
    icon: '🔌',
    desc: 'Virtual experiments for Electrical Engineering students of GHRCE'
  },
  mechanical: {
    label: 'Mechanical',
    icon: '🔧',
    desc: 'Virtual experiments for Mechanical Engineering students of GHRCE'
  },
  civil: {
    label: 'Civil',
    icon: '🏗️',
    desc: 'Virtual experiments for Civil Engineering students of GHRCE'
  },
  'first-year': {
    label: 'First Year Department',
    icon: '🎓',
    desc: 'Virtual experiments for First Year Engineering students of GHRCE'
  }
};

export default function BranchPage() {
  const { branch } = useParams();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const info = branchInfo[branch] || branchInfo.electronics;

  useEffect(() => {
    getSubjectsByBranch(branch)
      .then(data => { setSubjects(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [branch]);

  return (
    <div className="branch-page">

      {/* Navbar */}
      <nav className="branch-navbar">
        <div className="branch-nav-left">
          <button className="btn-back" onClick={() => navigate('/')}>
            ← Back
          </button>
          <div className="branch-logo">
            <img src="/assets/ghrce-icon.png" alt="GHRCE" className="inline-logo-img" /> Virtual<span>Lab</span> GHRCE
          </div>
        </div>
      </nav>

      {/* Breadcrumb */}
      <div className="breadcrumb">
        <a href="/">Home</a>
        <span>»</span>
        <span>Broad Areas of Virtual Labs</span>
        <span>»</span>
        <span>{info.label}</span>
      </div>

      {/* Header */}
      <div className="branch-header">
        <h1>{info.icon} <span>{info.label}</span></h1>
        <p>{info.desc}</p>
      </div>

      {/* Content */}
      <div className="branch-content">
        <div className="branch-section-title">
          📚 Available Subjects
        </div>

        {loading ? (
          <div className="loading-wrap">
            <div className="spinner" />
            <span>Loading subjects...</span>
          </div>
        ) : subjects.length === 0 ? (
          <div className="loading-wrap" style={{ flexDirection:'column', gap:'0.5rem' }}>
            <span style={{ fontSize:'2rem' }}>🚧</span>
            <span>Experiments for this department are coming soon!</span>
          </div>
        ) : (
          <div className="subjects-grid">
            {subjects.map((subject, i) => (
              <motion.div
                key={subject._id}
                className="subject-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                onClick={() => navigate(`/subject/${subject._id}`)}
              >
                <div className="subject-icon">{subject.icon}</div>
                <div className="subject-info">
                  <div className="subject-code">{subject.code}</div>
                  <div className="subject-name">{subject.name}</div>
                  <div className="subject-desc">{subject.description}</div>
                  <div className="subject-arrow">View Experiments →</div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}