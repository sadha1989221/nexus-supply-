Supply Chain Nexus Flow

AI-Powered Supply Chain Monitoring & Intelligence Platform

 Project Overview

**Supply Chain Nexus Flow** is an intelligent supply chain monitoring platform designed to track shipments, monitor transportation routes, detect potential disruptions, and provide real-time supply chain insights.

The platform combines AI-powered analysis, live shipment telemetry, weather-based risk detection, interactive geographical visualization, and community collaboration to provide a centralized supply chain management experience.

It uses a React frontend, Python FastAPI backend, WebSocket communication, AI integrations, and Supabase PostgreSQL database.

Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL, Supabase |
| AI Integration | Groq, Google Gemini |
| Real-time Communication | WebSockets, REST API |
| Data Visualization | Recharts |
| Maps | React Leaflet, Google Maps layers |
| Animations | Framer Motion |
| Notifications | Resend, CallMeBot, n8n |
| Weather Monitoring | OpenWeatherMap |
| Authentication | Email/Password, Google Identity Services |

 System Architecture

The application follows a frontend-backend architecture.

- **Frontend (Port 3001):** Handles user interactions, dashboards, shipment tracking, analytics, and visualization.
- **Backend (Port 8000):** Processes API requests, monitors supply chain activities, detects disruptions, and manages AI integrations.
- **Database:** Supabase PostgreSQL stores routes, shipments, disruptions, and community information.
- **Real-time Layer:** WebSockets broadcast live telemetry between the backend and frontend.
- **AI Layer:** Groq and Google Gemini provide AI-powered insights with automatic provider failover and rule-based fallback.

 Page-by-Page Description

| Route | Page | Description |
|---|---|---|
| `/signin` | Sign In | Login and registration portal with email/password validation, Google sign-in, and social login simulation. |
| `/loading` | Nexus Loading | Animated loading screen displaying initialization progress before entering the application. |
| `/dashboard` | Dashboard | Main overview showing interactive KPIs, shipment statistics, route conditions, maps, and 7-day trend charts. |
| `/shipments` | Shipments | Shipment tracking interface with search, status filters, advanced filtering, weather analysis, and detailed shipment information. |
| `/routes` | Routes | Displays transportation corridors with health scores, distances, estimated arrival times, active shipments, and disruption status. |
| `/disruptions` | Disruptions | Monitors supply chain disruptions with severity indicators, AI recommendations, simulation, and resolution controls. |
| `/analytics` | Analytics | Visualizes supply chain performance through charts, disruption analysis, affected routes, and AI-generated insights. |
| `/ai` | AI Copilot | AI-powered assistant that answers supply chain questions using live platform context, weather information, and daily reports. |
| `/worldmap` | World Map | Interactive geographical tracking interface displaying shipments, fleet movement, disruptions, and live shipment dispatch controls. |
| `/community` | Community Hub | Collaboration workspace featuring a global feed, professional network, discussion halls, resource hub, and peer communication. |

## 🔍 Detailed Page Features

### 1. Sign In (`/signin`)
- Email and password authentication interface.
- Form validation.
- Google Identity Services integration.
- Simulated social login.
- Telemetry statistics overlays.
- Redirects users to the loading screen.

### 2. Nexus Loading (`/loading`)
- Animated application initialization screen.
- Framer Motion animations.
- 0–100% progress indicator.
- Dynamic loading status messages.
- Animated global network nodes.
- Automatic redirection to the dashboard.

### 3. Dashboard (`/dashboard`)
- Executive supply chain overview.
- Eight interactive KPI cards.
- Join Fleet functionality.
- Dark/light theme switching.
- Multi-region selection.
- Interactive dashboard map.
- Seven-day performance trend charts.
- Drill-down modals for detailed information.

### 4. Shipments (`/shipments`)
- Searchable shipment and consignment tracker.
- Shipment status categories:
  - ALL
  - ON_TIME
  - DELAYED
  - AT_RISK
- Advanced filters for dates, routes, and delay risks.
- Shipment details modal with six tabs.
- Weather-based shipment analysis.
- Navigation to the world map for individual shipments.

### 5. Routes (`/routes`)
- Transportation corridor cards.
- Transport mode information.
- Circular SVG route health indicators.
- Distance and estimated arrival time.
- Active shipment statistics.
- Route disruption information.
- Detailed route information through RouteDetailsModal.

### 6. Disruptions (`/disruptions`)
- Centralized disruption monitoring console.
- Disruption simulation functionality.
- Status filters:
  - ALL
  - ACTIVE
  - MONITORING
  - RESOLVED
- Severity indicators.
- AI-powered recommendations.
- Mark-as-resolved functionality.

### 7. Analytics (`/analytics`)
- Supply chain intelligence dashboard.
- Disruptions by Type visualization.
- Severity Distribution donut chart.
- Top Affected Routes analysis.
- Network Performance Radar chart.
- AI-generated analytical insights.
- Interactive Recharts visualizations.

### 8. AI Copilot (`/ai`)
- AI-powered supply chain assistant.
- Live platform context integration.
- Quick prompt suggestions.
- Daily Brief generation.
- City weather queries.
- AI provider configuration and status.
- Chat history.
- Request cancellation support.

### 9. World Map (`/worldmap`)
- Full-screen interactive geographical map.
- Google Maps layer options:
  - Hybrid
  - Satellite
  - Roadmap
  - Terrain
