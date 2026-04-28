import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

import heroDashboard from '../assets/hero-dashboard.png';
import operationalMapBg from '../assets/operational-map.jpg';
import './Dashboard.css';
import AutoEscalationModal from './AutoEscalationModal';
import DrillDownModal from './DrillDownModal';
import ShipmentDetailsModal from './ShipmentDetailsModal';
import JoinFleetModal from './JoinFleetModal';
import RouteDrillDownModal from './RouteDrillDownModal';
import ResolvedDrillDownModal from './ResolvedDrillDownModal';
import { useNavigate } from 'react-router-dom';
import './DrillDownModal.css';
import './ShipmentDetailsModal.css';
import './JoinFleetModal.css';

const DEMO_TREND = [
  {day:'Mon',on_time:82,disruptions:4},
  {day:'Tue',on_time:78,disruptions:7},
  {day:'Wed',on_time:85,disruptions:3},
  {day:'Thu',on_time:71,disruptions:9},
  {day:'Fri',on_time:88,disruptions:2},
  {day:'Sat',on_time:80,disruptions:5},
  {day:'Sun',on_time:84,disruptions:3},
];

export default function Dashboard() {
  const { 
    dashboard, disruptions, loading, API, shipments, routes,
    localization, setCountry, formatCurrency, formatDistance,
    theme, toggleTheme, isMuted, toggleMute
  } = useApp();



  const navigate = useNavigate();
  const [scanning, setScanning] = React.useState(false);
  const [scanResult, setScanResult] = React.useState(null);
  const [escData, setEscData] = React.useState(null);
  const [drillDown, setDrillDown] = React.useState({ open: false, title: '', shipments: [] });
  const [selectedShipment, setSelectedShipment] = React.useState(null);
  const [showJoinFleet, setShowJoinFleet] = React.useState(false);
  const [showRoutes, setShowRoutes] = React.useState(false);
  const [showResolved, setShowResolved] = React.useState(false);

  // Dummy sparkline data
  const genSpark = () => Array.from({length: 10}, (_, i) => ({ val: 50 + Math.random() * 40 }));
  const [kpiTrends] = React.useState({
    ontime: genSpark(),
    disruptions: genSpark(),
    delay: genSpark(),
    routes: genSpark(),
    ai: genSpark(),
    cost: genSpark(),
    resolved: genSpark()
  });

  
  const m     = dashboard?.metrics || {
    active_shipments: 24,
    on_time_pct: 82,
    disruptions_active: 4,
    avg_delay_hours: 1.2,
    routes_monitored: 8,
    ai_recommendations: 12,
    cost_at_risk_usd: 1200000,
    disruptions_resolved_today: 7
  };
  const trend = dashboard?.trend || DEMO_TREND;

  const active = useMemo(() =>
    (disruptions || []).filter(d=>d.status==='ACTIVE').slice(0,5), [disruptions]);

  if (loading && !dashboard) {
    return (
      <div className="dash-loader-container">
        <div className="dash-loader">
          <div className="loader-orbit">
            <div className="loader-planet" />
          </div>
          <h3>Connecting to Fleet Intelligence...</h3>
          <p>Synchronizing global route data and AI insights</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard animate-fade">
      <div className="dashboard-content">
        
        {/* ── Hero Banner ── */}
        <div className="dashboard-hero" style={{backgroundImage:`url(${heroDashboard})`}}>
          <div className="hero-content">
            <div className="hero-text">
              <h1 className="page-title">Operations Dashboard</h1>
              <p className="page-sub">Real-time global supply chain intelligence</p>
            </div>
            <div className="hero-actions">
              <button 
                className="join-fleet-btn"
                onClick={() => setShowJoinFleet(true)}
              >
              🛸 Join the Fleet
              </button>

              <button className="theme-toggle" onClick={toggleTheme} title="Toggle Dark/Light Mode">
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>

              <button className={`theme-toggle ${isMuted ? 'muted' : ''}`} onClick={toggleMute} title={isMuted ? 'Unmute Alerts' : 'Mute Alerts'}>
                {isMuted ? '🔈' : '🔊'}
              </button>

              <div className="country-selector">


                <span className="cs-label">Region:</span>
                <select 
                  value={localization.country} 
                  onChange={(e) => setCountry(e.target.value)}
                  className="cs-select"
                >
                  <option value="USA">🇺🇸 USA ($, Mi, Lb)</option>
                  <option value="EU">🇪🇺 EU (€, Km, Kg)</option>
                  <option value="UK">🇬🇧 UK (£, Mi, Kg)</option>
                  <option value="IND">🇮🇳 IND (₹, Km, Kg)</option>
                  <option value="JPN">🇯🇵 JPN (¥, Km, Kg)</option>
                  <option value="CHN">🇨🇳 CHN (¥, Km, Kg)</option>
                </select>
              </div>
            </div>

            <div className="hero-stats">
              <div 
                className="hero-stat clickable" 
                onClick={() => setDrillDown({ open: true, title: 'Active Shipments', shipments: shipments })}
              >
                <div className="hero-stat-val">{m?.active_shipments ?? 24}</div>
                <div className="hero-stat-lbl">Active Shipments</div>
                <div className="stat-hint">Click to view all</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-val">{m?.on_time_pct ?? 82}%</div>
                <div className="hero-stat-lbl">On-Time Rate</div>
              </div>
              <div className="live-badge"><span className="live-dot" /> LIVE</div>
            </div>
          </div>
        </div>

        {/* Satellite Scan Results Removed */}

        {/* KPI grid */}
        <div className="kpi-grid">
          <KPI 
            label="Active Shipments"     
            value={m?.active_shipments ?? 24}     
            accent="cyan"   
            icon="📦" 
            trendHint={`↑ ${((m?.active_shipments || 24) * 0.12).toFixed(1)}% vs 24h`}
            onClick={() => setDrillDown({ open: true, title: 'Active Shipments', shipments: shipments })}
          />
          <KPI 
            label="On-Time Delivery"     
            value={`${m?.on_time_pct??82}%`}       
            accent="green"  
            icon="✅" 
            trendData={kpiTrends.ontime}
            trendHint={m?.on_time_pct > 80 ? "↑ 2.4% vs 24h" : "↓ 1.2% vs 24h"}
            onClick={() => setDrillDown({ open: true, title: 'On-Time Shipments', shipments: shipments.filter(s => s.status === 'ON_TIME') })}
          />
          <KPI 
            label="Active Disruptions"   
            value={m?.disruptions_active ?? 4}     
            accent="red"    
            icon="⚠️" 
            trendData={kpiTrends.disruptions}
            trendHint={m?.disruptions_active > 5 ? "↑ 15% Risk" : "↓ 5.2% Recovery"}
            onClick={() => setDrillDown({ open: true, title: 'Shipments At Risk', shipments: shipments.filter(s => s.status === 'DELAYED' || s.status === 'AT_RISK') })}
          />
          <KPI 
            label="Avg Delay (hrs)"      
            value={m?.avg_delay_hours ?? '--'}      
            accent="amber"  
            icon="⏱️" 
            trendData={kpiTrends.delay}
            trendHint="Calculated from real-time GPS"
            onClick={() => setDrillDown({ open: true, title: 'Delayed Shipments', shipments: shipments.filter(s => s.status === 'DELAYED') })}
          />
          <KPI 
            label="Routes Monitored"     
            value={m?.routes_monitored ?? 8}       
            accent="purple" 
            icon="🗺️" 
            trendData={kpiTrends.routes}
            trendHint="Active satellite coverage"
            onClick={() => setShowRoutes(true)}
          />
          <KPI 
            label="AI Recommendations"   
            value={m?.ai_recommendations ?? 12}    
            accent="cyan"   
            icon="🤖" 
            trendData={kpiTrends.ai}
            trendHint="High confidence (92%)"
            onClick={() => navigate('/ai')}
          />
          <KPI 
            label="Cost At Risk"         
            value={formatCurrency(m?.cost_at_risk_usd ?? 1200000)} 
            accent="amber" 
            icon="💰" 
            trendData={kpiTrends.cost}
            trendHint={`Market Delta: $${((m?.cost_at_risk_usd || 1200000) * 0.05 / 1000).toFixed(1)}k`}
            onClick={() => setDrillDown({ open: true, title: 'High Cost At Risk', shipments: shipments.filter(s => s.status === 'DELAYED' || s.status === 'AT_RISK') })}
          />
          <KPI 
            label="Resolved Today"       
            value={m?.disruptions_resolved_today??7}  
            accent="green" 
            icon="✔️" 
            trendData={kpiTrends.resolved}
            trendHint="↑ 20% Recovery efficiency"
            onClick={() => setShowResolved(true)}
          />

        </div>


        {/* Operational Global Map Section */}
        <DashboardMiniMap navigate={navigate} />


        {/* Charts row */}
        <div className="charts-row">
          <div className="chart-card">
            <div className="chart-title">On-Time Performance (7d)</div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={trend}>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="day" stroke="#3d5a7a" tick={{fontSize:11}} />
                <YAxis domain={[50,100]} stroke="#3d5a7a" tick={{fontSize:11}} />
                <Tooltip contentStyle={{background:'#0a1628',border:'1px solid rgba(0,210,255,0.2)',borderRadius:8,fontSize:12}} />
                <Line type="monotone" dataKey="on_time" stroke="#00d2ff" strokeWidth={2} dot={{fill:'#00d2ff',r:3}} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <div className="chart-title">Daily Disruptions (7d)</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={trend}>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="day" stroke="#3d5a7a" tick={{fontSize:11}} />
                <YAxis stroke="#3d5a7a" tick={{fontSize:11}} />
                <Tooltip contentStyle={{background:'#0a1628',border:'1px solid rgba(0,210,255,0.2)',borderRadius:8,fontSize:12}} />
                <Bar dataKey="disruptions" fill="#ff3b6b" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>


      <AutoEscalationModal 
        isOpen={!!escData} 
        shipment={escData} 
        onClose={() => setEscData(null)} 
      />

      <DrillDownModal 
        isOpen={drillDown.open}
        title={drillDown.title}
        shipments={drillDown.shipments}
        onClose={() => setDrillDown({ ...drillDown, open: false })}
        onSelectShipment={(s) => setSelectedShipment(s)}
      />

      <ShipmentDetailsModal 
        isOpen={!!selectedShipment}
        shipment={selectedShipment}
        onClose={() => setSelectedShipment(null)}
      />

      <JoinFleetModal 
        isOpen={showJoinFleet}
        onClose={() => setShowJoinFleet(false)}
        API={API}
      />

      <RouteDrillDownModal 
        isOpen={showRoutes}
        routes={routes}
        onClose={() => setShowRoutes(false)}
      />

      <ResolvedDrillDownModal 
        isOpen={showResolved}
        onClose={() => setShowResolved(false)}
        API={API}
      />
    </div>
  );
}

function KPI({ label, value, accent, icon, onClick, trendData, trendHint }) {
  const colorMap = {
    cyan: '#00d2ff',
    green: '#00ff9d',
    red: '#ff3b6b',
    amber: '#ffb800',
    purple: '#a78bfa'
  };
  const color = colorMap[accent] || '#00d2ff';

  return (
    <div className={`kpi kpi-${accent} clickable animate-slide`} onClick={onClick}>
      <div className="kpi-header">
        <div className="kpi-icon">{icon}</div>
        <div className="kpi-label">{label}</div>
      </div>
      <div className="kpi-body">
        <div className="kpi-value">{value}</div>
        <div className="kpi-sparkline">
          <ResponsiveContainer width="100%" height={40}>
            <AreaChart data={trendData || []}>
              <defs>
                <linearGradient id={`grad-${accent}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={color} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <Area 
                type="monotone" 
                dataKey="val" 
                stroke={color} 
                strokeWidth={1.5} 
                fillOpacity={1} 
                fill={`url(#grad-${accent})`} 
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="kpi-footer">
        <span className="kpi-trend-hint">{trendHint || '稳定 Stable'}</span>
      </div>
    </div>
  );
}


function DisruptionRow({ d }) {
  const pct = Math.round(d.severity * 100);
  return (
    <div className="dis-row" style={{'--dis-color': d.color}}>
      <div className="dis-badge" style={{background: `${d.color}22`, color: d.color, borderColor: `${d.color}44`}}>
        {d.type}
      </div>
      <div className="dis-body">
        <div className="dis-label">{d.label} <span className="dis-id mono">{d.id}</span></div>
        <div className="dis-loc">{d.location}</div>
        <div className="dis-rec">💡 {d.recommendation}</div>
      </div>
      <div className="dis-right">
        <div className="sev-bar">
          <div className="sev-fill" style={{width:`${pct}%`, background: d.color}} />
        </div>
        <div className="dis-meta">{pct}% severity · {d.delay_hours}h delay</div>
      </div>
    </div>
  );
}

function Loader() {
  return <div style={{padding:40,textAlign:'center',color:'var(--text-muted)'}}>
    <div style={{width:32,height:32,border:'2px solid var(--border)',borderTopColor:'var(--accent-cyan)',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 12px'}}/>
    Loading dashboard…
  </div>;
}

function DashboardMiniMap({ navigate }) {
  const canvasRef = React.useRef(null);
  
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;
    
    // Mini-routes and ships for the dashboard (relative coordinates)
    const routes = [
      { from: [50, 80], to: [200, 250], col: '#ff3b6b' },
      { from: [300, 100], to: [100, 280], col: '#00d2ff' },
      { from: [500, 150], to: [600, 300], col: '#00ff9d' },
      { from: [700, 50], to: [400, 200], col: '#ffb800' }
    ];
    
    const ships = routes.map(r => ({ ...r, t: Math.random(), s: 0.001 + Math.random() * 0.002 }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw dark map grid
      ctx.strokeStyle = 'rgba(0, 210, 255, 0.04)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < canvas.width; i += 50) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
      }
      for (let i = 0; i < canvas.height; i += 50) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
      }

      routes.forEach(r => {
        ctx.beginPath();
        ctx.moveTo(r.from[0], r.from[1]);
        ctx.quadraticCurveTo((r.from[0]+r.to[0])/2, (r.from[1]+r.to[1])/2 - 60, r.to[0], r.to[1]);
        ctx.strokeStyle = r.col + '22';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      ships.forEach((s, idx) => {
        s.t += s.s;
        if (s.t > 1) s.t = 0;
        
        const mt = 1 - s.t;
        const cp = [(s.from[0]+s.to[0])/2, (s.from[1]+s.to[1])/2 - 60];
        const px = mt*mt*s.from[0] + 2*mt*s.t*cp[0] + s.t*s.t*s.to[0];
        const py = mt*mt*s.from[1] + 2*mt*s.t*cp[1] + s.t*s.t*s.to[1];

        // Glow
        const g = ctx.createRadialGradient(px, py, 0, px, py, 15);
        g.addColorStop(0, s.col + '55');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, 15, 0, Math.PI*2); ctx.fill();

        // Ship dot
        ctx.fillStyle = s.col;
        ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI*2); ctx.fill();

        // High-tech labels
        ctx.font = '700 8px monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillText(`TRK-${3000+idx}`, px + 10, py - 3);
        ctx.font = '500 7px sans-serif';
        ctx.fillStyle = s.col;
        ctx.fillText('LIVE POSTURE', px + 10, py + 5);
      });

      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="section-card map-portal-section animate-slide">
      <div className="section-header">
        <div className="sh-left">
          <h2 className="section-title">🌍 Global Fleet Intelligence</h2>
          <p className="section-sub">Real-time telemetry across active global routes</p>
        </div>
        <button className="view-all-btn" onClick={() => navigate('/worldmap')}>
          Enter Command Map 🛰️
        </button>
      </div>
      
      <div 
        className="dashboard-mini-map" 
        onClick={() => navigate('/worldmap')} 
        style={{ 
          height: 320, 
          backgroundImage: `url(${operationalMapBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          cursor: 'pointer'
        }}
      >
        <canvas 
          ref={canvasRef} 
          width={900} 
          height={320} 
          style={{ width: '100%', height: '100%', opacity: 0.4 }} 
        />
        <div className="map-glass-overlay">
          <div className="map-status-badge">📡 LIVE TELEMETRY ACTIVE</div>
          <div className="map-stats-mini">
            <div className="msm-item"><span>Vessels:</span> <span>42</span></div>
            <div className="msm-item"><span>Aircraft:</span> <span>18</span></div>
            <div className="msm-item"><span>In-Transit:</span> <span className="green">89%</span></div>
          </div>
          <div className="map-view-hint">Click to launch Full-Screen Tracking →</div>
        </div>
      </div>
    </div>
  );
}

