// Smart Break Reminder for Doomy
import {
  applyThemeToEl,
  DEFAULT_BREAK_SETTINGS,
  DEFAULT_THEME,
  getBreakSettings,
  getBreakState,
  getDailyStats,
  getTheme,
  isExtensionContextValid,
  resetBreakCycle,
  saveBreakState
} from "./storage.js";

const TICK_INTERVAL_MS = 1000;
const FLUSH_INTERVAL_SECONDS = 10;

class SmartBreakReminder {
  constructor() {
    this.platform = null;
    this.settings = { ...DEFAULT_BREAK_SETTINGS };
    this.state = {
      baselineCount: 0,
      activeSeconds: 0,
      breakUntil: null,
      snoozeUntil: null,
      lastTriggerAt: null
    };
    this.pendingSeconds = 0;
    this.popupEl = null;
    this.breakOverlayEl = null;
    this.tickTimer = null;
    this.initialized = false;
    this.theme = DEFAULT_THEME;
  }

  async init(platform) {
    if (this.initialized) return;
    this.initialized = true;
    this.platform = platform;

    if (!document.body) {
      document.addEventListener("DOMContentLoaded", () => {
        this.initialized = false;
        this.init(platform);
      });
      return;
    }

    await this.load();

    chrome.storage?.onChanged?.addListener((changes) => {
      if (changes.breakSettings) {
        this.settings = {
          ...DEFAULT_BREAK_SETTINGS,
          ...(changes.breakSettings.newValue || {})
        };
        if (!this.settings.enabled) {
          this.hidePopup();
        } else {
          this.evaluate();
        }
      }
      if (changes.breakState) {
        this.state = {
          ...this.state,
          ...(changes.breakState.newValue || {})
        };
        this.pendingSeconds = 0;
        this.syncOverlayState();
      }
      if (changes.stats) {
        this.evaluate();
      }
      if (changes.theme) {
        this.theme = changes.theme.newValue === "dark" ? "dark" : "light";
        applyThemeToEl(this.popupEl, this.theme);
        applyThemeToEl(this.breakOverlayEl, this.theme);
      }
    });

    this.startLoop();
    this.syncOverlayState();
  }

  async load() {
    try {
      const [settings, state, theme] = await Promise.all([
        getBreakSettings(),
        getBreakState(),
        getTheme()
      ]);
      this.settings = settings;
      this.state = state;
      this.theme = theme;
      this.pendingSeconds = 0;
    } catch {
      // Storage unavailable fallback
    }
  }

  getPlatformNoun() {
    if (this.platform === "instagram") return "reels";
    if (this.platform === "youtube") return "shorts";
    if (this.platform === "linkedin") return "posts";
    return "items";
  }

  getCloseLabel() {
    if (this.platform === "instagram") return "Close Reels";
    if (this.platform === "youtube") return "Close Shorts";
    if (this.platform === "linkedin") return "Close Posts";
    return "Close";
  }

  isShortFormRoute() {
    const pathname = window.location.pathname;
    if (this.platform === "instagram") {
      return pathname.includes("/reel") || pathname.includes("/reels") || pathname.startsWith("/p/");
    }
    if (this.platform === "youtube") {
      return pathname.startsWith("/shorts");
    }
    if (this.platform === "linkedin") {
      return pathname === "/" || pathname.startsWith("/feed") || pathname.startsWith("/posts/");
    }
    return false;
  }

  isBreakActive() {
    return Boolean(this.state.breakUntil && this.state.breakUntil > Date.now());
  }

  isSnoozed() {
    return Boolean(this.state.snoozeUntil && this.state.snoozeUntil > Date.now());
  }

  startLoop() {
    if (this.tickTimer) clearInterval(this.tickTimer);
    this.tickTimer = setInterval(() => {
      this.onTick();
    }, TICK_INTERVAL_MS);
  }

  onTick() {
    if (!isExtensionContextValid()) {
      if (this.tickTimer) {
        clearInterval(this.tickTimer);
        this.tickTimer = null;
      }
      return;
    }

    if (document.hidden && !this.isBreakActive()) {
      return;
    }

    if (this.isBreakActive()) {
      this.pauseVideos();
      this.updateBreakCountdown();
      return;
    }

    // If a break just expired, clear it and reset the cycle
    if (this.state.breakUntil && this.state.breakUntil <= Date.now()) {
      this.finishBreak();
      return;
    }

    // Remove break overlay if no longer active
    if (this.breakOverlayEl) {
      this.hideBreakOverlay();
    }

    // Clear expired snooze and re-evaluate
    if (this.state.snoozeUntil && this.state.snoozeUntil <= Date.now()) {
      this.state.snoozeUntil = null;
      saveBreakState({ snoozeUntil: null }).catch(() => {});
      this.evaluate();
    }
  }

