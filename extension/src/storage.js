// Storage helper for Doomy Daily Consumption Tracker

export const DEFAULT_BREAK_SETTINGS = {
  enabled: true,
  reelThreshold: 50,
  minuteThreshold: 20,
  mode: "both", // "reels" | "minutes" | "both"
  snoozeMinutes: 5
};

export const DEFAULT_GUILT_SETTINGS = {
  enabled: true
};

export const DEFAULT_THEME = "light";

export function isExtensionContextValid() {
  try {
    return Boolean(typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id && chrome.storage?.local);
  } catch {
    return false;
  }
}

function safeStorageGet(keys, fallback, onSuccess) {
  if (!isExtensionContextValid()) {
    return Promise.resolve(fallback);
  }
  return new Promise((resolve) => {
    try {
      chrome.storage.local.get(keys, (result) => {
        if (!isExtensionContextValid()) {
          resolve(fallback);
          return;
        }
        resolve(onSuccess(result || {}));
      });
    } catch {
      resolve(fallback);
    }
  });
}

function safeStorageSet(data, returnValue) {
  if (!isExtensionContextValid()) {
    return Promise.resolve(returnValue);
  }
  return new Promise((resolve) => {
    try {
      chrome.storage.local.set(data, () => {
        resolve(returnValue);
      });
    } catch {
      resolve(returnValue);
    }
  });
}

export function getTodayDateString(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDayLabel(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, { weekday: "short" });
}

export function extractDailyStats(stats = {}, dateStr = getTodayDateString()) {
  return stats[dateStr] || { youtube: 0, instagram: 0, linkedin: 0, total: 0 };
}

export function extractWeeklyStats(stats = {}, endDate = new Date()) {
  const days = [];
  const todayStr = getTodayDateString(endDate);

  for (let i = 6; i >= 0; i--) {
    const d = new Date(endDate);
    d.setDate(d.getDate() - i);
    const dStr = getTodayDateString(d);
    const dayStat = stats[dStr] || { youtube: 0, instagram: 0, linkedin: 0, total: 0 };

    days.push({
      date: dStr,
      label: formatDayLabel(dStr),
      youtube: dayStat.youtube || 0,
      instagram: dayStat.instagram || 0,
      linkedin: dayStat.linkedin || 0,
      total: dayStat.total || 0,
      isToday: dStr === todayStr
    });
  }

  return days;
}

export function normalizeBreakState(state, today = getTodayDateString()) {
  if (!state || state.date !== today) {
    const fresh = createFreshBreakState(today, 0);
    if (state && state.breakUntil && state.breakUntil > Date.now()) {
      fresh.breakUntil = state.breakUntil;
    }
    return fresh;
  }
  return {
    ...createFreshBreakState(today, 0),
    ...state
  };
}

export async function getAllPopupData() {
  const today = getTodayDateString();
  const fallback = {
    youtube: true,
    instagram: true,
    linkedin: true,
    todayStats: extractDailyStats({}, today),
    weeklyStats: extractWeeklyStats({}),
    breakSettings: { ...DEFAULT_BREAK_SETTINGS },
    breakState: createFreshBreakState(today, 0),
    guiltSettings: { ...DEFAULT_GUILT_SETTINGS },
    theme: DEFAULT_THEME
  };
  return safeStorageGet(
    {
      youtube: true,
      instagram: true,
      linkedin: true,
      stats: {},
      breakSettings: DEFAULT_BREAK_SETTINGS,
      breakState: null,
      guiltSettings: DEFAULT_GUILT_SETTINGS,
      theme: DEFAULT_THEME
    },
    fallback,
    (result) => {
      const stats = result.stats || {};
      return {
        youtube: result.youtube,
        instagram: result.instagram,
        linkedin: result.linkedin,
        todayStats: extractDailyStats(stats, today),
        weeklyStats: extractWeeklyStats(stats),
        breakSettings: {
          ...DEFAULT_BREAK_SETTINGS,
          ...(result.breakSettings || {})
        },
        breakState: normalizeBreakState(result.breakState, today),
        guiltSettings: {
          ...DEFAULT_GUILT_SETTINGS,
          ...(result.guiltSettings || {})
        },
        theme: result.theme === "dark" ? "dark" : "light"
      };
    }
  );
}

