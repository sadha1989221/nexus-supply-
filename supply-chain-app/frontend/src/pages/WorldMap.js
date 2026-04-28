import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { useSearchParams } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import './WorldMap.css';
import ShipmentCommandSidebar from './ShipmentCommandSidebar';

// ── Major sea/air/land route definitions ───────────────────────────────────────
const ROUTE_DEFS = [
  // Sea
  { id:'RS1', from:[121.4,31.2],  to:[-118.2,34.0],  mode:'sea',   name:'Shanghai → Los Angeles',   cargo:'Electronics',   shipCount:3, region: 'Trans-Pacific' },
  { id:'RS2', from:[4.9,52.4],    to:[-74.0,40.7],   mode:'sea',   name:'Rotterdam → New York',     cargo:'General Cargo', shipCount:2, region: 'Trans-Atlantic' },
  { id:'RS3', from:[103.8,1.3],   to:[55.3,25.2],    mode:'sea',   name:'Singapore → Dubai',        cargo:'Chemicals',     shipCount:2, region: 'APAC' },
  { id:'RS4', from:[72.8,18.9],   to:[4.9,52.4],     mode:'sea',   name:'Mumbai → Rotterdam',       cargo:'Textiles',      shipCount:2, region: 'EMEA' },
  { id:'RS5', from:[139.7,35.7],  to:[-122.3,47.6],  mode:'sea',   name:'Tokyo → Seattle',          cargo:'Auto Parts',    shipCount:2, region: 'Trans-Pacific' },
  { id:'RS6', from:[-74.0,40.7],  to:[-43.2,-22.9],  mode:'sea',   name:'New York → São Paulo',     cargo:'Food',          shipCount:1, region: 'Americas' },
  { id:'RS7', from:[23.7,37.9],   to:[55.3,25.2],    mode:'sea',   name:'Athens → Dubai',           cargo:'Pharma',        shipCount:1, region: 'EMEA' },
  // Air
  { id:'RA1', from:[-87.9,41.9],  to:[2.5,48.9],     mode:'air',   name:'Chicago → Paris',          cargo:'Pharmaceuticals',planeCount:2, region: 'Trans-Atlantic' },
  { id:'RA2', from:[103.8,1.3],   to:[139.7,35.7],   mode:'air',   name:'Singapore → Tokyo',        cargo:'Semiconductors',planeCount:2, region: 'APAC' },
  { id:'RA3', from:[55.3,25.2],   to:[2.5,48.9],     mode:'air',   name:'Dubai → Paris',            cargo:'Luxury Goods',  planeCount:2, region: 'EMEA' },
  { id:'RA4', from:[-74.0,40.7],  to:[2.5,48.9],     mode:'air',   name:'New York → London',        cargo:'Finance Docs',  planeCount:2, region: 'Trans-Atlantic' },
  { id:'RA5', from:[121.4,31.2],  to:[-87.9,41.9],   mode:'air',   name:'Shanghai → Chicago',       cargo:'Express Cargo', planeCount:1, region: 'Trans-Pacific' },
  // Truck
  { id:'RT1', from:[-118.2,34.0], to:[-87.9,41.9],   mode:'truck', name:'LA → Chicago',             cargo:'Mixed Goods',   truckCount:4, region: 'Americas' },
  { id:'RT2', from:[-87.9,41.9],  to:[-74.0,40.7],   mode:'truck', name:'Chicago → New York',       cargo:'Consumer Goods',truckCount:3, region: 'Americas' },
  { id:'RT3', from:[9.2,48.7],    to:[4.9,52.4],      mode:'truck', name:'Stuttgart → Rotterdam',    cargo:'Auto Parts',    truckCount:3, region: 'EMEA' },
  // Rail
  { id:'RR1', from:[37.6,55.7],   to:[9.2,48.7],     mode:'rail',  name:'Moscow → Stuttgart',       cargo:'Raw Materials', trainCount:2, region: 'EMEA' },
  { id:'RR2', from:[116.4,39.9],  to:[37.6,55.7],    mode:'rail',  name:'Beijing → Moscow',         cargo:'Consumer Elec', trainCount:2, region: 'APAC' },
];

