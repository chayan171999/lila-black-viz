import { useState } from "react";
import { Map, Calendar, Layers, Eye, EyeOff, ChevronDown, ChevronUp, Users, Bot } from "lucide-react";

const DAY_LABELS = {
  all: "All Days",
  February_10: "Feb 10",
  February_11: "Feb 11",
  February_12: "Feb 12",
  February_13: "Feb 13",
  February_14: "Feb 14",
};

const MAP_LABELS = {
  AmbroseValley: "Ambrose Valley",
  GrandRift: "Grand Rift",
  Lockdown: "Lockdown",
};

const HEATMAP_OPTIONS = [
  { value: "none",    label: "No Heatmap",   color: "#444" },
  { value: "traffic", label: "Traffic",      color: "#00aaff" },
  { value: "kills",   label: "Kill Zones",   color: "#ff4444" },
  { value: "deaths",  label: "Death Zones",  color: "#ff8800" },
  { value: "loot",    label: "Loot Density", color: "#44ff88" },
  { value: "storm",   label: "Storm Deaths", color: "#aa44ff" },
];

export default function Sidebar({
  maps, days, selectedMap, selectedDay, selectedMatch,
  filteredMatches, heatmapLayer, showPaths, showBots, showHumans,
  onMapChange, onDayChange, onMatchSelect, onHeatmapLayerChange,
  onShowPathsChange, onShowBotsChange, onShowHumansChange,
  matchData, loadingMatch,
}) {
  const [matchListExpanded, setMatchListExpanded] = useState(true);

  return (
    <aside className="sidebar">
      {/* MAP SELECTOR */}
      <section className="sidebar-section">
        <div className="section-header">
          <Map size={14} />
          <span>Map</span>
        </div>
        <div className="button-group">
          {maps.map(m => (
            <button key={m}
              className={`filter-btn ${selectedMap === m ? "active" : ""}`}
              onClick={() => onMapChange(m)}>
              {MAP_LABELS[m] || m}
            </button>
          ))}
        </div>
      </section>

      {/* DAY FILTER */}
      <section className="sidebar-section">
        <div className="section-header">
          <Calendar size={14} />
          <span>Date</span>
        </div>
        <div className="button-group wrap">
          {days.map(d => (
            <button key={d}
              className={`filter-btn small ${selectedDay === d ? "active" : ""}`}
              onClick={() => onDayChange(d)}>
              {DAY_LABELS[d] || d}
            </button>
          ))}
        </div>
      </section>

      {/* HEATMAP LAYER */}
      <section className="sidebar-section">
        <div className="section-header">
          <Layers size={14} />
          <span>Heatmap Layer</span>
        </div>
        <div className="button-group wrap">
          {HEATMAP_OPTIONS.map(opt => (
            <button key={opt.value}
              className={`filter-btn small ${heatmapLayer === opt.value ? "active" : ""}`}
              style={heatmapLayer === opt.value ? { borderColor: opt.color, color: opt.color } : {}}
              onClick={() => onHeatmapLayerChange(opt.value)}>
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* VISIBILITY TOGGLES */}
      <section className="sidebar-section">
        <div className="section-header">
          <Eye size={14} />
          <span>Show / Hide</span>
        </div>
        <div className="toggle-row">
          <button className={`toggle-btn ${showPaths ? "on" : "off"}`}
            onClick={() => onShowPathsChange(!showPaths)}>
            {showPaths ? <Eye size={12} /> : <EyeOff size={12} />}
            Paths
          </button>
          <button className={`toggle-btn ${showHumans ? "on" : "off"}`}
            onClick={() => onShowHumansChange(!showHumans)}>
            <Users size={12} />
            Humans
          </button>
          <button className={`toggle-btn ${showBots ? "on" : "off"}`}
            onClick={() => onShowBotsChange(!showBots)}>
            <Bot size={12} />
            Bots
          </button>
        </div>
      </section>

      {/* MATCH LIST */}
      <section className="sidebar-section match-section">
        <div className="section-header clickable" onClick={() => setMatchListExpanded(e => !e)}>
          <span>Matches ({filteredMatches.length})</span>
          {matchListExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
        {matchListExpanded && (
          <div className="match-list">
            {filteredMatches.length === 0 && (
              <div className="empty-state">No matches for this filter</div>
            )}
            {filteredMatches.map(m => (
              <div key={m.match_id}
                className={`match-item ${selectedMatch === m.match_id ? "selected" : ""}`}
                onClick={() => onMatchSelect(selectedMatch === m.match_id ? null : m.match_id)}>
                <div className="match-id">{m.match_id.slice(0, 12)}…</div>
                <div className="match-meta">
                  <span className="tag human">👤 {m.n_humans}</span>
                  <span className="tag bot">🤖 {m.n_bots}</span>
                  <span className="tag kill">⚔ {m.n_kills}</span>
                  <span className="tag loot">📦 {m.n_loot}</span>
                </div>
                <div className="match-day">{DAY_LABELS[m.day]}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SELECTED MATCH INFO */}
      {matchData && !loadingMatch && (
        <section className="sidebar-section match-detail">
          <div className="section-header">Selected Match</div>
          <div className="detail-grid">
            <span>Map</span><span>{matchData.map_id}</span>
            <span>Players</span>
            <span>
              {Object.values(matchData.players).filter(p => !p.is_bot).length} humans,{" "}
              {Object.values(matchData.players).filter(p => p.is_bot).length} bots
            </span>
            <span>Events</span>
            <span>{Object.values(matchData.players).reduce((sum, p) => sum + p.events.length, 0)}</span>
          </div>
        </section>
      )}
    </aside>
  );
}
