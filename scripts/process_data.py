"""
LILA BLACK - Data Processing Pipeline
Reads all parquet files and outputs clean JSON for the frontend.
"""

import pyarrow.parquet as pq
import pandas as pd
import numpy as np
import os
import json
from collections import defaultdict

BASE = "/tmp/player_data"
OUT_DIR = "/home/claude/lila-viz/public/data"
DAYS = ["February_10", "February_11", "February_12", "February_13", "February_14"]

MAP_CONFIGS = {
    "AmbroseValley": {"scale": 900, "origin_x": -370, "origin_z": -473, "image": "AmbroseValley_Minimap.png"},
    "GrandRift":     {"scale": 581, "origin_x": -290, "origin_z": -290, "image": "GrandRift_Minimap.png"},
    "Lockdown":      {"scale": 1000,"origin_x": -500, "origin_z": -500, "image": "Lockdown_Minimap.jpg"},
}

def world_to_pixel(x, z, map_id):
    cfg = MAP_CONFIGS[map_id]
    u = (x - cfg["origin_x"]) / cfg["scale"]
    v = (z - cfg["origin_z"]) / cfg["scale"]
    px = u * 1024
    py = (1 - v) * 1024
    return round(px, 1), round(py, 1)

def is_bot(user_id):
    return str(user_id).strip().isdigit()

def load_all():
    print("Loading all parquet files...")
    frames = []
    total = 0
    for day in DAYS:
        folder = os.path.join(BASE, day)
        if not os.path.exists(folder):
            continue
        files = [f for f in os.listdir(folder) if not f.startswith(".")]
        for fname in files:
            try:
                t = pq.read_table(os.path.join(folder, fname))
                df = t.to_pandas()
                df["day"] = day
                df["filename"] = fname
                frames.append(df)
                total += 1
            except Exception as e:
                print(f"  Skip {fname}: {e}")
    print(f"  Loaded {total} files")
    df = pd.concat(frames, ignore_index=True)
    df["event"] = df["event"].apply(lambda x: x.decode("utf-8") if isinstance(x, bytes) else str(x))
    df["is_bot"] = df["user_id"].apply(is_bot)
    df["ts_ms"] = df["ts"].astype("int64")
    # strip .nakama-0 suffix from match_id for cleaner display
    df["match_id_clean"] = df["match_id"].str.replace(r"\.nakama-0$", "", regex=True)
    return df

def build_heatmaps(df):
    """Build per-map heatmap data for kills, deaths, storm, loot, and traffic."""
    print("Building heatmaps...")
    heatmaps = {}

    kill_events   = {"Kill", "BotKill"}
    death_events  = {"Killed", "BotKilled", "KilledByStorm"}
    storm_events  = {"KilledByStorm"}
    loot_events   = {"Loot"}
    move_events   = {"Position", "BotPosition"}

    for map_id in MAP_CONFIGS:
        sub = df[df["map_id"] == map_id].copy()
        if len(sub) == 0:
            continue

        def to_grid(mask, grid_size=64):
            pts = sub[mask][["x", "z"]].dropna()
            if len(pts) == 0:
                return []
            cfg = MAP_CONFIGS[map_id]
            xs = ((pts["x"] - cfg["origin_x"]) / cfg["scale"] * grid_size).astype(int).clip(0, grid_size - 1)
            zs = ((1 - (pts["z"] - cfg["origin_z"]) / cfg["scale"]) * grid_size).astype(int).clip(0, grid_size - 1)
            grid = np.zeros((grid_size, grid_size), dtype=int)
            for xi, zi in zip(xs, zs):
                grid[zi][xi] += 1
            # flatten to sparse list [x, y, value]
            result = []
            for row in range(grid_size):
                for col in range(grid_size):
                    if grid[row][col] > 0:
                        result.append([col, row, int(grid[row][col])])
            return result

        heatmaps[map_id] = {
            "kills":   to_grid(sub["event"].isin(kill_events)),
            "deaths":  to_grid(sub["event"].isin(death_events)),
            "storm":   to_grid(sub["event"].isin(storm_events)),
            "loot":    to_grid(sub["event"].isin(loot_events)),
            "traffic": to_grid(sub["event"].isin(move_events)),
        }
        for k, v in heatmaps[map_id].items():
            print(f"  {map_id}/{k}: {len(v)} cells")

    return heatmaps

