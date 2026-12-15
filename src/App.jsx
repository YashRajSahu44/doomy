import { useEffect, useState } from "react";
import { getDailyStats, getWeeklyStats } from "./storage.js";
import "./App.css";

function App() {
  const [youtube, setYoutube] = useState(true);
  const [instagram, setInstagram] = useState(true);
  const [todayStats, setTodayStats] = useState({ youtube: 0, instagram: 0, total: 0 });
  const [weeklyStats, setWeeklyStats] = useState([]);
  const [hoveredDay, setHoveredDay] = useState(null);

  const refreshStats = async () => {
    try {
      const today = await getDailyStats();
      const weekly = await getWeeklyStats();
      setTodayStats(today);
      setWeeklyStats(weekly);
    } catch {
      // Chrome storage fallback if accessed in standard browser environment
    }
  };

  useEffect(() => {
    chrome.storage?.local?.get(
      {
        youtube: true,
        instagram: true
      },
      (settings) => {
        if (settings) {
          setYoutube(settings.youtube);
          setInstagram(settings.instagram);
        }
      }
    );

    refreshStats();

    const handleStorageChange = (changes) => {
      if (changes.youtube !== undefined) {
        setYoutube(changes.youtube.newValue);
      }
      if (changes.instagram !== undefined) {
        setInstagram(changes.instagram.newValue);
      }
      if (changes.stats !== undefined) {
        refreshStats();
      }
    };

    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, []);

  function toggleYouTube() {
    const newValue = !youtube;
    setYoutube(newValue);
    chrome.storage?.local?.set({ youtube: newValue });
  }

  function toggleInstagram() {
    const newValue = !instagram;
    setInstagram(newValue);
    chrome.storage?.local?.set({ instagram: newValue });
  }

  const pad = (n) => String(n ?? 0).padStart(2, "0");

  // Determine chart maximum height scale
  const maxWeeklyCount = Math.max(...weeklyStats.map((d) => d.total), 5);

  return (
    <div className="container">
      {/* Header */}
      <div className="header">
        <div className="logo">D</div>
        <div>
          <h1>doomy</h1>
          <p>Stay focused. Scroll less.</p>
        </div>
      </div>

      {/* Status indicator */}
      <div className="status">
        <span className={`status-dot ${!(youtube || instagram) ? "disabled" : ""}`}></span>
        <span>
          {youtube || instagram ? "Protection is active" : "Protection is disabled"}
        </span>
      </div>

      {/* Blocking Controls */}
      <div className="settings">
        <div className="setting">
          <div>
            <h3>YouTube Shorts</h3>
            <p>Block short-form videos</p>
          </div>
          <button
            className={`toggle ${youtube ? "active" : ""}`}
            onClick={toggleYouTube}
            aria-label="Toggle YouTube Shorts blocking"
          >
            <span></span>
          </button>
        </div>

        <div className="setting">
          <div>
            <h3>Instagram Reels</h3>
            <p>Block distracting reels</p>
          </div>
          <button
            className={`toggle ${instagram ? "active" : ""}`}
            onClick={toggleInstagram}
            aria-label="Toggle Instagram Reels blocking"
          >
            <span></span>
          </button>
        </div>
      </div>

      {/* Today's Consumption Tracker */}
      <div className="tracker-section">
        <div className="section-header">
          <h2>Today's Consumption</h2>
          <span className="section-badge">Live</span>
        </div>

        <div className="today-card">
          <div className="total-stat">
            <span className="stat-label">Total Videos Watched</span>
            <span className="total-number">{pad(todayStats.total)}</span>
          </div>

          <div className="stat-breakdown">
            <div className="breakdown-item">
              <div className="breakdown-tag">
                <span className="dot dot-yt"></span>
                <span>YouTube Shorts</span>
              </div>
              <span className="breakdown-number">{pad(todayStats.youtube)}</span>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-tag">
                <span className="dot dot-ig"></span>
                <span>Instagram Reels</span>
              </div>
              <span className="breakdown-number">{pad(todayStats.instagram)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Consumption Overview */}
      <div className="tracker-section">
        <div className="section-header">
          <h2>Weekly Overview</h2>
          <span className="section-subtitle">
            {hoveredDay
              ? `${hoveredDay.label}: ${hoveredDay.total} watched (${hoveredDay.youtube} YT, ${hoveredDay.instagram} IG)`
              : "Last 7 days"}
          </span>
        </div>

        <div className="chart-card">
          <div className="chart-bars">
            {weeklyStats.map((day) => {
              const barHeightPx = Math.max(4, Math.round((day.total / maxWeeklyCount) * 56));
              const ytPercent = day.total > 0 ? (day.youtube / day.total) * 100 : 0;
              const igPercent = day.total > 0 ? (day.instagram / day.total) * 100 : 0;

              return (
                <div
                  key={day.date}
                  className="chart-col"
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                >
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${day.total === 0 ? "empty" : ""}`}
                      style={{ height: `${barHeightPx}px` }}
                    >
                      {day.total > 0 && (
                        <>
                          <div
                            className="bar-seg-yt"
                            style={{ height: `${ytPercent}%` }}
                            title={`YouTube: ${day.youtube}`}
                          ></div>
                          <div
                            className="bar-seg-ig"
                            style={{ height: `${igPercent}%` }}
                            title={`Instagram: ${day.instagram}`}
                          ></div>
                        </>
                      )}
                    </div>
                  </div>
                  <span className={`col-label ${day.isToday ? "today" : ""}`}>
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="chart-legend">
            <div className="legend-item">
              <span className="dot dot-yt"></span>
              <span>YouTube Shorts</span>
            </div>
            <div className="legend-item">
              <span className="dot dot-ig"></span>
              <span>Instagram Reels</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="footer">
        doomy helps you stay conscious and reduce your short-form screen time.
      </div>
    </div>
  );
}

export default App;
