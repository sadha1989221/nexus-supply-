import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import './Disruptions.css';

const SEV_LABEL = s => s >= 0.7 ? 'HIGH' : s >= 0.4 ? 'MEDIUM' : 'LOW';
const SEV_COLOR = s => s >= 0.7 ? '#ff3b6b' : s >= 0.4 ? '#ffb800' : '#00ff9d';

export default function Disruptions() {
  const { disruptions, resolveDisruption, simulateDisruption, isMuted, toggleMute } = useApp();

  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return disruptions;
    return disruptions.filter(d => d.status === filter);
  }, [disruptions, filter]);

  const counts = useMemo(() => ({
    ALL:       disruptions.length,
    ACTIVE:    disruptions.filter(d=>d.status==='ACTIVE').length,
    MONITORING:disruptions.filter(d=>d.status==='MONITORING').length,
    RESOLVED:  disruptions.filter(d=>d.status==='RESOLVED').length,
  }), [disruptions]);

  const sel = selected ? disruptions.find(d=>d.id===selected) : null;

  return (
    <div className="disruptions-page animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Disruption Monitor</h1>
          <p className="page-sub">AI-detected threats with preemptive route recommendations</p>
        </div>
        <div className="header-actions">
          <button className={`mute-btn ${isMuted ? 'muted' : ''}`} onClick={toggleMute} title={isMuted ? 'Unmute Alerts' : 'Mute Alerts'}>
            {isMuted ? '🔈 Silent' : '🔊 Sound On'}
          </button>
          <button className="sim-btn-lg" onClick={simulateDisruption}>⚡ Simulate Disruption</button>
        </div>

      </div>

      {/* Status chips */}
      <div className="status-chips">
        {[['ALL','all'],['ACTIVE','red'],['MONITORING','amber'],['RESOLVED','green']].map(([f,c])=>(
          <button key={f} className={`chip chip-${c} ${filter===f?'active':''}`} onClick={()=>setFilter(f)}>
            {f} <span className="chip-ct">{counts[f]}</span>
          </button>
        ))}
      </div>

      <div className="dis-layout">
        {/* List */}
        <div className="dis-list-panel">
          {filtered.length === 0 && (
            <div className="empty-dis">No disruptions in this category</div>
          )}
          {filtered.map(d => (
            <div key={d.id}
              className={`dis-card ${d.status.toLowerCase()} ${selected===d.id?'selected':''}`}
              onClick={()=>setSelected(d.id===selected?null:d.id)}>
              <div className="dc-header">
                <div className="dc-type" style={{background:`${d.color}18`,color:d.color,borderColor:`${d.color}44`}}>
                  {d.type}
                </div>
                <div className={`dc-status st-${d.status.toLowerCase()}`}>{d.status}</div>
              </div>
              <div className="dc-title">{d.label}</div>
              <div className="dc-loc">{d.location}</div>
              <div className="dc-meta-row">
                <span className="sev-chip" style={{background:`${SEV_COLOR(d.severity)}15`,color:SEV_COLOR(d.severity)}}>
                  {SEV_LABEL(d.severity)} severity
                </span>
                <span className="dc-delay">+{d.delay_hours}h</span>
                <span className="dc-ships">{d.affected_shipments} shipments</span>
              </div>
              <div className="dc-sev-bar">
                <div className="dc-sev-fill" style={{width:`${d.severity*100}%`,background:d.color}} />
              </div>
            </div>
          ))}
        </div>

        {/* Detail panel */}
        {sel ? (
          <div className="dis-detail animate-slide">
            <div className="dd-header">
              <div className="dd-title-row">
                <span className="dd-type" style={{background:`${sel.color}18`,color:sel.color}}>{sel.type}</span>
                <span className="mono dd-id">{sel.id}</span>
              </div>
              <button className="dd-close" onClick={()=>setSelected(null)}>✕</button>
            </div>
            <h2 className="dd-name">{sel.label}</h2>
            <div className="dd-loc">📍 {sel.location}</div>

            <div className="dd-metrics">
              <DDMetric label="Severity"    value={`${Math.round(sel.severity*100)}%`}   color={SEV_COLOR(sel.severity)} />
              <DDMetric label="Delay"       value={`+${sel.delay_hours}h`}                color="#ff3b6b" />
              <DDMetric label="Shipments"   value={sel.affected_shipments}                color="#ffb800" />
              <DDMetric label="Status"      value={sel.status}                            color={sel.status==='RESOLVED'?'#00ff9d':'#00d2ff'} />
            </div>

            <div className="dd-section">
              <div className="dd-section-title">🤖 AI Recommendation</div>
              <div className="dd-rec">{sel.recommendation}</div>
            </div>

            <div className="dd-section">
              <div className="dd-section-title">⏱ Detected</div>
              <div className="dd-time mono">{new Date(sel.detected_at).toLocaleString()}</div>
            </div>

            {sel.status !== 'RESOLVED' && (
              <button className="resolve-btn" onClick={()=>{resolveDisruption(sel.id);setSelected(null);}}>
                ✓ Mark as Resolved
              </button>
            )}
          </div>
        ) : (
          <div className="dis-detail-placeholder">
            <div className="ph-icon">🔍</div>
            <div className="ph-text">Select a disruption to view details &amp; AI recommendations</div>
          </div>
        )}
      </div>
    </div>
  );
}

function DDMetric({ label, value, color }) {
  return (
    <div className="dd-metric">
      <div className="ddm-label">{label}</div>
      <div className="ddm-value" style={{color}}>{value}</div>
    </div>
  );
}
