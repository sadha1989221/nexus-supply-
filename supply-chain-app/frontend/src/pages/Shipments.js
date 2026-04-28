import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import bgLogistics from '../assets/bg-logistics.png';
import './Shipments.css';
import ShipmentDetailsModal from './ShipmentDetailsModal';
import { useNavigate } from 'react-router-dom';

const STATUS_COLOR = { ON_TIME:'#00ff9d', DELAYED:'#ff3b6b', AT_RISK:'#ffb800', UNKNOWN:'#7a9bbf' };
const RISK_COLOR = { LOW:'#00ff9d', MEDIUM:'#ffb800', HIGH:'#ff3b6b' };

export default function Shipments() {
  const { shipments, routes, loading, error, fetchAll } = useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedShipment, setSelectedShipment] = useState(null);
  
  // Advanced filters state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dateRange, setDateRange] = useState('ALL');
  const [selectedRoute, setSelectedRoute] = useState('ALL');
  const [selectedRisk, setSelectedRisk] = useState('ALL');

  const filtered = useMemo(() => {
    let s = shipments;
    if (filter !== 'ALL') s = s.filter(x => x.status === filter);
    if (selectedRoute !== 'ALL') s = s.filter(x => x.route_id === selectedRoute);

    if (selectedRisk !== 'ALL') s = s.filter(x => x.delay_risk === selectedRisk);
    
    if (dateRange !== 'ALL') {
      const now = new Date();
      const cutoff = new Date();
      if (dateRange === 'LAST_7_DAYS') cutoff.setDate(now.getDate() - 7);
      if (dateRange === 'LAST_14_DAYS') cutoff.setDate(now.getDate() - 14);
      s = s.filter(x => x.dispatch_date && new Date(x.dispatch_date) >= cutoff);
    }

    if (search) {
      const q = search.toLowerCase();
      s = s.filter(x =>
        (x.id || '').toLowerCase().includes(q) ||
        (x.cargo || '').toLowerCase().includes(q) ||
        (x.supplier || '').toLowerCase().includes(q) ||
        (x.warehouse || '').toLowerCase().includes(q) ||
        (x.route_detail?.from_city || '').toLowerCase().includes(q) ||
        (x.route_detail?.to_city || '').toLowerCase().includes(q)
      );
    }
    return s;
  }, [shipments, filter, search, dateRange, selectedRoute, selectedRisk]);

  const counts = useMemo(() => ({
    ALL:     shipments.length,
    ON_TIME: shipments.filter(x=>x.status==='ON_TIME').length,
    DELAYED: shipments.filter(x=>x.status==='DELAYED').length,
    AT_RISK: shipments.filter(x=>x.status==='AT_RISK').length,
  }), [shipments]);

  return (
    <div className="shipments animate-fade">
      {/* ── Hero Banner with logistics image ── */}
      <div className="shipments-hero">
        <div className="hero-bg" style={{backgroundImage:`url(${bgLogistics})`}} />
        <div className="shipments-hero-content">
          <div>
            <h1>Shipment Tracker</h1>
            <p>Monitor all active consignments in real-time</p>
          </div>
          <div className="hero-badges">
            <div className="hero-badge-item">
              <div className="hb-val">{counts.ALL}</div>
              <div className="hb-lbl">Total</div>
            </div>
            <div className="hero-badge-item">
              <div className="hb-val" style={{color:'#00ff9d'}}>{counts.ON_TIME}</div>
              <div className="hb-lbl">On Time</div>
            </div>
            <div className="hero-badge-item">
              <div className="hb-val" style={{color:'#ff3b6b'}}>{counts.DELAYED}</div>
              <div className="hb-lbl">Delayed</div>
            </div>
            <button className="btn-secondary" onClick={fetchAll} disabled={loading} style={{display:'flex',alignItems:'center',gap:'8px',padding:'9px 16px',fontSize:'.78rem'}}>
              {loading ? <div className="spinner"/> : '↻'} {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>


      {error && (
        <div className="error-banner animate-fade">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <div>
            <strong>Error Loading Data</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filter-bar">
        <div className="filter-tabs">
          {['ALL','ON_TIME','DELAYED','AT_RISK'].map(f => (
            <button key={f} className={`filter-btn ${filter===f?'active':''} filter-${f.toLowerCase()}`}
              onClick={()=>setFilter(f)}>
              {f.replace('_',' ')} <span className="filter-count">{counts[f]}</span>
            </button>
          ))}
        </div>
        
        <div className="search-actions">
          <div className="search-wrap">
            <svg className="s-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input placeholder="Search ID, Supplier, Warehouse…" value={search} onChange={e=>setSearch(e.target.value)} />
            {search && <button className="clear-search" onClick={() => setSearch('')}>×</button>}
          </div>
          <button className={`adv-filter-btn ${drawerOpen ? 'active' : ''}`} onClick={() => setDrawerOpen(true)}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
            </svg>
            Filters {(dateRange !== 'ALL' || selectedRoute !== 'ALL' || selectedRisk !== 'ALL') && <span className="filter-dot"/>}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="ship-table">
            <thead>
              <tr>
                <th>ID</th><th>Supplier</th><th>Warehouse</th><th>Cargo</th><th>Route</th>
                <th>Progress</th><th>ETA (days)</th><th>Risk</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && shipments.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{padding: '60px 0'}}>
                    <div className="loading-state">
                      <div className="spinner large"></div>
                      <p>Loading shipments...</p>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{padding: '60px 0'}}>
                    <div className="empty-state">
                      <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
                        <line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                      </svg>
                      <h3>No shipments found</h3>
                      <p>We couldn't find any shipments matching your current filters.</p>
                      <button className="btn-secondary mt-3" onClick={() => { setSearch(''); setFilter('ALL'); setDateRange('ALL'); setSelectedRoute('ALL'); setSelectedRisk('ALL'); }}>Clear Filters</button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map(s => (
                <tr key={s.id} className="ship-row clickable" onClick={() => setSelectedShipment(s)}>
                  <td className="mono ship-id">
                    <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                      <button 
                        className="map-jump-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/worldmap?ship_id=${s.id}`);
                        }}
                        title="View on Map"
                      >
                        📍
                      </button>
                      {s.id}
                    </div>
                  </td>
                  <td>
                    <div className="td-supplier">{s.supplier || 'Unknown'}</div>
                    <div className="td-date">{s.dispatch_date || '--'}</div>
                  </td>
                  <td><div className="td-warehouse">{s.warehouse || 'Unknown'}</div></td>
                  <td><span className="cargo-pill">{s.cargo}</span></td>
                  <td className="route-cell">
                    <span>{s.route_detail?.from_city || 'Unknown'}</span>
                    <span className="arrow-sep">→</span>
                    <span>{s.route_detail?.to_city || 'Unknown'}</span>
                  </td>
                  <td>
                    <div className="prog-wrap">
                      <div className="prog-bar">
                        <div className="prog-fill" style={{width:`${Math.round(s.progress*100)}%`}} />
                      </div>
                      <span className="prog-pct">{Math.round(s.progress*100)}%</span>
                    </div>
                  </td>
                  <td className="mono">{s.eta_days}</td>
                  <td>
                    <div className="risk-wrap">
                      <span className={`risk-dot risk-${(s.delay_risk||'LOW').toLowerCase()}`}></span>
                      <span>{s.delay_risk || 'LOW'}</span>
                    </div>
                  </td>
                  <td>
                    <span className="status-pill" style={{background:`${STATUS_COLOR[s.status]||'#7a9bbf'}18`,color:STATUS_COLOR[s.status]||'#7a9bbf',border:`1px solid ${STATUS_COLOR[s.status]||'#7a9bbf'}44`}}>
                      {s.status?.replace('_',' ')}
                    </span>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <div className="filter-drawer animate-slide-left">
            <div className="drawer-header">
              <h2>Advanced Filters</h2>
              <button className="close-btn" onClick={() => setDrawerOpen(false)}>×</button>
            </div>
            
            <div className="drawer-body">
              <div className="filter-group">
                <label>Date Range</label>
                <select value={dateRange} onChange={e => setDateRange(e.target.value)}>
                  <option value="ALL">Any Time</option>
                  <option value="LAST_7_DAYS">Last 7 Days</option>
                  <option value="LAST_14_DAYS">Last 14 Days</option>
                </select>
              </div>

              <div className="filter-group">
                <label>Route</label>
                <select value={selectedRoute} onChange={e => setSelectedRoute(e.target.value)}>
                  <option value="ALL">All Routes</option>
                  {routes.map(r => (
                    <option key={r.id} value={r.id}>{r.from_city || r.from} → {r.to_city || r.to}</option>

                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label>Delay Risk</label>
                <div className="radio-group">
                  {['ALL', 'LOW', 'MEDIUM', 'HIGH'].map(r => (
                    <label key={r} className="radio-label">
                      <input type="radio" name="risk" value={r} checked={selectedRisk === r} onChange={e => setSelectedRisk(e.target.value)} />
                      <span className="radio-custom"></span>
                      {r}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="drawer-footer">
              <button className="btn-secondary" onClick={() => { setDateRange('ALL'); setSelectedRoute('ALL'); setSelectedRisk('ALL'); }}>Reset All</button>
              <button className="btn-primary" onClick={() => setDrawerOpen(false)}>Apply Filters</button>
            </div>
          </div>
        </>
      )}

      <ShipmentDetailsModal 
        isOpen={!!selectedShipment}
        shipment={selectedShipment}
        onClose={() => setSelectedShipment(null)}
      />
    </div>
  );
}
