import React, { useState, useEffect } from 'react';
import './JoinFleetModal.css';

export default function JoinFleetModal({ isOpen, onClose, API }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    transport_mode: 'Cargo Ship',
    ship_id: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch(`${API}/api/fleet/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      setStep(3); // Success step
    } catch (error) {
      alert("Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fleet-overlay">
      <div className="fleet-modal animate-slide">
        <button className="fleet-close" onClick={onClose}>✕</button>
        
        {step === 1 && (
          <div className="fleet-step">
            <div className="fleet-icon">🛸</div>
            <h2>Join the Nexus Fleet</h2>
            <p>Become a certified shipment member and expand our global reach.</p>
            
            <div className="fleet-form-group">
              <label>Select Transport Mode</label>
              <div className="mode-selector">
                {['Truck', 'Cargo Ship', 'Cargo Plane'].map(m => (
                  <button 
                    key={m}
                    className={`mode-btn ${formData.transport_mode === m ? 'active' : ''}`}
                    onClick={() => setFormData({...formData, transport_mode: m})}
                  >
                    {m === 'Truck' ? '🚛' : m === 'Cargo Ship' ? '🚢' : '✈️'}
                    <span>{m}</span>
                  </button>
                ))}
              </div>
            </div>
            
            <button className="fleet-next" onClick={() => setStep(2)}>Continue to Details →</button>
          </div>
        )}

        {step === 2 && (
          <form className="fleet-step" onSubmit={handleSubmit}>
            <h2>Member Details</h2>
            <p>Provide your operational information to register your {formData.transport_mode}.</p>
            
            <div className="details-grid">
              <div className="f-group">
                <label>Full Name / Company</label>
                <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Atlas Logistics" />
              </div>
              <div className="f-group">
                <label>Operational Address</label>
                <input required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="City, Country" />
              </div>
              <div className="f-group">
                <label>Phone Number</label>
                <input required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="+91 ..." />
              </div>
              <div className="f-group">
                <label>{formData.transport_mode} ID</label>
                <input required value={formData.ship_id} onChange={e => setFormData({...formData, ship_id: e.target.value})} placeholder="NX-XXXX" />
              </div>
            </div>

            <div className="fleet-footer">
              <button type="button" className="fleet-back" onClick={() => setStep(1)}>← Back</button>
              <button type="submit" className="fleet-submit" disabled={submitting}>
                {submitting ? 'Registering...' : 'Complete Registration'}
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="fleet-step success">
            <div className="success-check">🎉</div>
            <h2>Registration Complete!</h2>
            <p className="thanks-msg">Welcome aboard, <strong>{formData.name}</strong>!</p>
            <p>Your {formData.transport_mode} (ID: {formData.ship_id}) is now part of the NexusFlow network.</p>
            <div className="membership-card">
              <div className="card-label">MEMBERSHIP STATUS</div>
              <div className="card-val">CERTIFIED SHIPMEN</div>
            </div>
            <p className="final-thanks">Thanks for being a member of our shipmen!</p>
            <button className="fleet-done" onClick={onClose}>Finish</button>
          </div>
        )}
      </div>
    </div>
  );
}
