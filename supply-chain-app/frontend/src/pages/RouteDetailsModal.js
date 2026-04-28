import React from 'react';
import './RouteDetailsModal.css';

export default function RouteDetailsModal({ isOpen, route, onClose, shipments }) {
  if (!isOpen || !route) return null;

  const activeOnRoute = shipments.filter(s => s.route_id === route.id || (s.route_detail?.from_city === route.from_city && s.route_detail?.to_city === route.to_city));

  return (
    <div className="rd-overlay" onClick={onClose}>
      <div className="rd-modal animate-slide" onClick={e => e.stopPropagation()}>
        <div className="rd-header">
          <div className="rd-title-wrap">
            <span className="rd-icon">🗺️</span>
            <div>
              <h2>Route {route.id}</h2>
              <p>{route.from_city} → {route.to_city}</p>
            </div>
          </div>
          <button className="rd-close" onClick={onClose}>✕</button>
        </div>

        <div className="rd-body">
          <div className="rd-grid">
            <div className="rd-stat">
              <label>Mode</label>
              <div className="rd-val">{route.mode}</div>
            </div>
            <div className="rd-stat">
              <label>Health Score</label>
              <div className="rd-val" style={{color: route.health_score > 70 ? '#00ff9d' : '#ff3b6b'}}>{route.health_score}%</div>
            </div>
            <div className="rd-stat">
              <label>Distance</label>
              <div className="rd-val">{route.distance_km?.toLocaleString()} KM</div>
            </div>
            <div className="rd-stat">
              <label>Base Duration</label>
              <div className="rd-val">{route.base_days} Days</div>
            </div>
          </div>

          <div className="rd-section">
            <h3>📦 Active Shipments on this Corridor ({activeOnRoute.length})</h3>
            {activeOnRoute.length === 0 ? (
              <div className="rd-empty">No active consignments currently traversing this route.</div>
            ) : (
              <div className="rd-ship-list">
                {activeOnRoute.map(s => (
                  <div key={s.id} className="rd-ship-item">
                    <span className="mono">{s.id}</span>
                    <span>{s.cargo}</span>
                    <span className={`status-tag ${s.status?.toLowerCase()}`}>{s.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rd-section">
            <h3>📉 Route Analytics</h3>
            <div className="rd-analytics">
              <div className="an-item">
                <span className="an-lbl">Avg. Transit Delay</span>
                <span className="an-val">+{route.disruptions * 4}h</span>
              </div>
              <div className="an-item">
                <span className="an-lbl">Risk Factors</span>
                <span className="an-val">{route.disruptions > 0 ? 'Congestion, Weather' : 'None Detected'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
