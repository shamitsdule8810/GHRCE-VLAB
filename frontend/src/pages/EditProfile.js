import React, { useState, useEffect } from 'react';
import { getMe, updateProfile } from '../api';
import '../styles/Login.css';
import '../styles/EditProfile.css';

const BRANCHES = [
  'Electronics',
  'Computer Science',
  'Information Technology',
  'Artificial Intelligence',
  'Artificial Intelligence & Machine Learning',
  'CSE - Artificial Intelligence',
  'Cyber Security',
  'Data Science',
  'Internet of Things',
  'Electronics & Telecommunication',
  'Electrical',
  'Mechanical',
  'Civil',
  'First Year Department',
];

export default function EditProfile() {
  const [form, setForm] = useState({ name:'', rollNumber:'', branch:'', section:'' });
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    getMe().then(data => {
      if (data?.user) {
        setForm({
          name: data.user.name || '',
          rollNumber: data.user.rollNumber || '',
          branch: data.user.branch || '',
          section: data.user.section || '',
        });
        setEmail(data.user.email || '');
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setSaving(true);
    try {
      const data = await updateProfile(form);
      if (!data?.user) throw new Error(data?.message || 'Could not update profile');

      // keep localStorage user object in sync so navbar badge/name updates too
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...stored, ...data.user }));

      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="edit-profile-page">
      <nav className="edit-profile-nav">
        <a href="/" className="edit-profile-back">← Back to Home</a>
        <div className="edit-profile-nav-title">Edit Profile</div>
      </nav>

      <div className="edit-profile-wrap">
        <div className="edit-profile-card">
          <div className="form-header">
            <div className="form-title">Your Profile</div>
            <div className="form-subtitle">Keep your details up to date</div>
          </div>

          {loading ? (
            <p className="edit-profile-loading">Loading...</p>
          ) : (
            <>
              {error   && <div className="error-msg">⚠️ {error}</div>}
              {success && <div className="success-msg">✅ {success}</div>}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" value={email} disabled />
                </div>

                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" name="name" placeholder="Your full name" required
                    value={form.name} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Roll Number</label>
                  <input type="text" name="rollNumber" placeholder="e.g. 21/EC/045"
                    value={form.rollNumber} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Branch</label>
                  <select name="branch" value={form.branch} onChange={handleChange}>
                    <option value="">Select branch</option>
                    {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label>Section</label>
                  <input type="text" name="section" placeholder="e.g. A"
                    value={form.section} onChange={handleChange} />
                </div>

                <button type="submit" className="btn-submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
