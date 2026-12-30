// Guilt Mode: funny scroll-by-scroll pop-up reminders for YouTube Shorts & Instagram Reels
import {
  applyThemeToEl,
  applyWidgetPosition,
  DEFAULT_GUILT_SETTINGS,
  DEFAULT_THEME,
  getGuiltSettings,
  getTheme,
  getWidgetPosition,
  makeDraggable,
  saveWidgetPosition
} from "./storage.js";

const GUILT_POS_KEY = "guiltPosition";

const FIRST_MESSAGE_INSTAGRAM = "Aaj kitni reels dekhne ka man hai?";
const FIRST_MESSAGE_YOUTUBE = "Aaj kitne shorts dekhne ka man hai?";

const GUILT_MESSAGES = [
  "While someone studying btw 📚",
  "Padh le bhai",
  "Padhai kal se karoge?",
  "Go to study broski",
  "Bhai exam aa raha hai, reel nahi",
  "One more reel? Classic lie.",
  "Future you is watching you scroll rn",
  "Ye reel career nahi banayegi",
  "Topper abhi revise kar raha hoga",
  "Doomscrolling ka koi trophy nahi milta",
  "Screen band kar, zindagi shuru kar",
  "Algorithm jeet raha hai bro",
  "Kitna scroll karega bhai, neeche kuch nahi hai",
  "Bas ek aur… haan haan sab jaante hain",
  "Plot twist: your goals miss you",
  "Isse accha ek chapter khatam ho jaata",
  "kyu nahi ho rahi padhai?",
  "reels ke bich padhai break bhi liya kar",
  "your future self here \"Mat kar lala\"",
  "its my last you said minutes ago",
  "Thoda sharam kar, tab band kar",
  "Neeche sirf aur time waste hai bhai",
  "Your screen time report is crying rn",
  "Sapne bade hain, focus kahaan hai?",
  "Bro forgot why they opened this tab",
  "2 minute ka break 2 ghante ka ban gaya",
  "Syllabus dekh ke dar nahi lagta?",
  "Reel khatam, time khatam, kaam baaki",
  "Still scrolling? Bold strategy.",
  "Kal regret mat karna bhai, abhi band kar"
];

const AUTO_HIDE_MS = 4500;

class GuiltMode {
  constructor() {
    this.platform = null;
    this.settings = { ...DEFAULT_GUILT_SETTINGS };
    this.popupEl = null;
    this.hideTimer = null;
    this.scrollCount = 0;
    this.seenIds = new Set();
    this.lastMessageIndex = -1;
    this.initialized = false;
    this.theme = DEFAULT_THEME;
    this.position = null;
  }

  async init(platform) {
    if (platform !== "instagram" && platform !== "youtube") {
      return;
    }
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

    await this.loadSettings();

    chrome.storage?.onChanged?.addListener((changes) => {
      if (changes.guiltSettings) {
        this.settings = {
          ...DEFAULT_GUILT_SETTINGS,
          ...(changes.guiltSettings.newValue || {})
        };
        if (!this.settings.enabled) {
          this.hide();
        }
      }
      if (changes.theme) {
        this.theme = changes.theme.newValue === "dark" ? "dark" : "light";
        applyThemeToEl(this.popupEl, this.theme);
      }
      if (changes[GUILT_POS_KEY]) {
        this.position = changes[GUILT_POS_KEY].newValue || null;
        if (this.position && this.popupEl) {
          applyWidgetPosition(this.popupEl, this.position);
        }
      }
    });

    window.addEventListener("resize", () => {
      if (this.position && this.popupEl) {
        applyWidgetPosition(this.popupEl, this.position);
      }
    });
  }

  async loadSettings() {
    try {
      const [settings, theme, position] = await Promise.all([
        getGuiltSettings(),
        getTheme(),
        getWidgetPosition(GUILT_POS_KEY)
      ]);
      this.settings = settings;
      this.theme = theme;
      this.position = position;
    } catch {
      this.settings = { ...DEFAULT_GUILT_SETTINGS };
      this.theme = DEFAULT_THEME;
      this.position = null;
    }
  }

  isShortFormRoute() {
    const pathname = window.location.pathname;
    if (this.platform === "instagram") {
      return pathname.includes("/reel") || pathname.includes("/reels") || pathname.startsWith("/p/");
    }
    if (this.platform === "youtube") {
      return pathname.startsWith("/shorts");
    }
    return false;
  }

  onRouteChange() {
    if (!this.isShortFormRoute()) {
      this.hide();
    }
  }

  onNewVideo(videoId) {
    if (!videoId || !this.platform) return;
    if (!this.settings.enabled) return;
    if (!this.isShortFormRoute()) return;

    // Don't overlap block screen or break reminder popups
    if (
      document.querySelector("#focusfeed-block") ||
      document.querySelector("#doomy-break-popup") ||
      document.querySelector("#doomy-break-overlay")
    ) {
      this.hide();
      return;
    }

    const key = `${this.platform}:${videoId}`;
    if (this.seenIds.has(key)) return;
    this.seenIds.add(key);

    this.scrollCount += 1;
    const message = this.pickMessage();
    this.show(message, this.scrollCount);
  }

  pickMessage() {
    if (this.scrollCount === 1) {
      return this.platform === "youtube"
        ? FIRST_MESSAGE_YOUTUBE
        : FIRST_MESSAGE_INSTAGRAM;
    }

    let idx = Math.floor(Math.random() * GUILT_MESSAGES.length);
    if (GUILT_MESSAGES.length > 1 && idx === this.lastMessageIndex) {
      idx = (idx + 1) % GUILT_MESSAGES.length;
    }
    this.lastMessageIndex = idx;
    return GUILT_MESSAGES[idx];
  }

  show(message, count) {
    if (!document.body) return;

    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }

    this.hide();

    const noun = this.platform === "youtube" ? "Short" : "Reel";
    const toast = document.createElement("div");
    toast.id = "doomy-guilt-popup";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");

    toast.innerHTML = `
      <div class="doomy-guilt-header">
        <div class="doomy-guilt-brand">
          <span class="doomy-guilt-badge">doomy</span>
          <span class="doomy-guilt-tag">Guilt • ${noun} #${count}</span>
        </div>
        <button type="button" class="doomy-guilt-close" aria-label="Dismiss guilt message">×</button>
      </div>
      <p class="doomy-guilt-message"></p>
    `;

    const msgEl = toast.querySelector(".doomy-guilt-message");
    if (msgEl) msgEl.textContent = message;

    const closeBtn = toast.querySelector(".doomy-guilt-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.hide());
    }

    document.body.appendChild(toast);
    this.popupEl = toast;
    applyThemeToEl(this.popupEl, this.theme);
    if (this.position) {
      applyWidgetPosition(this.popupEl, this.position);
    }

    makeDraggable(this.popupEl, {
      onDragStart: () => {
        if (this.hideTimer) {
          clearTimeout(this.hideTimer);
          this.hideTimer = null;
        }
      },
      onDragEnd: (pos) => {
        this.position = pos;
        saveWidgetPosition(GUILT_POS_KEY, pos).catch(() => {});
        if (this.popupEl) {
          this.hideTimer = setTimeout(() => {
            this.hide();
          }, AUTO_HIDE_MS);
        }
      }
    });

    this.hideTimer = setTimeout(() => {
      this.hide();
    }, AUTO_HIDE_MS);
  }

  hide() {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    if (this.popupEl) {
      this.popupEl.remove();
      this.popupEl = null;
    }
  }
}

export const guiltMode = new GuiltMode();
