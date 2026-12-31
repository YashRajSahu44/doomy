<div align="center">

<img src="./extension/public/logo.png" alt="Doomy logo" width="88" height="88" />

# Doomy

### Take back control of your scrolling.

A lightweight Manifest V3 Chrome extension that blocks YouTube Shorts, Instagram Reels, and LinkedIn feed posts—while tracking your daily consumption locally and helping you build calmer browsing habits.

[![Version](https://img.shields.io/badge/version-v2.1.0-d9ef78?style=flat-square&labelColor=17191f)](./CHANGELOG.md)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square&labelColor=17191f)](./LICENSE)
[![Platform](https://img.shields.io/badge/platform-Chrome%20Extension-4285F4?style=flat-square&labelColor=17191f&logo=googlechrome&logoColor=white)](https://doomy.site)
[![GitHub Stars](https://img.shields.io/github/stars/YashRajSahu44/doomy?style=flat-square&labelColor=17191f&color=d9ef78)](https://github.com/YashRajSahu44/doomy/stargazers)
[![GitHub Issues](https://img.shields.io/github/issues/YashRajSahu44/doomy?style=flat-square&labelColor=17191f&color=60a5fa)](https://github.com/YashRajSahu44/doomy/issues)

<br />

[**Download Extension**](https://doomy.site) &nbsp;•&nbsp;
[**Website**](https://doomy.site) &nbsp;•&nbsp;
[**Report a Bug**](https://github.com/YashRajSahu44/doomy/issues/new) &nbsp;•&nbsp;
[**Request a Feature**](https://github.com/YashRajSahu44/doomy/issues/new)

</div>

---

## Visual Showcase

<div align="center">

<table>
  <tr>
    <td align="center" width="100%">
      <img src="./frontend/public/assets/install-tutorial-poster.webp" alt="Doomy installation and preview" width="760" />
      <br />
      <sub><strong>Doomy Setup &amp; Preview</strong> — Download, extract, and load unpacked in under a minute.</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Dashboard &amp; Themes</strong><br />
      <sub><em>Light &amp; dark popup interface — screenshot slot</em></sub>
    </td>
    <td align="center" width="50%">
      <strong>Weekly Analytics</strong><br />
      <sub><em>7-day consumption chart — screenshot slot</em></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>Blocking Experience</strong><br />
      <sub><em>YouTube Shorts, Instagram Reels &amp; LinkedIn — screenshot slot</em></sub>
    </td>
    <td align="center" width="50%">
      <strong>Guilt Mode &amp; Floating Badge</strong><br />
      <sub><em>Draggable on-screen popups — screenshot slot</em></sub>
    </td>
  </tr>
</table>

</div>

---

## About Doomy

Social platforms are designed around infinite feeds that turn a quick check into an hour of lost focus. Quitting them completely isn't always practical—sometimes you just want to watch a tutorial on YouTube, reply to a message on Instagram, or look up a profile on LinkedIn.

**Doomy** removes the endless scroll while keeping the parts of each platform you actually meant to use. It pairs quiet distraction blocking with local daily tracking, mindful reminders, and clean controls inside a single lightweight extension.

---

## Features

| Feature | What It Does |
| --- | --- |
| **Instagram Reels Blocking** | Hides and blocks Reels feeds on Instagram so you can browse without getting pulled into short-form video loops. |
| **YouTube Shorts Blocking** | Blocks YouTube Shorts while leaving regular videos, search, and subscriptions intact. |
| **LinkedIn Feed Blocking** | Hides distracting feed posts on LinkedIn so you can stay focused on jobs, messages, and profiles. |
| **Daily Activity Tracking** | Tracks watched Shorts, Reels, and LinkedIn posts inside your browser tab after a short 1.5s active view threshold, deduplicated per day. |
| **Weekly Analytics** | Visualizes your last 7 days of activity inside the popup's lazy-loaded `WeeklyOverview` chart. |
| **Reels & Shorts Consumption Counter** | Shows live daily totals in both the popup dashboard and a floating on-screen badge on short-form routes. |
| **Guilt Mode** | Optional scroll-by-scroll pop-up reminders on YouTube Shorts and Instagram Reels to help you snap out of autopilot. |
| **Customizable Dark & Light Themes** | Toggle cleanly between light and dark themes across the popup and all injected on-screen widgets. |
| **Movable Popups** | Drag the floating counter badge and Guilt Mode popup anywhere on screen—positions are saved locally and clamped to the viewport. |

<details>
<summary><strong>Supported Platforms &amp; Browsers</strong></summary>

<br />

| Platform | Blocking | Daily Counter | On-Screen Badge | Smart Break | Guilt Mode |
| --- | :---: | :---: | :---: | :---: | :---: |
| YouTube (Shorts) | Yes | Yes | Yes | Yes | Yes |
| Instagram (Reels) | Yes | Yes | Yes | Yes | Yes |
| LinkedIn (Feed Posts) | Yes | Yes | Yes | Yes | — |

Works on **Google Chrome**, **Microsoft Edge**, **Brave**, **Opera**, **Vivaldi**, and other Chromium-based browsers.

</details>

---

## How It Works

Doomy runs as a Manifest V3 content script and popup UI—no background server required:

1. **Detects distracting content:** On `youtube.com`, `instagram.com`, and `linkedin.com`, the content script watches URL routes and DOM elements as you navigate.
2. **Blocks supported content:** Injected styles and DOM rules hide Shorts, Reels, and LinkedIn feed posts according to your individual platform toggles.
3. **Tracks consumption activity:** Every second while the tab is visible (`extension/src/tracker.js`), Doomy checks active Shorts, Reels, or visible feed posts. Items active for at least `1.5` seconds are recorded once per day in `chrome.storage.local` (`stats` and `watchedHistory`).
4. **Provides insights into scrolling habits:** The popup (`extension/src/App.jsx`) reads local storage in real time to render today's breakdown, the 7-day weekly overview, the floating badge, Guilt Mode reminders, and Smart Break prompts.

---

## Installation

Install Doomy directly from the official website in under a minute:

1. **Download Doomy** from [**doomy.site**](https://doomy.site).
2. **Extract the ZIP** file to a folder on your computer.
3. Open **`chrome://extensions`** in Google Chrome (or your Chromium browser).
4. Enable **Developer Mode** using the toggle in the top-right corner.
5. Click **Load Unpacked**.
6. Select the extracted Doomy folder containing `manifest.json`.

<details>
<summary><strong>Build from Source (for Developers)</strong></summary>

<br />

```bash
git clone https://github.com/YashRajSahu44/doomy.git
cd doomy/extension
npm install
npm run build
```

Then open `chrome://extensions`, enable **Developer Mode**, click **Load Unpacked**, and select `extension/dist`.

</details>

---

## Version History

> **Current Version:** `v2.1.0` — follows [Semantic Versioning](https://semver.org/)

- **`v2.1.0` — UI/UX Improvements** *(Current)*
- **`v2.0.0` — Activity Tracking & Major Features**
- **`v1.0.0` — Initial Release**

For full release notes, see [**CHANGELOG.md**](./CHANGELOG.md).

---

## Tech Stack

Verified directly from `extension/package.json` and `frontend/package.json`:

| Layer | Technologies |
| --- | --- |
| **Extension UI** | React 19, JavaScript (ES6+), CSS |
| **Extension Build** | Vite 6, `@crxjs/vite-plugin`, Chrome Extension Manifest V3 |
| **Code Quality** | ESLint 9 (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) |
| **Storage API** | `chrome.storage.local` (plus popup `localStorage` for theme caching) |
| **Landing Website (`frontend/`)** | React, Vite, CSS, `@vercel/analytics` |

---

## Project Structure

```text
doomy/
├── extension/                  # Chrome Extension (Manifest V3)
│   ├── manifest.config.js      # Extension manifest config (version 2.1.0)
│   ├── public/                 # Extension icons and static assets
│   └── src/
│       ├── App.jsx             # Popup dashboard UI
│       ├── WeeklyOverview.jsx  # 7-day analytics view
│       ├── tracker.js          # Shorts, Reels & LinkedIn activity tracker
│       ├── storage.js          # Local storage helpers & draggable widget logic
│       ├── badge.js            # Floating on-screen counter badge
│       ├── guiltMode.js        # Scroll-by-scroll pop-up reminders
│       ├── breakReminder.js    # Smart Break Reminder overlay & timers
│       ├── content.iife.js     # Content script for blocking feeds
│       └── content.css         # Injected page styles
├── frontend/                   # Official landing page (doomy.site)
│   ├── public/                 # Downloadable zip & static assets
│   └── src/                    # Landing page React app & styles
├── CHANGELOG.md                # Release history
├── CODE_OF_CONDUCT.md          # Community guidelines
├── CONTRIBUTING.md             # Developer setup & PR guidelines
├── LICENSE                     # MIT License
├── PRIVACY.md                  # Local storage & permissions details
├── README.md                   # You are here
└── SECURITY.md                 # Vulnerability reporting policy
```

---

## Privacy

Doomy is built to stay out of your way—and out of your data:

- **100% local extension storage:** All toggles, daily counts, break settings, Guilt Mode state, theme preferences, and widget positions are stored in `chrome.storage.local` (with `doomy_theme` cached in the popup's `localStorage`).
- **Automatic cleanup:** `watchedHistory` resets daily at midnight, and `stats` entries older than 30 days are automatically pruned.
- **No external network requests:** The extension contains no `fetch`, `XMLHttpRequest`, or `sendBeacon` calls and sends zero telemetry.
- **Minimal permissions:** Requests only `storage` and host permissions for `youtube.com`, `instagram.com`, and `linkedin.com`.

Read the full breakdown—including how to clear your data and how the separate `frontend/` website handles analytics—in [**PRIVACY.md**](./PRIVACY.md).

---

## Contributing

Contributions make Doomy better for everyone—especially selector fixes when platforms change their layout, UI polish, and accessibility improvements.

- Read [**CONTRIBUTING.md**](./CONTRIBUTING.md) for local setup, branch naming, commits, and PR guidelines.
- Follow the [**Code of Conduct**](./CODE_OF_CONDUCT.md) when participating in issues and discussions.
- Found a bug or have an idea? [**Open an issue**](https://github.com/YashRajSahu44/doomy/issues).

---

## Documentation

| Document | Purpose |
| --- | --- |
| [**Changelog**](./CHANGELOG.md) | Release history and semantic versioning |
| [**Contributing Guidelines**](./CONTRIBUTING.md) | Local development, commits, and pull requests |
| [**Code of Conduct**](./CODE_OF_CONDUCT.md) | Community expectations and reporting |
| [**Security Policy**](./SECURITY.md) | Private vulnerability disclosure |
| [**Privacy Policy**](./PRIVACY.md) | Permissions, local storage keys, and data removal |
| [**License**](./LICENSE) | MIT License terms |

---

<div align="center">

Released under the [**MIT License**](./LICENSE) · Built by [**YashRajSahu44**](https://github.com/YashRajSahu44)

If Doomy helps you focus, consider giving the repo a ⭐ on GitHub.

</div>
