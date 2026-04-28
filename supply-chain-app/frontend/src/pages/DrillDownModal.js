import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import './DrillDownModal.css';


export default function DrillDownModal({ isOpen, title, shipments, onClose, onSelectShipment }) {
  const { formatCurrency } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');



  const filteredShipments = useMemo(() => {
    return shipments.filter(s => {
      const matchesSearch = (s.id || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (s.cargo || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === 'ALL' || s.status === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [shipments, searchQuery, activeTab]);

  const stats = useMemo(() => {
    return {
      all: shipments.length,
      onTime: shipments.filter(s => s.status === 'ON_TIME').length,
      delayed: shipments.filter(s => s.status === 'DELAYED' || s.status === 'AT_RISK').length,
    };
  }, [shipments]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // Reset scroll position of the modal content
      const modalBody = document.querySelector('.dd-body');
      if (modalBody) modalBody.scrollTop = 0;
      // Force window to top
      window.scrollTo(0, 0);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="drilldown-overlay" onClick={onClose}>
      <div className="drilldown-modal animate-slide" onClick={e => e.stopPropagation()}>
        <div className="dd-header">
          <div className="dd-header-left">
            <h2>{title}</h2>
            <div className="dd-subtitle">{shipments.length} Total Units Tracked</div>
          </div>
          <button className="dd-close" onClick={onClose}>✕</button>
        </div>

        <div className="dd-controls">
          <div className="dd-search-container">
            <span className="search-icon">🔍</span>
            <input 
              type="text" 
              placeholder="Search shipment ID or cargo..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="dd-search-input"
            />
          </div>
          <div className="dd-tabs">
            <button 
              className={`dd-tab ${activeTab === 'ALL' ? 'active' : ''}`}
              onClick={() => setActiveTab('ALL')}
            >
              All <span className="tab-count">{stats.all}</span>
            </button>
            <button 
              className={`dd-tab ${activeTab === 'ON_TIME' ? 'active' : ''}`}
              onClick={() => setActiveTab('ON_TIME')}
            >
              On-Time <span className="tab-count">{stats.onTime}</span>
            </button>
            <button 
              className={`dd-tab ${activeTab === 'DELAYED' ? 'active' : ''}`}
              onClick={() => setActiveTab('DELAYED')}
            >
              Delayed <span className="tab-count">{stats.delayed}</span>
            </button>
          </div>
        </div>
        
        <div className="dd-body">
          {filteredShipments.length === 0 ? (
            <div className="dd-empty">
              <div className="empty-icon">📦</div>
              <p>No shipments matching your criteria.</p>
              {searchQuery && <button className="clear-search" onClick={() => setSearchQuery('')}>Clear Search</button>}
            </div>
          ) : (
            <div className="dd-list">
              {filteredShipments.map(s => (
                <div key={s.id} className="dd-item" onClick={() => onSelectShipment(s)}>
                  <div className="dd-item-top">
                    <div className="dd-item-identity">
                      <span className="dd-ship-id mono">{s.id}</span>
                      <span className={`dd-status-dot ${s.status?.toLowerCase()}`} />
                      <span className={`dd-status-text ${s.status?.toLowerCase()}`}>
                        {s.status?.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="dd-item-value">{formatCurrency(s.value_usd)}</div>

                  </div>

                  <div className="dd-item-content">
                    <div className="dd-cargo-info">
                      <div className="dd-cargo-name">{s.cargo}</div>
                      <div className="dd-route-path">
                        {s.route_detail?.from_city} <span className="path-arrow">→</span> {s.route_detail?.to_city}
                      </div>
                    </div>
                    <div className="dd-eta-info">
                      <div className="dd-eta-label">ETA</div>
                      <div className="dd-eta-value">{s.eta_days} Days</div>
                    </div>
                  </div>

                  <div className="dd-progress-section">
                    <div className="dd-progress-meta">
                      <span>Transit Progress</span>
                      <span>{Math.round(s.progress * 100)}%</span>
                    </div>
                    <div className="dd-progress-bar">
                      <div 
                        className={`dd-progress-fill ${s.status?.toLowerCase()}`} 
                        style={{width: `${s.progress * 100}%`}} 
                      />
                    </div>
                  </div>
                  
                  <div className="dd-item-footer">
                    <div className="dd-tag">Priority: {s.delay_risk === 'HIGH' ? '🔴 High' : '🟢 Normal'}</div>
                    <div className="dd-action-hint">View Details →</div>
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
