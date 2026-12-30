import { useMemo, useState } from "react";
import { extractWeeklyStats } from "./storage.js";

export default function WeeklyOverview({ rawStats, isLoading }) {
  const [hoveredDay, setHoveredDay] = useState(null);

  const weeklyStats = useMemo(
    () => (rawStats ? extractWeeklyStats(rawStats) : []),
    [rawStats]
  );

  const weeklyTotal = useMemo(
    () => weeklyStats.reduce((sum, day) => sum + (day.total || 0), 0),
    [weeklyStats]
  );

  const maxWeeklyCount = useMemo(
    () => Math.max(...weeklyStats.map((d) => d.total), 5),
    [weeklyStats]
  );

  return (
    <div className="tracker-section">
      <div className="section-header">
        <h2>Weekly Overview</h2>
        <span className="section-subtitle">
          {hoveredDay
            ? `${hoveredDay.label}: ${hoveredDay.total} (${hoveredDay.youtube} YT, ${hoveredDay.instagram} IG, ${hoveredDay.linkedin || 0} LI)`
            : weeklyTotal > 0
              ? `${weeklyTotal} total · 7 days`
              : "Last 7 days"}
        </span>
      </div>

      <div className="chart-card">
        {isLoading ? (
          <div className="chart-placeholder" role="status">
            Loading weekly activity...
          </div>
        ) : weeklyTotal === 0 ? (
          <div className="chart-empty">
            <p>No Reels, Shorts, or Posts logged this week.</p>
            <span>Keep it up — your focus streak is clean.</span>
          </div>
        ) : (
          <>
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
                <span>YouTube</span>
              </div>
              <div className="legend-item">
                <span className="dot dot-ig"></span>
                <span>Instagram</span>
              </div>
              <div className="legend-item">
                <span className="dot dot-li"></span>
                <span>LinkedIn</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
