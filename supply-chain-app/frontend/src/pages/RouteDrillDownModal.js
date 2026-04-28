import React from 'react';
import './DrillDownModal.css';

export default function RouteDrillDownModal({ isOpen, routes, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="drilldown-overlay" onClick={onClose}>
      <div className="drilldown-modal animate-slide" onClick={e => e.stopPropagation()}>
        <div className="dd-header">
          <h2>Monitored Routes</h2>
          <button className="dd-close" onClick={onClose}>✕</button>
        </div>
        
        <div className="dd-body">
          <div className="dd-list">
            {routes.map(r => (
              <div key={r.id} className="dd-item no-click">
                <div className="dd-item-main">
                  <span className="dd-ship-id mono">{r.id}</span>
                  <span className="dd-status-badge on_time">{r.mode}</span>
                </div>
                <div className="dd-item-info">
                  <div style={{fontSize:'1.1rem', fontWeight:700, color:'#fff'}}>{r.from_city} → {r.to_city}</div>
                  <div style={{marginTop:8}}>📏 {r.distance_km} KM · ⏱️ {r.base_days} Days Base</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
