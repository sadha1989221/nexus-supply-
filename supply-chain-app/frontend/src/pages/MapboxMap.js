import React, { useEffect, useRef, useState } from 'react';
import './MapboxMap.css';

// ── Static Shipment Data ───────────────────────────────────────────────────────
const SHIPMENTS = [
  { id: 'SHP-001', origin: [121.4, 31.2],   destination: [-118.2, 34.0],   status: 'in_transit', cargo: 'Electronics' },
  { id: 'SHP-002', origin: [4.9, 52.4],     destination: [-74.0, 40.7],    status: 'in_transit', cargo: 'General' },
  { id: 'SHP-003', origin: [103.8, 1.3],    destination: [55.3, 25.2],     status: 'delayed', cargo: 'Chemicals' },
  { id: 'SHP-004', origin: [72.8, 18.9],    destination: [4.9, 52.4],      status: 'in_transit', cargo: 'Textiles' },
  { id: 'SHP-005', origin: [139.7, 35.7],   destination: [-122.3, 47.6],   status: 'in_transit', cargo: 'Auto Parts' },
  { id: 'SHP-006', origin: [-74.0, 40.7],   destination: [-43.2, -22.9],   status: 'on_time', cargo: 'Food' },
  { id: 'SHP-007', origin: [23.7, 37.9],    destination: [55.3, 25.2],     status: 'delayed', cargo: 'Pharma' },
  { id: 'SHP-008', origin: [-87.9, 41.9],   destination: [2.5, 48.9],      status: 'on_time', cargo: 'Pharma' },
  { id: 'SHP-009', origin: [103.8, 1.3],    destination: [139.7, 35.7],    status: 'in_transit', cargo: 'Semiconductors' },
  { id: 'SHP-010', origin: [55.3, 25.2],    destination: [2.5, 48.9],      status: 'on_time', cargo: 'Luxury' },
  { id: 'SHP-011', origin: [-118.2, 34.0],  destination: [-87.9, 41.9],    status: 'in_transit', cargo: 'Goods' },
  { id: 'SHP-012', origin: [-87.9, 41.9],   destination: [-74.0, 40.7],    status: 'on_time', cargo: 'Consumer' },
  { id: 'SHP-013', origin: [116.4, 39.9],   destination: [37.6, 55.7],     status: 'delayed', cargo: 'Electronics' },
  { id: 'SHP-014', origin: [37.6, 55.7],    destination: [9.2, 48.7],      status: 'in_transit', cargo: 'Materials' },
  { id: 'SHP-015', origin: [139.7, 35.7],   destination: [-118.2, 34.0],   status: 'on_time', cargo: 'Parts' },
];

// ── Mapbox GL (manual canvas rendering version) ───────────────────────────────
// We'll create a dark-themed canvas map with zoom/pan using 2D canvas
// This is a Mapbox-style visualization without the actual Mapbox library

