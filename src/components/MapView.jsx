import { useEffect, useRef, useCallback } from "react";

const EVENT_COLORS = {
  Position:      null, // drawn as path
  BotPosition:   null,
  Kill:          "#ff4444",
  Killed:        "#ff8800",
  BotKill:       "#ff6666",
  BotKilled:     "#ffaa44",
  KilledByStorm: "#aa44ff",
  Loot:          "#44ff88",
};

const HEATMAP_COLORS = {
  traffic: [  [0,0,80,0],   [0,120,255,80],  [0,220,180,140], [255,255,0,180],  [255,80,0,220]  ],
  kills:   [  [80,0,0,0],   [200,0,0,80],    [255,80,0,140],  [255,200,0,190],  [255,255,100,230] ],
  deaths:  [  [0,40,80,0],  [0,100,200,80],  [80,0,200,140],  [200,0,255,180],  [255,100,255,230] ],
  loot:    [  [0,60,0,0],   [0,160,60,80],   [0,255,100,140], [120,255,80,190], [220,255,100,230] ],
  storm:   [  [60,0,80,0],  [140,0,200,80],  [200,0,255,140], [255,100,200,190],[255,200,255,230] ],
};

function interpColor(colors, t) {
  const n = colors.length - 1;
  const i = Math.min(Math.floor(t * n), n - 1);
  const f = t * n - i;
  const a = colors[i], b = colors[i + 1];
  return [
    Math.round(a[0] + (b[0] - a[0]) * f),
    Math.round(a[1] + (b[1] - a[1]) * f),
    Math.round(a[2] + (b[2] - a[2]) * f),
    Math.round(a[3] + (b[3] - a[3]) * f),
  ];
}

