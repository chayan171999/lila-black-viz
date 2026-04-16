# Architecture

## What I Built With and Why

**React + Vite** for the frontend. The tool is entirely static — no server needed — which makes deployment trivial (Netlify, Vercel, or even GitHub Pages). Vite gives near-instant hot reload during development which matters when you're iterating on canvas rendering.

**HTML5 Canvas** for map rendering instead of SVG or DOM elements. The dataset has ~89,000 events. Rendering each one as a DOM node would be unusably slow. Canvas lets us draw thousands of paths and markers in a single frame with full control over blending, opacity, and layering.

**Pre-processed static JSON** instead of a live backend. The parquet files are processed once by a Python script (`scripts/process_data.py`) and output to `public/data/`. The frontend fetches these at runtime. This means zero infrastructure to maintain, instant global CDN delivery via Netlify, and no cold-start latency.

---

## Data Flow

```
Raw parquet files (1,243 files, ~6MB)
        │
        ▼
scripts/process_data.py
        │
        ├── public/data/stats.json           (global summary)
        ├── public/data/map_configs.json      (coordinate mapping per map)
        ├── public/data/heatmaps.json         (64×64 grid cells per map/layer)
        ├── public/data/matches_index.json    (lightweight index of 796 matches)
        └── public/data/matches/{id}.json     (one file per match, full event list)
                │
                ▼
        React frontend (App.jsx)
                │
                ├── App startup: fetch stats, index, heatmaps, map_configs
                ├── User selects match → fetch matches/{id}.json
                └── MapView.jsx: Canvas draws minimap → heatmap → paths → events
```

**Why split match data into 796 files?** Keeping them separate means the index (used to populate the match list) loads in ~180KB, and match detail only loads on demand (~3–15KB per match). Loading all 796 match details upfront would be ~5MB blocking the initial render.

---

## Coordinate Mapping Approach

Each map has a defined world-space bounding box described by `origin_x`, `origin_z`, and `scale`. The minimap images are 1024×1024 pixels. The mapping:

```
u = (world_x - origin_x) / scale       # normalized 0–1 along X axis
v = (world_z - origin_z) / scale       # normalized 0–1 along Z axis

pixel_x = u × 1024
pixel_y = (1 - v) × 1024               # Y is flipped: image origin is top-left
```

The `y` column in the data is **elevation** (the 3D world's vertical axis), not relevant for 2D minimap plotting — only `x` and `z` are used.

**Validation:** After applying the transformation, 0% of the ~89,000 points fell outside the 0–1024 pixel boundary for any map, confirming the origin and scale values in the README are correct.

The processed match files pre-compute pixel coordinates (`x`, `y` in pixel space) so the frontend never does coordinate math — it just reads pixel positions directly.

---

## Assumptions Where Data Was Ambiguous

| Issue | What I found | How I handled it |
|-------|-------------|-----------------|
| `ts` column interpretation | The README says "time elapsed within the match" but the raw values are ~1.77 billion ms (≈ Jan 21, 1970 in epoch time), and each match spans only ~300–800ms of ts values. These are clearly server-side tick counters, not elapsed match time. | Normalized per match: `t = ts - match_min_ts`, so the timeline shows 0 → match_duration_ms. Works correctly for ordering and playback. |
| Match player count | Almost all matches have only 1 human player (max observed: 2). The README implies richer multiplayer data. | Designed the aggregate heatmap view as the primary experience, with single-match drill-down as secondary. Heatmaps across all 796 matches are where the level design value is. |
| Bot user_id detection | README says numeric IDs = bots. Filenames confirm: `1440_matchid.nakama-0` (bot) vs `uuid_matchid.nakama-0` (human). | Used `str(user_id).isdigit()` check. Zero ambiguous cases. |
| `.nakama-0` in match_id | The match_id field includes the server suffix. | Stripped it for display and file naming: `match_id_clean = match_id.replace('.nakama-0', '')`. |
| Feb 14 partial day | README flags this explicitly. | Included as-is with a "(partial)" note. No filtering needed — it's just fewer matches. |

---

## Major Tradeoffs

| Decision | Considered | Chose | Why |
|----------|-----------|-------|-----|
| Rendering | SVG vs Canvas | Canvas | SVG DOM nodes at 89k events = unusable; Canvas handles it in <16ms |
| Backend | FastAPI/Streamlit vs static | Static JSON | No infra to manage; instant Netlify deploy; CDN-cached globally |
| Data loading | Load all at once vs lazy | Lazy (per match) | 5MB upfront blocks render; 796 × ~6KB on-demand is instant |
| Heatmap resolution | 32×32 vs 64×64 vs 128×128 | 64×64 | 32 too coarse (misses chokepoints); 128 too sparse given data density |
| Timeline | Real wall-clock time vs normalized | Normalized (0–100%) | ts values are server ticks, not human-readable time; % progress is clearer for a designer scrubbing through a match |