function canvasMap(canvas, shipments) {
  const ctx = canvas.getContext('2d');
  let state = {
    zoom: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    hoveredShipment: null,
    selectedShipment: null,
    routeProgress: {}, // Track animation progress for each route
    shipmentPositions: {}, // Cache animated positions
  };

  // Initialize route progress
  shipments.forEach(s => {
    state.routeProgress[s.id] = 0;
    state.shipmentPositions[s.id] = { x: 0, y: 0 };
  });

  // Mercator projection
  function ll2xy(lon, lat, w, h, zoom, panX, panY) {
    const scale = Math.pow(2, zoom) * 150;
    const x = (lon + 180) / 360 * scale + panX;
    const latRad = lat * Math.PI / 180;
    const merc = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
    const y = (0.5 - merc / (2 * Math.PI)) * scale + panY;
    return [x, y];
  }

  // XY to LL (for mouse)
  function xy2ll(x, y, w, h, zoom, panX, panY) {
    const scale = Math.pow(2, zoom) * 150;
    const lon = ((x - panX) / scale) * 360 - 180;
    const merc = (0.5 - (y - panY) / scale) * 2 * Math.PI;
    const lat = (Math.atan(Math.exp(merc)) - Math.PI / 4) * 2 * 180 / Math.PI;
    return [lon, lat];
  }

  // Interpolate along curve (quadratic Bezier)
  function interpRoute(origin, dest, t, zoom, panX, panY, w, h) {
    const [ox, oy] = ll2xy(origin[0], origin[1], w, h, zoom, panX, panY);
    const [dx, dy] = ll2xy(dest[0], dest[1], w, h, zoom, panX, panY);
    const mx = (ox + dx) / 2;
    const my = (oy + dy) / 2;
    const dxl = dx - ox;
    const dyl = dy - oy;
    const dist = Math.hypot(dxl, dyl);
    const cpOff = dist * -0.25;
    const cpx = mx - dyl / dist * cpOff;
    const cpy = my + dxl / dist * cpOff;

    // Quadratic Bezier at t
    const mt = 1 - t;
    const px = mt * mt * ox + 2 * mt * t * cpx + t * t * dx;
    const py = mt * mt * oy + 2 * mt * t * cpy + t * t * dy;
    return [px, py];
  }

  // Draw dark map
  function drawMap(w, h) {
    // Dark gradient background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#020817');
    bg.addColorStop(1, '#0a1628');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(0,210,255,0.06)';
    ctx.lineWidth = 0.5;
    const step = 30 * Math.pow(2, state.zoom) / 150;
    for (let lon = -180; lon <= 180; lon += step) {
      const [x] = ll2xy(lon, 0, w, h, state.zoom, state.panX, state.panY);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let lat = -60; lat <= 80; lat += step) {
      const [, y] = ll2xy(0, lat, w, h, state.zoom, state.panX, state.panY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Simplified landmasses (basic rectangles for major regions)
    ctx.fillStyle = '#0d1e35';
    ctx.strokeStyle = 'rgba(0,210,255,0.16)';
    ctx.lineWidth = 0.7;

    // North America
    const [na_x1, na_y1] = ll2xy(-130, 25, w, h, state.zoom, state.panX, state.panY);
    const [na_x2, na_y2] = ll2xy(-60, 70, w, h, state.zoom, state.panX, state.panY);
    ctx.fillRect(na_x1, na_y2, na_x2 - na_x1, na_y1 - na_y2);
    ctx.strokeRect(na_x1, na_y2, na_x2 - na_x1, na_y1 - na_y2);

    // Europe
    const [eu_x1, eu_y1] = ll2xy(-10, 35, w, h, state.zoom, state.panX, state.panY);
    const [eu_x2, eu_y2] = ll2xy(40, 70, w, h, state.zoom, state.panX, state.panY);
    ctx.fillRect(eu_x1, eu_y2, eu_x2 - eu_x1, eu_y1 - eu_y2);
    ctx.strokeRect(eu_x1, eu_y2, eu_x2 - eu_x1, eu_y1 - eu_y2);

    // Asia
    const [as_x1, as_y1] = ll2xy(30, 0, w, h, state.zoom, state.panX, state.panY);
    const [as_x2, as_y2] = ll2xy(150, 70, w, h, state.zoom, state.panX, state.panY);
    ctx.fillRect(as_x1, as_y2, as_x2 - as_x1, as_y1 - as_y2);
    ctx.strokeRect(as_x1, as_y2, as_x2 - as_x1, as_y1 - as_y2);

    // Africa
    const [af_x1, af_y1] = ll2xy(-15, -35, w, h, state.zoom, state.panX, state.panY);
    const [af_x2, af_y2] = ll2xy(55, 35, w, h, state.zoom, state.panX, state.panY);
    ctx.fillRect(af_x1, af_y2, af_x2 - af_x1, af_y1 - af_y2);
    ctx.strokeRect(af_x1, af_y2, af_x2 - af_x1, af_y1 - af_y2);

    // South America
    const [sa_x1, sa_y1] = ll2xy(-80, -55, w, h, state.zoom, state.panX, state.panY);
    const [sa_x2, sa_y2] = ll2xy(-35, 15, w, h, state.zoom, state.panX, state.panY);
    ctx.fillRect(sa_x1, sa_y2, sa_x2 - sa_x1, sa_y1 - sa_y2);
    ctx.strokeRect(sa_x1, sa_y2, sa_x2 - sa_x1, sa_y1 - sa_y2);

    // Australia
    const [au_x1, au_y1] = ll2xy(110, -45, w, h, state.zoom, state.panX, state.panY);
    const [au_x2, au_y2] = ll2xy(155, -10, w, h, state.zoom, state.panX, state.panY);
    ctx.fillRect(au_x1, au_y2, au_x2 - au_x1, au_y1 - au_y2);
    ctx.strokeRect(au_x1, au_y2, au_x2 - au_x1, au_y1 - au_y2);
  }

  // Draw routes with animated glowing dot
  function drawRoutes(w, h) {
    shipments.forEach(shipment => {
      const [ox, oy] = ll2xy(shipment.origin[0], shipment.origin[1], w, h, state.zoom, state.panX, state.panY);
      const [dx, dy] = ll2xy(shipment.destination[0], shipment.destination[1], w, h, state.zoom, state.panX, state.panY);

      // Control point for curve
      const mx = (ox + dx) / 2;
      const my = (oy + dy) / 2;
      const dxl = dx - ox;
      const dyl = dy - oy;
      const dist = Math.hypot(dxl, dyl);
      const cpOff = dist * -0.25;
      const cpx = mx - dyl / dist * cpOff;
      const cpy = my + dxl / dist * cpOff;

      // Color based on status
      let routeColor = '#00d2ff'; // in_transit
      if (shipment.status === 'on_time') routeColor = '#00ff9d';
      if (shipment.status === 'delayed') routeColor = '#ff3b6b';

      // Draw curved route
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(cpx, cpy, dx, dy);
      ctx.strokeStyle = routeColor + '40';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Update animation progress
      state.routeProgress[shipment.id] = (state.routeProgress[shipment.id] + 0.003) % 1;
      const t = state.routeProgress[shipment.id];

      // Draw glowing dot at animated position
      const [dotX, dotY] = interpRoute(shipment.origin, shipment.destination, t, state.zoom, state.panX, state.panY, w, h);
      state.shipmentPositions[shipment.id] = { x: dotX, y: dotY };

      // Glow halo
      const g = ctx.createRadialGradient(dotX, dotY, 0, dotX, dotY, 12);
      g.addColorStop(0, routeColor + '60');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 12, 0, Math.PI * 2);
      ctx.fill();

      // Glowing dot
      ctx.fillStyle = routeColor;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing ring
      const pulseSize = 7 + Math.sin(Date.now() / 500 + t * Math.PI * 2) * 2;
      ctx.strokeStyle = routeColor + '70';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dotX, dotY, pulseSize, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  // Draw markers at origin/destination
  function drawMarkers(w, h) {
    const drawn = new Set();
    shipments.forEach(shipment => {
      [shipment.origin, shipment.destination].forEach(coord => {
        const key = coord.join(',');
        if (drawn.has(key)) return;
        drawn.add(key);

        const [x, y] = ll2xy(coord[0], coord[1], w, h, state.zoom, state.panX, state.panY);

        // Outer ring
        ctx.fillStyle = 'rgba(0,210,255,0.15)';
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();

        // Inner dot
        ctx.fillStyle = '#00d2ff';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  // Detect mouse hover on shipment
  function getHoveredShipment(mx, my) {
    for (const shipment of shipments) {
      const pos = state.shipmentPositions[shipment.id];
      if (pos && Math.hypot(mx - pos.x, my - pos.y) < 16) {
        return shipment;
      }
    }
    return null;
  }

  // Event handlers
  canvas.addEventListener('mousedown', (e) => {
    state.isDragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (state.isDragging) {
      state.panX += e.clientX - state.lastX;
      state.panY += e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    }

    state.hoveredShipment = getHoveredShipment(mx, my);
    canvas.style.cursor = state.hoveredShipment ? 'pointer' : 'grab';
  });

  canvas.addEventListener('mouseup', () => {
    state.isDragging = false;
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hovered = getHoveredShipment(mx, my);
    if (hovered) {
      state.selectedShipment = hovered.id === state.selectedShipment ? null : hovered.id;
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomDelta = e.deltaY > 0 ? -0.3 : 0.3;
    state.zoom = Math.max(0, Math.min(4, state.zoom + zoomDelta));
  });

  // Main animation loop
  function animate() {
    const rect = canvas.getBoundingClientRect();
    const w = canvas.width = rect.width;
    const h = canvas.height = rect.height;

    drawMap(w, h);
    drawRoutes(w, h);
    drawMarkers(w, h);

    // Draw selected popup
    if (state.selectedShipment) {
      const ship = shipments.find(s => s.id === state.selectedShipment);
      if (ship) {
        const pos = state.shipmentPositions[ship.id];
        if (pos) {
          const popupX = pos.x + 12;
          const popupY = pos.y - 40;

          // Popup background
          ctx.fillStyle = 'rgba(2,8,23,0.95)';
          ctx.fillRect(popupX, popupY, 160, 80);
          ctx.strokeStyle = 'rgba(0,210,255,0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(popupX, popupY, 160, 80);

          // Text
          ctx.fillStyle = '#00d2ff';
          ctx.font = 'bold 11px monospace';
          ctx.fillText(ship.id, popupX + 8, popupY + 18);

          ctx.fillStyle = '#e2eeff';
          ctx.font = '10px monospace';
          ctx.fillText('Cargo: ' + ship.cargo, popupX + 8, popupY + 34);
          ctx.fillText('Status: ' + ship.status.toUpperCase(), popupX + 8, popupY + 50);

          const statusColor = ship.status === 'on_time' ? '#00ff9d' : ship.status === 'delayed' ? '#ff3b6b' : '#00d2ff';
          ctx.fillStyle = statusColor;
          ctx.font = 'bold 10px monospace';
          ctx.fillText('●', popupX + 145, popupY + 50);
        }
      }
    }

    // Draw hover tooltip
    if (state.hoveredShipment) {
      const pos = state.shipmentPositions[state.hoveredShipment.id];
      if (pos) {
        const ttX = pos.x + 10;
        const ttY = pos.y + 12;
        ctx.fillStyle = 'rgba(2,8,23,0.9)';
        ctx.fillRect(ttX, ttY, 140, 30);
        ctx.strokeStyle = 'rgba(0,210,255,0.25)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(ttX, ttY, 140, 30);

        ctx.fillStyle = '#7a9bbf';
        ctx.font = '9px monospace';
        ctx.fillText('Click for details', ttX + 6, ttY + 16);
        ctx.fillStyle = '#00d2ff';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(state.hoveredShipment.id, ttX + 6, ttY + 26);
      }
    }

    requestAnimationFrame(animate);
  }

  animate();

  return state;
}

// ── React Component ────────────────────────────────────────────────────────────
export default function MapboxMap() {
  const canvasRef = useRef(null);
  const [selectedShipment, setSelectedShipment] = useState(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const state = canvasMap(canvasRef.current, SHIPMENTS);

    // Sync selected state from canvas
    const checkSelected = setInterval(() => {
      if (state.selectedShipment !== selectedShipment) {
        setSelectedShipment(state.selectedShipment);
      }
    }, 50);

    return () => clearInterval(checkSelected);
  }, [selectedShipment]);

  return (
    <div className="mapbox-container">
      <canvas ref={canvasRef} className="mapbox-canvas" />
      <div className="mapbox-info">
        <div className="info-title">NexusFlow Map</div>
        <div className="info-controls">
          <span className="info-hint">Scroll to zoom • Drag to pan • Click dots for details</span>
        </div>
        <div className="info-legend">
          <div className="leg-row"><span className="leg-dot" style={{background:'#00d2ff'}}></span> In Transit</div>
          <div className="leg-row"><span className="leg-dot" style={{background:'#00ff9d'}}></span> On Time</div>
          <div className="leg-row"><span className="leg-dot" style={{background:'#ff3b6b'}}></span> Delayed</div>
        </div>
      </div>
    </div>
  );
}
