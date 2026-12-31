# Privacy Policy

This document describes how **Doomy** handles data based directly on the current codebase (`extension/` and `frontend/`).

## Summary

- **The Doomy Chrome extension stores all data locally on your device.**
- It uses `chrome.storage.local` (and `localStorage` inside the extension popup solely to cache your theme preference).
- The extension makes **no external network requests**, includes **no analytics or telemetry**, and **does not transmit** your browsing history, counts, or settings to any server.
- No account or sign-in is required.

## Chrome Extension: Data Stored Locally

All extension data is kept in your browser's local extension storage (`chrome.storage.local`) inside `extension/src/storage.js`:

| Storage Key | Purpose | Retention |
| --- | --- | --- |
| `youtube`, `instagram`, `linkedin` | Boolean toggles controlling blocking on each platform (default: `true`) | Until changed or cleared |
| `stats` | Daily numeric counts per platform (`youtube`, `instagram`, `linkedin`, `total`) keyed by date (`YYYY-MM-DD`) | Automatically pruned after **30 days** |
| `watchedHistory` | List of identifiers (`platform:id`) seen **today** to prevent double-counting the same item | Resets daily at midnight (`YYYY-MM-DD` rollover) |
| `breakSettings` | Smart Break Reminder settings (`enabled`, `reelThreshold`, `minuteThreshold`, `mode`, `snoozeMinutes`) | Until changed or cleared |
| `breakState` | Current session break state (`date`, `baselineCount`, `activeSeconds`, `breakUntil`, `snoozeUntil`, `lastTriggerAt`) | Resets daily at midnight |
| `guiltSettings` | Guilt Mode toggle (`enabled`) | Until changed or cleared |
| `theme` | Selected UI theme (`"light"` or `"dark"`) | Until changed or cleared |
| `badgePosition`, `guiltPosition` | Saved `{ left, top }` screen coordinates for draggable on-screen widgets | Until moved or cleared |

In addition, the extension popup stores `doomy_theme` (`"light"` or `"dark"`) in the popup's own `localStorage` to avoid a flash of the wrong theme while `chrome.storage.local` loads.

## How Activity Tracking & Daily Counters Work

All tracking happens strictly inside your browser tab via `extension/src/tracker.js`:

1. **Detection:** Every 1 second while the tab is visible (`!document.hidden`), the content script checks the current URL path and active content:
   - **YouTube Shorts** (`/shorts/<id>`): checks for an actively playing `<video>` element and extracts the Shorts video ID from the URL.
   - **Instagram Reels** (`/reel`, `/reels`, `/p/`): checks for an actively playing visible `<video>` element and derives an identifier from the URL/link (or a short fallback derived from the video element's `src` attribute or duration/position).
   - **LinkedIn Posts** (`/`, `/feed`, `/posts/`): identifies the visible feed post card via its `data-urn` / `data-id`, post URL path, or a truncated slice of visible post text (up to 60 characters) used only as a same-day deduplication key in `watchedHistory`.
2. **Threshold:** An item is counted only after staying active for at least **1.5 seconds** (`VIEW_THRESHOLD_SECONDS = 1.5`).
3. **Deduplication & Counting:** Before incrementing `stats[today]`, Doomy checks `watchedHistory` for the current date so the same item is not counted twice on the same day.
4. **Retention:** `watchedHistory` resets at midnight every day. `stats` entries older than 30 days are automatically deleted when a new item is recorded.

None of these identifiers, counts, or page details leave your browser.

## Extension Permissions

Defined in `extension/manifest.config.js`:

| Permission | Why It Is Needed |
| --- | --- |
| `storage` | Save blocking toggles, daily counts, break reminder settings/state, Guilt Mode state, theme preference, and draggable widget positions in `chrome.storage.local`. |
| `*://*.youtube.com/*`, `https://youtube.com/*` | Inject the content script/styles to hide YouTube Shorts, display the on-screen counter badge, Guilt Mode pop-ups, and Smart Break reminders. |
| `*://*.instagram.com/*`, `https://instagram.com/*` | Inject the content script/styles to hide Instagram Reels, display the on-screen counter badge, Guilt Mode pop-ups, and Smart Break reminders. |
| `*://*.linkedin.com/*`, `https://linkedin.com/*` | Inject the content script/styles to hide LinkedIn feed posts, display the on-screen counter badge, and Smart Break reminders. |

Doomy does **not** request `tabs`, `history`, `cookies`, `bookmarks`, `downloads`, or `<all_urls>` permissions.

## External Links & Redirection

The extension does **not** call `fetch`, `XMLHttpRequest`, or `sendBeacon`. The only URL navigation inside the extension code occurs if you click **Close Reels / Shorts / Posts** in the Smart Break overlay (`extension/src/breakReminder.js`), which navigates back to the platform's homepage (`youtube.com`, `instagram.com`, or `linkedin.com`).

## Doomy Landing Website (`frontend/`)

Separate from the Chrome extension, the optional marketing website in `frontend/` includes:

- **`@vercel/analytics`** for website traffic analytics when hosted on Vercel.
- A client-side call to GitHub's public API (`https://api.github.com/repos/YashRajSahu44/doomy`) to display the repository star count.

These apply only when visiting the website—not when using the installed Chrome extension.

## How to Clear Your Data

Because Doomy currently has no in-app "Reset data" button, you can clear all stored extension data using either of these methods:

1. **Uninstall the extension:** Removing Doomy from `chrome://extensions` automatically deletes all of its `chrome.storage.local` data and popup `localStorage`.
2. **Clear manually via DevTools:**
   - Open the Doomy popup, right-click inside it, and select **Inspect**.
   - In the Console tab, run:

   ```js
   chrome.storage.local.clear();
   localStorage.removeItem("doomy_theme");
   ```

   - Reload the popup and any open YouTube, Instagram, or LinkedIn tabs.

## Questions

If you have questions about how Doomy handles data, please [open an issue](https://github.com/YashRajSahu44/doomy/issues) or email `yashsahu10th@gmail.com`. For security concerns, see [SECURITY.md](./SECURITY.md).
