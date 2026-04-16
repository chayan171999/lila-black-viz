import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import MapView from "./components/MapView";
import StatsBar from "./components/StatsBar";
import "./App.css";

export default function App() {
  const [stats, setStats] = useState(null);
  const [matchesIndex, setMatchesIndex] = useState([]);
  const [heatmaps, setHeatmaps] = useState(null);
  const [mapConfigs, setMapConfigs] = useState(null);

  const [selectedMap, setSelectedMap] = useState("AmbroseValley");
  const [selectedDay, setSelectedDay] = useState("all");
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [heatmapLayer, setHeatmapLayer] = useState("traffic");
  const [showPaths, setShowPaths] = useState(true);
  const [showBots, setShowBots] = useState(true);
  const [showHumans, setShowHumans] = useState(true);
  const [matchData, setMatchData] = useState(null);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [timelineProgress, setTimelineProgress] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/data/stats.json").then(r => r.json()),
      fetch("/data/matches_index.json").then(r => r.json()),
      fetch("/data/heatmaps.json").then(r => r.json()),
      fetch("/data/map_configs.json").then(r => r.json()),
    ]).then(([s, m, h, c]) => {
      setStats(s);
      setMatchesIndex(m);
      setHeatmaps(h);
      setMapConfigs(c);
    });
  }, []);

  useEffect(() => {
    if (!selectedMatch) { setMatchData(null); return; }
    setLoadingMatch(true);
    setTimelineProgress(1);
    setIsPlaying(false);
    fetch(`/data/matches/${selectedMatch}.json`)
      .then(r => r.json())
      .then(d => { setMatchData(d); setLoadingMatch(false); })
      .catch(() => setLoadingMatch(false));
  }, [selectedMatch]);

  useEffect(() => {
    if (!isPlaying || !matchData) return;
    const interval = setInterval(() => {
      setTimelineProgress(p => {
        if (p >= 1) { setIsPlaying(false); return 1; }
        return Math.min(1, p + 0.004);
      });
    }, 50);
    return () => clearInterval(interval);
  }, [isPlaying, matchData]);

  const filteredMatches = matchesIndex.filter(m => {
    if (m.map_id !== selectedMap) return false;
    if (selectedDay !== "all" && m.day !== selectedDay) return false;
    return true;
  });

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <span className="logo">⬡</span>
          <h1>LILA BLACK <span className="subtitle">Level Intelligence</span></h1>
        </div>
        {stats && <StatsBar stats={stats} selectedMap={selectedMap} />}
      </header>
      <div className="app-body">
        <Sidebar
          maps={mapConfigs ? Object.keys(mapConfigs) : []}
          days={["all","February_10","February_11","February_12","February_13","February_14"]}
          selectedMap={selectedMap}
          selectedDay={selectedDay}
          selectedMatch={selectedMatch}
          filteredMatches={filteredMatches}
          heatmapLayer={heatmapLayer}
          showPaths={showPaths}
          showBots={showBots}
          showHumans={showHumans}
          onMapChange={m => { setSelectedMap(m); setSelectedMatch(null); }}
          onDayChange={d => { setSelectedDay(d); setSelectedMatch(null); }}
          onMatchSelect={setSelectedMatch}
          onHeatmapLayerChange={setHeatmapLayer}
          onShowPathsChange={setShowPaths}
          onShowBotsChange={setShowBots}
          onShowHumansChange={setShowHumans}
          matchData={matchData}
          loadingMatch={loadingMatch}
        />
        <main className="map-area">
          {mapConfigs && heatmaps && (
            <MapView
              selectedMap={selectedMap}
              mapConfig={mapConfigs[selectedMap]}
              heatmapData={heatmaps[selectedMap]}
              heatmapLayer={heatmapLayer}
              matchData={matchData}
              showPaths={showPaths}
              showBots={showBots}
              showHumans={showHumans}
              timelineProgress={timelineProgress}
              loadingMatch={loadingMatch}
            />
          )}
          {matchData && (
            <div className="timeline-bar">
              <button className={`play-btn ${isPlaying ? "playing" : ""}`}
                onClick={() => {
                  if (timelineProgress >= 1) setTimelineProgress(0);
                  setIsPlaying(!isPlaying);
                }}>
                {isPlaying ? "⏸" : "▶"}
              </button>
              <input type="range" min={0} max={1000}
                value={Math.round(timelineProgress * 1000)}
                onChange={e => { setIsPlaying(false); setTimelineProgress(Number(e.target.value) / 1000); }}
                className="timeline-slider"
              />
              <span className="timeline-pct">{Math.round(timelineProgress * 100)}%</span>
              <span className="timeline-label">
                {matchData.match_id.slice(0,8)}… · {matchData.map_id} ·{" "}
                {Object.keys(matchData.players).filter(uid => !matchData.players[uid].is_bot).length} humans,{" "}
                {Object.keys(matchData.players).filter(uid => matchData.players[uid].is_bot).length} bots
              </span>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