export default function MapView({
  selectedMap, mapConfig, heatmapData, heatmapLayer,
  matchData, showPaths, showBots, showHumans,
  timelineProgress, loadingMatch
}) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const imgLoadedRef = useRef(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Draw minimap background
    if (imgLoadedRef.current && imgRef.current) {
      ctx.drawImage(imgRef.current, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#1a1a2e";
      ctx.fillRect(0, 0, W, H);
    }

    // Dark overlay for contrast
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, 0, W, H);

    const GRID = 64;
    const CELL = W / GRID;

    // Draw heatmap
    if (heatmapLayer !== "none" && heatmapData && heatmapData[heatmapLayer]) {
      const cells = heatmapData[heatmapLayer];
      const maxVal = cells.reduce((m, c) => Math.max(m, c[2]), 1);
      const palette = HEATMAP_COLORS[heatmapLayer] || HEATMAP_COLORS.traffic;

      cells.forEach(([cx, cy, val]) => {
        const t = Math.pow(val / maxVal, 0.4);
        const [r, g, b, a] = interpColor(palette, t);
        ctx.fillStyle = `rgba(${r},${g},${b},${a / 255})`;
        ctx.fillRect(cx * CELL, cy * CELL, CELL + 1, CELL + 1);
      });
    }

    // Draw match data
    if (matchData && matchData.map_id === selectedMap) {
      const players = matchData.players;
      const playerIds = Object.keys(players);

      playerIds.forEach((uid, pidx) => {
        const player = players[uid];
        const isBot = player.is_bot;
        if (isBot && !showBots) return;
        if (!isBot && !showHumans) return;

        const events = player.events;
        if (!events || events.length === 0) return;

        const maxT = events[events.length - 1].t;
        const cutoffT = timelineProgress * (maxT || 1);
        const visible = events.filter(e => e.t <= cutoffT);
        if (visible.length === 0) return;

        // Color per player
        const hue = isBot
          ? (pidx * 47) % 360
          : (pidx * 97 + 180) % 360;
        const color = isBot
          ? `hsl(${hue},60%,55%)`
          : `hsl(${hue},90%,65%)`;

        // Draw path
        if (showPaths) {
          const posEvents = visible.filter(e => e.e === "Position" || e.e === "BotPosition");
          if (posEvents.length > 1) {
            ctx.beginPath();
            ctx.strokeStyle = isBot
              ? `hsla(${hue},50%,50%,0.35)`
              : `hsla(${hue},85%,60%,0.7)`;
            ctx.lineWidth = isBot ? 1 : 1.8;
            ctx.setLineDash(isBot ? [3, 3] : []);
            posEvents.forEach((e, i) => {
              const px = (e.x / 1024) * W;
              const py = (e.y / 1024) * H;
              i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            });
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        // Draw event markers
        visible.forEach(ev => {
          const evColor = EVENT_COLORS[ev.e];
          if (!evColor) return;
          const px = (ev.x / 1024) * W;
          const py = (ev.y / 1024) * H;

          ctx.beginPath();
          if (ev.e === "Kill" || ev.e === "BotKill") {
            // Star / crosshair for kills
            ctx.strokeStyle = evColor;
            ctx.lineWidth = 2;
            ctx.moveTo(px - 6, py - 6); ctx.lineTo(px + 6, py + 6);
            ctx.moveTo(px + 6, py - 6); ctx.lineTo(px - 6, py + 6);
            ctx.stroke();
          } else if (ev.e === "KilledByStorm") {
            // Lightning bolt shape (circle with outline)
            ctx.arc(px, py, 5, 0, Math.PI * 2);
            ctx.fillStyle = evColor;
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          } else if (ev.e === "Loot") {
            // Small diamond
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = evColor;
            ctx.fillRect(-3.5, -3.5, 7, 7);
            ctx.restore();
          } else {
            // Circle for deaths
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fillStyle = evColor;
            ctx.fill();
          }
        });

        // Draw current position dot
        const last = visible[visible.length - 1];
        const px = (last.x / 1024) * W;
        const py = (last.y / 1024) * H;

        ctx.beginPath();
        ctx.arc(px, py, isBot ? 4 : 6, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = isBot ? "rgba(255,255,255,0.4)" : "#ffffff";
        ctx.lineWidth = isBot ? 1 : 2;
        ctx.stroke();

        // Label humans
        if (!isBot) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 10px monospace";
          ctx.fillText(uid.slice(0, 6), px + 8, py - 4);
        }
      });
    }

    // Legend overlay
    drawLegend(ctx, W, H, heatmapLayer, matchData);
  }, [selectedMap, heatmapData, heatmapLayer, matchData, showPaths, showBots, showHumans, timelineProgress]);

  function drawLegend(ctx, W, H, layer, matchData) {
    const items = [];
    if (matchData) {
      items.push({ color: "#44aaff", label: "Human path", shape: "line" });
      items.push({ color: "#888", label: "Bot path", shape: "dashed" });
      items.push({ color: "#ff4444", label: "Kill (×)", shape: "x" });
      items.push({ color: "#ff8800", label: "Death", shape: "circle" });
      items.push({ color: "#44ff88", label: "Loot (◇)", shape: "diamond" });
      items.push({ color: "#aa44ff", label: "Storm death", shape: "circleOutline" });
    }
    if (layer !== "none") {
      items.push({ color: "gradient", label: `Heatmap: ${layer}`, shape: "gradient" });
    }
    if (items.length === 0) return;

    const pad = 10, lh = 18, bw = 160, bh = pad * 2 + items.length * lh;
    const bx = W - bw - 10, by = H - bh - 10;
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();

    items.forEach((item, i) => {
      const x = bx + pad, y = by + pad + i * lh + 9;
      ctx.fillStyle = item.color === "gradient" ? "#aaa" : item.color;
      ctx.font = "11px monospace";
      ctx.fillText("■", x, y);
      ctx.fillStyle = "#ddd";
      ctx.font = "11px sans-serif";
      ctx.fillText(item.label, x + 16, y);
    });
  }

  // Load minimap image when map changes
  useEffect(() => {
    imgLoadedRef.current = false;
    const ext = selectedMap === "Lockdown" ? "jpg" : "png";
    const img = new Image();
    img.onload = () => { imgLoadedRef.current = true; imgRef.current = img; draw(); };
    img.src = `/data/minimaps/${selectedMap}_Minimap.${ext}`;
    imgRef.current = img;
  }, [selectedMap]);

  // Redraw on any state change
  useEffect(() => { draw(); }, [draw]);

  // Handle canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const size = Math.min(canvas.parentElement.clientWidth, canvas.parentElement.clientHeight);
      canvas.width = size;
      canvas.height = size;
      draw();
    });
    ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, [draw]);

  return (
    <div className="map-view-container">
      {loadingMatch && (
        <div className="loading-overlay">
          <span className="loading-spinner" />
          Loading match…
        </div>
      )}
      <canvas ref={canvasRef} className="map-canvas" width={800} height={800} />
    </div>
  );
}
