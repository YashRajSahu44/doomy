import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  DEFAULT_BREAK_SETTINGS,
  DEFAULT_GUILT_SETTINGS,
  DEFAULT_THEME,
  extractDailyStats,
  getAllPopupData,
  normalizeBreakState,
  resetBreakCycle,
  saveBreakSettings,
  saveBreakState,
  saveGuiltSettings,
  saveTheme
} from "./storage.js";
import "./App.css";

const WeeklyOverview = lazy(() => import("./WeeklyOverview.jsx"));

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
  const [rawStats, setRawStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saveFeedback, setSaveFeedback] = useState("");
  const [showWeekly, setShowWeekly] = useState(false);
  const [breakSettings, setBreakSettings] = useState(DEFAULT_BREAK_SETTINGS);
  const [guiltSettings, setGuiltSettings] = useState(DEFAULT_GUILT_SETTINGS);
  const [theme, setTheme] = useState(() => {
    try {
      const cached = localStorage.getItem("doomy_theme");
      if (cached === "dark" || cached === "light") return cached;
    } catch {
      // Ignore storage restrictions
    }
    return DEFAULT_THEME;
  });
  const [breakState, setBreakState] = useState({
    baselineCount: 0,
    activeSeconds: 0,
    breakUntil: null,
    snoozeUntil: null
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const audioCtxRef = useRef(null);
  const clickBufferRef = useRef(null);
  const thresholdTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  function flashFeedback(text = "Saved") {
    setSaveFeedback(text);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      feedbackTimerRef.current = null;
      setSaveFeedback("");
    }, 1400);
  }

  function getClickNoiseBuffer(ctx) {
    if (clickBufferRef.current && clickBufferRef.current.sampleRate === ctx.sampleRate) {
      return clickBufferRef.current;
    }
    const noiseDuration = 0.015;
    const bufferSize = Math.floor(ctx.sampleRate * noiseDuration);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    clickBufferRef.current = noiseBuffer;
    return noiseBuffer;
  }

  function playClickSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const jitter = 0.94 + Math.random() * 0.12;

      // 1. Cached switch click burst (no buffer allocation per click)
      const noise = ctx.createBufferSource();
      noise.buffer = getClickNoiseBuffer(ctx);

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(3200 * jitter, now);
      bandpass.Q.setValueAtTime(2.4, now);

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.42, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

      noise.connect(bandpass);
      bandpass.connect(clickGain);
      clickGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.016);

      // 2. Short keycap bottom-out thock
      const thockOsc = ctx.createOscillator();
      const thockGain = ctx.createGain();
      thockOsc.type = "triangle";
      thockOsc.frequency.setValueAtTime(210 * jitter, now);
      thockOsc.frequency.exponentialRampToValueAtTime(85 * jitter, now + 0.036);

      thockGain.gain.setValueAtTime(0.16, now);
      thockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      thockOsc.connect(thockGain);
      thockGain.connect(ctx.destination);
      thockOsc.start(now);
      thockOsc.stop(now + 0.042);
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  function warmUpAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume().catch(() => {});
      }
      getClickNoiseBuffer(audioCtxRef.current);
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  function handleContainerClick(event) {
    if (event.target.closest("button, input, select, .toggle")) {
      playClickSound();
    }
  }

  function syncThemeDom(nextTheme) {
    const normalized = nextTheme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", normalized);
    try {
      if (localStorage.getItem("doomy_theme") !== normalized) {
        localStorage.setItem("doomy_theme", normalized);
      }
    } catch {
      // Ignore storage restrictions
    }
    return normalized;
  }

  function loadDashboardData() {
    setLoadError(null);
    return getAllPopupData()
      .then((data) => {
        const syncedTheme = syncThemeDom(data.theme);
        setYoutube(data.youtube);
        setInstagram(data.instagram);
        setLinkedin(data.linkedin);
        setRawStats(data.stats);
        setTodayStats(data.todayStats);
        setBreakSettings(data.breakSettings);
        setBreakState(data.breakState);
        setGuiltSettings(data.guiltSettings);
        setTheme(syncedTheme);
        setIsLoading(false);
      })
      .catch(() => {
        setLoadError("Could not load saved settings. Check extension permissions.");
        setIsLoading(false);
      });
  }

  useEffect(() => {
    let active = true;

    getAllPopupData()
      .then((data) => {
        if (!active) return;
        const syncedTheme = syncThemeDom(data.theme);
        setYoutube(data.youtube);
        setInstagram(data.instagram);
        setLinkedin(data.linkedin);
        setRawStats(data.stats);
        setTodayStats(data.todayStats);
        setBreakSettings(data.breakSettings);
        setBreakState(data.breakState);
        setGuiltSettings(data.guiltSettings);
        setTheme(syncedTheme);
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError("Could not load saved settings.");
        setIsLoading(false);
      });

    // Defer weekly analytics/chart mount until after the first paint
    const rafId = requestAnimationFrame(() => {
      if (active) setShowWeekly(true);
    });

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
        const nextStats = changes.stats.newValue || {};
        setRawStats(nextStats);
        setTodayStats(extractDailyStats(nextStats));
      }
      if (changes.breakSettings !== undefined) {
        setBreakSettings({
          ...DEFAULT_BREAK_SETTINGS,
          ...(changes.breakSettings.newValue || {})
        });
      }
      if (changes.breakState !== undefined) {
        setBreakState(normalizeBreakState(changes.breakState.newValue));
      }
      if (changes.guiltSettings !== undefined) {
        setGuiltSettings({
          ...DEFAULT_GUILT_SETTINGS,
          ...(changes.guiltSettings.newValue || {})
        });
      }
      if (changes.theme !== undefined) {
        setTheme(syncThemeDom(changes.theme.newValue));
      }
    };

    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (thresholdTimerRef.current) clearTimeout(thresholdTimerRef.current);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, []);

  useEffect(() => {
    syncThemeDom(theme);
  }, [theme]);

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
    flashFeedback(newValue ? "YouTube blocked" : "YouTube allowed");
  }

  function toggleInstagram() {
    const newValue = !instagram;
    setInstagram(newValue);
    chrome.storage?.local?.set({ instagram: newValue });
    flashFeedback(newValue ? "Instagram blocked" : "Instagram allowed");
  }

  function toggleLinkedIn() {
    const newValue = !linkedin;
    setLinkedin(newValue);
    chrome.storage?.local?.set({ linkedin: newValue });
    flashFeedback(newValue ? "LinkedIn blocked" : "LinkedIn allowed");
  }

  async function updateBreakSetting(patch) {
    const optimistic = { ...breakSettings, ...patch };
    setBreakSettings(optimistic);
    try {
      const saved = await saveBreakSettings(patch);
      setBreakSettings(saved);
      flashFeedback("Saved");
    } catch {
      setLoadError("Failed to save limit setting.");
    }
  }

  async function toggleGuiltMode() {
    const nextEnabled = !guiltSettings.enabled;
    setGuiltSettings({ ...guiltSettings, enabled: nextEnabled });
    try {
      const saved = await saveGuiltSettings({ enabled: nextEnabled });
      setGuiltSettings(saved);
      flashFeedback(nextEnabled ? "Guilt Mode on" : "Guilt Mode off");
    } catch {
      setLoadError("Failed to update Guilt Mode.");
    }
  }

  function applyThemeWithTransition(nextTheme) {
    const normalized = nextTheme === "dark" ? "dark" : "light";
    const root = document.documentElement;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!prefersReduced) {
      root.classList.add("theme-transitioning");
      window.setTimeout(() => root.classList.remove("theme-transitioning"), 240);
    }

    syncThemeDom(normalized);
    setTheme(normalized);
  }

  async function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    applyThemeWithTransition(nextTheme);
    try {
      await saveTheme(nextTheme);
    } catch {
      // Fallback in non-extension preview
    }
  }

  function handleThresholdChange(field, rawValue) {
    const parsed = parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(999, parsed));
    setBreakSettings((prev) => ({ ...prev, [field]: clamped }));
    setSaveFeedback("Saving...");
    if (thresholdTimerRef.current) clearTimeout(thresholdTimerRef.current);
    thresholdTimerRef.current = setTimeout(() => {
      thresholdTimerRef.current = null;
      saveBreakSettings({ [field]: clamped })
        .then(() => flashFeedback("Limit saved"))
        .catch(() => setLoadError("Failed to save limit."));
    }, 250);
  }

  async function handleStartBreak(minutes) {
    const breakUntil = Date.now() + minutes * 60 * 1000;
    setNowMs(Date.now());
    setBreakState((prev) => ({ ...prev, breakUntil, snoozeUntil: null }));
    try {
      await saveBreakState({ breakUntil, snoozeUntil: null, lastTriggerAt: Date.now() });
      flashFeedback(`${minutes}m break started`);
    } catch {
      setLoadError("Could not start break.");
    }
  }

  async function handleClearBreakOrSnooze() {
    if (isBreakActive) {
      try {
        const fresh = await resetBreakCycle();
        setBreakState(fresh);
        flashFeedback("Break ended");
      } catch {
        setBreakState((prev) => ({ ...prev, breakUntil: null, snoozeUntil: null, activeSeconds: 0 }));
      }
    } else {
      setBreakState((prev) => ({ ...prev, snoozeUntil: null }));
      try {
        await saveBreakState({ snoozeUntil: null });
        flashFeedback("Snooze cleared");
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

  return (
    <div className="container" onPointerDown={warmUpAudio} onClick={handleContainerClick}>
      {/* Header */}
      <div className="header">
        <div className="logo">
          <img
            src="/logo.png"
            alt="doomy logo"
            className="logo-img"
            width="38"
            height="38"
            decoding="async"
          />
        </div>
        <div>
          <h1>doomy</h1>
          <p>Stay focused. Scroll less.</p>
        </div>
        {saveFeedback && (
          <span className="save-toast" role="status" aria-live="polite">
            {saveFeedback}
          </span>
        )}
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === "dark" ? (
            <svg key="sun" className="theme-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4"></circle>
              <line x1="12" y1="2" x2="12" y2="5"></line>
              <line x1="12" y1="19" x2="12" y2="22"></line>
              <line x1="4.93" y1="4.93" x2="7.05" y2="7.05"></line>
              <line x1="16.95" y1="16.95" x2="19.07" y2="19.07"></line>
              <line x1="2" y1="12" x2="5" y2="12"></line>
              <line x1="19" y1="12" x2="22" y2="12"></line>
              <line x1="4.93" y1="19.07" x2="7.05" y2="16.95"></line>
              <line x1="16.95" y1="7.05" x2="19.07" y2="4.93"></line>
            </svg>
          ) : (
            <svg key="moon" className="theme-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
          )}
        </button>
      </div>

      {/* Status indicator */}
      <div className="status">
        <span className={`status-dot ${!(youtube || instagram || linkedin) ? "disabled" : ""}`}></span>
        <span>
          {youtube || instagram || linkedin ? "Protection is active" : "Protection is disabled"}
        </span>
      </div>

      {/* Storage error banner */}
      {loadError && (
        <div className="error-banner" role="alert">
          <span>{loadError}</span>
          <button type="button" onClick={loadDashboardData}>
            Retry
          </button>
        </div>
      )}

      {/* Today's Usage (top-level summary for quick scanning) */}
      <div className="tracker-section">
        <div className="section-header">
          <h2>Today's Usage</h2>
          <span className="section-badge">{isLoading ? "Sync" : "Live"}</span>
        </div>

        <div className={`today-card ${isLoading ? "is-loading" : ""}`}>
          <div className="total-stat">
            <span className="stat-label">Total Watched Today</span>
            <span className="total-number">{isLoading ? "--" : pad(todayStats.total)}</span>
          </div>

          <div className="stat-breakdown">
            <div className="breakdown-item">
              <div className="breakdown-tag">
                <span className="dot dot-yt"></span>
                <span>YouTube</span>
              </div>
              <span className="breakdown-number">{isLoading ? "--" : pad(todayStats.youtube)}</span>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-tag">
                <span className="dot dot-ig"></span>
                <span>Instagram</span>
              </div>
              <span className="breakdown-number">{isLoading ? "--" : pad(todayStats.instagram)}</span>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-tag">
                <span className="dot dot-li"></span>
                <span>LinkedIn</span>
              </div>
              <span className="breakdown-number">{isLoading ? "--" : pad(todayStats.linkedin)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Blocking Controls */}
      <div className="tracker-section">
        <div className="section-header">
          <h2>Blocking</h2>
          <span className="section-badge">
            {[youtube, instagram, linkedin].filter(Boolean).length}/3 on
          </span>
        </div>

        <div className="settings settings--compact">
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
      </div>

      {/* Scrolling Limits (Smart Break Reminder) */}
      <div className="tracker-section">
        <div className="section-header">
          <h2>Scrolling Limits</h2>
          <span className={`section-badge ${isBreakActive ? "badge-active" : ""}`}>
            {breakBadgeText}
          </span>
        </div>

        <div className="break-card">
          <div className="break-toggle-row">
            <div>
              <h3>Smart Break Reminder</h3>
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

      {/* Deferred Weekly Overview (loaded after first paint) */}
      {showWeekly ? (
        <Suspense
          fallback={
            <div className="tracker-section">
              <div className="section-header">
                <h2>Weekly Overview</h2>
                <span className="section-subtitle">Last 7 days</span>
              </div>
              <div className="chart-card">
                <div className="chart-placeholder" role="status">
                  Loading weekly activity...
                </div>
              </div>
            </div>
          }
        >
          <WeeklyOverview rawStats={rawStats} isLoading={isLoading} />
        </Suspense>
      ) : (
        <div className="tracker-section">
          <div className="section-header">
            <h2>Weekly Overview</h2>
            <span className="section-subtitle">Last 7 days</span>
          </div>
          <div className="chart-card">
            <div className="chart-placeholder" role="status">
              Loading weekly activity...
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="footer">
        doomy helps you stay conscious and reduce your short-form screen time.
      </div>
    </div>
  );
}

export default App;