def build_matches_index(df):
    """Build a lightweight index of all matches for the filter UI."""
    print("Building match index...")
    records = []
    for (match_id, day), grp in df.groupby(["match_id_clean", "day"]):
        map_id = grp["map_id"].iloc[0]
        humans = int((~grp["is_bot"]).sum() > 0)  # has humans
        n_humans = int(grp[~grp["is_bot"]]["user_id"].nunique())
        n_bots   = int(grp[grp["is_bot"]]["user_id"].nunique())
        n_kills  = int(grp["event"].isin({"Kill","BotKill"}).sum())
        n_deaths = int(grp["event"].isin({"Killed","BotKilled","KilledByStorm"}).sum())
        n_loot   = int((grp["event"] == "Loot").sum())
        ts_min   = int(grp["ts_ms"].min())
        ts_max   = int(grp["ts_ms"].max())
        records.append({
            "match_id": match_id,
            "day": day,
            "map_id": map_id,
            "n_humans": n_humans,
            "n_bots": n_bots,
            "n_kills": n_kills,
            "n_deaths": n_deaths,
            "n_loot": n_loot,
            "ts_min": ts_min,
            "ts_max": ts_max,
            "duration_ms": ts_max - ts_min,
        })
    records.sort(key=lambda r: (r["day"], r["ts_min"]))
    print(f"  {len(records)} matches")
    return records

def build_match_detail(df, match_id_clean):
    """Build full event list for a single match."""
    grp = df[df["match_id_clean"] == match_id_clean].copy()
    if len(grp) == 0:
        return None
    map_id = grp["map_id"].iloc[0]
    ts_min = int(grp["ts_ms"].min())

    players = {}
    for uid, pgrp in grp.groupby("user_id"):
        uid = str(uid)
        bot = bool(pgrp["is_bot"].iloc[0])
        events = []
        for _, row in pgrp.sort_values("ts_ms").iterrows():
            px, py = world_to_pixel(float(row["x"]), float(row["z"]), map_id)
            events.append({
                "t": int(row["ts_ms"]) - ts_min,
                "e": row["event"],
                "x": px,
                "y": py,
            })
        players[uid] = {
            "is_bot": bot,
            "events": events,
        }

    return {
        "match_id": match_id_clean,
        "map_id": map_id,
        "ts_min": ts_min,
        "players": players,
    }

def main():
    df = load_all()

    # 1. Map configs for frontend
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(OUT_DIR, "map_configs.json"), "w") as f:
        json.dump(MAP_CONFIGS, f)
    print("Wrote map_configs.json")

    # 2. Heatmaps
    heatmaps = build_heatmaps(df)
    with open(os.path.join(OUT_DIR, "heatmaps.json"), "w") as f:
        json.dump(heatmaps, f)
    print("Wrote heatmaps.json")

    # 3. Match index
    index = build_matches_index(df)
    with open(os.path.join(OUT_DIR, "matches_index.json"), "w") as f:
        json.dump(index, f)
    print("Wrote matches_index.json")

    # 4. Per-match detail files
    os.makedirs(os.path.join(OUT_DIR, "matches"), exist_ok=True)
    match_ids = df["match_id_clean"].unique()
    print(f"Writing {len(match_ids)} match detail files...")
    for i, mid in enumerate(match_ids):
        detail = build_match_detail(df, mid)
        if detail:
            with open(os.path.join(OUT_DIR, "matches", f"{mid}.json"), "w") as f:
                json.dump(detail, f)
        if (i+1) % 100 == 0:
            print(f"  {i+1}/{len(match_ids)}")

    print(f"\nDone! Wrote {len(match_ids)} match files.")

    # 5. Summary stats for the UI
    stats = {
        "total_matches": int(df["match_id_clean"].nunique()),
        "total_events": int(len(df)),
        "total_humans": int(df[~df["is_bot"]]["user_id"].nunique()),
        "total_bots": int(df[df["is_bot"]]["user_id"].nunique()),
        "maps": {m: int((df["map_id"]==m).sum()) for m in MAP_CONFIGS},
        "days": DAYS,
        "event_counts": df["event"].value_counts().to_dict(),
    }
    with open(os.path.join(OUT_DIR, "stats.json"), "w") as f:
        json.dump(stats, f, indent=2)
    print("Wrote stats.json")

if __name__ == "__main__":
    main()
