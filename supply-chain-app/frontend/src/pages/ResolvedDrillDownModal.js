import React, { useEffect, useState } from 'react';
import './DrillDownModal.css';

export default function ResolvedDrillDownModal({ isOpen, onClose, API }) {
  const [resolved, setResolved] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetch(`${API}/api/disruptions/resolved`)
        .then(r => r.json())
        .then(data => {
          setResolved(data.disruptions || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isOpen, API]);

  if (!isOpen) return null;

  return (
    <div className="drilldown-overlay" onClick={onClose}>
      <div className="drilldown-modal animate-slide" onClick={e => e.stopPropagation()}>
        <div className="dd-header">
          <h2>Resolved Disruptions</h2>
          <button className="dd-close" onClick={onClose}>✕</button>
        </div>
        
        <div className="dd-body">
          {loading ? (
            <div className="dd-empty">Fetching resolved archive...</div>
          ) : resolved.length === 0 ? (
            <div className="dd-empty">No disruptions resolved in the current session.</div>
          ) : (
            <div className="dd-list">
              {resolved.map(d => (
                <div key={d.id} className="dd-item no-click resolved-item">
                  <div className="dd-item-main">
                    <span className="dd-ship-id mono" style={{color:'#00ff9d'}}>{d.id}</span>
                    <span className="dd-status-badge on_time">RESOLVED</span>
                  </div>
                  <div className="dd-item-info">
                    <div style={{color:'#fff', fontWeight:600}}>{d.label}</div>
                    <div>📍 {d.location}</div>
                  </div>
                  <div className="resolved-meta">
                    Cleaned up at: {new Date(d.detected_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
