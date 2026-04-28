import React from 'react';
import { useApp } from '../context/AppContext';
import './Routes.css';
import RouteDetailsModal from './RouteDetailsModal';

const MODE_ICON = { Sea:'🚢', Air:'✈️', Rail:'🚂', Truck:'🚛' };

export default function Routes() {
  const { routes, shipments } = useApp();
  const [selectedRoute, setSelectedRoute] = React.useState(null);

  return (
    <div className="routes-page animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Route Network</h1>
          <p className="page-sub">Health monitoring across all active corridors</p>
        </div>
      </div>

      <div className="routes-grid">
        {(routes.length ? routes : DEMO_ROUTES).map(r => (
          <RouteCard key={r.id} route={r} onClick={() => setSelectedRoute(r)} />
        ))}
      </div>

      <RouteDetailsModal 
        isOpen={!!selectedRoute}
        route={selectedRoute}
        shipments={shipments}
        onClose={() => setSelectedRoute(null)}
      />
    </div>
  );
}

function RouteCard({ route: r, onClick }) {
  const health = Math.round(r.health_score ?? 85);
  const color  = health >= 75 ? '#00ff9d' : health >= 50 ? '#ffb800' : '#ff3b6b';

  return (
    <div className="route-card clickable" onClick={onClick}>
      <div className="route-card-top">
        <div className="route-mode-icon">{MODE_ICON[r.mode] || '📍'}</div>
        <div className="route-id mono">{r.id}</div>
        <div className="route-health" style={{color}}>
          <svg viewBox="0 0 36 36" width="54" height="54">
            <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="3"/>
            <circle cx="18" cy="18" r="14" fill="none" stroke={color}
              strokeWidth="3"
              strokeDasharray={`${(health/100)*88} 88`}
              strokeLinecap="round"
              transform="rotate(-90 18 18)"
              style={{transition:'stroke-dasharray .6s ease'}}
            />
            <text x="18" y="22" textAnchor="middle" fill={color} fontSize="9" fontFamily="Space Mono" fontWeight="700">
              {health}%
            </text>
          </svg>
        </div>
      </div>

      <div className="route-path">
        <div className="rp-city">{r.from}</div>
        <div className="rp-arrow">──→</div>
        <div className="rp-city">{r.to}</div>
      </div>

      <div className="route-meta-grid">
        <MetaItem label="Mode"     value={r.mode} />
        <MetaItem label="Distance" value={`${(r.distance_km||0).toLocaleString()} km`} />
        <MetaItem label="Base ETA" value={`${r.base_days}d`} />
        <MetaItem label="Active"   value={`${r.active_shipments ?? 0} shipments`} />
      </div>

      <div className="route-footer">
        <div className={`dis-indicator ${r.disruptions ? 'has-dis' : 'clear'}`}>
          {r.disruptions > 0
            ? `⚠️ ${r.disruptions} active disruption${r.disruptions>1?'s':''}`
            : '✅ Route nominal'}
        </div>
      </div>
    </div>
  );
}

function MetaItem({ label, value }) {
  return (
    <div className="meta-item">
      <div className="meta-label">{label}</div>
      <div className="meta-value">{value}</div>
    </div>
  );
}

const DEMO_ROUTES = [
  {id:'R001',from:'Shanghai',to:'Los Angeles',mode:'Sea',distance_km:10900,base_days:18,health_score:92,active_shipments:4,disruptions:0},
  {id:'R002',from:'Los Angeles',to:'Chicago',mode:'Rail',distance_km:3200,base_days:4,health_score:67,active_shipments:3,disruptions:1},
  {id:'R003',from:'Chicago',to:'New York',mode:'Truck',distance_km:1270,base_days:2,health_score:88,active_shipments:2,disruptions:0},
  {id:'R004',from:'Rotterdam',to:'Frankfurt',mode:'Truck',distance_km:650,base_days:1,health_score:45,active_shipments:5,disruptions:2},
  {id:'R005',from:'Singapore',to:'Dubai',mode:'Sea',distance_km:6300,base_days:11,health_score:78,active_shipments:3,disruptions:0},
  {id:'R006',from:'Dubai',to:'London',mode:'Air',distance_km:5500,base_days:1,health_score:95,active_shipments:6,disruptions:0},
  {id:'R007',from:'Mumbai',to:'Rotterdam',mode:'Sea',distance_km:9300,base_days:16,health_score:55,active_shipments:2,disruptions:1},
  {id:'R008',from:'Tokyo',to:'Seattle',mode:'Sea',distance_km:8200,base_days:14,health_score:82,active_shipments:4,disruptions:0},
];
