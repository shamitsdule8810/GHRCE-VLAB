import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getAdminStats, getAdminUsers, deleteUser,
  getAdminSubjects, addSubject, updateSubject, deleteSubject,
  getAdminExperiments, addExperiment, updateExperiment, deleteExperiment
} from '../api';
import '../styles/Admin.css';

// ── Modal Component ─────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <AnimatePresence>
      <motion.div className="modal-overlay"
        initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
        onClick={e => e.target === e.currentTarget && onClose()}>
        <motion.div className="modal-box"
          initial={{ scale:0.9, opacity:0 }}
          animate={{ scale:1, opacity:1 }}
          exit={{ scale:0.9, opacity:0 }}>
          <div className="modal-header">
            <div className="modal-title">{title}</div>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ── Subject Modal ───────────────────────────────────
function SubjectModal({ subject, onClose, onSave }) {
  const [form, setForm] = useState(subject || {
    name:'', code:'', icon:'⚡', branch:'electronics', description:'', order:0
  });

  const handleSave = async () => {
    if (subject?._id) await updateSubject(subject._id, form);
    else await addSubject(form);
    onSave();
    onClose();
  };

  return (
    <Modal title={subject ? 'Edit Subject' : 'Add New Subject'} onClose={onClose}>
      <div className="modal-body">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
          <div className="form-group">
            <label>Subject Name</label>
            <input value={form.name} onChange={e => setForm({...form, name:e.target.value})}
              placeholder="e.g. Digital Logic Design" />
          </div>
          <div className="form-group">
            <label>Subject Code</label>
            <input value={form.code} onChange={e => setForm({...form, code:e.target.value.toUpperCase()})}
              placeholder="e.g. DLD" />
          </div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'1rem' }}>
          <div className="form-group">
            <label>Icon (Emoji)</label>
            <input value={form.icon} onChange={e => setForm({...form, icon:e.target.value})}
              placeholder="⚡" />
          </div>
          <div className="form-group">
            <label>Branch</label>
            <select value={form.branch} onChange={e => setForm({...form, branch:e.target.value})}>
              <option value="electronics">Electronics</option>
              <option value="cs">Computer Science</option>
            </select>
          </div>
          <div className="form-group">
            <label>Order</label>
            <input type="number" value={form.order}
              onChange={e => setForm({...form, order:Number(e.target.value)})} />
          </div>
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea value={form.description}
            onChange={e => setForm({...form, description:e.target.value})}
            placeholder="Subject description..." />
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn-cancel" onClick={onClose}>Cancel</button>
        <button className="btn-save" onClick={handleSave}>
          {subject ? 'Update Subject' : 'Add Subject'}
        </button>
      </div>
    </Modal>
  );
}

