# Vasavi | The AI-Native Campus

Discussion-proposal site for Sri Vasavi Engineering College with an interactive 3D campus hero and a live indicator.

- `server.js` – Express server: static site, `/api/college` (college profile from `data/college.json`), `/api/live` (Server-Sent Events: connected viewers), `/healthz`
- `public/scene.js` – procedural Three.js campus (stylised illustration, not a scale model)
- `public/app.js` – navigation, department content, live indicator

## Run locally

```bash
npm install
npm start   # http://localhost:3000
```

## Deploy on Railway

1. New Project → Deploy from GitHub repo → select this repository and branch.
2. Service → Settings → **Root Directory**: `vasavi-campus`.
3. Settings → Networking → Generate Domain.

Railway installs dependencies, runs `node server.js` (see `railway.json`) and supplies `PORT`.
