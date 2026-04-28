import React, { useState, useEffect } from 'react';
import { soundService } from '../utils/SoundEffects';
import './AutoEscalationModal.css';

export default function AutoEscalationModal({ isOpen, shipment, onClose }) {
  const [timeLeft, setTimeLeft] = useState(30);
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setTimeLeft(30);
      setIsPulsing(false);
      document.body.style.overflow = 'unset';
      return;
    }

    document.body.style.overflow = 'hidden';

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          triggerAutoEscalation();
          return 0;
        }
        if (prev <= 11) {
          setIsPulsing(true);
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const triggerAutoEscalation = () => {
    const message = `🚢 NEXUS AUTO-ALERT: Shipment ${shipment?.id || 'Unknown'} has been at risk for 30s with no manual response. Ship Captain, please contact the controller immediately.`;
    const encodedMsg = encodeURIComponent(message);
    const phone = shipment?.controller_phone || '911'; // Fallback
    window.open(`https://wa.me/${phone.replace('+', '')}?text=${encodedMsg}`, '_blank');
    onClose();
  };

  const handleManualAction = () => {
    const message = `Shipment ${shipment?.id} alert received. I am handling this.`;
    const encodedMsg = encodeURIComponent(message);
    const phone = shipment?.controller_phone || '911';
    window.open(`https://wa.me/${phone.replace('+', '')}?text=${encodedMsg}`, '_blank');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="escalation-overlay">
      <div className={`escalation-modal ${isPulsing ? 'pulse-urgent' : ''}`}>
        <div className="esc-header">
          <h2>CRITICAL ESCALATION</h2>
        </div>
        
        <div className="esc-body">
          <p className="esc-msg">
            Shipment <span className="highlight">{shipment?.id}</span> is <strong>AT RISK</strong> due to {shipment?.issue || 'Disruption'}.
          </p>
          
          <div className="timer-container">
            <svg className="timer-svg" viewBox="0 0 100 100">
              <circle className="timer-bg" cx="50" cy="50" r="45" />
              <circle 
                className="timer-progress" 
                cx="50" cy="50" r="45" 
                style={{ strokeDashoffset: (283 * (30 - timeLeft)) / 30 }}
              />
            </svg>
            <div className="timer-text">{timeLeft}s</div>
          </div>
          
          <p className="esc-warning">
            {timeLeft > 0 
              ? `Automatic escalation to Controller in ${timeLeft} seconds...`
              : "Escalating now..."}
          </p>
        </div>

        <div className="esc-footer">
          <button className="esc-btn handle" onClick={handleManualAction}>
            🙋 I will handle this
          </button>
          <button className="esc-btn close" onClick={onClose}>
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