- Animated fleet and disruption overlays.
- HTML5 Canvas visualization.
- Shipment search and tracking.
- Multi-filter control panel.
- Live shipment dispatch through ShipmentCommandSidebar.

### 10. Community Hub (`/community`)
- Community registration system.
- Global Feed for updates.
- My Network for connections.
- Discussion Halls for collaboration.
- Resource Hub for sharing information.
- Profile editing.
- Simulated peer-to-peer chat.

## ⚙️ Backend Modules

The backend is built using **Python FastAPI** and runs on port `8000`.

| File | Responsibility |
|---|---|
| `main.py` | Main FastAPI application, REST endpoints, WebSocket broadcaster, and database fallback handling. |
| `ai_provider.py` | Unified AI client with Groq, Gemini, provider failover, and rule-based fallback. |
| `detectors.py` | OpenWeatherMap scanning and risk classification across 25 supply chain hub cities. |
| `notifier.py` | Email, WhatsApp, SMS simulation, and n8n webhook notifications. |
| `city_data.py` | City-related supply chain data. |
| `monitor_community.py` | Community monitoring functionality. |
| `seed_nexus_data.py` | Initial data seeding. |
| `supabase_schema.sql` | PostgreSQL database schema. |
| `nexus_data_export.json` | Exported application data. |
| `requirements.txt` | Python dependency list. |

### AI Integration

The AI provider module supports:

- **Groq:** `llama3-70b-8192`
- **Google Gemini:** `gemini-2.0-flash`
- Automatic cross-provider failover.
- Rule-based fallback when AI providers are unavailable.

### Disruption Detection

The detection module uses OpenWeatherMap data to scan 25 hub cities using `CITY_COORDS`.

It classifies potential supply chain risks and supports simulated fallback data when external weather data is unavailable.

### Notification System

The notification module supports:

- Resend HTML email alerts.
- CallMeBot WhatsApp notifications.
- SMS simulation.
- n8n webhook triggers.

## 🔄 Frontend Architecture

The frontend uses React 18 and runs on port `3001`.

### AppContext.js
Responsible for:
- Global application state.
- 30-second REST API polling.
- Live WebSocket telemetry.
- Dark/light theme management.
- Multi-region localization.
- Unit and currency preferences.

Supported regions:
- USA
- EU
- UK
- IND
- JPN
- CHN

### Layout.js
Provides the persistent application shell containing:
- Collapsible sidebar.
- Live WebSocket connection badge.
- Breadcrumb navigation.
- Page tabs.
- Profile modal integration.

### App.js
Configures the main React application and its routing structure.

## 🔌 Real-Time Communication

The application uses REST APIs and WebSockets for communication between the frontend and backend.

**REST Polling:** Fetches updated application information every 30 seconds.

**WebSocket Telemetry:**

```text
ws://localhost:8000/ws/live
```

The WebSocket broadcaster provides live telemetry updates to connected frontend clients.

 Database Structure

The PostgreSQL schema is defined in `supabase_schema.sql`.

| Table | Purpose |
|---|---|
| `routes` | Stores transportation route information. |
| `shipments` | Stores shipment details and tracking information. |
| `disruption_types` | Defines different disruption categories. |
| `disruptions` | Stores detected supply chain disruptions. |
| `shipment_commands` | Manages shipment dispatch commands. |
| `community_members` | Stores community member information. |

**Database Fallback:** The application automatically switches to an in-memory database fallback in `main.py` when Supabase credentials are not configured.

Project Directory Structure

```text
supply-chain-nexusflow/
│
└── supply-chain-app/
    │
    ├── backend/
    │   ├── main.py
    │   ├── ai_provider.py
    │   ├── detectors.py
    │   ├── notifier.py
    │   ├── city_data.py
    │   ├── monitor_community.py
    │   ├── seed_nexus_data.py
    │   ├── supabase_schema.sql
    │   ├── nexus_data_export.json
    │   ├── requirements.txt
    │   ├── .env.example
    │   └── ai_errors.log
    │
    └── frontend/
        ├── public/
        ├── src/
        │   ├── assets/
        │   ├── components/
        │   │   ├── Layout.js
        │   │   ├── Layout.css
        │   │   ├── ProfileModal.js
        │   │   └── ProfileModal.css
        │   │
        │   ├── context/
        │   │   └── AppContext.js
        │   │
        │   ├── App.js
        │   └── [Page Components]
        │
        ├── package.json
        └── build/
```

*Note: The directory tree shows the known core files and logical page component grouping. Add the remaining actual filenames and folders from your repository.*

## 🚀 Key Features

- AI-powered supply chain intelligence.
- Real-time shipment telemetry.
- Interactive shipment and route tracking.
- Weather-based disruption detection.
- AI-generated recommendations.
- Centralized disruption management.
- Multi-region localization.
- Dark and light themes.
- Automated notifications.
- Interactive geographical visualization.
- Supply chain analytics.
- Community collaboration.

## 🎯 Project Objective

The objective of Supply Chain Nexus Flow is to create a centralized, intelligent supply chain ecosystem that improves shipment visibility, identifies potential disruptions, provides actionable insights, and supports better operational decision-making through AI and real-time data monitoring.

---

**Project:** Supply Chain Nexus Flow  
**Frontend:** React 18  
**Backend:** Python FastAPI  
**Database:** Supabase PostgreSQL  
**Communication:** REST API + WebSockets