// ── Experiment Modal ────────────────────────────────
function ExperimentModal({ experiment, subjects, onClose, onSave }) {
  const [form, setForm] = useState(experiment ? {
    name:         experiment.name        || '',
    path:         experiment.path        || '',
    aim:          experiment.aim         || '',
    theory:       experiment.theory      || '',
    subjectId:    experiment.subjectId?._id || experiment.subjectId || '',
    order:        experiment.order       || 0,
    apparatus:    (experiment.apparatus  || []).join('\n'),
    procedure:    (experiment.procedure  || []).join('\n'),
    references:   (experiment.references || []).join('\n'),
    contributors: (experiment.contributors || []).join('\n'),
  } : {
    name:'', path:'', aim:'', theory:'', subjectId:'',
    order:0, apparatus:'', procedure:'', references:'', contributors:''
  });

  const handleSave = async () => {
    const payload = {
      ...form,
      apparatus:    form.apparatus.split('\n').filter(Boolean),
      procedure:    form.procedure.split('\n').filter(Boolean),
      references:   form.references.split('\n').filter(Boolean),
      contributors: form.contributors.split('\n').filter(Boolean),
    };
    if (experiment?._id) await updateExperiment(experiment._id, payload);
    else await addExperiment(payload);
    onSave();
    onClose();
  };

  return (
    <Modal title={experiment ? 'Edit Experiment' : 'Add New Experiment'} onClose={onClose}>
      <div className="modal-body">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
          <div className="form-group">
            <label>Experiment Name</label>
            <input value={form.name} onChange={e => setForm({...form, name:e.target.value})}
              placeholder="e.g. Logic Gates Simulator" />
          </div>
          <div className="form-group">
            <label>Subject</label>
            <select value={form.subjectId} onChange={e => setForm({...form, subjectId:e.target.value})}>
              <option value="">Select Subject</option>
              {subjects.map(s => (
                <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'1rem' }}>
          <div className="form-group">
            <label>Route Path</label>
            <input value={form.path} onChange={e => setForm({...form, path:e.target.value})}
              placeholder="e.g. /experiment/electronics/dld/logic-gates" />
          </div>
          <div className="form-group">
            <label>Order</label>
            <input type="number" value={form.order}
              onChange={e => setForm({...form, order:Number(e.target.value)})} />
          </div>
        </div>
        <div className="form-group">
          <label>Aim</label>
          <textarea value={form.aim} onChange={e => setForm({...form, aim:e.target.value})}
            placeholder="Aim of the experiment..." style={{ minHeight:'60px' }} />
        </div>
        <div className="form-group">
          <label>Theory</label>
          <textarea value={form.theory} onChange={e => setForm({...form, theory:e.target.value})}
            placeholder="Theory content..." style={{ minHeight:'120px' }} />
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
          <div className="form-group">
            <label>Apparatus (one per line)</label>
            <textarea value={form.apparatus} onChange={e => setForm({...form, apparatus:e.target.value})}
              placeholder="Computer&#10;Browser&#10;Virtual Lab" style={{ minHeight:'80px' }} />
          </div>
          <div className="form-group">
            <label>Procedure (one per line)</label>
            <textarea value={form.procedure} onChange={e => setForm({...form, procedure:e.target.value})}
              placeholder="Step 1&#10;Step 2&#10;Step 3" style={{ minHeight:'80px' }} />
          </div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
          <div className="form-group">
            <label>References (one per line)</label>
            <textarea value={form.references} onChange={e => setForm({...form, references:e.target.value})}
              placeholder="Book name&#10;Website" style={{ minHeight:'70px' }} />
          </div>
          <div className="form-group">
            <label>Contributors (one per line)</label>
            <textarea value={form.contributors} onChange={e => setForm({...form, contributors:e.target.value})}
              placeholder="Prof. Name - GHRCE" style={{ minHeight:'70px' }} />
          </div>
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn-cancel" onClick={onClose}>Cancel</button>
        <button className="btn-save" onClick={handleSave}>
          {experiment ? 'Update Experiment' : 'Add Experiment'}
        </button>
      </div>
    </Modal>
  );
}

// ── Main Admin Component ────────────────────────────
export default function Admin() {
  const [activeTab, setActiveTab]     = useState('dashboard');
  const [stats, setStats]             = useState({});
  const [users, setUsers]             = useState([]);
  const [subjects, setSubjects]       = useState([]);
  const [experiments, setExperiments] = useState([]);
  const [modal, setModal]             = useState(null);
  const [editItem, setEditItem]       = useState(null);
  const [user, setUser]               = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) { window.location.href = '/login'; return; }
    const u = JSON.parse(stored);
    if (u.role !== 'admin') { window.location.href = '/dashboard'; return; }
    setUser(u);
    loadAll();
  }, []);

  const loadAll = async () => {
    const [s, u, sub, exp] = await Promise.all([
      getAdminStats(),
      getAdminUsers(),
      getAdminSubjects(),
      getAdminExperiments()
    ]);
    setStats(s);
    setUsers(u);
    setSubjects(sub);
    setExperiments(exp);
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  const navItems = [
    { key:'dashboard',   icon:'📊', label:'Dashboard'   },
    { key:'subjects',    icon:'📚', label:'Subjects'     },
    { key:'experiments', icon:'🔬', label:'Experiments'  },
    { key:'users',       icon:'👥', label:'Users'        },
  ];

  const getInitials = (name) => name?.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) || 'A';

  return (
    <div className="admin-page">

      {/* ── Sidebar ── */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-logo">
          <h2><img src="/assets/ghrce-icon.png" alt="GHRCE" className="inline-logo-img" /> Virtual<span>Lab</span></h2>
          <p>Admin Panel — GHRCE</p>
        </div>

        <nav className="admin-nav">
          {navItems.map(item => (
            <button key={item.key}
              className={`admin-nav-btn ${activeTab === item.key ? 'active' : ''}`}
              onClick={() => setActiveTab(item.key)}>
              <span className="admin-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <button className="btn-admin-logout" onClick={handleLogout}>
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="admin-main">

        {/* Topbar */}
        <div className="admin-topbar">
          <div className="admin-topbar-title">
            {navItems.find(n => n.key === activeTab)?.icon}{' '}
            {navItems.find(n => n.key === activeTab)?.label}
          </div>
          <div className="admin-topbar-user">
            <div className="admin-avatar">{getInitials(user?.name)}</div>
            <span>{user?.name}</span>
          </div>
        </div>

        <div className="admin-content">

          {/* ── DASHBOARD ── */}
          {activeTab === 'dashboard' && (
            <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
              <div className="admin-stats-grid">
                {[
                  { icon:'👥', label:'Total Users',       value: stats.users       || 0, color:'blue'   },
                  { icon:'📚', label:'Total Subjects',    value: stats.subjects    || 0, color:'green'  },
                  { icon:'🔬', label:'Total Experiments', value: stats.experiments || 0, color:'amber'  },
                  { icon:'🌐', label:'Branches',          value: 2,                       color:'purple' },
                ].map((s, i) => (
                  <motion.div key={i} className="admin-stat-card"
                    initial={{ opacity:0, y:15 }}
                    animate={{ opacity:1, y:0 }}
                    transition={{ delay: i * 0.1 }}>
                    <div className={`admin-stat-icon ${s.color}`}>{s.icon}</div>
                    <div className="admin-stat-info">
                      <h3>{s.value}</h3>
                      <p>{s.label}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Quick actions */}
              <div className="admin-section">
                <div className="admin-section-header">
                  <div className="admin-section-title">⚡ Quick Actions</div>
                </div>
                <div style={{ padding:'1.5rem', display:'flex', gap:'1rem', flexWrap:'wrap' }}>
                  {[
                    { label:'+ Add Subject',    action: () => { setEditItem(null); setModal('subject'); }    },
                    { label:'+ Add Experiment', action: () => { setEditItem(null); setModal('experiment'); } },
                    { label:'👥 View Users',    action: () => setActiveTab('users')                          },
                    { label:'🔬 All Experiments', action: () => setActiveTab('experiments')                  },
                  ].map((a, i) => (
                    <button key={i}
                      onClick={a.action}
                      style={{
                        padding:'0.6rem 1.2rem',
                        background: i < 2 ? 'linear-gradient(135deg,#5b2c8f,#431f66)' : 'white',
                        color: i < 2 ? 'white' : '#5b2c8f',
                        border: i < 2 ? 'none' : '1.5px solid #bee3f8',
                        borderRadius:'8px',
                        fontFamily:'Poppins,sans-serif',
                        fontSize:'0.85rem',
                        fontWeight:600,
                        cursor:'pointer',
                        transition:'all 0.2s'
                      }}>
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── SUBJECTS ── */}
          {activeTab === 'subjects' && (
            <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
              <div className="admin-section">
                <div className="admin-section-header">
                  <div className="admin-section-title">📚 All Subjects ({subjects.length})</div>
                  <button className="btn-add"
                    onClick={() => { setEditItem(null); setModal('subject'); }}>
                    + Add Subject
                  </button>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Icon</th>
                        <th>Name</th>
                        <th>Code</th>
                        <th>Branch</th>
                        <th>Order</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map(s => (
                        <tr key={s._id}>
                          <td style={{ fontSize:'1.2rem' }}>{s.icon}</td>
                          <td style={{ fontWeight:600, color:'#1a2332' }}>{s.name}</td>
                          <td><code style={{ background:'#f0f4f8', padding:'2px 6px', borderRadius:'4px' }}>{s.code}</code></td>
                          <td><span style={{ textTransform:'capitalize' }}>{s.branch}</span></td>
                          <td>{s.order}</td>
                          <td>
                            <button className="btn-edit"
                              onClick={() => { setEditItem(s); setModal('subject'); }}>
                              ✏️ Edit
                            </button>
                            <button className="btn-delete"
                              onClick={async () => {
                                if (window.confirm(`Delete "${s.name}"?`)) {
                                  await deleteSubject(s._id);
                                  loadAll();
                                }
                              }}>
                              🗑️ Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {subjects.length === 0 && <div className="empty-state">No subjects found.</div>}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── EXPERIMENTS ── */}
          {activeTab === 'experiments' && (
            <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
              <div className="admin-section">
                <div className="admin-section-header">
                  <div className="admin-section-title">🔬 All Experiments ({experiments.length})</div>
                  <button className="btn-add"
                    onClick={() => { setEditItem(null); setModal('experiment'); }}>
                    + Add Experiment
                  </button>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Name</th>
                        <th>Subject</th>
                        <th>Path</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {experiments.map((exp, i) => (
                        <tr key={exp._id}>
                          <td>{i + 1}</td>
                          <td style={{ fontWeight:600, color:'#1a2332', maxWidth:'200px' }}>{exp.name}</td>
                          <td>
                            <code style={{ background:'#f0f4f8', padding:'2px 6px', borderRadius:'4px', fontSize:'0.75rem' }}>
                              {exp.subjectId?.code || 'N/A'}
                            </code>
                          </td>
                          <td style={{ fontSize:'0.75rem', color:'#888', maxWidth:'180px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                            {exp.path}
                          </td>
                          <td>
                            <button className="btn-edit"
                              onClick={() => { setEditItem(exp); setModal('experiment'); }}>
                              ✏️ Edit
                            </button>
                            <button className="btn-delete"
                              onClick={async () => {
                                if (window.confirm(`Delete "${exp.name}"?`)) {
                                  await deleteExperiment(exp._id);
                                  loadAll();
                                }
                              }}>
                              🗑️ Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {experiments.length === 0 && <div className="empty-state">No experiments found.</div>}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── USERS ── */}
          {activeTab === 'users' && (
            <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
              <div className="admin-section">
                <div className="admin-section-header">
                  <div className="admin-section-title">👥 All Users ({users.length})</div>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u, i) => (
                        <tr key={u._id}>
                          <td>{i + 1}</td>
                          <td style={{ fontWeight:600, color:'#1a2332' }}>{u.name}</td>
                          <td style={{ color:'#666' }}>{u.email}</td>
                          <td>
                            <span className={`role-badge ${u.role}`}>{u.role}</span>
                          </td>
                          <td style={{ color:'#888', fontSize:'0.78rem' }}>
                            {new Date(u.createdAt).toLocaleDateString('en-IN')}
                          </td>
                          <td>
                            {u.role !== 'admin' && (
                              <button className="btn-delete"
                                onClick={async () => {
                                  if (window.confirm(`Delete user "${u.name}"?`)) {
                                    await deleteUser(u._id);
                                    loadAll();
                                  }
                                }}>
                                🗑️ Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {users.length === 0 && <div className="empty-state">No users found.</div>}
                </div>
              </div>
            </motion.div>
          )}

        </div>
      </main>

      {/* ── Modals ── */}
      {modal === 'subject' && (
        <SubjectModal
          subject={editItem}
          onClose={() => { setModal(null); setEditItem(null); }}
          onSave={loadAll}
        />
      )}

      {modal === 'experiment' && (
        <ExperimentModal
          experiment={editItem}
          subjects={subjects}
          onClose={() => { setModal(null); setEditItem(null); }}
          onSave={loadAll}
        />
      )}

    </div>
  );
}