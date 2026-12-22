// Floating on-screen counter badge for Instagram Reels & YouTube Shorts
import { getDailyStats } from "./storage.js";

class OnScreenBadge {
  constructor() {
    this.badgeEl = null;
    this.countEl = null;
    this.platform = null;
    this.currentCount = 0;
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

    // Listen to storage changes to sync in real-time
    chrome.storage?.onChanged?.addListener((changes) => {
      if (changes.stats) {
        this.refresh();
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
      return pathname.includes("/reel") || pathname.includes("/reels");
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
      instagram: "Reels Watched Today:",
      youtube: "Shorts Watched Today:",
      linkedin: "Posts Viewed Today:"
    };
    const labelText = labelMap[this.platform] || "Watched Today:";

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

