import { useEffect, useState } from "react";
import {
  DEFAULT_BREAK_SETTINGS,
  DEFAULT_GUILT_SETTINGS,
  getBreakSettings,
  getBreakState,
  getDailyStats,
  getGuiltSettings,
  getWeeklyStats,
  resetBreakCycle,
  saveBreakSettings,
  saveBreakState,
  saveGuiltSettings
} from "./storage.js";
import "./App.css";

function formatRemaining(targetMs, nowMs) {
  const secs = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function App() {
  const [youtube, setYoutube] = useState(true);
  const [instagram, setInstagram] = useState(true);
  const [linkedin, setLinkedin] = useState(true);
  const [todayStats, setTodayStats] = useState({ youtube: 0, instagram: 0, linkedin: 0, total: 0 });
  const [weeklyStats, setWeeklyStats] = useState([]);
  const [hoveredDay, setHoveredDay] = useState(null);
  const [breakSettings, setBreakSettings] = useState(DEFAULT_BREAK_SETTINGS);
  const [guiltSettings, setGuiltSettings] = useState(DEFAULT_GUILT_SETTINGS);
  const [breakState, setBreakState] = useState({
    baselineCount: 0,
    activeSeconds: 0,
    breakUntil: null,
    snoozeUntil: null
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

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

  const refreshBreakData = async () => {
    try {
      const [settings, state, guilt] = await Promise.all([
        getBreakSettings(),
        getBreakState(),
        getGuiltSettings()
      ]);
      setBreakSettings(settings);
      setBreakState(state);
      setGuiltSettings(guilt);
    } catch {
      // Chrome storage fallback if accessed in standard browser environment
    }
  };

  useEffect(() => {
    chrome.storage?.local?.get(
      {
        youtube: true,
        instagram: true,
        linkedin: true
      },
      (settings) => {
        if (settings) {
          setYoutube(settings.youtube);
          setInstagram(settings.instagram);
          setLinkedin(settings.linkedin);
        }
      }
    );

    refreshStats();
    refreshBreakData();

    const handleStorageChange = (changes) => {
      if (changes.youtube !== undefined) {
        setYoutube(changes.youtube.newValue);
      }
      if (changes.instagram !== undefined) {
        setInstagram(changes.instagram.newValue);
      }
      if (changes.linkedin !== undefined) {
        setLinkedin(changes.linkedin.newValue);
      }
      if (changes.stats !== undefined) {
        refreshStats();
      }
      if (changes.breakSettings !== undefined || changes.breakState !== undefined) {
        refreshBreakData();
      }
      if (changes.guiltSettings !== undefined) {
        setGuiltSettings({
          ...DEFAULT_GUILT_SETTINGS,
          ...(changes.guiltSettings.newValue || {})
        });
      }
    };

    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const hasTimer =
      (breakState.breakUntil && breakState.breakUntil > Date.now()) ||
      (breakState.snoozeUntil && breakState.snoozeUntil > Date.now());
    if (!hasTimer) return undefined;

    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [breakState.breakUntil, breakState.snoozeUntil]);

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

  function toggleLinkedIn() {
    const newValue = !linkedin;
    setLinkedin(newValue);
    chrome.storage?.local?.set({ linkedin: newValue });
  }

  async function updateBreakSetting(patch) {
    const optimistic = { ...breakSettings, ...patch };
    setBreakSettings(optimistic);
    try {
      const saved = await saveBreakSettings(patch);
      setBreakSettings(saved);
    } catch {
      // Fallback in non-extension preview
    }
  }

  async function toggleGuiltMode() {
    const nextEnabled = !guiltSettings.enabled;
    setGuiltSettings({ ...guiltSettings, enabled: nextEnabled });
    try {
      const saved = await saveGuiltSettings({ enabled: nextEnabled });
      setGuiltSettings(saved);
    } catch {
      // Fallback in non-extension preview
    }
  }

  function handleThresholdChange(field, rawValue) {
    const parsed = parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(999, parsed));
    updateBreakSetting({ [field]: clamped });
  }

  async function handleStartBreak(minutes) {
    const breakUntil = Date.now() + minutes * 60 * 1000;
    setNowMs(Date.now());
    setBreakState((prev) => ({ ...prev, breakUntil, snoozeUntil: null }));
    try {
      await saveBreakState({ breakUntil, snoozeUntil: null, lastTriggerAt: Date.now() });
    } catch {
      // Fallback in non-extension preview
    }
  }

  async function handleClearBreakOrSnooze() {
    if (isBreakActive) {
      try {
        const fresh = await resetBreakCycle();
        setBreakState(fresh);
      } catch {
        setBreakState((prev) => ({ ...prev, breakUntil: null, snoozeUntil: null, activeSeconds: 0 }));
      }
    } else {
      setBreakState((prev) => ({ ...prev, snoozeUntil: null }));
      try {
        await saveBreakState({ snoozeUntil: null });
      } catch {
        // Fallback in non-extension preview
      }
    }
  }

  const isBreakActive = Boolean(breakState.breakUntil && breakState.breakUntil > nowMs);
  const isSnoozed = !isBreakActive && Boolean(breakState.snoozeUntil && breakState.snoozeUntil > nowMs);
  const cycleReels = Math.max(0, (todayStats.total || 0) - (breakState.baselineCount || 0));
  const cycleMinutes = Math.floor((breakState.activeSeconds || 0) / 60);

  const breakBadgeText = isBreakActive
    ? `Break ${formatRemaining(breakState.breakUntil, nowMs)}`
    : isSnoozed
      ? `Snooze ${formatRemaining(breakState.snoozeUntil, nowMs)}`
      : breakSettings.enabled
        ? "On"
        : "Off";

  const pad = (n) => String(n ?? 0).padStart(2, "0");

  // Determine chart maximum height scale
  const maxWeeklyCount = Math.max(...weeklyStats.map((d) => d.total), 5);

  return (
    <div className="container">
      {/* Header */}
      <div className="header">
        <div className="logo">
          <img src="/logo.png" alt="doomy logo" className="logo-img" />
        </div>
        <div>
          <h1>doomy</h1>
          <p>Stay focused. Scroll less.</p>
        </div>
      </div>

      {/* Status indicator */}
      <div className="status">
        <span className={`status-dot ${!(youtube || instagram || linkedin) ? "disabled" : ""}`}></span>
        <span>
          {youtube || instagram || linkedin ? "Protection is active" : "Protection is disabled"}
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

        <div className="setting">
          <div>
            <h3>LinkedIn Posts</h3>
            <p>Block distracting feed posts</p>
          </div>
          <button
            className={`toggle ${linkedin ? "active" : ""}`}
            onClick={toggleLinkedIn}
            aria-label="Toggle LinkedIn Posts blocking"
          >
            <span></span>
          </button>
        </div>
      </div>

      {/* Guilt Mode */}
      <div className="tracker-section">
        <div className="section-header">
          <h2>Guilt Mode</h2>
          <span className={`section-badge ${guiltSettings.enabled ? "badge-active" : ""}`}>
            {guiltSettings.enabled ? "On" : "Off"}
          </span>
        </div>

        <div className="break-card">
          <div className="break-toggle-row">
            <div>
              <h3>Scroll Pop-ups</h3>
              <p>Funny reminders on every Reel &amp; Short</p>
            </div>
            <button
              className={`toggle ${guiltSettings.enabled ? "active" : ""}`}
              onClick={toggleGuiltMode}
              aria-label="Toggle Guilt Mode"
            >
              <span></span>
            </button>
          </div>
        </div>
      </div>

      {/* Smart Break Reminder */}
      <div className="tracker-section">
        <div className="section-header">
          <h2>Smart Break Reminder</h2>
          <span className={`section-badge ${isBreakActive ? "badge-active" : ""}`}>
            {breakBadgeText}
          </span>
        </div>

        <div className="break-card">
          <div className="break-toggle-row">
            <div>
              <h3>Break Popup</h3>
              <p>Remind after custom reels or minutes</p>
            </div>
            <button
              className={`toggle ${breakSettings.enabled ? "active" : ""}`}
              onClick={() => updateBreakSetting({ enabled: !breakSettings.enabled })}
              aria-label="Toggle Smart Break Reminder"
            >
              <span></span>
            </button>
          </div>

          {breakSettings.enabled && (
            <>
              <div className="break-mode-row">
                <span className="break-field-label">Trigger on</span>
                <div className="mode-pills">
                  {[
                    { id: "both", label: "Either" },
                    { id: "reels", label: "Reels" },
                    { id: "minutes", label: "Minutes" }
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`mode-pill ${breakSettings.mode === option.id ? "active" : ""}`}
                      onClick={() => updateBreakSetting({ mode: option.id })}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="break-thresholds">
                <label className={`threshold-box ${breakSettings.mode === "minutes" ? "muted" : ""}`}>
                  <span className="break-field-label">Reels Limit</span>
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={breakSettings.reelThreshold}
                    onChange={(e) => handleThresholdChange("reelThreshold", e.target.value)}
                  />
                </label>

                <label className={`threshold-box ${breakSettings.mode === "reels" ? "muted" : ""}`}>
                  <span className="break-field-label">Minutes Limit</span>
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={breakSettings.minuteThreshold}
                    onChange={(e) => handleThresholdChange("minuteThreshold", e.target.value)}
                  />
                </label>
              </div>

              <div className="break-progress-row">
                <span>
                  Session: <strong>{cycleReels}/{breakSettings.reelThreshold}</strong> reels
                </span>
                <span>
                  <strong>{cycleMinutes}/{breakSettings.minuteThreshold}</strong> min
                </span>
              </div>

              {isBreakActive || isSnoozed ? (
                <button
                  type="button"
                  className="break-cancel-btn"
                  onClick={handleClearBreakOrSnooze}
                >
                  {isBreakActive ? "End break early" : "Cancel snooze"}
                </button>
              ) : (
                <div className="quick-break-row">
                  <span className="break-field-label">Start break</span>
                  <div className="quick-break-buttons">
                    {[5, 10, 15].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        className="quick-break-btn"
                        onClick={() => handleStartBreak(mins)}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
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

            <div className="breakdown-item">
              <div className="breakdown-tag">
                <span className="dot dot-li"></span>
                <span>LinkedIn Posts</span>
              </div>
              <span className="breakdown-number">{pad(todayStats.linkedin)}</span>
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
              ? `${hoveredDay.label}: ${hoveredDay.total} viewed (${hoveredDay.youtube} YT, ${hoveredDay.instagram} IG, ${hoveredDay.linkedin || 0} LI)`
              : "Last 7 days"}
          </span>
        </div>

        <div className="chart-card">
          <div className="chart-bars">
            {weeklyStats.map((day) => {
              const barHeightPx = Math.max(4, Math.round((day.total / maxWeeklyCount) * 56));
              const ytPercent = day.total > 0 ? (day.youtube / day.total) * 100 : 0;
              const igPercent = day.total > 0 ? (day.instagram / day.total) * 100 : 0;
              const liPercent = day.total > 0 ? ((day.linkedin || 0) / day.total) * 100 : 0;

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
                          <div
                            className="bar-seg-li"
                            style={{ height: `${liPercent}%` }}
                            title={`LinkedIn: ${day.linkedin || 0}`}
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
            <div className="legend-item">
              <span className="dot dot-li"></span>
              <span>LinkedIn Posts</span>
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
