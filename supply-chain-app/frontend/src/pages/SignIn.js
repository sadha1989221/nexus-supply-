import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import './SignIn.css';

export default function SignIn() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const { setUser } = useApp();

  const navigate    = useNavigate();

  const validateForm = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid business email address.');
      return false;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return false;
    }
    setError('');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setUser({ name: email.split('@')[0] || 'Operator', email, role: 'Supply Chain Analyst' });
    setLoading(false);
    navigate('/dashboard');
  };

  const handleSocialLogin = async (provider) => {
    setLoading(true);
    setError('');
    // Simulate OAuth Redirect/Popup
    await new Promise(r => setTimeout(r, 1500));
    setUser({ name: 'External Operator', email: `auth.${provider}@nexusflow.ai`, role: 'Global Analyst' });
    setLoading(false);
    navigate('/dashboard');
  };


  return (
    <div className="auth-root">
      {/* Dynamic Background */}
      <div className="auth-bg" style={{ backgroundImage: `url(${process.env.PUBLIC_URL}/auth-bg.png)` }} />
      
      {/* Decorative Overlay Info (Left) */}
      <div className="auth-overlay left-overlay">
        <div className="overlay-block">
          <div className="overlay-dot blue-dot" />
          <div className="overlay-title">GLOBAL NETWORK</div>
          <div className="overlay-sub">Real-time connections</div>
        </div>
        
        {/* Map graphic representation */}
        <div className="map-graphic" />

        <div className="stats-group">
          <div className="stat-item">
            <div className="stat-label">Active Routes</div>
            <div className="stat-val">128</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Shipments</div>
            <div className="stat-val">24,532</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">On-Time Delivery</div>
            <div className="stat-val">89.7<span className="pct">%</span></div>
          </div>
        </div>
      </div>

      {/* Decorative Overlay Info (Right) */}
      <div className="auth-overlay right-overlay">
        <div className="overlay-block">
          <div className="overlay-dot blue-dot right-dot" />
          <div className="overlay-title">LIVE TRACKING</div>
          <div className="overlay-sub">Real-time visibility</div>
        </div>
        
        <div className="stats-group right-stats">
          <div className="stat-item">
            <div className="stat-label">Active Shipments</div>
            <div className="stat-val">1,284</div>
          </div>
          <div className="stats-row">
            <div className="stat-item mini">
              <div className="stat-label">In Transit</div>
              <div className="stat-val">892</div>
            </div>
            <div className="stat-item mini">
              <div className="stat-label">Delivered</div>
              <div className="stat-val">392</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Glass Card */}
      <div className="auth-card">
        <div className="auth-logo">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            {/* Hexagon shape inspired by the image */}
            <path d="M24 2L44 14V34L24 46L4 34V14L24 2Z" fill="none" stroke="#00c3ff" strokeWidth="2"/>
            <path d="M24 7L38 15.5V32.5L24 41L10 32.5V15.5L24 7Z" fill="rgba(0,195,255,0.1)" stroke="#00c3ff" strokeWidth="1.5"/>
            {/* Inner P-like or abstract shape */}
            <path d="M18 18H26C29 18 31 20 31 23C31 26 29 28 26 28H18V34" fill="none" stroke="#00c3ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="24" cy="24" r="2" fill="#00c3ff"/>
          </svg>
        </div>
        
        <h1 className="auth-brand">NEXUS CHAIN<br/><span>SUPPLY</span></h1>
        
        <p className="auth-slogan">
          Intelligent supply chain. Seamless connections.<br/>Limitless possibilities.
        </p>

        {error && <div className="auth-error animate-slide">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">

          <div className="input-wrap">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
            <input 
              type="email" 
              placeholder="Business Email"
              value={email}
              onChange={e => { setEmail(e.target.value); setError(''); }}
              required
            />

          </div>

          <div className="input-wrap">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <input 
              type="password" 
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button type="button" className="eye-btn" title="Toggle Password Visibility">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/>
              </svg>
            </button>
          </div>

          <div className="auth-actions">
            <label className="remember-me">
              <input type="checkbox" />
              <span className="chk-box"></span>
              Remember me
            </label>
            <button type="button" className="forgot-btn">Forgot Password?</button>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? <span className="loader"></span> : (isSignUp ? 'Sign Up' : 'Sign In')}
            {!loading && <span className="arrow">→</span>}
          </button>
        </form>

        <div className="divider">
          <span>or continue with</span>
        </div>

        <div className="social-logins">
          <button type="button" className="social-btn" onClick={() => handleSocialLogin('google')} title="Sign in with Google">
            {/* Google G */}
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          </button>
          <button type="button" className="social-btn" onClick={() => handleSocialLogin('microsoft')} title="Sign in with Microsoft">
            {/* Microsoft Windows Logo */}
            <svg viewBox="0 0 21 21" width="18" height="18">
              <path fill="#f25022" d="M1 1h9v9H1z"/><path fill="#00a4ef" d="M1 11h9v9H1z"/><path fill="#7fba00" d="M11 1h9v9h-9z"/><path fill="#ffb900" d="M11 11h9v9h-9z"/>
            </svg>
          </button>
          <button type="button" className="social-btn sso-btn" onClick={() => handleSocialLogin('sso')} title="Enterprise SSO">

            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            SSO
          </button>
        </div>

        <div className="auth-footer">
          {isSignUp ? (
            <span>Already have an account? <button onClick={() => setIsSignUp(false)}>Sign in</button></span>
          ) : (
            <span>New to Nexus Chain? <button onClick={() => setIsSignUp(true)}>Create an account</button></span>
          )}
        </div>
      </div>
    </div>
  );
}