  recordActiveTime(seconds) {
    if (!this.settings.enabled || this.isBreakActive()) return;

    this.pendingSeconds += seconds;
    this.state.activeSeconds = (this.state.activeSeconds || 0) + seconds;

    if (this.pendingSeconds >= FLUSH_INTERVAL_SECONDS) {
      const toFlush = this.pendingSeconds;
      this.pendingSeconds = 0;
      getBreakState()
        .then((latest) => {
          const updated = Math.round((latest.activeSeconds || 0) + toFlush);
          this.state.activeSeconds = updated;
          return saveBreakState({ activeSeconds: updated });
        })
        .then(() => this.evaluate())
        .catch(() => {});
    } else if (
      (this.settings.mode === "minutes" || this.settings.mode === "both") &&
      this.settings.minuteThreshold > 0 &&
      Math.floor((this.state.activeSeconds || 0) / 60) >= this.settings.minuteThreshold
    ) {
      this.evaluate();
    }
  }

  onVideoCounted() {
    this.evaluate();
  }

  syncOverlayState() {
    if (this.isBreakActive()) {
      this.hidePopup();
      this.showBreakOverlay();
      this.pauseVideos();
    } else {
      this.hideBreakOverlay();
      this.evaluate();
    }
  }

  async evaluate() {
    if (!this.settings.enabled) {
      this.hidePopup();
      return;
    }

    if (this.isBreakActive()) {
      this.hidePopup();
      this.showBreakOverlay();
      return;
    }

    if (this.isSnoozed()) {
      this.hidePopup();
      return;
    }

    if (!this.isShortFormRoute()) {
      this.hidePopup();
      return;
    }

    let todayStats;
    try {
      todayStats = await getDailyStats();
    } catch {
      return;
    }

    const totalToday = todayStats.total || 0;
    const cycleCount = Math.max(0, totalToday - (this.state.baselineCount || 0));
    const cycleMinutes = Math.floor((this.state.activeSeconds || 0) / 60);

    const reelLimit = Math.max(1, Number(this.settings.reelThreshold) || 50);
    const minuteLimit = Math.max(1, Number(this.settings.minuteThreshold) || 20);
    const mode = this.settings.mode || "both";

    const hitReels = (mode === "reels" || mode === "both") && cycleCount >= reelLimit;
    const hitMinutes = (mode === "minutes" || mode === "both") && cycleMinutes >= minuteLimit;

    if (!hitReels && !hitMinutes) {
      this.hidePopup();
      return;
    }

    const noun = this.getPlatformNoun();
    const message = hitReels
      ? `You've watched ${cycleCount} ${noun}. Time to take a break!`
      : `You've watched for ${cycleMinutes} ${cycleMinutes === 1 ? "minute" : "minutes"}. Time to take a break!`;

    this.showPopup({
      message,
      cycleCount,
      cycleMinutes,
      noun
    });
  }