const CITIES = [
  { name:'Shanghai',    lon:121.4,  lat:31.2  },
  { name:'Los Angeles', lon:-118.2, lat:34.0  },
  { name:'Rotterdam',   lon:4.9,    lat:52.4  },
  { name:'Singapore',   lon:103.8,  lat:1.3   },
  { name:'Dubai',       lon:55.3,   lat:25.2  },
  { name:'Tokyo',       lon:139.7,  lat:35.7  },
  { name:'Mumbai',      lon:72.8,   lat:18.9  },
  { name:'New York',    lon:-74.0,  lat:40.7  },
  { name:'Chicago',     lon:-87.9,  lat:41.9  },
  { name:'Paris',       lon:2.5,    lat:48.9  },
  { name:'Beijing',     lon:116.4,  lat:39.9  },
  { name:'Moscow',      lon:37.6,   lat:55.7  },
  { name:'Stuttgart',   lon:9.2,    lat:48.7  },
  { name:'Seattle',     lon:-122.3, lat:47.6  },
  { name:'São Paulo',   lon:-43.2,  lat:-22.9 },
];

// Vehicle colors
const MODE_COLORS = { sea:'#4fc3f7', air:'#a78bfa', truck:'#34d399', rail:'#fbbf24' };
const DISRUPTION_COLORS = { 'Port Congestion':'#ef4444','Severe Weather':'#f59e0b','Customs Delay':'#8b5cf6','Mechanical Failure':'#ec4899','Geopolitical Alert':'#dc2626' };
const RISK_COLORS = { risk: '#ff3b6b', warning: '#fbbf24', ok: '#00ff9d' };

// Build Bezier control point for a route
function getCtrl(x1,y1,x2,y2,mode) {
  const mx=(x1+x2)/2, my=(y1+y2)/2;
  const dx=x2-x1, dy=y2-y1, dist=Math.hypot(dx,dy);
  const lift = mode==='air' ? -0.35 : mode==='sea' ? -0.25 : -0.12;
  const cpOff = dist * lift;
  return [mx - dy/dist*cpOff, my + dx/dist*cpOff];
}

function bezierPt(x1,y1,cpx,cpy,x2,y2,t) {
  const mt=1-t;
  return [mt*mt*x1+2*mt*t*cpx+t*t*x2, mt*mt*y1+2*mt*t*cpy+t*t*y2];
}

