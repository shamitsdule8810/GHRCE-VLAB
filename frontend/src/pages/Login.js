import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LogoCubeCanvas from '../components/LogoCubeCanvas';
import { BASE } from '../api';
import '../styles/Login.css';

const API = `${BASE}/auth`;

export default function Login() {
  const [tab, setTab]           = useState('login');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');

  const [loginData, setLoginData]       = useState({ email:'', password:'' });
  const [registerData, setRegisterData] = useState({ name:'', email:'', password:'', confirm:'' });

const handleLogin = async (e) => {
  e.preventDefault();
  setError(''); setLoading(true);
  try {
    const res  = await fetch(`${API}/login`, {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ email: loginData.email, password: loginData.password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    // Save to localStorage
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));

    console.log('User role:', data.user.role); // debug

    // Redirect: admin -> admin panel; student -> wherever they were headed
    // before being asked to log in, else the Home page.
    const redirectPath = sessionStorage.getItem('redirectAfterLogin');

    if (data.user.role === 'admin') {
      window.location.href = '/admin';
    } else if (redirectPath) {
      sessionStorage.removeItem('redirectAfterLogin');
      window.location.href = redirectPath;
    } else {
      window.location.href = '/';
    }

  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (registerData.password !== registerData.confirm) {
      return setError('Passwords do not match!');
    }
    setLoading(true);
    try {
      const res  = await fetch(`${API}/register`, {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ name: registerData.name, email: registerData.email, password: registerData.password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setSuccess('Registration successful! Please login.');
      setTimeout(() => setTab('login'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (t) => { setTab(t); setError(''); setSuccess(''); };

  return (
    <div className="login-page">

      {/* Left — 3D + branding */}
      <div className="login-left">
        <div className="login-left-content">
          <div className="login-logo"><img src="/assets/ghrce-icon.png" alt="GHRCE" className="inline-logo-img" /> Virtual<span>Lab</span></div>
          <div className="login-college">G.H. Raisoni College of Engineering · Nagpur</div>
          <div className="login-3d">
            <LogoCubeCanvas />
          </div>
          <div className="login-tagline">
            Learn by <span>Doing</span><br />
            Experiment Virtually
          </div>
          <div className="login-tagline-sub">
            Access 7 interactive EC & CS experiments anytime, anywhere — no physical lab needed.
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="login-right">

        {/* Tabs */}
        <div className="form-tabs">
          <button className={`form-tab ${tab === 'login' ? 'active' : ''}`}
            onClick={() => switchTab('login')}>Login</button>
          <button className={`form-tab ${tab === 'register' ? 'active' : ''}`}
            onClick={() => switchTab('register')}>Register</button>
        </div>

        <AnimatePresence mode="wait">

          {/* LOGIN FORM */}
          {tab === 'login' && (
            <motion.div key="login"
              initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }}
              exit={{ opacity:0, x:-20 }} transition={{ duration:0.25 }}>
              <div className="form-header">
                <div className="form-title">Welcome Back! 👋</div>
                <div className="form-subtitle">Login to access your virtual lab</div>
              </div>

              {error   && <div className="error-msg">⚠️ {error}</div>}
              {success && <div className="success-msg">✅ {success}</div>}

              <form onSubmit={handleLogin}>
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" placeholder="yourname@ghrce.com" required
                    value={loginData.email}
                    onChange={e => setLoginData({...loginData, email: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input type="password" placeholder="Enter your password" required
                    value={loginData.password}
                    onChange={e => setLoginData({...loginData, password: e.target.value})} />
                </div>
                <button type="submit" className="btn-submit" disabled={loading}>
                  {loading ? 'Logging in...' : 'Login →'}
                </button>
              </form>

              <div className="form-footer">
                Don't have an account?{' '}
                <span onClick={() => switchTab('register')}>Register here</span>
              </div>
            </motion.div>
          )}

          {/* REGISTER FORM */}
          {tab === 'register' && (
            <motion.div key="register"
              initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }}
              exit={{ opacity:0, x:-20 }} transition={{ duration:0.25 }}>
              <div className="form-header">
                <div className="form-title">Create Account 🎓</div>
                <div className="form-subtitle">Join Virtual Lab GHRCE today</div>
              </div>

              {error   && <div className="error-msg">⚠️ {error}</div>}
              {success && <div className="success-msg">✅ {success}</div>}

              <form onSubmit={handleRegister}>
                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" placeholder="Your full name" required
                    value={registerData.name}
                    onChange={e => setRegisterData({...registerData, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" placeholder="yourname@ghrce.com" required
                    value={registerData.email}
                    onChange={e => setRegisterData({...registerData, email: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input type="password" placeholder="Min 6 characters" required
                    value={registerData.password}
                    onChange={e => setRegisterData({...registerData, password: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Confirm Password</label>
                  <input type="password" placeholder="Repeat your password" required
                    value={registerData.confirm}
                    onChange={e => setRegisterData({...registerData, confirm: e.target.value})} />
                </div>
                <button type="submit" className="btn-submit" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account →'}
                </button>
              </form>

              <div className="form-footer">
                Already have an account?{' '}
                <span onClick={() => switchTab('login')}>Login here</span>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}