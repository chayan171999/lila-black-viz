export default function StatsBar({ stats, selectedMap }) {
  const mapEvents = stats.maps[selectedMap] || 0;
  return (
    <div className="stats-bar">
      <div className="stat">
        <span className="stat-value">{stats.total_matches.toLocaleString()}</span>
        <span className="stat-label">Matches</span>
      </div>
      <div className="stat-divider" />
      <div className="stat">
        <span className="stat-value">{stats.total_humans}</span>
        <span className="stat-label">Human Players</span>
      </div>
      <div className="stat-divider" />
      <div className="stat">
        <span className="stat-value">{stats.total_events.toLocaleString()}</span>
        <span className="stat-label">Total Events</span>
      </div>
      <div className="stat-divider" />
      <div className="stat">
        <span className="stat-value">{mapEvents.toLocaleString()}</span>
        <span className="stat-label">{selectedMap} Events</span>
      </div>
    </div>
  );
}