function CanvasOverlay({ filterMode, filterRegion, filterStatus, filterPriority, filterCarrier, setAlerts, setKpis, setTooltip, vehiclesRef, disruptRef, trackedVehicleId }) {
  const map = useMap();
  const canvasRef = useRef(null);
  const frameRef = useRef(0);
  const rafRef = useRef(null);
  const mapRef = useRef(map);

  useEffect(() => {
    mapRef.current = map;
  }, [map]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const updateSize = () => {
      const size = map.getSize();
      canvas.width = size.x;
      canvas.height = size.y;
    };
    updateSize();
    map.on('resize', updateSize);

    function ll2xy(lon, lat, refLon) {
      let l = lon;
      if (refLon !== undefined) {
        if (l - refLon > 180) l -= 360;
        else if (refLon - l > 180) l += 360;
      }
      const pt = map.latLngToContainerPoint([lat, l]);
      return [pt.x, pt.y];
    }

    function matchFilters(v) {
      if (filterMode !== 'all') {
        if (filterMode === 'land' && v.route.mode !== 'truck' && v.route.mode !== 'rail') return false;
        if (filterMode !== 'land' && v.route.mode !== filterMode) return false;
      }
      if (filterRegion !== 'all' && v.route.region !== filterRegion) return false;
      if (filterStatus !== 'all' && v.riskLevel !== filterStatus) return false;
      if (filterPriority !== 'all' && v.priority !== filterPriority) return false;
      if (filterCarrier !== 'all' && v.carrier !== filterCarrier) return false;
      return true;
    }

    function drawVehicle(v, px, py, sz) {
      const col = RISK_COLORS[v.riskLevel] || '#00ff9d';
      
      const t2 = Math.min(v.t+0.004,1);
      const [x1,y1] = ll2xy(v.route.from[0],v.route.from[1]);
      const [x2,y2] = ll2xy(v.route.to[0],v.route.to[1], v.route.from[0]);
      const [cpx,cpy] = getCtrl(x1,y1,x2,y2,v.route.mode);
      const [nx,ny] = bezierPt(x1,y1,cpx,cpy,x2,y2,t2);
      const angle = Math.atan2(ny-py, nx-px);

      ctx.save();
      ctx.translate(px,py);
      ctx.rotate(angle);

      if (v.route.mode === 'sea') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(sz*1.2,0);
        ctx.lineTo(sz*0.4,-sz*0.35);
        ctx.lineTo(-sz*0.6,-sz*0.4);
        ctx.lineTo(-sz*0.9,-sz*0.35);
        ctx.lineTo(-sz*0.9,sz*0.35);
        ctx.lineTo(-sz*0.6,sz*0.4);
        ctx.lineTo(sz*0.4,sz*0.35);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-sz*0.3,-sz*0.3,sz*0.6,sz*0.6);
        ctx.fillStyle = col;
        ctx.fillRect(-sz*0.1,-sz*0.2,sz*0.2,sz*0.4);
        ctx.fillRect(0,-sz*0.55,sz*0.12,sz*0.25);
      } else if (v.route.mode === 'air') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(sz*1.4,0);
        ctx.lineTo(-sz*0.2,-sz*0.18);
        ctx.lineTo(-sz*0.8,-sz*0.18);
        ctx.lineTo(-sz*0.8,sz*0.18);
        ctx.lineTo(-sz*0.2,sz*0.18);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sz*0.2,-sz*0.18);
        ctx.lineTo(-sz*0.2,-sz*1.4);
        ctx.lineTo(-sz*0.6,-sz*1.2);
        ctx.lineTo(-sz*0.4,-sz*0.18);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sz*0.2,sz*0.18);
        ctx.lineTo(-sz*0.2,sz*1.4);
        ctx.lineTo(-sz*0.6,sz*1.2);
        ctx.lineTo(-sz*0.4,sz*0.18);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-sz*0.6,-sz*0.18);
        ctx.lineTo(-sz*1.1,-sz*0.7);
        ctx.lineTo(-sz*1.3,-sz*0.7);
        ctx.lineTo(-sz*0.8,-sz*0.18);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-sz*0.6,sz*0.18);
        ctx.lineTo(-sz*1.1,sz*0.7);
        ctx.lineTo(-sz*1.3,sz*0.7);
        ctx.lineTo(-sz*0.8,sz*0.18);
        ctx.closePath(); ctx.fill();
      } else if (v.route.mode === 'truck') {
        ctx.fillStyle = col;
        ctx.fillRect(-sz*0.9,-sz*0.45,sz*1.4,sz*0.9);
        ctx.fillStyle = col;
        ctx.fillRect(sz*0.5,-sz*0.5,sz*0.6,sz);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(sz*0.6,-sz*0.4,sz*0.3,sz*0.4);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath(); ctx.arc(-sz*0.5,sz*0.45,sz*0.2,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(sz*0.7,sz*0.45,sz*0.2,0,Math.PI*2); ctx.fill();
      } else if (v.route.mode === 'rail') {
        ctx.fillStyle = col;
        ctx.fillRect(-sz*1.5,-sz*0.45,sz*3,sz*0.9);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        for (let i=-1.0;i<0.9;i+=0.4) ctx.fillRect(i*sz,-sz*0.3,sz*0.25,sz*0.3);
        ctx.fillStyle = 'rgba(255,230,100,0.8)';
        ctx.beginPath(); ctx.arc(sz*1.5,0,sz*0.18,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        const wpos = [-1.0,-0.4,0.2,0.8];
        wpos.forEach(p => {
          ctx.beginPath(); ctx.arc(p*sz,sz*0.45,sz*0.22,0,Math.PI*2); ctx.fill();
        });
      }
      ctx.restore();

      const g2 = ctx.createRadialGradient(px,py,0,px,py,sz*3);
      g2.addColorStop(0, col + '40');
      g2.addColorStop(1, 'transparent');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(px,py,sz*3,0,Math.PI*2); ctx.fill();

      // Vehicle Label (Floating)
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.shadowBlur = 4;
      ctx.shadowColor = col;
      ctx.fillText(v.id.split('-')[0], px + sz*2, py - sz*2);
      ctx.font = '500 8px "Inter", sans-serif';
      ctx.fillStyle = col;
      ctx.fillText('IN TRANSIT', px + sz*2, py + sz*1.2);
      ctx.shadowBlur = 0;
    }


    function loop() {
      frameRef.current++;
      const F = frameRef.current;
      const W = canvas.width;
      const H = canvas.height;
      
      ctx.clearRect(0,0,W,H);

      // Draw Routes
      ROUTE_DEFS.forEach(r => {
        // If there's no matching vehicles for this route currently, we might still draw it, 
        // but let's hide routes entirely if they don't match the region/mode filter at all.
        let routeMatches = true;
        if (filterMode !== 'all') {
          if (filterMode === 'land' && r.mode !== 'truck' && r.mode !== 'rail') routeMatches = false;
          if (filterMode !== 'land' && r.mode !== filterMode) routeMatches = false;
        }
        if (filterRegion !== 'all' && r.region !== filterRegion) routeMatches = false;
        
        if (!routeMatches) return;

        const [x1,y1] = ll2xy(r.from[0],r.from[1]);
        const [x2,y2] = ll2xy(r.to[0],r.to[1], r.from[0]);
        const [cpx,cpy] = getCtrl(x1,y1,x2,y2,r.mode);
        const col = MODE_COLORS[r.mode] || '#00d2ff';
        ctx.beginPath();
        ctx.moveTo(x1,y1);
        ctx.quadraticCurveTo(cpx,cpy,x2,y2);
        ctx.strokeStyle = col + '28';
        ctx.lineWidth = r.mode==='sea' ? 1.2 : 0.9;
        ctx.setLineDash(r.mode==='air' ? [5,5] : r.mode==='rail' ? [8,3] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Draw Disruptions
      disruptRef.current.forEach(d => {
        d.pulse = (d.pulse||0) + 0.035;
        const [x,y] = ll2xy(d.lon,d.lat);
        const rp = 14+Math.sin(d.pulse)*6;
        const rp2= 26+Math.sin(d.pulse+0.5)*10;
        const g = ctx.createRadialGradient(x,y,0,x,y,rp2);
        g.addColorStop(0, `rgba(255,59,107,${0.45*d.sev})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x,y,rp2,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle = `rgba(255,59,107,${0.55*d.sev})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x,y,rp,0,Math.PI*2); ctx.stroke();
        ctx.fillStyle = '#ff3b6b';
        ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(255,59,107,0.9)';
        ctx.font = '9px monospace';
        ctx.fillText(d.type, x+8, y-8);
      });

      // Draw Cities
      CITIES.forEach(c => {
        const [x,y] = ll2xy(c.lon,c.lat);
        ctx.fillStyle = 'rgba(0,210,255,0.12)';
        ctx.beginPath(); ctx.arc(x,y,8,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#00d2ff';
        ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(122,155,191,0.9)';
        ctx.font = '9px monospace';
        ctx.fillText(c.name, x+9, y+3);
      });

      // Draw Vehicles
      vehiclesRef.current.forEach(v => {
        v.t += v.speed;
        if (v.t > 1) { v.t = 0; v.trail = []; }

        if (!matchFilters(v)) return;

        const [x1,y1] = ll2xy(v.route.from[0],v.route.from[1]);
        const [x2,y2] = ll2xy(v.route.to[0],v.route.to[1], v.route.from[0]);
        const [cpx,cpy] = getCtrl(x1,y1,x2,y2,v.route.mode);
        const [px,py] = bezierPt(x1,y1,cpx,cpy,x2,y2,v.t);

        v.trail.push([px,py]);
        if (v.trail.length > 22) v.trail.shift();

        if (v.trail.length > 2) {
          for (let i=1;i<v.trail.length;i++) {
            const a = i/v.trail.length;
            const col = RISK_COLORS[v.riskLevel];
            ctx.beginPath();
            ctx.moveTo(v.trail[i-1][0],v.trail[i-1][1]);
            ctx.lineTo(v.trail[i][0],v.trail[i][1]);
            ctx.strokeStyle = col + Math.floor(a*80).toString(16).padStart(2,'0');
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        drawVehicle(v,px,py, v.size);

        if (trackedVehicleId && v.id === trackedVehicleId) {
          // Highlight
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.6 + Math.sin(F * 0.1) * 0.4})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, v.size * 4, 0, Math.PI * 2);
          ctx.stroke();

          // Pan to vehicle
          const latLng = map.containerPointToLatLng([px, py]);
          map.setView(latLng, map.getZoom(), { animate: false });
        }
      });

      // Alerts
      if (F % 540 === 0) {
        const types = Object.keys(DISRUPTION_COLORS);
        const t = types[Math.floor(Math.random()*types.length)];
        const r = ROUTE_DEFS[Math.floor(Math.random()*ROUTE_DEFS.length)];
        const delay = (Math.random()*48+4).toFixed(1);
        const ships = Math.ceil(Math.random()*5);
        setAlerts(prev => [{
          id: Date.now(),
          type: t, color: DISRUPTION_COLORS[t],
          route: r.name, delay, ships,
          ts: new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),
        }, ...prev].slice(0,5));
        setKpis(k => ({...k, disruptions: k.disruptions+1}));
      }
      if (F % 180 === 0) {
        const val = (0.7+Math.random()*2.1).toFixed(1);
        setKpis(k => ({...k, risk:'$'+val+'M'}));
      }

      rafRef.current = requestAnimationFrame(loop);
    }
    
    map.on('move', () => {}); // Keeps component aware of move events

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      map.off('resize', updateSize);
    };
  }, [map, filterMode, filterRegion, filterStatus, filterPriority, filterCarrier, setAlerts, setKpis, vehiclesRef, disruptRef, trackedVehicleId]);

  // Tooltip interaction
  useEffect(() => {
    const handleMove = (e) => {
      const pt = e.containerPoint;
      const mx = pt.x, my = pt.y;
      let found = null;
      
      function ll2xy(lon, lat, refLon) {
        let l = lon;
        if (refLon !== undefined) {
          if (l - refLon > 180) l -= 360;
          else if (refLon - l > 180) l += 360;
        }
        const p = map.latLngToContainerPoint([lat, l]);
        return [p.x, p.y];
      }
      
      function matchFilters(v) {
        if (filterMode !== 'all') {
          if (filterMode === 'land' && v.route.mode !== 'truck' && v.route.mode !== 'rail') return false;
          if (filterMode !== 'land' && v.route.mode !== filterMode) return false;
        }
        if (filterRegion !== 'all' && v.route.region !== filterRegion) return false;
        if (filterStatus !== 'all' && v.riskLevel !== filterStatus) return false;
        if (filterPriority !== 'all' && v.priority !== filterPriority) return false;
        if (filterCarrier !== 'all' && v.carrier !== filterCarrier) return false;
        return true;
      }

      vehiclesRef.current.forEach(v => {
        if (!matchFilters(v)) return;
        const [x1,y1] = ll2xy(v.route.from[0],v.route.from[1]);
        const [x2,y2] = ll2xy(v.route.to[0],v.route.to[1], v.route.from[0]);
        const [cpx,cpy] = getCtrl(x1,y1,x2,y2,v.route.mode);
        const [px,py] = bezierPt(x1,y1,cpx,cpy,x2,y2,v.t);
        if (Math.hypot(mx-px,my-py) < 14) found = { v, px, py, mx: e.originalEvent.clientX, my: e.originalEvent.clientY };
      });
      setTooltip(found ? { ...found.v, cx: found.mx, cy: found.my } : null);
    };
    
    const handleOut = () => setTooltip(null);

    map.on('mousemove', handleMove);
    map.on('mouseout', handleOut);
    return () => { map.off('mousemove', handleMove); map.off('mouseout', handleOut); };
  }, [map, filterMode, filterRegion, filterStatus, filterPriority, filterCarrier, setTooltip, vehiclesRef]);

  return <canvas ref={canvasRef} className="map-canvas-overlay" style={{ pointerEvents: 'none', position: 'absolute', top: 0, left: 0, zIndex: 1000 }} />;
}

