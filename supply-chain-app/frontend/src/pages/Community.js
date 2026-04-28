import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import './Community.css';

export default function Community() {
  const { API } = useApp();
  const [view, setView] = useState('join'); // 'join' or 'hub'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Normal User',
    transport_mode: 'Landways',
    phone: '',
    details: ''
  });
  const [members, setMembers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Discussions
  const basePosts = [
    { id: 1, author: "Marco Rossi", role: "Logistics Manager", time: "2m ago", content: "Severe congestion at Port of Genoa. Anyone seeing delays for Mediterranean routes?", replies: 12, likes: 24, type: "ALERT", boosted: false },
    { id: 2, author: "Sarah Chen", role: "Supply Chain Analyst", time: "15m ago", content: "AI model predicted the Suez Canal surge perfectly. We're rerouting 3 vessels to Cape of Good Hope.", replies: 5, likes: 42, type: "INSIGHT", boosted: false },
    { id: 3, author: "James Wilson", role: "Fleet Director", time: "1h ago", content: "Looking for partners for a new sustainable rail link from Shanghai to Hamburg. DM for details.", replies: 8, likes: 15, type: "COLLAB", boosted: false },
    { id: 4, author: "Dr. Elena Vance", role: "Researcher", time: "3h ago", content: "Published a new paper on quantum-resilient supply chain encryption. Would love feedback from the community.", replies: 21, likes: 89, type: "RESEARCH", boosted: false }
  ];

  const [feedPosts, setFeedPosts] = useState(basePosts);
  const { disruptions, shipments, members: appContextMembers } = useApp();

  useEffect(() => {
    if (disruptions && disruptions.length > 0) {
      const latest = disruptions[0];
      const newPost = {
        id: Date.now(),
        author: "System Intel",
        role: "NexusFlow AI",
        time: "Just now",
        content: `⚠️ LIVE INTEL: ${latest.label} detected at ${latest.location}. Recommended Action: ${latest.recommendation}`,
        replies: 0,
        likes: 0,
        type: "ALERT",
        boosted: false
      };
      setFeedPosts([newPost, ...basePosts]);
    }
  }, [disruptions]);

  const [activeFilter, setActiveFilter] = useState('ALL');

  // Mock People to Follow
  const [suggestedPeople, setSuggestedPeople] = useState([
    { name: "John 'Logistics' Doe", bio: "20 years in Global Freight", avatar: "JD", following: false },
    { name: "Amara Okoro", bio: "Sustainability Expert", avatar: "AO", following: false },
    { name: "Sven Berg", bio: "Blockchain & Logistics Guru", avatar: "SB", following: false }
  ]);

  // Mock Active Connections
  const [connections, setConnections] = useState([
    { id: 'u1', name: "Captain Haddock", status: "online", avatar: "CH", role: "Fleet Master", bio: "Navigating the North Atlantic since '98.", connections_count: 1420, activity: "Monitoring Route R-001" },
    { id: 'u2', name: "Elena Volkov", status: "away", avatar: "EV", role: "Customs Strategist", bio: "Expert in EU-Asia trade compliance.", connections_count: 850, activity: "Last seen 5m ago" },
    { id: 'u3', name: "Marcus Thorne", status: "online", avatar: "MT", role: "AI Ops Lead", bio: "Building the future of predictive logistics.", connections_count: 2100, activity: "Analyzing Suez telemetry" }
  ]);

  const [selectedMember, setSelectedMember] = useState(null);
  const [chatUser, setChatUser] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { from: 'them', text: 'Hi! Are you seeing the weather delay in Shanghai?' }
  ]);
  const [chatInput, setChatInput] = useState('');

  const [editingProfile, setEditingProfile] = useState(false);
  const [hubSubView, setHubSubView] = useState('feed'); // 'feed', 'network', 'halls', 'resources'
  const reach = 450 + (connections.length * 120);

  const handleBoost = (id) => {
    setFeedPosts(prev => prev.map(post => {
      if (post.id === id) {
        return { ...post, likes: post.boosted ? post.likes - 1 : post.likes + 1, boosted: !post.boosted };
      }
      return post;
    }));
  };

  const handleSimulatedUpload = (type) => {
    alert(`Initializing Secure ${type} Upload...\nEncryption: AES-256 Active\nThis is a demonstration feature.`);
  };

  const toggleFollow = (index) => {
    const newPeople = [...suggestedPeople];
    newPeople[index].following = !newPeople[index].following;
    setSuggestedPeople(newPeople);
    if (newPeople[index].following) {
      setConnections(prev => [{ name: newPeople[index].name, status: "online", avatar: newPeople[index].avatar }, ...prev]);
    }
  };

  const handleLiveServerClick = () => {
    alert("Live Server Not Found: This application is for demonstration purposes only.");
  };

  const openChat = (user) => {
    setChatUser(user);
    setChatMessages([{ from: 'them', text: `Hello! This is ${user.name}. How can I help with your logistics operations today?` }]);
  };

  const sendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatMessages(prev => [...prev, { from: 'me', text: chatInput }]);
    setChatInput('');
    // Simulate auto-reply
    setTimeout(() => {
      setChatMessages(prev => [...prev, { from: 'them', text: "Acknowledged. Updating my operational status now." }]);
    }, 1000);
  };

  useEffect(() => {
    fetchMembers();
    // Check if user already "joined" in this session
    const hasJoined = localStorage.getItem('nexus_community_joined');
    if (hasJoined) setView('hub');
  }, []);

  const fetchMembers = async () => {
    try {
      const res = await fetch(`${API}/api/community/members`);
      const data = await res.json();
      setMembers(data.members || []);
    } catch (e) {
      console.error("Failed to fetch community members", e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(false);
    try {
      const res = await fetch(`${API}/api/community/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setSuccess(true);
        localStorage.setItem('nexus_community_joined', 'true');
        setTimeout(() => {
          setView('hub');
        }, 2000);
        fetchMembers();
      }
    } catch (e) {
      alert("Error joining community. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (view === 'hub') {
    return (
      <div className="community-hub-page animate-fade">
        <aside className="hub-sidebar">
          <div className="hub-profile-card">
            <div className="profile-banner"></div>
            <div className="profile-avatar">{formData.name ? formData.name[0].toUpperCase() : 'U'}</div>
            <h3>{formData.name || 'Community Member'}</h3>
            <p>{formData.role || 'NexusFlow Explorer'}</p>
            <div className="profile-stats">
              <div className="stat-clickable" onClick={() => setHubSubView('network')}>
                <span>{connections.length + 12}</span> Connects
              </div>
              <div className="stat-clickable" onClick={() => alert(`Operational Reach: ${reach}\n\nThis represents your influence across the NexusFlow network, including vessel captains, port authorities, and analysts who have interacted with your intel.`)}>
                <span>{reach}</span> Reach
              </div>
            </div>
            <button className="upgrade-profile-btn" onClick={() => setEditingProfile(true)}>
              Edit & Upgrade Profile ⚙️
            </button>
          </div>
          
          <nav className="hub-nav">
            <button className={`nav-item ${hubSubView === 'feed' ? 'active' : ''}`} onClick={() => setHubSubView('feed')}>🛰️ Global Feed</button>
            <button className={`nav-item ${hubSubView === 'network' ? 'active' : ''}`} onClick={() => setHubSubView('network')}>🤝 My Network</button>
            <button className={`nav-item ${hubSubView === 'halls' ? 'active' : ''}`} onClick={() => setHubSubView('halls')}>🏛️ Discussion Halls</button>
            <button className={`nav-item ${hubSubView === 'resources' ? 'active' : ''}`} onClick={() => setHubSubView('resources')}>📦 Resource Hub</button>
            <button className="nav-item" onClick={handleLiveServerClick}>⚙️ Settings</button>
          </nav>
        </aside>

        <main className="hub-content">
          {hubSubView === 'feed' && (
            <>
              <div className="feed-header">
                <h2>Live NexusFeed</h2>
                <div className="feed-filters">
                  <button className={`filter-chip ${activeFilter === 'ALL' ? 'active' : ''}`} onClick={() => setActiveFilter('ALL')}>All</button>
                  <button className={`filter-chip ${activeFilter === 'ALERT' ? 'active' : ''}`} onClick={() => setActiveFilter('ALERT')}>Alerts</button>
                  <button className={`filter-chip ${activeFilter === 'INSIGHT' ? 'active' : ''}`} onClick={() => setActiveFilter('INSIGHT')}>Insights</button>
                </div>
              </div>

              <div className="post-creator">
                <textarea placeholder="Share a disruption or solution..."></textarea>
                <div className="post-actions">
                  <div className="action-icons">
                    <button className="action-btn" onClick={() => handleSimulatedUpload('Telemetry Log')}>📎 Attach Log</button>
                    <button className="action-btn" onClick={() => handleSimulatedUpload('Operational Photo')}>🖼️ Photo</button>
                  </div>
                  <button className="post-btn" onClick={() => { alert("Broadcasting to Global Fleet..."); setReach(prev => prev + 1); }}>Broadcast</button>
                </div>
              </div>

              <div className="discussion-list">
                {feedPosts.filter(p => activeFilter === 'ALL' || p.type === activeFilter).map(post => (
                  <div key={post.id} className="hub-post-card">
                    <div className="post-header">
                      <div className="post-avatar">{post.author[0]}</div>
                      <div className="post-meta">
                        <div className="post-author">{post.author} <span className={`post-type-tag ${post.type.toLowerCase()}`}>{post.type}</span></div>
                        <div className="post-role">{post.role} • {post.time}</div>
                      </div>
                    </div>
                    <div className="post-body">{post.content}</div>
                    <div className="post-footer">
                      <button className="footer-btn" onClick={handleLiveServerClick}>💬 {post.replies} Replies</button>
                      <button className={`footer-btn ${post.boosted ? 'active' : ''}`} onClick={() => handleBoost(post.id)}>🚀 {post.likes} Boosts</button>
                      <button className="footer-btn" onClick={handleLiveServerClick}>🔗 Share</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {hubSubView === 'network' && (
            <div className="network-full-view animate-slide">
              <div className="feed-header">
                <h2>My Professional Network</h2>
                <p style={{color: '#8da2b5', fontSize: '0.9rem'}}>Showing all active and historical connections on NexusFlow.</p>
              </div>
              <div className="network-grid">
                {[...connections, ...suggestedPeople.filter(p => !p.following)].map((person, i) => (
                  <div key={i} className="network-full-card">
                    <div className="nf-avatar">{person.avatar || person.name[0]}</div>
                    <div className="nf-info">
                      <div className="nf-name">{person.name}</div>
                      <div className="nf-bio">{person.bio || (person.status === 'online' ? '🟢 Active Now' : '🌙 Away')}</div>
                    </div>
                    <div className="nf-actions">
                      <button className="nf-btn primary" onClick={handleLiveServerClick}>Message</button>
                      <button className="nf-btn" onClick={handleLiveServerClick}>View Logistics Profile</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hubSubView === 'halls' && (
            <div className="network-full-view animate-slide">
              <div className="feed-header">
                <h2>Discussion Halls</h2>
                <p style={{color: '#8da2b5', fontSize: '0.9rem'}}>Real-time operational rooms for specific trade corridors.</p>
              </div>
              <div className="network-grid">
                {[
                  { name: "Suez Transit Comms", desc: "Active coordination for Red Sea disruptions.", icon: "🌊", users: 124 },
                  { name: "Baltic Freight Hall", desc: "Winter routing and ice-breaking status.", icon: "❄️", users: 56 },
                  { name: "Panama Canal Logic", desc: "Drought impact and slot optimization.", icon: "🚢", users: 89 },
                  { name: "Silk Road Rail Ops", desc: "Eurasian land-bridge tracking.", icon: "🚆", users: 212 }
                ].map((hall, i) => (
                  <div key={i} className="network-full-card">
                    <div className="nf-avatar" style={{background: 'rgba(0, 210, 255, 0.1)', color: '#00d2ff'}}>{hall.icon}</div>
                    <div className="nf-info">
                      <div className="nf-name">{hall.name}</div>
                      <div className="nf-bio">{hall.desc}</div>
                      <div style={{fontSize: '0.7rem', color: '#00ff9d', marginTop: '8px'}}>⚡ {hall.users} active operators</div>
                    </div>
                    <button className="nf-btn primary" onClick={handleLiveServerClick}>Enter Hall</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hubSubView === 'resources' && (
            <div className="network-full-view animate-slide">
              <div className="feed-header">
                <h2>Resource Hub</h2>
                <p style={{color: '#8da2b5', fontSize: '0.9rem'}}>Critical reports, whitepapers, and operational templates.</p>
              </div>
              <div className="network-grid">
                {[
                  { name: "Q1 Global Risk Report", type: "PDF · 4.2 MB", icon: "📊" },
                  { name: "Route Optimization v2", type: "Template · Excel", icon: "📈" },
                  { name: "Alternative Fuel Map", type: "Research · Web", icon: "🌱" },
                  { name: "Disruption Recovery Protocol", type: "SOP · PDF", icon: "🛡️" }
                ].map((res, i) => (
                  <div key={i} className="network-full-card">
                    <div className="nf-avatar" style={{background: 'rgba(167, 139, 250, 0.1)', color: '#a78bfa'}}>{res.icon}</div>
                    <div className="nf-info">
                      <div className="nf-name">{res.name}</div>
                      <div className="nf-bio">{res.type}</div>
                    </div>
                    <button className="nf-btn" onClick={handleLiveServerClick}>Download Access</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        <aside className="hub-network">
          <div className="network-card">
            <div className="network-sub-title">Suggested Connections</div>
            <div className="suggested-list">
              {suggestedPeople.map((person, i) => (
                <div key={i} className="suggested-item">
                  <div className="suggested-avatar">{person.avatar}</div>
                  <div className="suggested-info">
                    <div className="suggested-name">{person.name}</div>
                    <div className="suggested-bio">{person.bio}</div>
                  </div>
                  <button 
                    className={`follow-btn ${person.following ? 'following' : ''}`}
                    onClick={() => toggleFollow(i)}
                  >
                    {person.following ? '✓' : '+'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="network-card">
            <div className="network-sub-title">Your Network</div>
            <div className="suggested-list">
              {connections.map((c, i) => (
                <div key={i} className="suggested-item clickable" onClick={() => setSelectedMember(c)}>
                  <div className={`suggested-avatar ${c.status}`}>{c.avatar}</div>
                  <div className="suggested-body">
                    <div className="suggested-name">{c.name}</div>
                    <div className="suggested-bio">{c.role}</div>
                  </div>
                  <button className="follow-btn" onClick={(e) => { e.stopPropagation(); openChat(c); }}>💬</button>
                </div>
              ))}
            </div>
            <button className="view-all-btn" onClick={() => setHubSubView('network')}>Expand Directory →</button>
          </div>

          <div className="chat-card">
            <div className="chat-header">
              <h3>Live Ops Chat</h3>
              <span className="online-indicator"></span>
            </div>
            <div className="chat-preview">
              <div className="chat-msg"><strong>Admin:</strong> AI detected new weather risk...</div>
              <div className="chat-msg"><strong>Ken:</strong> Rerouting fleet SHP-104...</div>
            </div>
            <button className="open-chat-btn" onClick={() => setHubSubView('halls')}>Enter Operations Room</button>
          </div>
        </aside>

        {/* Member Profile Modal */}
        {selectedMember && (
          <div className="profile-edit-overlay" onClick={() => setSelectedMember(null)}>
            <div className="profile-edit-modal animate-slide-up" onClick={e => e.stopPropagation()}>
              <div className="edit-modal-header">
                <h2>Operational Profile</h2>
                <button className="close-edit-btn" onClick={() => setSelectedMember(null)}>×</button>
              </div>
              <div className="edit-modal-body">
                <div className="member-profile-top">
                  <div className="member-profile-avatar">{selectedMember.avatar}</div>
                  <div className="member-profile-info">
                    <h3>{selectedMember.name}</h3>
                    <p className="m-role">{selectedMember.role}</p>
                    <p className="m-status">🟢 {selectedMember.status.toUpperCase()}</p>
                  </div>
                </div>
                <div className="member-stats-row">
                  <div className="m-stat" onClick={() => { setSelectedMember(null); setHubSubView('network'); }}>
                    <div className="m-stat-val">{selectedMember.connections_count}</div>
                    <div className="m-stat-lab">Connections</div>
                  </div>
                  <div className="m-stat">
                    <div className="m-stat-val">98%</div>
                    <div className="m-stat-lab">Reliability</div>
                  </div>
                </div>
                <div className="member-bio-section">
                  <label>Bio & Strategy</label>
                  <p>{selectedMember.bio}</p>
                  <label>Recent Activity</label>
                  <p className="m-activity">📡 {selectedMember.activity}</p>
                </div>
              </div>
              <div className="edit-modal-footer">
                <button className="chat-with-btn" onClick={() => { openChat(selectedMember); setSelectedMember(null); }}>Start Secure Chat</button>
                <button className="view-log-btn" onClick={handleLiveServerClick}>View Logistics Log</button>
              </div>
            </div>
          </div>
        )}

        {/* Chat Window */}
        {chatUser && (
          <div className="chat-window-container">
            <div className="chat-window animate-slide-up">
              <div className="cw-header">
                <div className="cw-user">
                  <div className="cw-avatar">{chatUser.avatar}</div>
                  <div className="cw-info">
                    <div className="cw-name">{chatUser.name}</div>
                    <div className="cw-status">Active Now</div>
                  </div>
                </div>
                <button className="cw-close" onClick={() => setChatUser(null)}>✕</button>
              </div>
              <div className="cw-body">
                {chatMessages.map((m, i) => (
                  <div key={i} className={`cw-msg ${m.from}`}>
                    {m.text}
                  </div>
                ))}
              </div>
              <form className="cw-footer" onSubmit={sendChatMessage}>
                <input 
                  type="text" 
                  placeholder="Type a secure message..." 
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                />
                <button type="submit">➤</button>
              </form>
            </div>
          </div>
        )}

        {/* Profile Edit Modal */}
        {editingProfile && (
          <div className="profile-edit-overlay">
            <div className="profile-edit-modal animate-slide">
              <div className="edit-modal-header">
                <h2>NexusFlow Profile Settings</h2>
                <button className="close-edit-btn" onClick={() => setEditingProfile(false)}>×</button>
              </div>
              <div className="edit-modal-body">
                <div className="edit-avatar-section">
                  <div className="edit-avatar-large">{formData.name ? formData.name[0].toUpperCase() : 'U'}</div>
                  <button className="change-photo-btn" onClick={handleLiveServerClick}>Change Professional Avatar</button>
                </div>
                <div className="edit-form-grid">
                  <div className="edit-group">
                    <label>Full Name</label>
                    <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                  </div>
                  <div className="edit-group">
                    <label>Operational Role</label>
                    <input type="text" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} />
                  </div>
                </div>
                <div className="edit-premium-upsell">
                  <div className="upsell-icon">⭐</div>
                  <div className="upsell-text">
                    <h4>Upgrade to Fleet Commander</h4>
                    <p>Get verified badges, priority broadcasting, and deep analytics.</p>
                  </div>
                  <button className="upsell-btn" onClick={handleLiveServerClick}>Upgrade</button>
                </div>
              </div>
              <div className="edit-modal-footer">
                <button className="save-profile-btn" onClick={() => setEditingProfile(false)}>Save & Sync Changes</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="community-page">
      <header className="community-header">
        <h1 className="community-title">NexusFlow Hub</h1>
        <p className="community-sub">Join the next generation of supply chain intelligence and collaboration.</p>
      </header>

      <div className="community-grid">
        <div className="community-form-card">
          {success ? (
            <div className="success-msg">
              ✨ Welcome, {formData.name}! Entering the NexusFlow Hub...
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Enter your name" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="name@example.com" 
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number (WhatsApp/SMS)</label>
                <input 
                  type="tel" 
                  className="form-input" 
                  placeholder="+1 234 567 890" 
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Professional Role</label>
                <select 
                  className="form-select"
                  value={formData.role}
                  onChange={e => setFormData({...formData, role: e.target.value})}
                >
                  <option value="Normal User">Independent Explorer</option>
                  <option value="Driver">Fleet Specialist</option>
                  <option value="Logistics Manager">Operations Lead</option>
                  <option value="Supply Chain Pro">Intelligence Analyst</option>
                  <option value="Researcher">Academic Researcher</option>
                  <option value="Other">Logistics Partner</option>
                </select>
              </div>

              <div className="form-group">
                <label>Primary Focus</label>
                <select 
                  className="form-select"
                  value={formData.transport_mode}
                  onChange={e => setFormData({...formData, transport_mode: e.target.value})}
                >
                  <option value="Landways">Global Landways</option>
                  <option value="Airways">Global Airways</option>
                  <option value="Waterways">Global Waterways</option>
                  <option value="Multimodal">Multimodal Logistics</option>
                </select>
              </div>

              <button type="submit" className="submit-btn" disabled={submitting}>
                {submitting ? 'Initializing...' : 'Join the NexusFlow Hub'}
              </button>
            </form>
          )}
        </div>

        <div className="community-info">
          <div className="info-card">
            <h3>🌐 The Network</h3>
            <p style={{color: '#8da2b5', fontSize: '0.9rem', marginBottom: '1.5rem'}}>
              Access a real-time ecosystem where professionals solve global disruptions together.
            </p>
            <div className="member-list">
              {members.slice(0, 3).map((m, i) => (
                <div key={i} className="member-item animate-fade">
                  <div className="member-avatar">{m.name[0].toUpperCase()}</div>
                  <div className="member-body">
                    <div className="member-name">{m.name}</div>
                    <div className="member-meta">
                      <span className="badge badge-role">{m.role}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-spacer" />
          <div className="info-card stats-card">
            <div className="stat-item">
              <div className="stat-val">{1240 + (members?.length || 0)}</div>
              <div className="stat-lab">Professionals</div>
            </div>
            <div className="stat-item">
              <div className="stat-val">{850 + disruptions.length}</div>
              <div className="stat-lab">Daily Insights</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