  showPopup({ message, cycleCount, cycleMinutes, noun }) {
    if (!document.body) return;

    const snoozeMins = Math.max(1, Number(this.settings.snoozeMinutes) || 5);

    if (this.popupEl && this.popupEl.isConnected) {
      const msgEl = this.popupEl.querySelector(".doomy-break-message");
      const metaEl = this.popupEl.querySelector(".doomy-break-meta");
      if (msgEl) msgEl.textContent = message;
      if (metaEl) {
        metaEl.textContent = `${cycleCount} ${noun} • ${cycleMinutes}m active this session`;
      }
      return;
    }

    const overlay = document.createElement("div");
    overlay.id = "doomy-break-popup";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Smart Break Reminder");

    overlay.innerHTML = `
      <div class="doomy-break-card">
        <div class="doomy-break-header">
          <div class="doomy-break-brand">
            <span class="doomy-break-badge">doomy</span>
            <span class="doomy-break-tag">Smart Break</span>
          </div>
          <span class="doomy-break-dot"></span>
        </div>

        <h2 class="doomy-break-title">Time to pause</h2>
        <p class="doomy-break-message">${message}</p>
        <p class="doomy-break-meta">${cycleCount} ${noun} • ${cycleMinutes}m active this session</p>

        <div class="doomy-break-duration-group">
          <span class="doomy-break-label">Take a break for</span>
          <div class="doomy-break-buttons">
            <button type="button" class="doomy-break-btn" data-break-mins="5">5 min</button>
            <button type="button" class="doomy-break-btn" data-break-mins="10">10 min</button>
            <button type="button" class="doomy-break-btn" data-break-mins="15">15 min</button>
          </div>
        </div>

        <div class="doomy-break-actions">
          <button type="button" class="doomy-close-btn" data-action="close-feed">
            ${this.getCloseLabel()}
          </button>
          <button type="button" class="doomy-snooze-btn" data-action="snooze">
            Snooze (${snoozeMins} min)
          </button>
        </div>
      </div>
    `;

    overlay.querySelectorAll("[data-break-mins]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mins = Number(btn.getAttribute("data-break-mins")) || 5;
        this.startBreak(mins);
      });
    });

    const closeBtn = overlay.querySelector('[data-action="close-feed"]');
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeFeed());
    }

    const snoozeBtn = overlay.querySelector('[data-action="snooze"]');
    if (snoozeBtn) {
      snoozeBtn.addEventListener("click", () => this.snooze(snoozeMins));
    }

    document.body.appendChild(overlay);
    this.popupEl = overlay;
    applyThemeToEl(this.popupEl, this.theme);
    this.pauseVideos();
  }

  hidePopup() {
    if (this.popupEl) {
      this.popupEl.remove();
      this.popupEl = null;
    }
  }

  async startBreak(minutes) {
    const durationMs = minutes * 60 * 1000;
    const breakUntil = Date.now() + durationMs;
    this.state.breakUntil = breakUntil;
    this.state.snoozeUntil = null;
    this.state.lastTriggerAt = Date.now();
    this.pendingSeconds = 0;

    this.hidePopup();
    this.showBreakOverlay();
    this.pauseVideos();

    try {
      await saveBreakState({
        breakUntil,
        snoozeUntil: null,
        lastTriggerAt: this.state.lastTriggerAt
      });
    } catch {
      // Storage unavailable fallback
    }
  }

  async snooze(minutes) {
    const snoozeUntil = Date.now() + minutes * 60 * 1000;
    this.state.snoozeUntil = snoozeUntil;
    this.hidePopup();

    try {
      await saveBreakState({ snoozeUntil });
    } catch {
      // Storage unavailable fallback
    }
  }

  showBreakOverlay() {
    if (!document.body) return;

    if (!this.breakOverlayEl || !this.breakOverlayEl.isConnected) {
      const existing = document.getElementById("doomy-break-overlay");
      if (existing) {
        this.breakOverlayEl = existing;
      } else {
        const overlay = document.createElement("div");
        overlay.id = "doomy-break-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Break in progress");

        overlay.innerHTML = `
          <div class="doomy-break-card doomy-break-card--active">
            <div class="doomy-break-header">
              <div class="doomy-break-brand">
                <span class="doomy-break-badge">doomy</span>
                <span class="doomy-break-tag">Break Active</span>
              </div>
              <span class="doomy-break-dot"></span>
            </div>

            <h2 class="doomy-break-title">Take a breather</h2>
            <p class="doomy-break-message">Step away from the screen for a bit. You've got this.</p>

            <div class="doomy-break-timer" id="doomy-break-timer">--:--</div>

            <div class="doomy-break-actions">
              <button type="button" class="doomy-close-btn" data-action="close-feed">
                ${this.getCloseLabel()}
              </button>
              <button type="button" class="doomy-snooze-btn" data-action="end-break">
                End break early
              </button>
            </div>
          </div>
        `;

        const closeBtn = overlay.querySelector('[data-action="close-feed"]');
        if (closeBtn) {
          closeBtn.addEventListener("click", () => this.closeFeed());
        }

        const endBtn = overlay.querySelector('[data-action="end-break"]');
        if (endBtn) {
          endBtn.addEventListener("click", () => this.finishBreak());
        }

        document.body.appendChild(overlay);
        this.breakOverlayEl = overlay;
        applyThemeToEl(this.breakOverlayEl, this.theme);
      }
    }

    applyThemeToEl(this.breakOverlayEl, this.theme);
    this.updateBreakCountdown();
  }

  updateBreakCountdown() {
    if (!this.breakOverlayEl) return;
    const timerEl = this.breakOverlayEl.querySelector("#doomy-break-timer");
    if (!timerEl || !this.state.breakUntil) return;

    const remainingMs = Math.max(0, this.state.breakUntil - Date.now());
    const totalSeconds = Math.ceil(remainingMs / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    timerEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  hideBreakOverlay() {
    if (this.breakOverlayEl) {
      this.breakOverlayEl.remove();
      this.breakOverlayEl = null;
    }
  }

  async closeFeed() {
    this.pauseVideos();
    this.hidePopup();
    this.hideBreakOverlay();
    this.pendingSeconds = 0;

    try {
      const fresh = await resetBreakCycle();
      this.state = fresh;
    } catch {
      this.state.breakUntil = null;
      this.state.snoozeUntil = null;
      this.state.activeSeconds = 0;
    }

    if (this.platform === "linkedin") {
      try {
        chrome.storage?.local?.set({ linkedin: true });
      } catch {
        // Ignore storage errors
      }
      if (window.location.pathname !== "/") {
        window.location.href = "https://www.linkedin.com/";
      }
      return;
    }

    const homeUrl =
      this.platform === "youtube"
        ? "https://www.youtube.com/"
        : "https://www.instagram.com/";
    window.location.href = homeUrl;
  }

  async finishBreak() {
    this.hideBreakOverlay();
    this.hidePopup();
    this.pendingSeconds = 0;

    try {
      const fresh = await resetBreakCycle();
      this.state = fresh;
    } catch {
      this.state.breakUntil = null;
      this.state.snoozeUntil = null;
      this.state.activeSeconds = 0;
    }
  }

  pauseVideos() {
    document.querySelectorAll("video").forEach((vid) => {
      try {
        if (!vid.paused) {
          vid.pause();
        }
      } catch {
        // Ignore cross-origin or restricted playback errors
      }
    });
  }
}

export const breakReminder = new SmartBreakReminder();
