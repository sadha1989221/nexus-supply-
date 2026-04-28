import React, { useState } from 'react';
import './ProfileModal.css';

export default function ProfileModal({ isOpen, user, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: user?.name || '',
    role: user?.role || '',
    avatar: user?.avatar || ''
  });

  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    setSaving(true);
    // Simulate API delay
    setTimeout(() => {
      onSave(formData);
      setSaving(false);
      onClose();
    }, 600);
  };

  return (
    <div className="profile-modal-overlay">
      <div className="profile-modal-content animate-slide-up">
        <div className="pm-header">
          <h2>Edit Professional Profile</h2>
          <button className="pm-close" onClick={onClose}>✕</button>
        </div>

        <div className="pm-body">
          <div className="pm-avatar-preview">
            {formData.avatar ? (
              <img src={formData.avatar} alt="Avatar" className="pm-avatar-img" />
            ) : (
              <div className="pm-avatar-circle">
                {formData.name ? formData.name[0].toUpperCase() : '?'}
              </div>
            )}
            <p>System Avatar: {formData.role}</p>
          </div>

          <div className="pm-form-group">
            <label>Profile Photo URL</label>
            <input 
              type="text" 
              value={formData.avatar} 
              onChange={(e) => setFormData({...formData, avatar: e.target.value})}
              placeholder="https://example.com/photo.jpg"
              className="pm-full-width-input"
            />
          </div>

          <div className="pm-form-group">
            <label>Full Name</label>
            <input 
              type="text" 
              value={formData.name} 
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Enter your name"
            />
          </div>

          <div className="pm-form-group">
            <label>Operational Role</label>
            <select 
              value={formData.role} 
              onChange={(e) => setFormData({...formData, role: e.target.value})}
            >
              <option value="Fleet Admiral">Fleet Admiral</option>
              <option value="Logistics Director">Logistics Director</option>
              <option value="Route Optimizer">Route Optimizer</option>
              <option value="Supply Chain Lead">Supply Chain Lead</option>
              <option value="Operations Manager">Operations Manager</option>
            </select>
          </div>

          <div className="pm-info-box">
            <p>Your profile updates will be reflected across the global NexusFlow network immediately.</p>
          </div>
        </div>

        <div className="pm-footer">
          <button className="pm-btn-cancel" onClick={onClose}>Cancel</button>
          <button className="pm-btn-save" onClick={handleSave} disabled={saving}>
            {saving ? 'Synchronizing...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