export async function getDailyStats(dateStr = getTodayDateString()) {
  return safeStorageGet(["stats"], extractDailyStats({}, dateStr), (result) =>
    extractDailyStats(result.stats || {}, dateStr)
  );
}

export async function getWeeklyStats(endDate = new Date()) {
  return safeStorageGet(["stats"], extractWeeklyStats({}, endDate), (result) =>
    extractWeeklyStats(result.stats || {}, endDate)
  );
}

export async function recordWatchedVideo(platform, videoId) {
  if (!platform || !videoId || !isExtensionContextValid()) return false;

  const today = getTodayDateString();
  const itemKey = `${platform}:${videoId}`;

  return new Promise((resolve) => {
    try {
      chrome.storage.local.get(["stats", "watchedHistory"], (result) => {
        if (!isExtensionContextValid()) {
          resolve(false);
          return;
        }
        const stats = result.stats || {};
        let watchedHistory = result.watchedHistory || { date: today, ids: [] };

        // Rollover at midnight if date changed
        if (watchedHistory.date !== today) {
          watchedHistory = { date: today, ids: [] };
        }

        // Avoid counting duplicate video on the same day
        if (watchedHistory.ids.includes(itemKey)) {
          resolve(false);
          return;
        }

        // Add to tracked list
        watchedHistory.ids.push(itemKey);

        // Initialize today's stats if missing
        if (!stats[today]) {
          stats[today] = { youtube: 0, instagram: 0, linkedin: 0, total: 0 };
        }

        stats[today][platform] = (stats[today][platform] || 0) + 1;
        stats[today].total = (stats[today].total || 0) + 1;

        // Prune stats older than 30 days to avoid unbounded growth
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 30);
        const cutoffStr = getTodayDateString(cutoff);
        for (const dKey of Object.keys(stats)) {
          if (dKey < cutoffStr) {
            delete stats[dKey];
          }
        }

        try {
          chrome.storage.local.set({ stats, watchedHistory }, () => {
            resolve(true);
          });
        } catch {
          resolve(false);
        }
      });
    } catch {
      resolve(false);
    }
  });
}

// --- Smart Break Reminder Storage ---

export function createFreshBreakState(dateStr = getTodayDateString(), baselineCount = 0) {
  return {
    date: dateStr,
    baselineCount,
    activeSeconds: 0,
    breakUntil: null,
    snoozeUntil: null,
    lastTriggerAt: null
  };
}

export async function getBreakSettings() {
  return safeStorageGet(
    { breakSettings: DEFAULT_BREAK_SETTINGS },
    { ...DEFAULT_BREAK_SETTINGS },
    (result) => ({
      ...DEFAULT_BREAK_SETTINGS,
      ...(result.breakSettings || {})
    })
  );
}

export async function saveBreakSettings(patch) {
  const current = await getBreakSettings();
  const next = { ...current, ...patch };
  return safeStorageSet({ breakSettings: next }, next);
}

export async function getBreakState() {
  const today = getTodayDateString();
  return safeStorageGet(["breakState"], createFreshBreakState(today, 0), (result) =>
    normalizeBreakState(result.breakState, today)
  );
}

export async function saveBreakState(patch) {
  const current = await getBreakState();
  const next = { ...current, ...patch };
  return safeStorageSet({ breakState: next }, next);
}

export async function resetBreakCycle() {
  const today = getTodayDateString();
  const todayStats = await getDailyStats(today);
  const fresh = createFreshBreakState(today, todayStats.total || 0);
  return safeStorageSet({ breakState: fresh }, fresh);
}

// --- Guilt Mode Storage ---

