# LILA BLACK — Player Journey Visualization Tool

A web-based analytics tool for LILA Games' Level Design team to explore player behavior across maps in LILA BLACK (an extraction shooter). Built as part of the APM Written Test.

**Live Demo:** _https://lilaassignment.netlify.app/_

---

## What it does

- **Minimap overlay** — Player paths and event markers rendered directly on in-game minimaps
- **Heatmaps** — Kill zones, death zones, loot density, storm deaths, and traffic overlays
- **Human vs Bot distinction** — Humans as solid bright paths; bots as dashed dimmer lines
- **Event markers** — Kills (✕), deaths (●), loot (◇), storm deaths rendered at correct positions
- **Filters** — Filter by map (Ambrose Valley / Grand Rift / Lockdown), day, and individual match
- **Timeline playback** — Scrub or auto-play any match to watch it unfold event by event
- **Match browser** — Match list with kill/loot/player counts at a glance

---

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | React + Vite | Fast dev, small bundle, easy Netlify deploy |
| Rendering | HTML5 Canvas | Handles thousands of points smoothly vs SVG/DOM |
| Data | Pre-processed static JSON | No backend needed; instant loads from CDN |
| Icons | lucide-react | Lightweight, consistent icon set |
| Hosting | Netlify | Free, instant CI/CD from GitHub push |

---

## Local Setup

**Prerequisites:** Node.js 18+

```bash
git clone https://github.com/YOUR_USERNAME/lila-black-viz
cd lila-black-viz
npm install
npm run dev
```

Open http://localhost:5173

**To re-process raw parquet data:**
```bash
pip install pyarrow pandas numpy
python3 scripts/process_data.py
```
> The processed JSON is already committed to `public/data/` — no need to re-run unless you have new data.

---

## Project Structure

```
lila-black-viz/
├── public/data/
│   ├── stats.json            # Global summary stats
│   ├── matches_index.json    # Lightweight index of all 796 matches
│   ├── heatmaps.json         # Pre-computed heatmap grids (per map, per type)
│   ├── map_configs.json      # Coordinate mapping config per map
│   ├── minimaps/             # Minimap images (3 maps)
│   └── matches/              # Per-match event JSONs (796 files)
├── scripts/
│   └── process_data.py       # Data pipeline: parquet → JSON
├── src/
│   ├── App.jsx               # Root component + global state
│   ├── components/
│   │   ├── MapView.jsx       # Canvas rendering engine
│   │   ├── Sidebar.jsx       # Filters + match browser
│   │   └── StatsBar.jsx      # Header stats
│   └── App.css
├── ARCHITECTURE.md
└── INSIGHTS.md
```

---

## Environment Variables

None required. All data is static.

---

## Netlify Deployment

1. Push repo to GitHub
2. netlify.com → **New site from Git** → select this repo
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Click Deploy — get a shareable URL instantly
