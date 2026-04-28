import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import ProfileModal from './ProfileModal';
import './Layout.css';
import './ProfileModal.css';

const NAV = [
  { to:'/dashboard',   label:'Dashboard',    icon: <IconGrid/> },
  { to:'/shipments',   label:'Shipments',    icon: <IconBox/> },
  { to:'/routes',      label:'Routes',       icon: <IconRoute/> },
  { to:'/disruptions', label:'Disruptions',  icon: <IconAlert/> },
  { to:'/analytics',   label:'Analytics',    icon: <IconChart/> },
  { to:'/ai',          label:'AI Assistant',  icon: <IconAI/> },
  { to:'/worldmap',    label:'World Map',    icon: <IconMap/> },
  { to:'/community',   label:'Community',    icon: <IconUsers/> },
];

export default function Layout() {
  const { user, setUser, wsConnected, liveAlerts, simulateDisruption } = useApp();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [alertOpen, setAlertOpen]  = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  if (!user) { navigate('/signin'); return null; }

  const pages   = ['/dashboard','/shipments','/routes','/disruptions','/analytics','/ai','/worldmap', '/community'];
  const curIdx  = pages.indexOf(location.pathname);

  const goBack  = () => { if (curIdx > 0) navigate(pages[curIdx-1]); };
  const goFwd   = () => { if (curIdx < pages.length-1) navigate(pages[curIdx+1]); };

  return (
    <div className={`layout ${collapsed ? 'collapsed' : ''}`}>
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
            <polygon points="18,2 33,10 33,26 18,34 3,26 3,10" fill="none" stroke="#00d2ff" strokeWidth="1.5"/>
            <polygon points="18,8 27,13 27,23 18,28 9,23 9,13" fill="rgba(0,210,255,0.15)" stroke="#00d2ff" strokeWidth="1"/>
            <circle cx="18" cy="18" r="3" fill="#00d2ff"/>
          </svg>
          {!collapsed && <span className="sidebar-brand">NEXUSFLOW</span>}
        </div>

        <nav className="sidebar-nav">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} className={({isActive}) => `nav-item ${isActive?'active':''}`}>
              <span className="nav-icon">{n.icon}</span>
              {!collapsed && <span className="nav-label">{n.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {!collapsed && (
            <div className="sidebar-globe-container animate-fade">
              <div className="globe-glow" />
              <div className="mini-globe">
                <svg viewBox="0 0 100 100" className="globe-svg">
                  <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(0, 210, 255, 0.2)" strokeWidth="0.5" />
                  <path d="M50 2 A48 48 0 0 1 50 98" fill="none" stroke="rgba(0, 210, 255, 0.1)" strokeWidth="0.5" />
                  <path d="M2 50 A48 48 0 0 1 98 50" fill="none" stroke="rgba(0, 210, 255, 0.1)" strokeWidth="0.5" />
                  <circle cx="50" cy="50" r="2" fill="#00d2ff" className="globe-ping" />
                </svg>
              </div>
              <div className="globe-label">LIVE TRACKING ACTIVE</div>
            </div>
          )}
          <div className="ws-badge">
            <span className={`ws-dot ${wsConnected?'on':'off'}`} />
            {!collapsed && <span>{wsConnected ? 'Live' : 'Offline'}</span>}
          </div>
          <button className="collapse-btn" onClick={()=>setCollapsed(c=>!c)} title="Toggle sidebar">
            {collapsed ? <IconChevRight/> : <IconChevLeft/>}
          </button>
        </div>

      </aside>

      {/* ── Main ── */}
      <div className="main-area">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-left">
            {/* Back / Forward arrows */}
            <button className="nav-arrow" onClick={goBack}  disabled={curIdx<=0}            title="Previous page">←</button>
            <button className="nav-arrow" onClick={goFwd}   disabled={curIdx>=pages.length-1} title="Next page">→</button>
            <div className="page-breadcrumb">
              <span className="breadcrumb-root">NexusFlow</span>
              <span className="breadcrumb-sep">/</span>
              <span className="breadcrumb-cur">{NAV.find(n=>n.to===location.pathname)?.label}</span>
            </div>
          </div>

          <div className="topbar-right">
            {/* Notifications and Simulation removed as requested */}

            {/* User */}
            <div className="user-chip clickable" onClick={() => setShowProfile(true)}>
              {user.avatar ? (
                <img src={user.avatar} alt="User" className="user-avatar-img" />
              ) : (
                <div className="user-avatar">{(user.name[0]||'?').toUpperCase()}</div>
              )}
              <div className="user-info">
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
            </div>

            <button className="sign-out-btn" onClick={()=>{setUser(null); navigate('/signin');}} title="Sign out">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </div>
        </header>

        {/* Alert dropdown */}
        {alertOpen && (
          <div className="alert-dropdown animate-slide">
            <div className="ad-header">
              <span>Live Alerts</span>
              <button onClick={()=>setAlertOpen(false)}>✕</button>
            </div>
            {liveAlerts.length === 0
              ? <div className="ad-empty">No recent alerts</div>
              : liveAlerts.map(a => (
                <div key={a.id} className="ad-item" style={{borderLeftColor: a.color}}>
                  <div className="ad-title">{a.label}</div>
                  <div className="ad-loc">{a.location}</div>
                  <div className="ad-meta">{a.delay_hours}h delay · {a.affected_shipments} shipments</div>
                </div>
              ))
            }
          </div>
        )}

        {/* Page tabs */}
        <div className="page-tabs">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} className={({isActive})=>`page-tab ${isActive?'active':''}`}>
              {n.label}
            </NavLink>
          ))}
        </div>

        {/* Content */}
        <main className="content">
          <Outlet />
        </main>
      </div>

      <ProfileModal 
        isOpen={showProfile}
        user={user}
        onSave={(updated) => setUser(updated)}
        onClose={() => setShowProfile(false)}
      />
    </div>
  );
}

/* ── SVG Icons ─────────────────────────────────────────────────────────── */
function IconGrid()  { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>; }
function IconBox()   { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>; }
function IconRoute() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="5" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 12h8a4 4 0 0 0 4-4"/><path d="M7 12h8a4 4 0 0 1 4 4"/></svg>; }
function IconAlert() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>; }
function IconChart() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>; }
function IconChevLeft()  { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>; }
function IconChevRight() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>; }

// AI icon added separately
function IconAI() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 8v4l3 3"/><circle cx="19" cy="5" r="3" fill="currentColor" stroke="none"/></svg>; }

function IconMap() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>; }
function IconUsers() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>; }
