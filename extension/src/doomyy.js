```javascript
let settings = {
  youtube: true,
  instagram: true
};

chrome.storage.local.get(settings, (result) => {
  settings = result;
  startBlocking();
  trackCurrentVideo();
});

function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function countVideo(platform, videoId) {
  if (!videoId) return;

  const today = getToday();
  const uniqueId = `${platform}:${videoId}`;

  chrome.storage.local.get(["videoStats"], (result) => {
    let stats = result.videoStats;

    if (!stats || stats.date !== today) {
      stats = {
        date: today,
        instagramReels: 0,
        youtubeShorts: 0,
        countedVideos: []
      };
    }

    if (stats.countedVideos.includes(uniqueId)) {
      return;
    }

    stats.countedVideos.push(uniqueId);

    if (platform === "instagram") {
      stats.instagramReels++;
    }

    if (platform === "youtube") {
      stats.youtubeShorts++;
    }

    chrome.storage.local.set({
      videoStats: stats
    });
  });
}

let lastTrackedVideo = "";

function trackCurrentVideo() {
  const hostname = window.location.hostname;
  const pathname = window.location.pathname;

  if (hostname.includes("instagram.com")) {
    if (settings.instagram) return;

    const match = pathname.match(
      /^\/reels?\/([^/]+)/
    );

    if (match) {
      const videoId = match[1];
      const trackingKey = `instagram:${videoId}`;

      if (trackingKey !== lastTrackedVideo) {
        lastTrackedVideo = trackingKey;
        countVideo("instagram", videoId);
      }
    } else {
      lastTrackedVideo = "";
    }
  }

  if (hostname.includes("youtube.com")) {
    if (settings.youtube) return;

    const match = pathname.match(
      /^\/shorts\/([^/]+)/
    );

    if (match) {
      const videoId = match[1];
      const trackingKey = `youtube:${videoId}`;

      if (trackingKey !== lastTrackedVideo) {
        lastTrackedVideo = trackingKey;
        countVideo("youtube", videoId);
      }
    } else {
      lastTrackedVideo = "";
    }
  }
}

function blockYouTube() {
  if (!settings.youtube) {
    removeBlockedScreen();
    return;
  }

  document
    .querySelectorAll('a[href*="/shorts/"]')
    .forEach((link) => {
      const container =
        link.closest("ytd-rich-item-renderer") ||
        link.closest("ytd-grid-video-renderer") ||
        link.closest("ytd-reel-item-renderer");

      if (container) {
        container.style.display = "none";
      } else {
        link.style.display = "none";
      }
    });

  if (window.location.pathname.startsWith("/shorts/")) {
    showBlockedScreen("YouTube Shorts");
  } else {
    removeBlockedScreen();
  }
}

function blockInstagram() {
  if (!settings.instagram) {
    removeBlockedScreen();
    return;
  }

  document
    .querySelectorAll('a[href*="/reels/"]')
    .forEach((link) => {
      const article = link.closest("article");

      if (article) {
        article.style.display = "none";
      } else {
        link.style.display = "none";
      }
    });

  if (window.location.pathname.startsWith("/reels/")) {
    showBlockedScreen("Instagram Reels");
  } else {
    removeBlockedScreen();
  }
}

function showBlockedScreen(type) {
  if (document.querySelector("#focusfeed-block")) {
    return;
  }

  const overlay = document.createElement("div");

  overlay.id = "focusfeed-block";

  overlay.innerHTML = `
    <div>
      <h1>Doomy</h1>
      <p>${type} are blocked.</p>
      <small>Get back to what you were doing.</small>
    </div>
  `;

  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "999999",
    background: "#111",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    fontFamily: "Arial, sans-serif"
  });

  document.body.appendChild(overlay);
}

function removeBlockedScreen() {
  const overlay = document.querySelector("#focusfeed-block");

  if (overlay) {
    overlay.remove();
  }
}

function startBlocking() {
  const hostname = window.location.hostname;

  if (hostname.includes("youtube.com")) {
    blockYouTube();
  }

  if (hostname.includes("instagram.com")) {
    blockInstagram();
  }
}

const observer = new MutationObserver(() => {
  startBlocking();
});

if (document.body) {
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

let previousUrl = window.location.href;

setInterval(() => {
  if (window.location.href !== previousUrl) {
    previousUrl = window.location.href;

    trackCurrentVideo();
    startBlocking();
  }
}, 500);

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;

  if (changes.youtube) {
    settings.youtube = changes.youtube.newValue;
  }

  if (changes.instagram) {
    settings.instagram = changes.instagram.newValue;
  }

  startBlocking();
  trackCurrentVideo();
});
```
