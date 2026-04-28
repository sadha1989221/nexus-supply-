import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import './AIChat.css';



const QUICK_PROMPTS = [
  { label: '📋 Daily Brief',       text: 'Generate a daily operational briefing for today.' },
  { label: '⚠️ Top Risks',         text: 'What are the top 3 supply chain risks I should focus on right now?' },
  { label: '🚢 Reroute Options',   text: 'What rerouting options exist for shipments currently delayed by port congestion?' },
  { label: '💰 Cost Exposure',     text: 'Estimate the total cost exposure from all active disruptions.' },
  { label: '🌤️ Weather Risk',      text: 'Which routes face highest weather risk in the next 48 hours?' },
  { label: '✅ Mitigation Plan',   text: 'Give me a prioritised mitigation plan for active disruptions.' },
];

export default function AIChat() {
  const { disruptions, shipments, routes, API } = useApp();
  const [messages,  setMessages]  = useState([]);
  const [input,     setInput]     = useState('');
  const [loading,   setLoading]   = useState(false);
  const [aiStatus,  setAiStatus]  = useState(null);
  const [briefMode, setBriefMode] = useState(false);
  const [abortController, setAbortController] = useState(null);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  // Fetch AI status on mount
  useEffect(() => {
    if (!API) return;
    fetch(`${API}/api/ai/status`)
      .then(r => {
        if (!r.ok) throw new Error("404");
        return r.json();
      })
      .then(setAiStatus)
      .catch(() => setAiStatus({ provider: 'offline', active: false, message: 'AI Endpoints not found — Restart Backend' }));
  }, [API]);

  // Scroll to bottom on new messages
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Build context from live platform data
  const buildContext = () => ({
    active_disruptions:  disruptions.filter(d => d.status === 'ACTIVE').length,
    total_disruptions:   disruptions.length,
    active_shipments:    shipments.length,
    delayed_shipments:   shipments.filter(s => s.status === 'DELAYED').length,
    routes_monitored:    routes.length,
    high_severity_count: disruptions.filter(d => d.severity >= 0.7 && d.status === 'ACTIVE').length,
    top_active_disruptions: disruptions.filter(d => d.status === 'ACTIVE').slice(0, 3).map(d => ({
      type: d.type, location: d.location, severity: d.severity, delay_hours: d.delay_hours
    })),
  });

  const sendMessage = async (text) => {
    const userText = text || input.trim();
    if (!userText) return;
    setInput('');

    const userMsg = { role: 'user', content: userText };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setLoading(true);

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newHistory,
          context:  buildContext(),
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.reply || data.error || 'No response',
        provider: data.provider,
      }]);
    } catch (e) {
      if (e.name === 'AbortError') {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '⏹️ Request cancelled by user.',
          provider: 'system',
        }]);
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '⚠️ Could not reach the backend. Make sure `python main.py` is running on port 8000.',
          provider: 'error',
        }]);
      }
    }
    setLoading(false);
    setAbortController(null);
  };

  const stopPrompt = () => {
    if (abortController) {
      abortController.abort();
    }
  };

  const startNewChat = () => {
    clearChat();
    setAbortController(null);
    setLoading(false);
  };

  const fetchDailyBrief = async () => {
    setBriefMode(true); setLoading(true);
    try {
      const res  = await fetch(`${API}/api/ai/daily-brief`, { method: 'POST' });
      const data = await res.json();
      setMessages(prev => [...prev,
        { role: 'user',      content: '📋 Generate today\'s operational briefing' },
        { role: 'assistant', content: data.brief || data.error, provider: data.provider, isBrief: true },
      ]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ Backend unreachable.', provider: 'error' }]);
    }
    setLoading(false); setBriefMode(false);
  };

  const clearChat = () => setMessages([]);

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div className="aichat-page animate-fade">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Antigravity Copilot</h1>
          <p className="page-sub">Powered by Gemini 3.1 Pro · real-time supply chain context</p>
        </div>
        <div className="ai-header-right">
          {aiStatus && (
            <div className={`ai-status-badge ${aiStatus.active ? 'on' : 'fallback'}`}>
              <span className="ai-status-dot" />
              {aiStatus.provider === 'groq'   && '⚡ Groq · Llama 3 70B'}
              {aiStatus.provider === 'gemini' && '✨ Gemini 3.1 Pro'}
              {aiStatus.provider === 'none'   && '🔧 Rule-based fallback'}
              {aiStatus.provider === 'offline'&& '🔴 Backend offline'}
            </div>
          )}
          {messages.length > 0 && (
            <button className="new-chat-btn" onClick={startNewChat}>+ New Chat</button>
          )}
        </div>
      </div>

      {/* Provider setup card — shown when no real AI configured */}
      {aiStatus && !aiStatus.active && (
        <div className="setup-card">
          <div className="setup-icon">🔑</div>
          <div className="setup-body">
            <div className="setup-title">Add a free API key to enable real AI</div>
            <div className="setup-steps">
              <div className="setup-step">
                <span className="step-num">1</span>
                <span>Get a <strong>free</strong> Groq key at <a href="https://console.groq.com" target="_blank" rel="noreferrer">console.groq.com</a> — 14,400 req/day, takes 30 seconds</span>
              </div>
              <div className="setup-step">
                <span className="step-num">2</span>
                <span>Copy <code>backend/.env.example</code> → <code>backend/.env</code></span>
              </div>
              <div className="setup-step">
                <span className="step-num">3</span>
                <span>Set <code>AI_PROVIDER=groq</code> and <code>GROQ_API_KEY=your_key</code></span>
              </div>
              <div className="setup-step">
                <span className="step-num">4</span>
                <span>Restart the backend — full AI activates instantly</span>
              </div>
            </div>
            <div className="setup-note">Rule-based fallback is still usable below while you set up.</div>
          </div>
        </div>
      )}

      <div className="chat-layout">
        {/* Sidebar: Quick prompts + context panel */}
        <div className="chat-sidebar">
          <div className="qs-title">Quick Prompts</div>
          {QUICK_PROMPTS.map((q, i) => (
            <button key={i} className="quick-btn" onClick={() => sendMessage(q.text)} disabled={loading}>
              {q.label}
            </button>
          ))}
          <button className="brief-btn" onClick={fetchDailyBrief} disabled={loading}>
            {briefMode ? <><span className="mini-spin" /> Generating…</> : '📊 Generate Daily Brief'}
          </button>

          {/* Live context */}
          <div className="ctx-panel">
            <div className="ctx-title">Live Context Sent to AI</div>
            <div className="ctx-row"><span>Active disruptions</span><span className="ctx-val red">{disruptions.filter(d=>d.status==='ACTIVE').length}</span></div>
            <div className="ctx-row"><span>High severity</span><span className="ctx-val red">{disruptions.filter(d=>d.severity>=0.7&&d.status==='ACTIVE').length}</span></div>
            <div className="ctx-row"><span>Active shipments</span><span className="ctx-val">{shipments.length}</span></div>
            <div className="ctx-row"><span>Delayed shipments</span><span className="ctx-val amber">{shipments.filter(s=>s.status==='DELAYED').length}</span></div>
            <div className="ctx-row"><span>Routes monitored</span><span className="ctx-val cyan">{routes.length}</span></div>
          </div>
        </div>

        {/* Chat window */}
        <div className="chat-window">
          <div className="messages-area">
            {messages.length === 0 && (
              <div className="empty-chat">
                <div className="empty-icon">🤖</div>
                <div className="empty-title">Antigravity AI is ready</div>
                <div className="empty-sub">Ask anything about your supply chain — routes, disruptions, cost exposure, mitigation strategies, or carrier performance. Live platform data is automatically included in every query.</div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`msg msg-${m.role} ${m.isBrief ? 'msg-brief' : ''} animate-slide`}>
                <div className="msg-avatar">
                  {m.role === 'user' ? '👤' : '🤖'}
                </div>
                <div className="msg-body">
                  <div className="msg-meta">
                    {m.role === 'user' ? 'You' : 'Antigravity AI'}
                    {m.provider && m.role === 'assistant' && (
                      <span className="msg-provider">{m.provider}</span>
                    )}
                  </div>
                  <div className="msg-content">
                    <MarkdownText text={m.content} />
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="msg msg-assistant animate-fade">
                <div className="msg-avatar">🤖</div>
                <div className="msg-body">
                  <div className="msg-meta">Antigravity AI</div>
                  <div className="typing-indicator">
                    <span /><span /><span />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input bar */}
          <div className="input-bar">
            <textarea
              ref={inputRef}
              className="chat-input"
              placeholder="Ask about routes, disruptions, cost impact, mitigation strategies…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={1}
              disabled={loading}
            />
            {loading ? (
              <button className="stop-btn" onClick={stopPrompt}>
                ⏹️ Stop
              </button>
            ) : (
              <button
                className="send-btn"
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
              >
                ↑
              </button>
            )}
          </div>
          <div className="input-hint">Press Enter to send · Shift+Enter for new line</div>
        </div>
      </div>
    </div>
  );
}

// Minimal markdown renderer: bold, bullets, line breaks
function MarkdownText({ text }) {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <div className="md-text">
      {lines.map((line, i) => {
        if (!line.trim()) return <br key={i} />;
        // Bold: **text**
        const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
          part.startsWith('**') && part.endsWith('**')
            ? <strong key={j}>{part.slice(2,-2)}</strong>
            : part
        );
        // Bullet
        if (line.trim().startsWith('- ') || line.trim().startsWith('• ') || /^\d+\.\s/.test(line.trim())) {
          return <div key={i} className="md-bullet">{parts}</div>;
        }
        // Heading
        if (line.trim().startsWith('# ') || line.trim().startsWith('## ')) {
          return <div key={i} className="md-heading">{parts}</div>;
        }
        return <div key={i}>{parts}</div>;
      })}
    </div>
  );
}
