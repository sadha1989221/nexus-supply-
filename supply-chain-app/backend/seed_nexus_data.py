import os
import random
import json
from datetime import datetime, timedelta
from dotenv import dotenv_values

# Load environment variables
env_path = os.path.join(os.path.dirname(__file__), ".env")
env_vars = dotenv_values(env_path)
SUPABASE_URL = env_vars.get("SUPABASE_URL")
SUPABASE_KEY = env_vars.get("SUPABASE_KEY")

def generate_bulk_data():
    print("Generating NexusFlow Supply Chain Data...")
    
    # 1. Routes
    routes = [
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
        {"id":"R016","from_city":"Le Havre",   "to_city":"Montreal",   "mode":"Sea",  "distance_km":5500, "base_days":10},
        {"id":"R017","from_city":"Ho Chi Minh","to_city":"Long Beach", "mode":"Sea",  "distance_km":11500,"base_days":22},
        {"id":"R018","from_city":"Genoa",      "to_city":"Newark",     "mode":"Sea",  "distance_km":7000, "base_days":14},
        {"id":"R019","from_city":"Melbourne",  "to_city":"Osaka",      "mode":"Sea",  "distance_km":8200, "base_days":15},
        {"id":"R020","from_city":"Veracruz",   "to_city":"Houston",    "mode":"Sea",  "distance_km":1200, "base_days":3},
    ]

    # 2. Suppliers & Warehouses
    suppliers = ["TechCorp Industries", "Global Parts Network", "Prime Textiles", "ChemGlobal", "AutoMotive Supply", "AgriFoods Inc.", "NanoTech Solutions", "EcoPack Systems"]
    warehouses = ["LA-Gateway Hub", "CHI-Central", "NY-East Port", "ROT-Euro Term", "DXB-Logistics", "SIN-Asia Transit", "HAM-North Hub", "SYD-Pacific Terminal"]
    cargos = ["Electronics","Pharmaceuticals","Auto Parts","Textiles","Chemicals","Food","Semiconductors","Medical Equipment","Raw Materials", "Lithium Batteries", "Aerospace Parts"]

    # 3. Shipments
    shipments = []
    for i in range(100):
        route = random.choice(routes)
        dispatch_date = (datetime.utcnow() - timedelta(days=random.randint(0, 60)))
        shipments.append({
            "id": f"SHP-{2000+i}",
            "route_id": route["id"],
            "cargo": random.choice(cargos),
            "value_usd": random.randint(50000, 10000000),
            "weight_kg": random.randint(500, 250000),
            "supplier": random.choice(suppliers),
            "warehouse": random.choice(warehouses),
            "dispatch_date": dispatch_date.strftime("%Y-%m-%d"),
            "delay_risk": random.choice(["LOW", "LOW", "LOW", "MEDIUM", "MEDIUM", "HIGH"]),
            "progress": round(random.uniform(0.05, 0.98), 2)
        })

    # 4. Disruption Types
    disruption_types = [
        {"type":"WEATHER",    "label":"Severe Weather",     "severity_min":0.4, "severity_max":0.95,"color":"#f59e0b"},
        {"type":"PORT",       "label":"Port Congestion",    "severity_min":0.3, "severity_max":0.8, "color":"#ef4444"},
        {"type":"CUSTOMS",    "label":"Customs Delay",      "severity_min":0.2, "severity_max":0.6, "color":"#8b5cf6"},
        {"type":"MECHANICAL", "label":"Mechanical Failure", "severity_min":0.5, "severity_max":0.9, "color":"#ec4899"},
        {"type":"GEOPOLITICAL","label":"Geopolitical Event", "severity_min":0.6, "severity_max":1.0, "color":"#dc2626"},
        {"type":"CAPACITY",   "label":"Capacity Shortage",  "severity_min":0.2, "severity_max":0.5, "color":"#06b6d4"},
    ]

    # 5. Historical Disruptions (Resolved)
    disruptions = []
    for i in range(40):
        dt = random.choice(disruption_types)
        route = random.choice(routes)
        sev = round(random.uniform(dt["severity_min"], dt["severity_max"]), 2)
        status = "RESOLVED" if i < 30 else "ACTIVE"
        detected_at = (datetime.utcnow() - timedelta(days=random.randint(1, 30))).isoformat() if status == "RESOLVED" else datetime.utcnow().isoformat()
        
        disruptions.append({
            "id": f"DIS-{int(datetime.utcnow().timestamp())}-{i:04d}",
            "type": dt["type"],
            "label": dt["label"],
            "color": dt["color"],
            "severity": sev,
            "route_id": route["id"],
            "location": f"{route['from_city']} → {route['to_city']}",
            "delay_hours": round(sev * random.uniform(12, 96), 1),
            "affected_shipments": random.randint(1, 15),
            "detected_at": detected_at,
            "status": status,
            "recommendation": "Historical resolution archived." if status == "RESOLVED" else "Immediate intervention required."
        })

    return {
        "routes": routes,
        "shipments": shipments,
        "disruption_types": disruption_types,
        "disruptions": disruptions
    }

def push_to_supabase(data):
    try:
        from supabase import create_client, Client
        if not SUPABASE_URL or not SUPABASE_KEY or "sbp_" in SUPABASE_KEY:
            print("\n[!] Supabase credentials missing or invalid (found Personal Access Token instead of Project Key).")
            print("Please update your .env with the 'anon' or 'service_role' key from Project Settings > API.")
            return False

        supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        
        print(f"Connecting to {SUPABASE_URL}...")
        
        # 1. Routes (Upsert)
        print("Pushing routes...")
        supabase.table("routes").upsert(data["routes"]).execute()
        
        # 2. Disruption Types (Upsert)
        print("Pushing disruption types...")
        supabase.table("disruption_types").upsert(data["disruption_types"]).execute()
        
        # 3. Shipments (Upsert)
        print("Pushing shipments...")
        # Break into chunks of 50 to avoid payload limits
        for i in range(0, len(data["shipments"]), 50):
            supabase.table("shipments").upsert(data["shipments"][i:i+50]).execute()
            
        # 4. Disruptions (Upsert)
        print("Pushing disruptions...")
        supabase.table("disruptions").upsert(data["disruptions"]).execute()
        
        print("\n[SUCCESS] Data imported to Supabase!")
        return True
    except ImportError:
        print("\n[!] 'supabase' module not found. Run: pip install supabase")
        return False
    except Exception as e:
        print(f"\n[ERROR] Failed to push to Supabase: {e}")
        return False

if __name__ == "__main__":
    data = generate_bulk_data()
    
    # Save to local file as backup
    with open("nexus_data_export.json", "w") as f:
        json.dump(data, f, indent=2)
    print("Saved generated data to 'nexus_data_export.json'")
    
    # Attempt Supabase push
    push_to_supabase(data)
