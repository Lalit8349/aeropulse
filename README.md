# AeroPulse — Weather, Air Quality & Travel Companion

**Live App:** https://aeropulse-kappa.vercel.app

AeroPulse is a responsive, installable Progressive Web App (PWA) for live weather forecasts, official CPCB India National Air Quality Index (NAQI) monitoring, interactive sensor & rain-radar mapping, travel planning, and severe weather/disaster notifications.

## Features
- **Live Weather & CPCB NAQI:** Real-time temperature, humidity, wind vector, UV index, visibility, sunrise/sunset, dominant pollutant, and 6-tier NAQI breakdown powered by Open-Meteo.
- **Interactive 3D Weather & Smoked Glass UI:** Real-time Three.js 3D weather scenes with weather-adaptive atmospheric backgrounds and high-contrast accessible glass styling.
- **Global Search & Click-Anywhere Map:** Search cities, sectors, colonies, and landmarks worldwide via ArcGIS, Photon, Nominatim, and Open-Meteo, or tap anywhere on the Leaflet map for live weather & NAQI plus RainViewer precipitation radar.
- **Smart Insights & Hourly Charts:** Interactive 12-hour NAQI/PM, temperature, UV, and rain charts, best outdoor time windows, health guidance, side-by-side location comparison, and shareable snapshot PNG cards.
- **Travel & Event Calendar:** Curated trails/activities with live nearest-station NAQI badges, dynamic weather-matched ideas for searched cities, bookmarking, event scheduling with risk badges, and optional Google Sign-In cloud sync via Firebase.
- **Emergency & Disaster Alerts:** Local threshold/NAQI/storm checks, US NWS alerts (for US coordinates), global GDACS disaster alerts, and browser/PWA notification support.

## Tech Stack
- React 19, TypeScript, Vite 8, Tailwind CSS 4
- Three.js (3D weather scenes), Leaflet (interactive maps & radar)
- Firebase Auth & Firestore (optional user sync)
- Open-Meteo, ArcGIS Geocoder, Photon, OpenStreetMap Nominatim, RainViewer, GDACS, NWS

## Run Locally
```bash
npm install --legacy-peer-deps
npm run dev
```

Build for production:
```bash
npm run build
```

Typecheck:
```bash
npm run lint
```

## Deployment
Hosted on Vercel with automatic deployments from `main`.
