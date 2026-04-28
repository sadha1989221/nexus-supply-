-- NexusFlow Supabase Schema & Seed Data

-- 1. Routes Table
CREATE TABLE public.routes (
    id text PRIMARY KEY,
    from_city text NOT NULL,
    to_city text NOT NULL,
    mode text NOT NULL,
    distance_km integer NOT NULL,
    base_days integer NOT NULL
);

-- 2. Shipments Table
CREATE TABLE public.shipments (
    id text PRIMARY KEY,
    route_id text REFERENCES public.routes(id),
    cargo text NOT NULL,
    value_usd integer NOT NULL,
    weight_kg integer NOT NULL,
    supplier text NOT NULL,
    warehouse text NOT NULL,
    dispatch_date text NOT NULL,
    delay_risk text NOT NULL,
    progress real NOT NULL,
    owner_phone text,
    controller_phone text,
    receiver_phone text,
    sender_phone text
);

-- 3. Disruption Types Table
CREATE TABLE public.disruption_types (
    type text PRIMARY KEY,
    label text NOT NULL,
    severity_min real NOT NULL,
    severity_max real NOT NULL,
    color text NOT NULL
);

-- 4. Disruptions Table
CREATE TABLE public.disruptions (
    id text PRIMARY KEY,
    type text REFERENCES public.disruption_types(type),
    label text NOT NULL,
    color text NOT NULL,
    severity real NOT NULL,
    route_id text REFERENCES public.routes(id),
    location text NOT NULL,
    delay_hours real NOT NULL,
    affected_shipments integer NOT NULL,
    detected_at text NOT NULL,
    status text NOT NULL,
    recommendation text NOT NULL
);

-- Seed Data: Routes
INSERT INTO public.routes (id, from_city, to_city, mode, distance_km, base_days) VALUES
('R001', 'Shanghai', 'Los Angeles', 'Sea', 10900, 18),
('R002', 'Los Angeles', 'Chicago', 'Rail', 3200, 4),
('R003', 'Chicago', 'New York', 'Truck', 1270, 2),
('R004', 'Rotterdam', 'Frankfurt', 'Truck', 650, 1),
('R005', 'Singapore', 'Dubai', 'Sea', 6300, 11),
('R006', 'Dubai', 'London', 'Air', 5500, 1),
('R007', 'Mumbai', 'Rotterdam', 'Sea', 9300, 16),
('R008', 'Tokyo', 'Seattle', 'Sea', 8200, 14);

-- Seed Data: Disruption Types
INSERT INTO public.disruption_types (type, label, severity_min, severity_max, color) VALUES
('WEATHER', 'Severe Weather', 0.4, 0.95, '#f59e0b'),
('PORT', 'Port Congestion', 0.3, 0.8, '#ef4444'),
('CUSTOMS', 'Customs Delay', 0.2, 0.6, '#8b5cf6'),
('MECHANICAL', 'Mechanical Failure', 0.5, 0.9, '#ec4899'),
('GEOPOLITICAL', 'Geopolitical Event', 0.6, 1.0, '#dc2626'),
('CAPACITY', 'Capacity Shortage', 0.2, 0.5, '#06b6d4');

-- Note: In a production environment, row-level security (RLS) should be enabled.
-- ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.disruption_types ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.disruptions ENABLE ROW LEVEL SECURITY;

-- 5. Shipment Commands Table
CREATE TABLE public.shipment_commands (
    id text PRIMARY KEY,
    origin text NOT NULL,
    origin_lat real NOT NULL,
    origin_lng real NOT NULL,
    destination text NOT NULL,
    destination_lat real NOT NULL,
    destination_lng real NOT NULL,
    owner_phone text NOT NULL,
    controller_phone text NOT NULL,
    receiver_phone text NOT NULL,
    sender_phone text NOT NULL,
    priority text NOT NULL,
    created_at text NOT NULL
);

-- 6. Community Members Table
CREATE TABLE public.community_members (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    name text NOT NULL,
    role text NOT NULL, -- 'Normal User', 'Driver', 'Logistics Pro', etc.
    transport_mode text NOT NULL, -- 'Airways', 'Waterways', 'Landways', 'None'
    details text,
    joined_at text NOT NULL
);