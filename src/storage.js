// Storage helper for Doomy Daily Consumption Tracker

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

