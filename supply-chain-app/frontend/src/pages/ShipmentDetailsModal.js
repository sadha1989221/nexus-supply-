import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import './ShipmentDetailsModal.css';

export default function ShipmentDetailsModal({ isOpen, shipment, onClose }) {
  const { API, formatCurrency, formatDistance, formatWeight } = useApp();

  const [activeTab, setActiveTab] = useState('OVERVIEW');
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const modalBody = document.querySelector('.sd-body');
      if (modalBody) modalBody.scrollTop = 0;
      window.scrollTo(0, 0);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, shipment]);

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch(`${API}/api/shipments/${shipment.id}/weather-analysis`);
      const data = await res.json();
      setAnalysis(data);
    } catch (e) {
      console.error("Analysis error:", e);
    } finally {
      setAnalyzing(false);
    }
  };

  const tabs = ['OVERVIEW', 'TRACKING', 'DOCUMENTS', 'TIMELINE', 'ALERTS', 'ACTIVITY'];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'TRACKING':
        return (
          <div className="sd-tab-panel animate-fade">
            <div className="sd-tracking-map">
              <div className="tracking-status">📡 SIGNAL ACQUIRED: LIVE TELEMETRY</div>
              <div className="tracking-stats-overlay">
                <div className="t-stat"><span>LAT</span><span>29.9792° N</span></div>
                <div className="t-stat"><span>LON</span><span>31.1342° E</span></div>
                <div className="t-stat"><span>SPEED</span><span>18.4 KTS</span></div>
                <div className="t-stat"><span>HEADING</span><span>162° SE</span></div>
              </div>
              <div className="map-placeholder">
                <div className="map-grid"></div>
                <div className="vessel-pulse"></div>
                <div className="map-label">Suez Canal / Great Bitter Lake</div>
              </div>
            </div>
            <div className="sd-card" style={{marginTop:'20px'}}>
              <div className="sd-card-title">Nearby Vessels</div>
              <div className="sd-info-list">
                <div className="sd-info-item"><span>Ever Given II</span><span className="mono">0.4 NM</span></div>
                <div className="sd-info-item"><span>Maersk Kinloss</span><span className="mono">1.2 NM</span></div>
                <div className="sd-info-item"><span>CMA CGM Antoine</span><span className="mono">3.8 NM</span></div>
              </div>
            </div>
          </div>
        );
      case 'DOCUMENTS':
        return (
          <div className="sd-tab-panel animate-fade">
            <div className="sd-card">
              <div className="sd-card-title">Secured Documents</div>
              <div className="sd-doc-list">
                {[
                  { name: 'Bill of Lading', id: 'BL-99283-X', status: 'Verified' },
                  { name: 'Commercial Invoice', id: 'INV-2026-004', status: 'Signed' },
                  { name: 'Packing List', id: 'PL-33928', status: 'Attached' },
                  { name: 'Certificate of Origin', id: 'CO-CN-88', status: 'Pending' },
                ].map(doc => (
                  <div key={doc.id} className="sd-doc-item">
                    <div className="sd-doc-icon">📄</div>
                    <div className="sd-doc-info">
                      <div className="sd-doc-name">{doc.name}</div>
                      <div className="sd-doc-id mono">{doc.id}</div>
                    </div>
                    <div className="sd-doc-status">{doc.status}</div>
                    <button className="sd-doc-dl" onClick={() => alert(`Access Restricted: Please contact ${shipment.supplier} for secure download.`)}>
                      Download
                    </button>
                  </div>
                ))}
              </div>
              <div className="sd-doc-footer">
                🔒 All documents are encrypted with AES-256. For physical copies, contact the <b>Cargo Owner</b>.
              </div>
            </div>
          </div>
        );
      case 'TIMELINE':
        return (
          <div className="sd-tab-panel animate-fade">
             <div className="sd-card">
               <div className="sd-card-title">Operational Lifecycle</div>
               <div className="sd-timeline expanded">
                  {[
                    { label: 'Booking Confirmed', time: '05 Mar 10:15 AM', status: 'done', icon: '🎫' },
                    { label: 'Gate-in Origin', time: '07 Mar 02:40 PM', status: 'done', icon: '🏗️' },
                    { label: 'Vessel Loaded', time: '08 Mar 11:20 AM', status: 'done', icon: '🚢' },
                    { label: 'Departure (On-Time)', time: '09 Mar 09:00 AM', status: 'done', icon: '🌊' },
                    { label: 'Mid-Sea Checkpoint', time: '12 Mar 04:30 PM', status: 'active', icon: '📡' },
                    { label: 'Suez Transit Entry', time: '14 Mar (Expected)', status: 'future', icon: '🚧' },
                    { label: 'Destination Arrival', time: '18 Mar (Estimated)', status: 'future', icon: '🏁' },
                  ].map((evt, i) => (
                    <div key={i} className={`sd-time-node ${evt.status}`}>
                      <div className="sd-time-dot">{evt.status === 'done' ? '✓' : ''}</div>
                      <div className="sd-time-content">
                        <div className="sd-time-city">{evt.label} {evt.icon}</div>
                        <div className="sd-time-sub">{evt.time}</div>
                      </div>
                    </div>
                  ))}
               </div>
             </div>
          </div>
        );
      case 'ALERTS':
        return (
          <div className="sd-tab-panel animate-fade">
            <div className="sd-card">
              <div className="sd-card-title">Disruption Log</div>
              <div className="sd-alerts-history">
                <div className="sd-alert-h-item warning">
                  <div className="sah-head">
                    <span className="sah-type">Weather Warning</span>
                    <span className="sah-time">2h ago</span>
                  </div>
                  <div className="sah-body">Suez Canal reported gusts up to 45 knots. Speed reduced for safety.</div>
                </div>
                <div className="sd-alert-h-item info">
                  <div className="sah-head">
                    <span className="sah-type">Route Optimization</span>
                    <span className="sah-time">12h ago</span>
                  </div>
                  <div className="sah-body">AI suggested 2-knot increase to maintain schedule against currents.</div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'ACTIVITY':
        return (
          <div className="sd-tab-panel animate-fade">
            <div className="sd-card">
              <div className="sd-card-title">Platform Activity</div>
              <div className="sd-activity-list">
                {[
                  { user: 'System AI', action: 'Detected weather risk on route', time: '1h ago' },
                  { user: 'dvft', action: 'Ran weather-analysis satellite scan', time: '3h ago' },
                  { user: 'Ship Captain', action: 'Confirmed vessel telemetry signal', time: '6h ago' },
                  { user: 'Ramesh Patel', action: 'Uploaded Packing List (v2)', time: '1d ago' },
                ].map((act, i) => (
                  <div key={i} className="sd-act-item">
                    <div className="sd-act-avatar">{act.user[0].toUpperCase()}</div>
                    <div className="sd-act-body">
                      <div className="sd-act-text"><b>{act.user}</b> {act.action}</div>
                      <div className="sd-act-time">{act.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      default: // OVERVIEW
        return (
          <div className="sd-main-grid animate-fade">
            <div className="sd-card">
              <div className="sd-card-title">Shipment Information</div>
              <div className="sd-info-list">
                <div className="sd-info-item">
                  <div className="sd-info-label">📦 Cargo Type</div>
                  <div className="sd-info-value">{shipment.cargo}</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">🏢 Supplier</div>
                  <div className="sd-info-value">{shipment.supplier}</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">🏪 Warehouse</div>
                  <div className="sd-info-value">{shipment.warehouse}</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">⚖️ Weight</div>
                  <div className="sd-info-value">{formatWeight(shipment.weight_kg)}</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">📅 Dispatch Date</div>
                  <div className="sd-info-value">{shipment.dispatch_date}</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">🚚 Transport Mode</div>
                  <div className="sd-info-value">{shipment.route_detail?.mode || 'Sea Freight'}</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">📏 Total Distance</div>
                  <div className="sd-info-value">{formatDistance(shipment.route_detail?.distance_km || 5000)}</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">🆔 Container ID</div>
                  <div className="sd-info-value mono">TCLU1234567</div>
                </div>
                <div className="sd-info-item">
                  <div className="sd-info-label">🔖 Booking Ref</div>
                  <div className="sd-info-value mono">BK-987654321</div>
                </div>

              </div>
            </div>

            <div className="sd-card">
              <div className="sd-card-title">Route Progress</div>
              <div className="sd-timeline">
                <div className="sd-time-node completed">
                  <div className="sd-time-dot"></div>
                  <div className="sd-time-content">
                    <div className="sd-time-city">{shipment.route_detail?.from_city}</div>
                    <div className="sd-time-sub">Origin Port</div>
                  </div>
                  <div className="sd-time-meta"><span className="date">{shipment.dispatch_date}</span><span>08:30 AM</span></div>
                </div>
                <div className="sd-time-node active">
                  <div className="sd-time-dot"></div>
                  <div className="sd-time-content">
                    <div className="sd-time-city">At Sea</div>
                    <div className="sd-time-sub">En Route</div>
                  </div>
                  <div className="sd-time-meta"><span className="date">12 Mar 2026</span><span>--:--</span></div>
                </div>
                <div className="sd-time-node">
                  <div className="sd-time-dot pending"></div>
                  <div className="sd-time-content">
                    <div className="sd-time-city">Suez Canal, Egypt</div>
                    <div className="sd-time-sub">In Transit</div>
                  </div>
                  <div className="sd-time-meta"><span className="date">14 Mar 2026</span><span>--:--</span></div>
                </div>
                <div className="sd-time-node">
                  <div className="sd-time-dot pending"></div>
                  <div className="sd-time-content">
                    <div className="sd-time-city">{shipment.route_detail?.to_city}</div>
                    <div className="sd-time-sub">Destination Port</div>
                  </div>
                  <div className="sd-time-meta"><span className="date">16 Mar 2026</span><span>ETA</span></div>
                </div>
              </div>
              <div className="sd-timeline-footer">
                <button className="sd-full-route-btn" onClick={() => setActiveTab('TRACKING')}>View Full Route Map</button>
              </div>
            </div>

            <div className="sd-card">
              <div className="sd-card-title">
                Risk & Insights
                <button className="sd-nav-btn primary" style={{padding:'4px 10px', fontSize:'0.7rem'}} onClick={runAnalysis} disabled={analyzing}>
                  {analyzing ? 'Analyzing...' : 'Scan Conditions'}
                </button>
              </div>
              <div className="sd-risk-alert">
                <div className="sd-ra-head">⚠️ Medium Risk</div>
                <div className="sd-ra-body">Moderate delays possible due to weather conditions in the <span>Suez Canal</span> area.</div>
              </div>
              <div className="sd-insights-list">
                <div className="sd-insight-item"><span>⛅</span><span>Weather conditions stable for next 48h</span></div>
                <div className="sd-insight-item"><span>📉</span><span>Estimated minor delay of 6-12 hours</span></div>
                <div className="sd-insight-item"><span>🛡️</span><span>No major disruptions reported on route</span></div>
              </div>
              {analysis && (
                <div className="sd-risk-alert" style={{marginTop:'20px', background:'rgba(0,210,255,0.05)', borderColor:'rgba(0,210,255,0.2)'}}>
                  <div className="sd-ra-head" style={{color:'var(--accent-cyan)'}}>AI Recommendation</div>
                  <div className="sd-ra-body" style={{color:'#fff'}}>{analysis.recommendation}</div>
                </div>
              )}
              <button className="sd-full-route-btn" style={{marginTop:'20px', color:'#00d2ff', borderColor:'#00d2ff44'}} onClick={() => setActiveTab('ALERTS')}>
                View Route Intelligence →
              </button>
            </div>
          </div>
        );
    }
  };

  if (!isOpen || !shipment) return null;

  return (
    <div className="sd-overlay" onClick={onClose}>
      <div className="sd-modal" onClick={e => e.stopPropagation()}>
        <div className="sd-nav-top">
          <div className="sd-breadcrumb">
            <button className="sd-back-btn" onClick={onClose}>← Back</button>
            <span>Dashboard / Shipments / <span className="white">{shipment.id}</span></span>
          </div>
          <div className="sd-nav-actions">
            <button className="sd-nav-btn">Export</button>
            <button className="sd-nav-btn primary">Share</button>
            <button className="sd-close-final" onClick={onClose}>×</button>
          </div>
        </div>

        <div className="sd-hero">
          <div className="sd-hero-main">
            <div className="sd-hero-icon-box">🚢</div>
            <div className="sd-hero-text">
              <div className="sd-id-tag">{shipment.id}</div>
              <h1>{shipment.cargo} <span className="sd-status-pill">In Transit</span></h1>
              <div className="sd-h-label" style={{marginTop:'8px'}}>
                {shipment.route_detail?.from_city} 
                <span style={{margin:'0 15px', opacity:0.3}}>● ─ ─ ─ 🚢 ─ ─ ─ ●</span> 
                {shipment.route_detail?.to_city}
              </div>
            </div>
          </div>
          <div className="sd-hero-metrics">
            <div className="sd-h-metric"><span className="sd-h-label">Value</span><span className="sd-h-value">{formatCurrency(shipment.value_usd)}</span></div>
            <div className="sd-h-metric"><span className="sd-h-label">Weight</span><span className="sd-h-value">{formatWeight(shipment.weight_kg)}</span></div>
            <div className="sd-h-metric"><span className="sd-h-label">ETA</span><span className="sd-h-value" style={{color:'#00ff9d'}}>{shipment.eta_days} days</span></div>

            <div className="sd-h-metric">
              <span className="sd-h-label">Risk Level</span>
              <div className={`sd-risk-badge ${(shipment.delay_risk || 'LOW').toLowerCase()}`}>{shipment.delay_risk || 'LOW'}</div>
            </div>
          </div>
        </div>

        <div className="sd-tabs">
          {tabs.map(t => (
            <div key={t} className={`sd-tab ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>{t}</div>
          ))}
        </div>

        <div className="sd-body">{renderTabContent()}</div>

        <div className="sd-contact-footer">
          <div className="sd-c-group">
            <h4>Supplier Contact</h4>
            <div className="sd-c-name">Ramesh Patel</div>
            <div className="sd-c-company">{shipment.supplier}</div>
            <div className="sd-c-info">
              <span>📞 {shipment.sender_phone || '+91 98765 43210'}</span>
              <span>✉️ contact@{shipment.supplier?.toLowerCase().replace(/\s/g,'')}.com</span>
            </div>
          </div>
          <div className="sd-c-group">
            <h4>Logistics Provider</h4>
            <div className="sd-c-name">Oceanic Logistics</div>
            <div className="sd-c-company">Primary Carrier</div>
            <div className="sd-c-info"><span>📞 +65 9876 5432</span><span>✉️ ops@oceanic.com</span></div>
          </div>
          <div className="sd-c-group">
            <h4>Customer Support</h4>
            <div className="sd-c-name">NexusFlow Helpdesk</div>
            <div className="sd-c-info" style={{marginTop:'10px'}}>
              <span>📞 <b>+44 20 7946 0958</b></span>
              <span>✉️ <b>support@nexusflow.com</b></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