export async function getGuiltSettings() {
  return safeStorageGet(
    { guiltSettings: DEFAULT_GUILT_SETTINGS },
    { ...DEFAULT_GUILT_SETTINGS },
    (result) => ({
      ...DEFAULT_GUILT_SETTINGS,
      ...(result.guiltSettings || {})
    })
  );
}

export async function saveGuiltSettings(patch) {
  const current = await getGuiltSettings();
  const next = { ...current, ...patch };
  return safeStorageSet({ guiltSettings: next }, next);
}

// --- Theme Storage ---

export async function getTheme() {
  return safeStorageGet({ theme: DEFAULT_THEME }, DEFAULT_THEME, (result) =>
    result.theme === "dark" ? "dark" : "light"
  );
}

export async function saveTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  return safeStorageSet({ theme: next }, next);
}

export function applyThemeToEl(el, theme) {
  if (!el) return;
  el.setAttribute("data-doomy-theme", theme === "dark" ? "dark" : "light");
}

// --- Draggable Widget Position Storage & Helper ---

export async function getWidgetPosition(key) {
  return safeStorageGet([key], null, (result) => {
    const pos = result[key];
    if (
      pos &&
      typeof pos.left === "number" &&
      typeof pos.top === "number" &&
      Number.isFinite(pos.left) &&
      Number.isFinite(pos.top)
    ) {
      return pos;
    }
    return null;
  });
}

export async function saveWidgetPosition(key, pos) {
  return safeStorageSet({ [key]: pos }, pos);
}

export function clampWidgetPosition(el, left, top, margin = 8) {
  const rect = el.getBoundingClientRect();
  const maxLeft = Math.max(margin, window.innerWidth - rect.width - margin);
  const maxTop = Math.max(margin, window.innerHeight - rect.height - margin);
  return {
    left: Math.round(Math.min(Math.max(margin, left), maxLeft)),
    top: Math.round(Math.min(Math.max(margin, top), maxTop))
  };
}

export function applyWidgetPosition(el, pos) {
  if (!el || !pos) return;
  const clamped = clampWidgetPosition(el, pos.left, pos.top);
  el.style.left = `${clamped.left}px`;
  el.style.top = `${clamped.top}px`;
  el.style.right = "auto";
  el.style.bottom = "auto";
}

export function makeDraggable(el, { onDragStart, onDragEnd } = {}) {
  if (!el || el.dataset.doomyDraggable === "1") return;
  el.dataset.doomyDraggable = "1";

  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let originLeft = 0;
  let originTop = 0;
  let rafId = null;
  let latestPos = null;

  const commitFrame = () => {
    rafId = null;
    if (!latestPos) return;
    el.style.left = `${latestPos.left}px`;
    el.style.top = `${latestPos.top}px`;
    el.style.right = "auto";
    el.style.bottom = "auto";
  };

  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("button, a, input, select, textarea")) return;

    const rect = el.getBoundingClientRect();
    dragging = true;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    originLeft = rect.left;
    originTop = rect.top;
    latestPos = { left: rect.left, top: rect.top };

    el.classList.add("doomy-dragging");
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // Ignore pointer capture errors
    }
    if (onDragStart) onDragStart();
  });

  el.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    latestPos = clampWidgetPosition(el, originLeft + dx, originTop + dy);
    if (!rafId) {
      rafId = requestAnimationFrame(commitFrame);
    }
  });

  const finishDrag = (e) => {
    if (!dragging || (e && e.pointerId !== pointerId)) return;
    dragging = false;
    el.classList.remove("doomy-dragging");

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    if (latestPos) {
      latestPos = clampWidgetPosition(el, latestPos.left, latestPos.top);
      el.style.left = `${latestPos.left}px`;
      el.style.top = `${latestPos.top}px`;
      el.style.right = "auto";
      el.style.bottom = "auto";
    }

    try {
      if (pointerId !== null && el.hasPointerCapture?.(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore pointer release errors
    }

    pointerId = null;
    if (onDragEnd && latestPos) onDragEnd(latestPos);
  };

  el.addEventListener("pointerup", finishDrag);
  el.addEventListener("pointercancel", finishDrag);
}


