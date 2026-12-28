export const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('token');

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`
});

// Public APIs
export const getSubjectsByBranch = (branch) =>
  fetch(`${BASE}/subjects/branch/${branch}`).then(r => r.json());

export const getSubjectById = (id) =>
  fetch(`${BASE}/subjects/${id}`).then(r => r.json());

export const getExperimentsBySubject = (id) =>
  fetch(`${BASE}/subjects/${id}/experiments`).then(r => r.json());

export const getExperimentById = (id) =>
  fetch(`${BASE}/experiments/${id}`).then(r => r.json());

// Student profile APIs
export const getMe = () =>
  fetch(`${BASE}/auth/me`, { headers: authHeaders() }).then(r => r.json());

export const updateProfile = (data) =>
  fetch(`${BASE}/auth/profile`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json());

// Progress tracking APIs (pretest/posttest scores per experiment)
export const getProgress = () =>
  fetch(`${BASE}/progress`, { headers: authHeaders() }).then(r => r.json());

export const savePretestScore = (data) =>
  fetch(`${BASE}/progress/pretest`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json());

export const savePosttestScore = (data) =>
  fetch(`${BASE}/progress/posttest`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json());

// Admin APIs
export const getAdminStats = () =>
  fetch(`${BASE}/admin/stats`, { headers: authHeaders() }).then(r => r.json());

export const getAdminUsers = () =>
  fetch(`${BASE}/admin/users`, { headers: authHeaders() }).then(r => r.json());

export const deleteUser = (id) =>
  fetch(`${BASE}/admin/users/${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => r.json());

export const getAdminSubjects = () =>
  fetch(`${BASE}/admin/subjects`, { headers: authHeaders() }).then(r => r.json());

export const addSubject = (data) =>
  fetch(`${BASE}/admin/subjects`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json());

export const updateSubject = (id, data) =>
  fetch(`${BASE}/admin/subjects/${id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json());

export const deleteSubject = (id) =>
  fetch(`${BASE}/admin/subjects/${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => r.json());

export const getAdminExperiments = () =>
  fetch(`${BASE}/admin/experiments`, { headers: authHeaders() }).then(r => r.json());

export const addExperiment = (data) =>
  fetch(`${BASE}/admin/experiments`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json());

export const updateExperiment = (id, data) =>
  fetch(`${BASE}/admin/experiments/${id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json());

export const deleteExperiment = (id) =>
  fetch(`${BASE}/admin/experiments/${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => r.json());
