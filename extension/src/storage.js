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

export async function getDailyStats(dateStr = getTodayDateString()) {
  return new Promise((resolve) => {
    chrome.storage.local.get(["stats"], (result) => {
      const stats = result.stats || {};
      const dayStats = stats[dateStr] || { youtube: 0, instagram: 0, linkedin: 0, total: 0 };
      resolve(dayStats);
    });
  });
}

export async function getWeeklyStats(endDate = new Date()) {
  return new Promise((resolve) => {
    chrome.storage.local.get(["stats"], (result) => {
      const stats = result.stats || {};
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

      resolve(days);
    });
  });
}

export async function recordWatchedVideo(platform, videoId) {
  if (!platform || !videoId) return false;

  const today = getTodayDateString();
  const itemKey = `${platform}:${videoId}`;

  return new Promise((resolve) => {
    chrome.storage.local.get(["stats", "watchedHistory"], (result) => {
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

      chrome.storage.local.set({ stats, watchedHistory }, () => {
        resolve(true);
      });
    });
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
  return new Promise((resolve) => {
    chrome.storage.local.get({ breakSettings: DEFAULT_BREAK_SETTINGS }, (result) => {
      resolve({
        ...DEFAULT_BREAK_SETTINGS,
        ...(result.breakSettings || {})
      });
    });
  });
}

export async function saveBreakSettings(patch) {
  const current = await getBreakSettings();
  const next = { ...current, ...patch };
  return new Promise((resolve) => {
    chrome.storage.local.set({ breakSettings: next }, () => resolve(next));
  });
}

export async function getBreakState() {
  const today = getTodayDateString();
  return new Promise((resolve) => {
    chrome.storage.local.get(["breakState"], (result) => {
      const state = result.breakState;
      if (!state || state.date !== today) {
        const fresh = createFreshBreakState(today, 0);
        // Preserve an active break across midnight
        if (state && state.breakUntil && state.breakUntil > Date.now()) {
          fresh.breakUntil = state.breakUntil;
        }
        resolve(fresh);
        return;
      }
      resolve({
        ...createFreshBreakState(today, 0),
        ...state
      });
    });
  });
}

export async function saveBreakState(patch) {
  const current = await getBreakState();
  const next = { ...current, ...patch };
  return new Promise((resolve) => {
    chrome.storage.local.set({ breakState: next }, () => resolve(next));
  });
}

export async function resetBreakCycle() {
  const today = getTodayDateString();
  const todayStats = await getDailyStats(today);
  const fresh = createFreshBreakState(today, todayStats.total || 0);
  return new Promise((resolve) => {
    chrome.storage.local.set({ breakState: fresh }, () => resolve(fresh));
  });
}

// --- Guilt Mode Storage ---

export async function getGuiltSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ guiltSettings: DEFAULT_GUILT_SETTINGS }, (result) => {
      resolve({
        ...DEFAULT_GUILT_SETTINGS,
        ...(result.guiltSettings || {})
      });
    });
  });
}

export async function saveGuiltSettings(patch) {
  const current = await getGuiltSettings();
  const next = { ...current, ...patch };
  return new Promise((resolve) => {
    chrome.storage.local.set({ guiltSettings: next }, () => resolve(next));
  });
}


