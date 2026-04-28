import React from 'react';
import { useApp } from '../context/AppContext';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import './Analytics.css';

const COLORS = ['#00d2ff','#ff3b6b','#ffb800','#00ff9d','#a855f7','#ec4899'];

const RADAR_DATA = [
  {metric:'Route Health',  score:82},
  {metric:'Forecast Acc.', score:91},
  {metric:'Response Time', score:75},
  {metric:'Cost Efficiency',score:68},
  {metric:'Carrier Perf.', score:87},
  {metric:'Port Clearance', score:60},
];

export default function Analytics() {
  const { analytics, disruptions } = useApp();

  const byType  = analytics?.by_type  || [];
  const byRoute = analytics?.by_route || [];
  const sevDist = analytics?.severity_dist || {LOW:0,MEDIUM:0,HIGH:0};
  const radarData = analytics?.radar_data || RADAR_DATA;
  const insights = analytics?.insights || INSIGHTS;

  const sevData = [
    {name:'Low',    value:sevDist.LOW,    color:'#00ff9d'},
    {name:'Medium', value:sevDist.MEDIUM, color:'#ffb800'},
    {name:'High',   value:sevDist.HIGH,   color:'#ff3b6b'},
  ];

  const total = sevData.reduce((a,b)=>a+b.value,0) || 1;

  return (
    <div className="analytics-page animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics &amp; Intelligence</h1>
          <p className="page-sub">Disruption patterns, performance metrics, and predictive insights</p>
        </div>
      </div>

      {/* Summary strip */}
      <div className="analytics-strip">
        <StripStat label="Total Events Logged"    value={disruptions.length}                    />
        <StripStat label="High Severity"          value={sevDist.HIGH}       accent="red"        />
        <StripStat label="Medium Severity"        value={sevDist.MEDIUM}     accent="amber"      />
        <StripStat label="Low / Resolved"         value={sevDist.LOW}        accent="green"      />
        <StripStat label="AI Accuracy"            value={`${(88 + (analytics?.radar_data?.[1]?.score || 0) / 20).toFixed(1)}%`} accent="cyan" />
      </div>

      {/* Charts row 1 */}
      <div className="a-grid-2">
        {/* Disruptions by type - bar */}
        <div className="a-card">
          <div className="a-card-title">Disruptions by Type</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byType} layout="vertical" margin={{left:10}}>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" horizontal={false} />
              <XAxis type="number" stroke="#3d5a7a" tick={{fontSize:11}} />
              <YAxis type="category" dataKey="name" stroke="#3d5a7a" tick={{fontSize:11}} width={120}/>
              <Tooltip contentStyle={{background:'#0a1628',border:'1px solid rgba(0,210,255,0.2)',borderRadius:8,fontSize:12}} />
              <Bar dataKey="value" radius={[0,4,4,0]}>
                {byType.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Severity distribution - pie */}
        <div className="a-card">
          <div className="a-card-title">Severity Distribution</div>
          <div className="pie-wrap">
            <ResponsiveContainer width="60%" height={200}>
              <PieChart>
                <Pie data={sevData} cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                  dataKey="value" paddingAngle={3}>
                  {sevData.map((entry,i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{background:'#0a1628',border:'1px solid rgba(0,210,255,0.2)',borderRadius:8,fontSize:12}} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pie-legend">
              {sevData.map(s => (
                <div key={s.name} className="pie-leg-item">
                  <span className="pie-dot" style={{background:s.color}} />
                  <span className="pie-leg-name">{s.name}</span>
                  <span className="pie-leg-val">{s.value}</span>
                  <span className="pie-leg-pct" style={{color:s.color}}>
                    {Math.round(s.value/total*100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="a-grid-2">
        {/* Disruptions by route */}
        <div className="a-card">
          <div className="a-card-title">Top Affected Routes</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byRoute}>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" stroke="#3d5a7a" tick={{fontSize:10}} angle={-20} textAnchor="end" height={50}/>
              <YAxis stroke="#3d5a7a" tick={{fontSize:11}} />
              <Tooltip contentStyle={{background:'#0a1628',border:'1px solid rgba(0,210,255,0.2)',borderRadius:8,fontSize:12}} />
              <Bar dataKey="value" fill="#a855f7" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar */}
        <div className="a-card">
          <div className="a-card-title">Network Performance Radar</div>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(255,255,255,0.08)" />
              <PolarAngleAxis dataKey="metric" tick={{fontSize:10, fill:'#7a9bbf'}} />
              <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false} />
              <Radar name="Score" dataKey="score" stroke="#00d2ff" fill="#00d2ff" fillOpacity={0.15} strokeWidth={2} />
              <Tooltip contentStyle={{background:'#0a1628',border:'1px solid rgba(0,210,255,0.2)',borderRadius:8,fontSize:12}} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Insights cards */}
      <div className="a-card">
        <div className="a-card-title">🤖 AI-Generated Insights</div>
        <div className="insights-grid">
          {insights.map((ins,i) => (
            <div key={i} className="insight-card" style={{'--ins-color':ins.color}}>
              <div className="ins-icon">{ins.icon}</div>
              <div className="ins-body">
                <div className="ins-title">{ins.title}</div>
                <div className="ins-desc">{ins.desc}</div>
              </div>
              <div className="ins-tag" style={{color:ins.color}}>{ins.tag}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StripStat({ label, value, accent }) {
  return (
    <div className={`strip-stat ${accent?`ss-${accent}`:''}`}>
      <div className="ss-value">{value}</div>
      <div className="ss-label">{label}</div>
    </div>
  );
}

const DEMO_BY_TYPE = [
  {name:'Port Congestion',   value:6},
  {name:'Severe Weather',    value:5},
  {name:'Customs Delay',     value:4},
  {name:'Geopolitical Event',value:3},
  {name:'Mechanical Failure',value:2},
  {name:'Capacity Shortage', value:1},
];
const DEMO_BY_ROUTE = [
  {name:'Rotterdam→Frankfurt',value:4},
  {name:'LA→Chicago',         value:3},
  {name:'Mumbai→Rotterdam',   value:2},
  {name:'Singapore→Dubai',    value:2},
  {name:'Shanghai→LA',        value:1},
  {name:'Tokyo→Seattle',      value:1},
];
const INSIGHTS = [
  {icon:'📈',color:'#00d2ff',tag:'TREND',      title:'Port congestion rising',         desc:'Rotterdam corridor shows 40% higher congestion probability over next 72h based on vessel AIS data.'},
  {icon:'⚡',color:'#ffb800',tag:'URGENT',     title:'Typhoon risk — Pacific routes',   desc:'3 active shipments on Shanghai→LA face potential 24–48h delays. Pre-emptive rerouting recommended.'},
  {icon:'💡',color:'#a855f7',tag:'OPTIMIZE',   title:'Consolidation opportunity',      desc:'5 partial loads on Chicago→NY corridor could be merged, reducing cost exposure by est. $28K.'},
  {icon:'✅',color:'#00ff9d',tag:'RESOLVED',   title:'Frankfurt customs cleared',      desc:'Backlog from Tue now cleared. 6 held shipments released. ETA impact reduced to under 4h.'},
];
