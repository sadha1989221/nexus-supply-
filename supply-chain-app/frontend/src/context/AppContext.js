import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { soundService } from '../utils/SoundEffects';

export const API = 'http://localhost:8000';
const WS  = 'ws://localhost:8000/ws/live';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [user,         setUser]         = useState(null);
  const [dashboard,    setDashboard]    = useState(null);
  const [shipments,    setShipments]    = useState([]);
  const [routes,       setRoutes]       = useState([]);
  const [disruptions,  setDisruptions]  = useState([]);
  const [analytics,    setAnalytics]    = useState(null);
  const [liveAlerts,   setLiveAlerts]   = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [wsConnected,  setWsConnected]  = useState(false);
  const [theme,        setTheme]        = useState('dark');
  const [isMuted,      setIsMuted]      = useState(false);
  const wsRef = useRef(null);



  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (next === 'light') document.body.classList.add('light-theme');
      else document.body.classList.remove('light-theme');
      return next;
    });
  }, []);

  const [localization, setLocalization] = useState({
    country: 'IND',
    currency: 'INR',
    distance: 'KM',
    weight: 'KG',
    symbol: '₹',
    rate: 83.3
  });

  const COUNTRIES = {
    'USA': { currency: 'USD', distance: 'MI', weight: 'LB', symbol: '$', rate: 1, name: 'United States' },
    'EU':  { currency: 'EUR', distance: 'KM', weight: 'KG', symbol: '€', rate: 0.92, name: 'European Union' },
    'UK':  { currency: 'GBP', distance: 'MI', weight: 'KG', symbol: '£', rate: 0.79, name: 'United Kingdom' },
    'IND': { currency: 'INR', distance: 'KM', weight: 'KG', symbol: '₹', rate: 83.3, name: 'India' },
    'JPN': { currency: 'JPY', distance: 'KM', weight: 'KG', symbol: '¥', rate: 151.8, name: 'Japan' },
    'CHN': { currency: 'CNY', distance: 'KM', weight: 'KG', symbol: '¥', rate: 7.23, name: 'China' }
  };

  const setCountry = (code) => {
    if (COUNTRIES[code]) setLocalization({ ...COUNTRIES[code], country: code });
  };

  const formatCurrency = (val) => {
    const converted = (val || 0) * localization.rate;
    if (converted >= 1000000) return `${localization.symbol}${(converted / 1000000).toFixed(1)}M`;
    if (converted >= 1000) return `${localization.symbol}${(converted / 1000).toFixed(1)}K`;
    return `${localization.symbol}${Math.round(converted)}`;
  };

  const formatDistance = (km) => {
    const val = localization.distance === 'MI' ? km * 0.621371 : km;
    return `${Math.round(val).toLocaleString()} ${localization.distance}`;
  };

  const formatWeight = (kg) => {
    const val = localization.weight === 'LB' ? kg * 2.20462 : kg;
    return `${Math.round(val).toLocaleString()} ${localization.weight}`;
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      // Use individual try-catch for each fetch to be resilient
      const fetchJson = async (path) => {
        try {
          const res = await fetch(`${API}${path}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return await res.json();
        } catch (e) {
          console.error(`Failed to fetch ${path}:`, e);
          return null;
        }
      };

      const [d, s, r, dis, disResolved, a] = await Promise.all([
        fetchJson('/api/dashboard'),
        fetchJson('/api/shipments'),
        fetchJson('/api/routes'),
        fetchJson('/api/disruptions'),
        fetchJson('/api/disruptions/resolved'),
        fetchJson('/api/analytics'),
      ]);

      if (d) setDashboard(d);
      if (s) setShipments(s.shipments || []);
      if (r) setRoutes(r.routes || []);
      // Merge active + resolved, deduplicate by id
      if (dis || disResolved) {
        const active   = dis?.disruptions   || [];
        const resolved = disResolved?.disruptions || [];
        const seen = new Set();
        const merged = [...active, ...resolved].filter(x => {
          if (seen.has(x.id)) return false;
          seen.add(x.id);
          return true;
        });
        setDisruptions(merged);
      }
      if (a) setAnalytics(a);

      // Only show global error if critical data (shipments/dashboard) is missing
      if (!d && !s) {
        setError('Critical: Could not connect to backend server.');
      } else {
        setError(null);
      }
    } catch(e) { 
      console.error('Global Fetch Error:', e);
      setError('Connection lost. Displaying cached data.');
    }
    setLoading(false);
  }, []);

  const toggleMute = useCallback(() => setIsMuted(prev => !prev), []);

  const simulateDisruption = useCallback(async () => {
    try {
      const d = await fetch(`${API}/api/disruptions/simulate`, {method:'POST'}).then(r=>r.json());
      setDisruptions(prev => [d, ...prev]);
      setLiveAlerts(prev => [d, ...prev].slice(0,5));
      
      if (!isMuted) soundService.playAlarm();
      
      // Visual alerts only
      fetchAll();
    } catch(e) {}
  }, [fetchAll, isMuted]);


  const resolveDisruption = useCallback(async (id) => {
    try {
      await fetch(`${API}/api/disruptions/${id}/resolve`, {method:'POST'});
      // Remove from local state immediately for a snappy UI
      setDisruptions(prev => prev.filter(d => d.id !== id));
      // Re-fetch after a brief moment so server state stays in sync
      setTimeout(fetchAll, 800);
    } catch(e) {
      console.error('Failed to resolve disruption:', e);
    }
  }, [fetchAll]);


  // WebSocket
  useEffect(() => {
    function connect() {
      try {
        const ws = new WebSocket(WS);
        wsRef.current = ws;
        ws.onopen  = () => setWsConnected(true);
        ws.onclose = () => { setWsConnected(false); setTimeout(connect, 4000); };
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data);
            if (msg.event === 'NEW_DISRUPTION') {
              const d = msg.data;
              setDisruptions(prev => [d, ...prev]);
              setLiveAlerts(prev => [d, ...prev].slice(0,5));

              if (!isMuted) {
                if (d.severity >= 0.8) soundService.playCriticalBeep();
                else soundService.playAlarm();
              }
              // Visual alerts handled by state
            }
          } catch(_) {}
        };
      } catch(_) {}
    }
    connect();
    return () => wsRef.current?.close();
  }, []);

  useEffect(() => { fetchAll(); const id = setInterval(fetchAll, 30000); return () => clearInterval(id); }, [fetchAll]);

  return (
    <Ctx.Provider value={{
      user, setUser,
      dashboard, shipments, routes, disruptions, analytics, liveAlerts,
      loading, error, wsConnected, theme, toggleTheme, isMuted, toggleMute,
      localization, setCountry, formatCurrency, formatDistance, formatWeight,


      fetchAll, simulateDisruption, resolveDisruption, API
    }}>
      {children}
    </Ctx.Provider>
  );
}
