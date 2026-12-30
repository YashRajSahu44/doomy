// Floating on-screen counter badge for Instagram Reels & YouTube Shorts
import {
  applyThemeToEl,
  applyWidgetPosition,
  DEFAULT_THEME,
  getDailyStats,
  getTheme,
  getWidgetPosition,
  makeDraggable,
  saveWidgetPosition
} from "./storage.js";

const BADGE_POS_KEY = "badgePosition";

class OnScreenBadge {
  constructor() {
    this.badgeEl = null;
    this.countEl = null;
    this.platform = null;
    this.currentCount = 0;
    this.theme = DEFAULT_THEME;
    this.position = null;
  }

  async init(platform) {
    this.platform = platform;

    // Wait until document.body is available
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", () => this.init(platform));
      return;
    }

    this.render();
    await this.refresh();
    try {
      const [theme, position] = await Promise.all([
        getTheme(),
        getWidgetPosition(BADGE_POS_KEY)
      ]);
      this.theme = theme;
      this.position = position;
      applyThemeToEl(this.badgeEl, this.theme);
      if (this.position) {
        applyWidgetPosition(this.badgeEl, this.position);
      }
    } catch {
      // Storage unavailable fallback
    }

    // Listen to storage changes to sync in real-time
    chrome.storage?.onChanged?.addListener((changes) => {
      if (changes.stats) {
        this.refresh();
      }
      if (changes.theme) {
        this.theme = changes.theme.newValue === "dark" ? "dark" : "light";
        applyThemeToEl(this.badgeEl, this.theme);
      }
      if (changes[BADGE_POS_KEY]) {
        this.position = changes[BADGE_POS_KEY].newValue || null;
        if (this.position && this.badgeEl) {
          applyWidgetPosition(this.badgeEl, this.position);
        }
      }
    });

    window.addEventListener("resize", () => {
      if (this.position && this.badgeEl && this.badgeEl.style.display !== "none") {
        applyWidgetPosition(this.badgeEl, this.position);
      }
    });

    // Check visibility based on URL changes (SPA)
    this.updateVisibility();
    window.addEventListener("popstate", () => this.updateVisibility());
    window.addEventListener("yt-navigate-finish", () => this.updateVisibility());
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

  updateVisibility() {
    if (!this.badgeEl) return;
    if (this.isShortFormRoute()) {
      this.badgeEl.style.display = "flex";
    } else {
      this.badgeEl.style.display = "none";
    }
  }

  render() {
    if (document.getElementById("doomy-floating-badge")) {
      this.badgeEl = document.getElementById("doomy-floating-badge");
      this.countEl = this.badgeEl.querySelector(".doomy-badge-count");
      return;
    }

    const badge = document.createElement("div");
    badge.id = "doomy-floating-badge";

    const labelMap = {
      instagram: "Reels",
      youtube: "Shorts",
      linkedin: "Posts"
    };
    const labelText = labelMap[this.platform] || "Today";

    badge.innerHTML = `
      <div class="doomy-badge-logo">D</div>
      <div class="doomy-badge-content">
        <span class="doomy-badge-label">${labelText}</span>
        <span class="doomy-badge-count">00</span>
      </div>
    `;

    document.body.appendChild(badge);
    this.badgeEl = badge;
    this.countEl = badge.querySelector(".doomy-badge-count");
    applyThemeToEl(this.badgeEl, this.theme);
    if (this.position) {
      applyWidgetPosition(this.badgeEl, this.position);
    }

    makeDraggable(this.badgeEl, {
      onDragEnd: (pos) => {
        this.position = pos;
        saveWidgetPosition(BADGE_POS_KEY, pos).catch(() => {});
      }
    });

    this.updateVisibility();
  }

  async refresh() {
    try {
      const stats = await getDailyStats();
      const count = stats[this.platform] || 0;
      this.setCount(count);
    } catch {
      // Storage unavailable fallback
    }
  }

  setCount(count, animate = false) {
    this.currentCount = count;
    if (this.countEl) {
      this.countEl.textContent = String(count).padStart(2, "0");
    }

    if (animate && this.badgeEl) {
      this.badgeEl.classList.remove("counted-pulse");
      // Force DOM reflow to retrigger CSS animation
      void this.badgeEl.offsetWidth;
      this.badgeEl.classList.add("counted-pulse");
    }

    this.updateVisibility();
  }

  increment() {
    this.setCount(this.currentCount + 1, true);
  }
}

export const onScreenBadge = new OnScreenBadge();

