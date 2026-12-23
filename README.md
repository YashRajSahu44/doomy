<div align="center">

#  Doomy

**Stop doomscrolling. Take back your time.**

A lightweight browser extension that blocks Reels,linkdin posts and Shorts so you can use social media without getting sucked into the endless scroll.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

##  About

Short-form video feeds are designed to keep you scrolling. **Doomy** helps you take control by blocking endless Reels, linkdin posts and Shorts while tracking how many you've watched throughout the day. Stay aware of your scrolling habits, watch the videos you actually choose to watch, and stop losing time to the infinite feed.


##  Supported Browsers

| Browser | Supported |
| ------- | :-------: |
| Google Chrome | ✅ |
| Microsoft Edge | ✅ |
| Brave | ✅ |
| Opera / Vivaldi | ✅ (any Chromium-based browser) |

---

## Installation

Getting started with Doomy is simple. You don't need to clone the repository or install development dependencies.

### Option 1: Direct Download (Recommended)

1. Visit the official Doomy website: [https://doomy-web-jvbp.vercel.app/](https://doomy-web-jvbp.vercel.app/)
2. Click the **Download** button.
3. Extract the downloaded ZIP file.
4. Open `chrome://extensions` in Chrome.
5. Enable **Developer Mode**.
6. Click **Load unpacked**.
7. Select the extracted Doomy folder containing `manifest.json`.

That's it! Doomy is ready to use.

### Option 2: Install from Source

For developers who want to explore or modify the code:

```bash
git clone https://github.com/YashRajSahu44/doomy.git
cd doomy/doomy
npm install
npm run build
```

Then open `chrome://extensions`, enable **Developer Mode**, click **Load unpacked**, and select the generated `doomy/doomy/dist` folder.

#### Running the Frontend Website (Optional)

```bash
cd doomy/frontend
npm install
npm run dev
```

## Project Structure

```
doomy/
├── public/              # Static assets (icons, etc.)
├── src/
│   ├── assets/          # Images and static resources
│   ├── App.jsx          # Popup UI
│   ├── App.css          # Popup styles
│   ├── content.js       # Content script that does the blocking
│   ├── content.css      # Styles injected into web pages
│   ├── index.css        # Global styles
│   └── main.jsx         # React entry point
├── manifest.config.js   # Extension manifest configuration
├── vite.config.js       # Vite configuration
├── eslint.config.js     # Lint rules
└── package.json
```

##  How It Works

1. A **content script** (`content.js`) runs on supported pages.
2. It detects Reels and Shorts elements and links in the page.
3. It hides or removes them using injected styles (`content.css`) and DOM observation, so content loaded as you scroll is caught too.
4. The **popup** (`App.jsx`) lets you control the extension.

##  Tech Stack

- **React**: popup interface
- **Vite**: fast builds and dev server
- **Chrome Extension Manifest V3**
- **JavaScript (ES6+)**

##  Troubleshooting

**Extension doesn't show up after loading**
Make sure you selected the `dist` folder (not the project root) and that you ran `npm run build` first.

**Reels or Shorts still appear**
Refresh the page after installing. Sites change their layouts often, so if it still happens, please [open an issue](https://github.com/YashRajSahu44/doomy/issues).

**Changes not showing up**
After rebuilding, click the reload (↻) icon on the Doomy card in your extensions page, then refresh the website.
r giving it a ⭐

</div>