export default function WorldMap() {
  const { shipments } = useApp();
  const [searchParams] = useSearchParams();
  const [filterMode, setFilterMode] = useState('all');
  const [filterRegion, setFilterRegion] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterCarrier, setFilterCarrier] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackedVehicleId, setTrackedVehicleId] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [flyTarget, setFlyTarget] = useState(null);

  // Handle Jump-to-Shipment from other pages
  useEffect(() => {
    const shipId = searchParams.get('ship_id');
    if (shipId && shipments.length > 0) {
      const ship = shipments.find(s => s.id === shipId);
      if (ship && ship.route_detail) {
        const city = CITIES.find(c => c.name === ship.route_detail.to_city || c.name === ship.route_detail.from_city);
        if (city) {
          setFlyTarget([city.lat, city.lon]);
          setTrackedVehicleId(shipId);
        }
      }
    }
  }, [searchParams, shipments]);

  const [alerts, setAlerts] = useState([]);
  const [tooltip, setTooltip] = useState(null);
  const [kpis, setKpis] = useState({ ships:44, disruptions:0, onTime:'84%', risk:'$1.2M' });
  
  const vehiclesRef = useRef([]);
  const disruptRef = useRef([]);

  useEffect(() => {
    const veh = [];
    ROUTE_DEFS.forEach(r => {
      const count = r.shipCount || r.planeCount || r.truckCount || r.trainCount || 2;
      for (let i = 0; i < count; i++) {
        veh.push({
          route: r, 
          t: Math.random(),
          speed: (0.00012 + Math.random()*0.00008) * (r.mode==='air'?2.8 : r.mode==='truck'?1.4 : 1),
          size: r.mode==='air'?5 : r.mode==='sea'?7 : r.mode==='truck'?4 : 5,
          trail: [],
          riskLevel: Math.random() < 0.15 ? 'risk' : (Math.random() < 0.35 ? 'warning' : 'ok'),
          priority: ['High', 'Medium', 'Low'][Math.floor(Math.random() * 3)],
          carrier: ['Maersk', 'FedEx', 'DB Schenker', 'DHL', 'Hapag-Lloyd', 'UPS'][Math.floor(Math.random() * 6)],
          id: `${r.id}-${i}`,
        });
      }
    });
    vehiclesRef.current = veh;

    disruptRef.current = [
      { lon:4.9,  lat:52.4, type:'Port Congestion', sev:0.8, pulse:Math.random()*6 },
      { lon:103.8,lat:1.3,  type:'Severe Weather',  sev:0.65,pulse:Math.random()*6 },
      { lon:-74.0,lat:40.7, type:'Customs Delay',   sev:0.45,pulse:Math.random()*6 },
    ];
  }, []);

  const seaCount  = vehiclesRef.current.filter(v=>v.route.mode==='sea').length;
  const airCount  = vehiclesRef.current.filter(v=>v.route.mode==='air').length;
  const truckCount= vehiclesRef.current.filter(v=>v.route.mode==='truck').length;
  const railCount = vehiclesRef.current.filter(v=>v.route.mode==='rail').length;

  return (
    <div className="worldmap-page">
      <button 
        className="sc-toggle-btn" 
        onClick={() => setIsSidebarOpen(true)}
        title="Shipment Command"
      >
        🛰️
      </button>

      <ShipmentCommandSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        onShipmentCreated={(shipment) => {
          setFlyTarget([shipment.origin_lat, shipment.origin_lng]);
        }}
      />

      {/* HUD overlay */}
      <div className="map-hud">
        
        {/* Top Controls Area */}
        <div className="map-top-controls">
          <div className="map-mode-btns">
            {[['all','🌐 All'],['sea','🚢 Sea'],['air','✈ Air'],['truck','🚛 Truck'],['rail','🚂 Rail']].map(([m,l])=>(
              <button key={m} className={`map-mode-btn ${filterMode===m?'active':''}`} onClick={()=>setFilterMode(m)}>{l}</button>
            ))}
          </div>

          <div className="map-search-container">
            <input 
              type="text" 
              className="map-search-input"
              placeholder="Search Ship ID (e.g. RS1-0)"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <div className="map-search-results">
                {vehiclesRef.current.filter(v => v.id.toLowerCase().includes(searchQuery.toLowerCase()) || v.carrier.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5).map(v => (
                  <div key={v.id} className="map-search-item" onClick={() => {
                    setTrackedVehicleId(v.id);
                    setSearchQuery('');
                  }}>
                    <span className="ms-id">{v.id}</span>
                    <span className="ms-carrier">{v.carrier}</span>
                  </div>
                ))}
              </div>
            )}
            {trackedVehicleId && (
              <button className="stop-track-btn" onClick={() => setTrackedVehicleId(null)}>
                🛑 Stop Tracking
              </button>
            )}
          </div>

          <div className="map-adv-filters">
            <div className="filter-group">
              <label>Region</label>
              <select value={filterRegion} onChange={(e)=>setFilterRegion(e.target.value)}>
                <option value="all">Global (All)</option>
                <option value="Trans-Pacific">Trans-Pacific</option>
                <option value="Trans-Atlantic">Trans-Atlantic</option>
                <option value="Americas">Americas</option>
                <option value="EMEA">EMEA</option>
                <option value="APAC">APAC</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Risk Status</label>
              <select value={filterStatus} onChange={(e)=>setFilterStatus(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value="ok">🟢 No Problem</option>
                <option value="warning">🟡 Warning</option>
                <option value="risk">🔴 High Risk</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Priority</label>
              <select value={filterPriority} onChange={(e)=>setFilterPriority(e.target.value)}>
                <option value="all">All Priorities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Carrier</label>
              <select value={filterCarrier} onChange={(e)=>setFilterCarrier(e.target.value)}>
                <option value="all">All Carriers</option>
                <option value="Maersk">Maersk</option>
                <option value="FedEx">FedEx</option>
                <option value="DB Schenker">DB Schenker</option>
                <option value="DHL">DHL</option>
                <option value="Hapag-Lloyd">Hapag-Lloyd</option>
                <option value="UPS">UPS</option>
              </select>
            </div>
          </div>
        </div>

        <div className="map-kpis">
          <KPI label="Ships" value={kpis.ships} color="cyan" trend="↑ 12%" />
          <KPI label="Risks" value={kpis.disruptions} color={kpis.disruptions>0?'red':'green'} trend={kpis.disruptions > 0 ? "⚠️" : "NOMINAL"} />
          <KPI label="On-Time" value={kpis.onTime} color="green" trend="98%" />
          <KPI label="At Risk" value={kpis.risk} color="amber" trend="↓ 5%" />
        </div>


        <div className="map-alerts">
          {alerts.map(a => (
            <div key={a.id} className="map-alert" style={{borderColor: a.color+'55'}}>
              <div className="ma-head">
                <span className="ma-type" style={{color: a.color}}>{a.type}</span>
                <span className="ma-time">{a.ts}</span>
              </div>
              <div className="ma-route">{a.route}</div>
              <div className="ma-detail">+{a.delay}h delay · {a.ships} vessels</div>
            </div>
          ))}
        </div>

        <div className="map-fleet">
          <div className="mf-title">Fleet Status</div>
          <FleetBar label="Sea" count={seaCount}  color="#4fc3f7" max={12} />
          <FleetBar label="Air" count={airCount}  color="#a78bfa" max={10} />
          <FleetBar label="Truck" count={truckCount} color="#34d399" max={15} />
          <FleetBar label="Rail" count={railCount} color="#fbbf24" max={8}  />
        </div>

        <div className="map-legend">
          <div className="ml-title">Risk Level Legend</div>
          <LegItem color="#00ff9d" label="No Problem (OK)" dot />
          <LegItem color="#fbbf24" label="Warning" dot />
          <LegItem color="#ff3b6b" label="High Risk" dot />
          <div className="ml-title" style={{marginTop: '12px'}}>Mode</div>
          <LegItem color="#4fc3f7" label="Sea Route" />
          <LegItem color="#a78bfa" label="Air Route" />
          <LegItem color="#34d399" label="Truck Route" />
          <LegItem color="#fbbf24" label="Rail Route" />
        </div>
      </div>

      <MapContainer 
        center={[30, 10]} 
        zoom={2.5} 
        scrollWheelZoom={true} 
        style={{ width: '100%', height: '100%', background: '#020817' }}
        worldCopyJump={true}
      >
        <TileLayer
          url="https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
          attribution='&copy; Google Maps'
        />
        <MapFlyController target={flyTarget} />
        <CanvasOverlay 
          filterMode={filterMode}
          filterRegion={filterRegion}
          filterStatus={filterStatus}
          filterPriority={filterPriority}
          filterCarrier={filterCarrier}
          setAlerts={setAlerts} 
          setKpis={setKpis} 
          setTooltip={setTooltip} 
          vehiclesRef={vehiclesRef}
          disruptRef={disruptRef}
          trackedVehicleId={trackedVehicleId}
        />
      </MapContainer>

      {/* Tooltip */}
      {tooltip && (
        <div className="map-tooltip" style={{left: tooltip.cx+16, top: tooltip.cy-40}}>
          <div className="mtt-title">{tooltip.route.name}</div>
          <div className="mtt-row"><span>Mode</span><span>{tooltip.route.mode.toUpperCase()}</span></div>
          <div className="mtt-row"><span>Cargo</span><span>{tooltip.route.cargo}</span></div>
          <div className="mtt-row"><span>Priority</span><span style={{color: '#ffb800'}}>{tooltip.priority}</span></div>
          <div className="mtt-row"><span>Carrier</span><span>{tooltip.carrier}</span></div>
          <div className="mtt-row"><span>Progress</span><span>{Math.round(tooltip.t*100)}%</span></div>
          <div className="mtt-row">
            <span>Risk Status</span>
            <span style={{color: RISK_COLORS[tooltip.riskLevel], fontWeight: 'bold'}}>{tooltip.riskLevel.toUpperCase()}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function KPI({ label, value, color, trend }) {
  return (
    <div className="map-kpi glass-card">
      <div className={`mk-val mk-${color}`}>{value}</div>
      <div className="mk-label">{label}</div>
      <div className="mk-trend" style={{color: color==='red'?'#ff3b6b':undefined}}>{trend}</div>
    </div>
  );
}

function FleetBar({ label, count, color, max }) {
  return (
    <div className="fleet-bar">
      <div className="fb-row">
        <span className="fb-label">{label}</span>
        <span className="fb-count">{count}</span>
      </div>
      <div className="fb-track">
        <div className="fb-fill" style={{ width:`${Math.min(count/max*100,100)}%`, background: color }} />
      </div>
    </div>
  );
}
function LegItem({ color, label, dot }) {
  return (
    <div className="leg-item">
      <div className="leg-dot" style={{ background: color, opacity: dot ? 1 : 0.7 }} />
      <span>{label}</span>
    </div>
  );
}

function MapFlyController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo(target, 8, {
        duration: 2.5,
        easeLinearity: 0.25
      });
    }
  }, [target, map]);
  return null;
}
