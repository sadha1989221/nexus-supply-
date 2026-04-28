import React, { useState, useEffect, useRef } from 'react';
import { API } from '../context/AppContext';
import './ShipmentCommandSidebar.css';

export default function ShipmentCommandSidebar({ isOpen, onClose, onShipmentCreated }) {
  const [trackingId, setTrackingId] = useState('');
  const [origin, setOrigin] = useState({ name: '', lat: null, lng: null });
  const [destination, setDestination] = useState({ name: '', lat: null, lng: null });
  const [ownerPhone, setOwnerPhone] = useState('');
  const [controllerPhone, setControllerPhone] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [priority, setPriority] = useState('Standard');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const originRef = useRef(null);
  const destRef = useRef(null);

  // Generate Tracking ID SN-XXXX
  useEffect(() => {
    if (isOpen && !trackingId) {
      const num = Math.floor(1000 + Math.random() * 9000);
      setTrackingId(`SN-${num}`);
    }
  }, [isOpen, trackingId]);

  // Initialize Google Autocomplete
  useEffect(() => {
    let originAutocomplete, destAutocomplete;
    
    const initAutocomplete = () => {
      if (!window.google || !window.google.maps || !window.google.maps.places || !originRef.current || !destRef.current) {
        console.warn("Google Maps Places API not ready or available.");
        return;
      }

      try {
        originAutocomplete = new window.google.maps.places.Autocomplete(originRef.current, {
          types: ['(cities)'],
        });

        destAutocomplete = new window.google.maps.places.Autocomplete(destRef.current, {
          types: ['(cities)'],
        });

        originAutocomplete.addListener('place_changed', () => {
          const place = originAutocomplete.getPlace();
          if (place.geometry) {
            setOrigin({
              name: place.formatted_address || place.name,
              lat: place.geometry.location.lat(),
              lng: place.geometry.location.lng(),
            });
          }
        });

        destAutocomplete.addListener('place_changed', () => {
          const place = destAutocomplete.getPlace();
          if (place.geometry) {
            setDestination({
              name: place.formatted_address || place.name,
              lat: place.geometry.location.lat(),
              lng: place.geometry.location.lng(),
            });
          }
        });
      } catch (err) {
        console.error("Error initializing Google Autocomplete:", err);
      }
    };

    if (isOpen) {
      const timer = setInterval(() => {
        if (window.google && window.google.maps && window.google.maps.places) {
          initAutocomplete();
          clearInterval(timer);
        }
      }, 1000);
      return () => {
        clearInterval(timer);
        // Clean up listeners if necessary (though they are on DOM elements being removed)
        if (window.google && window.google.maps && window.google.maps.event) {
          if (originAutocomplete) window.google.maps.event.clearInstanceListeners(originAutocomplete);
          if (destAutocomplete) window.google.maps.event.clearInstanceListeners(destAutocomplete);
        }
      };
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!origin.lat || !destination.lat) {
      alert('Please select valid locations from the dropdown.');
      return;
    }

    setLoading(true);
    const payload = {
      id: trackingId,
      origin: origin.name,
      origin_lat: origin.lat,
      origin_lng: origin.lng,
      destination: destination.name,
      destination_lat: destination.lat,
      destination_lng: destination.lng,
      owner_phone: ownerPhone,
      controller_phone: controllerPhone,
      receiver_phone: receiverPhone,
      sender_phone: senderPhone,
      priority: priority,
      email: email
    };

    try {
      const res = await fetch(`${API}/api/shipments/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setSuccess(true);
        onShipmentCreated(payload);
        setTimeout(() => {
          setSuccess(false);
          onClose();
          resetForm();
        }, 3000);
      }
    } catch (err) {
      console.error('Failed to save shipment command:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTrackingId('');
    setOrigin({ name: '', lat: null, lng: null });
    setDestination({ name: '', lat: null, lng: null });
    setOwnerPhone('');
    setControllerPhone('');
    setReceiverPhone('');
    setSenderPhone('');
    setPriority('Standard');
    setEmail('');
    if (originRef.current) originRef.current.value = '';
    if (destRef.current) destRef.current.value = '';
  };

  return (
    <div className={`shipment-command-sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sc-header">
        <h2>Shipment Command</h2>
        <button className="sc-close" onClick={onClose}>✕</button>
      </div>

      <form className="sc-form" onSubmit={handleSubmit}>
        <div className="field-group">
          <label>Master Tracking ID</label>
          <input type="text" value={trackingId} readOnly />
        </div>

        <div className="field-group">
          <label>Origin (City/Port)</label>
          <input 
            ref={originRef} 
            type="text" 
            placeholder="Search origin..." 
            required
            autoComplete="off"
          />
        </div>

        <div className="field-group">
          <label>Destination (City/Port)</label>
          <input 
            ref={destRef} 
            type="text" 
            placeholder="Search destination..." 
            required
            autoComplete="off"
          />
        </div>

        <div className="field-group">
          <label>Priority Level</label>
          <div className="priority-toggle">
            <button 
              type="button"
              className={`p-btn standard ${priority === 'Standard' ? 'active' : ''}`}
              onClick={() => setPriority('Standard')}
            >
              Standard
            </button>
            <button 
              type="button"
              className={`p-btn high ${priority === 'High' ? 'active' : ''}`}
              onClick={() => setPriority('High')}
            >
              High Priority
            </button>
          </div>
        </div>

        <div className="field-group">
          <label>Owner Phone (SMS/WA)</label>
          <input 
            type="tel" 
            placeholder="+1 234 567 890" 
            value={ownerPhone}
            onChange={e => setOwnerPhone(e.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label>Controller Phone</label>
          <input 
            type="tel" 
            placeholder="+1 987 654 321" 
            value={controllerPhone}
            onChange={e => setControllerPhone(e.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label>Sender Phone</label>
          <input 
            type="tel" 
            placeholder="+1 555 111 222" 
            value={senderPhone}
            onChange={e => setSenderPhone(e.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label>Confirmation Email</label>
          <input 
            type="email" 
            placeholder="notifications@example.com" 
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>

        <button className="sc-submit" type="submit" disabled={loading}>
          {loading ? 'Transmitting...' : (
            <>
              <span>Initiate Command</span>
              <span style={{fontSize: '1.2rem'}}>🛰️</span>
            </>
          )}
        </button>
      </form>

      {success && (
        <div className="success-overlay">
          <div className="success-icon">✔️</div>
          <h3>Command Transmitted</h3>
          <p>Shipment {trackingId} is now live.</p>
          <p style={{fontSize: '0.8rem', color: '#7a9bbf', marginTop: '10px'}}>Map flying to origin...</p>
        </div>
      )}
    </div>
  );
}
