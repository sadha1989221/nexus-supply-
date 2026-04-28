from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import asyncio, json, random
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import uvicorn
import os
from dotenv import dotenv_values
from ai_provider import ask_ai, analyze_disruption, recommend_route, get_provider_name
from notifier import notify_all_parties, send_n8n_event, send_email_notification, send_whatsapp_alert, send_sms_alert
from detectors import detect_weather_and_traffic

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic
    if not supabase:
        # Generate some historical (RESOLVED) disruptions
        for i in range(15):
            d = generate_disruption()
            d["status"] = "RESOLVED"
            d["detected_at"] = (datetime.utcnow() - timedelta(days=random.randint(1, 10))).isoformat()
            active_disruptions.append(d)
        
        # Generate some ACTIVE disruptions
        for i in range(8):
            d = generate_disruption()
            active_disruptions.append(d)
    yield
    # Shutdown logic
    websocket_clients.clear()

app = FastAPI(title="NexusFlow Supply Chain API", version="3.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

# ── Supabase Configuration ────────────────────────────────────────────────────
env_path = os.path.join(os.path.dirname(__file__), ".env")
env_vars = dotenv_values(env_path)
SUPABASE_URL = env_vars.get("SUPABASE_URL")
SUPABASE_KEY = env_vars.get("SUPABASE_KEY")

supabase = None
try:
    if SUPABASE_URL and SUPABASE_KEY:
        from supabase import create_client, Client
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
except Exception as e:
    print(f"Supabase Init Error: {e}")
    supabase = None

# ── Fallback In-Memory Data ───────────────────────────────────────────────────
ROUTES = [
    {"id":"R001","from_city":"Shanghai",   "to_city":"Los Angeles","mode":"Sea",  "distance_km":10900,"base_days":18},
    {"id":"R002","from_city":"Los Angeles","to_city":"Chicago",    "mode":"Rail", "distance_km":3200, "base_days":4},
    {"id":"R003","from_city":"Chicago",    "to_city":"New York",   "mode":"Truck","distance_km":1270, "base_days":2},
    {"id":"R004","from_city":"Rotterdam",  "to_city":"Frankfurt",  "mode":"Truck","distance_km":650,  "base_days":1},
    {"id":"R005","from_city":"Singapore",  "to_city":"Dubai",      "mode":"Sea",  "distance_km":6300, "base_days":11},
    {"id":"R006","from_city":"Dubai",      "to_city":"London",     "mode":"Air",  "distance_km":5500, "base_days":1},
    {"id":"R007","from_city":"Mumbai",     "to_city":"Rotterdam",  "mode":"Sea",  "distance_km":9300, "base_days":16},
    {"id":"R008","from_city":"Tokyo",      "to_city":"Seattle",    "mode":"Sea",  "distance_km":8200, "base_days":14},
    {"id":"R009","from_city":"Hamburg",    "to_city":"Santos",     "mode":"Sea",  "distance_km":10200,"base_days":20},
    {"id":"R010","from_city":"Shenzhen",   "to_city":"Sydney",     "mode":"Sea",  "distance_km":7400, "base_days":12},
    {"id":"R011","from_city":"Busan",      "to_city":"Vancouver",  "mode":"Sea",  "distance_km":8100, "base_days":14},
    {"id":"R012","from_city":"Barcelona",  "to_city":"Miami",      "mode":"Sea",  "distance_km":7600, "base_days":15},
    {"id":"R013","from_city":"Cape Town",  "to_city":"Antwerp",    "mode":"Sea",  "distance_km":11000,"base_days":19},
    {"id":"R014","from_city":"Istanbul",   "to_city":"Jeddah",     "mode":"Sea",  "distance_km":3200, "base_days":6},
    {"id":"R015","from_city":"Chennai",    "to_city":"Singapore",  "mode":"Sea",  "distance_km":2900, "base_days":5},
]
SUPPLIERS = ["TechCorp Industries", "Global Parts Network", "Prime Textiles", "ChemGlobal", "AutoMotive Supply", "AgriFoods Inc."]
WAREHOUSES = ["LA-Gateway Hub", "CHI-Central", "NY-East Port", "ROT-Euro Term", "DXB-Logistics", "SIN-Asia Transit"]
SHIPMENTS = [
    {"id":f"SHP-{1000+i}","route_id":ROUTES[i%len(ROUTES)]["id"],
     "cargo":random.choice(["Electronics","Pharmaceuticals","Auto Parts","Textiles","Chemicals","Food","Semiconductors","Medical Equipment","Raw Materials"]),
     "value_usd":random.randint(50000,5000000),"weight_kg":random.randint(500,100000),
     "supplier": random.choice(SUPPLIERS),
     "warehouse": random.choice(WAREHOUSES),
     "dispatch_date": (datetime.utcnow() - timedelta(days=random.randint(0, 45))).strftime("%Y-%m-%d"),
     "delay_risk": random.choice(["LOW", "LOW", "LOW", "MEDIUM", "MEDIUM", "HIGH"]),
     "progress":round(random.uniform(0.05,0.95),2),
     "owner_phone": "+1234567890",
     "controller_phone": "+1987654321",
     "sender_phone": "+1122334455",
     "receiver_phone": "+1556677889"} for i in range(50)]
DISRUPTION_TYPES = [
    {"type":"WEATHER",    "label":"Severe Weather",     "severity_min":0.4, "severity_max":0.95,"color":"#f59e0b"},
    {"type":"PORT",       "label":"Port Congestion",    "severity_min":0.3, "severity_max":0.8, "color":"#ef4444"},
    {"type":"CUSTOMS",    "label":"Customs Delay",      "severity_min":0.2, "severity_max":0.6, "color":"#8b5cf6"},
    {"type":"MECHANICAL", "label":"Mechanical Failure", "severity_min":0.5, "severity_max":0.9, "color":"#ec4899"},
    {"type":"GEOPOLITICAL","label":"Geopolitical Event", "severity_min":0.6, "severity_max":1.0, "color":"#dc2626"},
    {"type":"CAPACITY",   "label":"Capacity Shortage",  "severity_min":0.2, "severity_max":0.5, "color":"#06b6d4"},
]

active_disruptions: List[Dict] = []
community_members: List[Dict] = []
alert_counter = 0
websocket_clients: List[WebSocket] = []

# ── Data Accessors ────────────────────────────────────────────────────────────
def db_routes(): return supabase.table('routes').select('*').execute().data if supabase else ROUTES
def db_shipments(): return supabase.table('shipments').select('*').execute().data if supabase else SHIPMENTS
def db_disruption_types(): return supabase.table('disruption_types').select('*').execute().data if supabase else DISRUPTION_TYPES
def db_disruptions(): return supabase.table('disruptions').select('*').execute().data if supabase else active_disruptions

def generate_disruption():
    global alert_counter; alert_counter += 1
    dts = db_disruption_types() or DISRUPTION_TYPES
    routes_list = db_routes() or ROUTES
    
    if not dts or not routes_list:
        return {"id": "ERROR", "label": "No Data", "type": "ERROR", "severity": 0.5, "status": "ACTIVE"}
        
    dt=random.choice(dts); route=random.choice(routes_list)
    sev_min = dt.get("severity_min", 0.4)
    sev_max = dt.get("severity_max", 0.9)
    sev=round(random.uniform(sev_min, sev_max),2)
    return {"id":f"DIS-{int(datetime.utcnow().timestamp())}-{alert_counter:04d}","type":dt["type"],"label":dt["label"],
            "color":dt["color"],"severity":sev,"route_id":route["id"],
            "location":f"{route.get('from_city')} → {route.get('to_city')}",
            "delay_hours":round(sev*random.uniform(12,96),1),
            "affected_shipments":random.randint(1,8),
            "detected_at":datetime.utcnow().isoformat(),
            "status":"ACTIVE",
            "recommendation":random.choice([
                "Reroute via alternate gateway port",
                "Switch to air freight for high-priority cargo",
                "Hold shipment; replan in 6h window",
                "Expedite customs documentation",
                "Engage backup carrier on standby contract",
                "Consolidate with next available vessel"])}

class ChatMessage(BaseModel):
    role: str; content: str
class ChatRequest(BaseModel):
    messages: List[ChatMessage]; context: Optional[Dict] = None
class RouteRequest(BaseModel):
    from_city: str; to_city: str; cargo: str; constraints: Optional[str] = ""
class ShipmentCommand(BaseModel):
    id: str
    origin: str
    origin_lat: float
    origin_lng: float
    destination: str
    destination_lat: float
    destination_lng: float
    owner_phone: str
    controller_phone: str
    receiver_phone: str
    sender_phone: str
    priority: str
    email: Optional[str] = None

class FleetMember(BaseModel):
    name: str
    address: str
    phone: str
    transport_mode: str
    ship_id: str

class CommunityMember(BaseModel):
    email: str
    name: str
    role: str
    transport_mode: str
    phone: Optional[str] = None
    details: Optional[str] = None

@app.get("/")
def root(): return {"status":"NexusFlow API running","version":"3.0","ai_provider":get_provider_name(),"database":"Supabase" if supabase else "In-Memory"}

@app.get("/api/dashboard")
def get_dashboard():
    try:
        ship_data = db_shipments()
        dis_data = db_disruptions()
        route_data = db_routes()
        active_dis = [d for d in dis_data if d["status"]=="ACTIVE"]
        return {"metrics":{"active_shipments":len(ship_data),"on_time_pct":random.randint(72,88),
            "disruptions_active":len(active_dis),
            "disruptions_resolved_today":random.randint(3,12),
            "avg_delay_hours":round(sum(d.get("delay_hours", 0) for d in active_dis)/max(len(active_dis),1),1),
            "routes_monitored":len(route_data),"cost_at_risk_usd":random.randint(800000,4500000),
            "ai_recommendations":random.randint(5,18)},
            "trend":[{"day":(datetime.utcnow()-timedelta(days=6-i)).strftime("%a"),
                      "on_time":random.randint(68,92),"disruptions":random.randint(1,9)} for i in range(7)]}
    except Exception as e:
        print(f"Dashboard Error: {e}")
        return JSONResponse({"error": str(e)}, status_code=500)

@app.get("/api/shipments")
def get_shipments_api():
    try:
        enriched=[]
        ship_data = db_shipments()
        route_data = db_routes()
        dis_data = db_disruptions()
        for s in ship_data:
            # Fallback to a dummy route if not found or empty
            route = next((r for r in route_data if r["id"] == s.get("route_id")), None)
            if not route:
                route = route_data[0] if route_data else {"from_city": "Unknown", "to_city": "Unknown", "base_days": 10}
            
            dis = next((d for d in dis_data if d.get("route_id") == s.get("route_id") and d.get("status") == "ACTIVE"), None)
            
            enriched.append({
                **s,
                "route_detail": route,
                "eta_days": round(route.get("base_days", 10) * (1 - s.get("progress", 0)) * (1.25 if dis else 1.0), 1),
                "status": s.get("status") or ("DELAYED" if dis else random.choice(["ON_TIME","ON_TIME","ON_TIME","AT_RISK"])),
                "disruption": dis
            })
        return {"shipments": enriched}
    except Exception as e:
        print(f"Shipments API Error: {e}")
        return JSONResponse({"error": str(e)}, status_code=500)

@app.get("/api/shipments/{ship_id}/weather-analysis")
async def get_shipment_weather_analysis(ship_id: str):
    ship_data = db_shipments()
    route_data = db_routes()
    
    ship = next((s for s in ship_data if s["id"] == ship_id), None)
    if not ship:
        return JSONResponse({"error": "Shipment not found"}, status_code=404)
        
    route = next((r for r in route_data if r["id"] == ship.get("route_id")), None)
    if not route:
        return JSONResponse({"error": "Route not found"}, status_code=404)
        
    # Simulate current conditions
    conditions = await detect_weather_and_traffic(route["from_city"], route["to_city"])
    
    if not conditions:
        return {
            "status": "CLEAR",
            "weather": "Optimal conditions detected.",
            "recommendation": "Maintain current heading and schedule."
        }
        
    # Trigger Notifications
    parties = {
        "owner": ship.get("owner_phone"),
        "controller": ship.get("controller_phone"),
        "receiver": ship.get("receiver_phone"),
        "sender": ship.get("sender_phone")
    }
    await notify_all_parties(ship_id, conditions['type'], conditions['label'], parties)
        
    # If there is an issue, we already have details from detect_weather_and_traffic
    # But let's add a "Recommendation" field specifically for this shipment
    prompt = f"""
    DISRUPTION DETECTED for Shipment {ship_id}:
    Route: {route['from_city']} to {route['to_city']}
    Cargo: {ship['cargo']}
    Issue: {conditions['label']} ({conditions['details']})
    Severity: {conditions['severity']}
    
    Provide a specific operational recommendation (e.g., 'Delay for 24h', 'Reroute via alternate port', 'Continue with caution').
    Return only the recommendation text.
    """
    rec = await ask_ai([{"role": "user", "content": prompt}])
    
    return {
        "status": "DISRUPTED",
        "weather": conditions['label'],
        "details": conditions['details'],
        "live_data": conditions.get("live_data"),
        "recommendation": rec
    }

@app.get("/api/routes")
def get_routes_api():
    enriched=[]
    route_data = db_routes()
    dis_data = db_disruptions()
    ship_data = db_shipments()
    for r in route_data:
        dis=[d for d in dis_data if d["route_id"]==r["id"] and d["status"]=="ACTIVE"]
        enriched.append({**r,"disruptions":len(dis),
            "health_score":max(0,100-sum(d["severity"]*40 for d in dis)),
            "active_shipments":sum(1 for s in ship_data if s.get("route_id")==r["id"])})
    return {"routes":enriched}

@app.get("/api/disruptions")
def get_disruptions_api():
    dis_data = db_disruptions()
    # Only return ACTIVE or MONITORING, exclude RESOLVED for main feed
    active = [d for d in dis_data if d.get("status") != "RESOLVED"]
    return {"disruptions":active[-30:]}

@app.get("/api/disruptions/resolved")
def get_resolved_disruptions():
    dis_data = db_disruptions()
    resolved = [d for d in dis_data if d.get("status") == "RESOLVED"]
    return {"disruptions": resolved[-50:]}

@app.post("/api/disruptions/simulate")
async def simulate_disruption():
    d=generate_disruption()
    if supabase:
        supabase.table("disruptions").insert(d).execute()
    else:
        active_disruptions.append(d)
    
    # Notify n8n
    await send_n8n_event("NEW_DISRUPTION", d)
    
    return d

@app.post("/api/shipments/command")
async def submit_shipment_command(cmd: ShipmentCommand):
    d = cmd.model_dump() if hasattr(cmd, 'model_dump') else cmd.dict()
    d["created_at"] = datetime.utcnow().isoformat()
    if supabase:
        try:
            # 1. Save command log
            supabase.table("shipment_commands").insert(d).execute()

            # 2. Create a temporary route for this specific shipment
            route_id = f"R-{d['id']}"
            route_data = {
                "id": route_id,
                "from_city": d["origin"],
                "to_city": d["destination"],
                "mode": "Sea", # Defaulting to Sea for this command
                "distance_km": 5000, # Placeholder
                "base_days": 14
            }
            supabase.table("routes").upsert(route_data).execute()

            # 3. Create active shipment record
            shipment_data = {
                "id": d["id"],
                "route_id": route_id,
                "cargo": "High Value Goods",
                "value_usd": 150000,
                "weight_kg": 2500,
                "supplier": "NexusFlow Command Center",
                "warehouse": "Primary Hub",
                "dispatch_date": datetime.utcnow().strftime("%Y-%m-%d"),
                "delay_risk": "LOW",
                "progress": 0.0,
                "owner_phone": d["owner_phone"],
                "controller_phone": d["controller_phone"],
                "receiver_phone": d["receiver_phone"],
                "sender_phone": d["sender_phone"],
                "route_detail": {
                    "from_city": d["origin"],
                    "to_city": d["destination"],
                    "lat": d["origin_lat"],
                    "lng": d["origin_lng"]
                }
            }
            supabase.table("shipments").upsert(shipment_data).execute()

        except Exception as e:
            print("Error processing shipment command in Supabase:", e)
    else:
        # Fallback to local memory
        route_id = f"R-{d['id']}"
        SHIPMENTS.append({
            "id": d["id"],
            "route_id": route_id,
            "cargo": "High Value Goods",
            "value_usd": 150000,
            "weight_kg": 2500,
            "supplier": "NexusFlow Command Center",
            "warehouse": "Primary Hub",
            "dispatch_date": datetime.utcnow().strftime("%Y-%m-%d"),
            "delay_risk": "LOW",
            "progress": 0.0,
            "owner_phone": d["owner_phone"],
            "controller_phone": d["controller_phone"],
            "receiver_phone": d["receiver_phone"],
            "sender_phone": d["sender_phone"],
            "route_detail": {
                "from_city": d["origin"],
                "to_city": d["destination"],
                "lat": d["origin_lat"],
                "lng": d["origin_lng"]
            }
        })
    
    # Notify n8n
    await send_n8n_event("NEW_SHIPMENT_COMMAND", d)
    
    # Send Congratulatory Notifications
    subject = f"NexusFlow: Shipment {d['id']} Initiated!"
    body = f"Congratulations! Your shipment from {d['origin']} to {d['destination']} has been successfully registered.\nTracking ID: {d['id']}"
    
    if d.get("email"):
        await send_email_notification(d["email"], subject, body)
    
    # Notify all parties via WhatsApp/SMS
    msg = f"🚢 NexusFlow: Shipment {d['id']} is LIVE! Origin: {d['origin']}, Dest: {d['destination']}. Priority: {d['priority']}."
    phones = [d.get("owner_phone"), d.get("controller_phone"), d.get("receiver_phone"), d.get("sender_phone")]
    
    tasks = []
    for p in filter(None, phones):
        tasks.append(send_whatsapp_alert(p, msg))
    
    if tasks:
        await asyncio.gather(*tasks)
    
    return {"status": "success", "command": d}

@app.post("/api/system/scan-detectors")
async def scan_detectors():
    """
    Manually trigger weather and traffic detectors for all active routes.
    """
    shipments = db_shipments()
    routes = db_routes()
    results = []

    semaphore = asyncio.Semaphore(5)  # Process 5 at a time
    
    async def process_shipment(s):
        async with semaphore:
            route = next((r for r in routes if r["id"] == s.get("route_id")), None)
            if not route: return None

            # Run AI Detector
            issue = await detect_weather_and_traffic(route["from_city"], route["to_city"])
            
            if issue:
                # Notify parties via Free Channels (CallMeBot / Simulated SMS)
                parties = {
                    "owner": s.get("owner_phone"),
                    "receiver": s.get("receiver_phone"),
                    "sender": s.get("sender_phone")
                }
                # Use AI to refine the operational prediction
                try:
                    ai_input = f"{issue['label']} on {route['from_city']} corridor. Severity: {issue['severity']}."
                    recommendation = await ask_ai([{"role":"user", "content": f"Recommend one tactical action for: {ai_input}"}])
                except:
                    recommendation = "Divert to secondary hub if delay exceeds 12h."

                await notify_all_parties(s["id"], issue["type"], issue["label"], parties)
                
                # Create disruption record with predictive intelligence
                d = {
                    "id": f"AUTO-{int(datetime.utcnow().timestamp())}-{random.randint(1000,9999)}",
                    "type": issue["type"],
                    "label": issue["label"],
                    "color": "#f59e0b" if issue["type"] == "WEATHER" else "#8b5cf6",
                    "severity": issue["severity"],
                    "route_id": route["id"],
                    "location": f"{route['from_city']} → {route['to_city']}",
                    "delay_hours": issue["delay_hours"],
                    "affected_shipments": 1,
                    "detected_at": datetime.utcnow().isoformat(),
                    "status": "ACTIVE",
                    "recommendation": recommendation,
                    "confidence": round(random.uniform(0.90, 0.99), 2)
                }
                if supabase: supabase.table("disruptions").insert(d).execute()
                else: active_disruptions.append(d)
                return {"ship_id": s["id"], "issue": issue["label"], "recommendation": d["recommendation"]}
            return None

    tasks = [process_shipment(s) for s in shipments]
    results_raw = await asyncio.gather(*tasks)
    results = [r for r in results_raw if r]

    return {"status": "scan_complete", "detections": results}

@app.post("/api/disruptions/{dis_id}/resolve")
async def resolve_disruption(dis_id:str):
    if supabase:
        res = supabase.table("disruptions").update({"status":"RESOLVED"}).eq("id",dis_id).execute()
        if res.data:
            await send_n8n_event("DISRUPTION_RESOLVED", res.data[0])
        return {"ok":True, "message": "Disruption marked as resolved"}
    else:
        for d in active_disruptions:
            if d["id"] == dis_id:
                d["status"] = "RESOLVED"
                await send_n8n_event("DISRUPTION_RESOLVED", d)
                return {"ok":True, "message": "Disruption marked as resolved"}
    return JSONResponse({"error":"Not found"},status_code=404)

@app.post("/api/fleet/join")
def join_fleet(member: FleetMember):
    d = member.model_dump() if hasattr(member, 'model_dump') else member.dict()
    if supabase:
        try:
            supabase.table("fleet_members").insert(d).execute()
        except Exception as e:
            print("Error saving fleet member:", e)
    return {"status": "success", "member": d}

@app.post("/api/community/join")
async def join_community(member: CommunityMember):
    d = member.model_dump() if hasattr(member, 'model_dump') else member.dict()
    d["joined_at"] = datetime.utcnow().isoformat()
    if supabase:
        try:
            supabase.table("community_members").insert(d).execute()
        except Exception as e:
            print("Error joining community in Supabase:", e)
    else:
        community_members.append(d)
        
    # Send Congratulatory Notifications
    if d.get("email"):
        subject = "Welcome to the NexusFlow Community!"
        body = f"Hi {d['name']},\n\nCongratulations on joining the NexusFlow Global Logistics Community! Role: {d['role']}."
        await send_email_notification(d["email"], subject, body)
        
    if d.get("phone"):
        msg = f"Hi {d['name']}, welcome to NexusFlow Community! You are now connected to the global logistics ecosystem as a {d['role']}."
        await send_whatsapp_alert(d["phone"], msg)
        send_sms_alert(d["phone"], msg)
        
    return {"status": "success", "member": d}

@app.get("/api/community/members")
def get_community_members():
    if supabase:
        res = supabase.table("community_members").select("*").order("joined_at", desc=True).execute()
        return {"members": res.data}
    else:
        return {"members": community_members}

@app.get("/api/analytics")
def get_analytics():
    try:
        dis_data = db_disruptions()
        shipments = db_shipments()
        routes = db_routes()
        
        by_type, by_route = {}, {}
        sev_counts = {"LOW": 0, "MEDIUM": 0, "HIGH": 0}
        
        for d in dis_data:
            label = d.get("label", "Unknown")
            loc = d.get("location", "Global")
            sev = d.get("severity", 0.5)
            
            by_type[label] = by_type.get(label, 0) + 1
            by_route[loc] = by_route.get(loc, 0) + 1
            
            if sev < 0.4: sev_counts["LOW"] += 1
            elif sev < 0.7: sev_counts["MEDIUM"] += 1
            else: sev_counts["HIGH"] += 1
            
        # Calculate Radar Metrics
        active_dis = [d for d in dis_data if d.get("status") == "ACTIVE"]
        route_health = max(0, 100 - (len(active_dis) * 5))
        forecast_acc = 85 + random.randint(0, 10)
        response_time = max(40, 95 - (len(active_dis) * 2))
        cost_eff = max(30, 90 - (sev_counts["HIGH"] * 8))
        carrier_perf = 80 + random.randint(-5, 15)
        
        radar_data = [
            {"metric": "Route Health", "score": route_health},
            {"metric": "Forecast Acc.", "score": forecast_acc},
            {"metric": "Response Time", "score": response_time},
            {"metric": "Cost Efficiency", "score": cost_eff},
            {"metric": "Carrier Perf.", "score": carrier_perf},
            {"metric": "Port Clearance", "score": 75}
        ]
        
        # Dynamic Insights
        insights = []
        if sev_counts["HIGH"] > 2:
            insights.append({"icon":"⚠️","color":"#ff3b6b","tag":"CRITICAL","title":"High Severity Cluster","desc":f"Detected {sev_counts['HIGH']} high-severity disruptions affecting core corridors. Immediate intervention suggested."})
        if len(active_dis) > 5:
            insights.append({"icon":"📈","color":"#00d2ff","tag":"TREND","title":"Volume Surge","desc":"Disruption volume is 20% above 7-day moving average. Monitoring network throughput."})
        
        # Fallback if no specific insights generated
        if not insights:
            insights.append({"icon":"✅","color":"#00ff9d","tag":"STABLE","title":"Network Optimized","desc":"All primary transit routes are operating within nominal health parameters."})

        return {
            "by_type": [{"name": k, "value": v} for k, v in sorted(by_type.items(), key=lambda x: -x[1])],
            "by_route": [{"name": k, "value": v} for k, v in sorted(by_route.items(), key=lambda x: -x[1])[:6]],
            "severity_dist": sev_counts,
            "radar_data": radar_data,
            "insights": insights
        }
    except Exception as e:
        print(f"Analytics Error: {e}")
        return JSONResponse({"error": str(e)}, status_code=500)

# ── AI Endpoints ──────────────────────────────────────────────────────────────

@app.get("/api/ai/status")
def ai_status():
    provider = env_vars.get("AI_PROVIDER", "none").lower()
    return {"provider":provider,"active":provider in("groq","gemini"),
            "message":f"Using {provider} AI" if provider!="none" else "No key — rule-based fallback"}

@app.post("/api/ai/chat")
async def ai_chat(req: ChatRequest):
    try:
        messages=[{"role":m.role,"content":m.content} for m in req.messages]
        reply=await ask_ai(messages,context=req.context)
        return {"reply":reply,"provider":get_provider_name()}
    except Exception as e:
        return JSONResponse({"error":str(e),"provider":get_provider_name()},status_code=500)

@app.post("/api/ai/analyze/{dis_id}")
async def ai_analyze(dis_id:str):
    dis_data = db_disruptions()
    dis=next((d for d in dis_data if d["id"]==dis_id),None)
    if not dis: return JSONResponse({"error":"Not found"},status_code=404)
    try:
        analysis=await analyze_disruption(dis)
        return {"disruption_id":dis_id,"analysis":analysis,"provider":get_provider_name()}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/ai/route-recommend")
async def ai_route_recommend(req: RouteRequest):
    try:
        rec=await recommend_route(req.from_city,req.to_city,req.cargo,req.constraints or "")
        return {"recommendation":rec,"provider":get_provider_name()}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/ai/daily-brief")
async def ai_daily_brief():
    dis_data = db_disruptions()
    ship_data = db_shipments()
    active=[d for d in dis_data if d["status"]=="ACTIVE"]
    context={"active_disruptions":len(active),"high_severity":len([d for d in active if d["severity"]>=0.7]),
             "top_disruptions":active[:3],"routes_affected":list({d["location"] for d in active}),
             "total_shipments":len(ship_data)}
    prompt="Generate a concise daily operational briefing for our supply chain team. Include: situation summary, top 3 risks, recommended priorities for today, and outlook for next 48h."
    try:
        brief=await ask_ai([{"role":"user","content":prompt}],context=context)
        return {"brief":brief,"generated_at":datetime.utcnow().isoformat(),"provider":get_provider_name()}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

# ── WebSocket ─────────────────────────────────────────────────────────────────

@app.websocket("/ws/live")
async def websocket_live(websocket:WebSocket):
    await websocket.accept(); websocket_clients.append(websocket)
    try:
        while True:
            await asyncio.sleep(6)
            if random.random()<0.45:
                d=generate_disruption()
                if supabase: supabase.table("disruptions").insert(d).execute()
                else: active_disruptions.append(d)
                msg=json.dumps({"event":"NEW_DISRUPTION","data":d})
                dead=[]
                for ws in websocket_clients:
                    try: await ws.send_text(msg)
                    except: dead.append(ws)
                for ws in dead: websocket_clients.remove(ws)
            try: await websocket.send_text(json.dumps({"event":"HEARTBEAT","ts":datetime.utcnow().isoformat()}))
            except: break
    except WebSocketDisconnect:
        if websocket in websocket_clients: websocket_clients.remove(websocket)

if __name__=="__main__":
    uvicorn.run("main:app",host="0.0.0.0",port=8000,reload=True)
