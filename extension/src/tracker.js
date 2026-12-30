// Video consumption tracker for YouTube Shorts and Instagram Reels
import { isExtensionContextValid, recordWatchedVideo } from "./storage.js";
import { onScreenBadge } from "./badge.js";
import { breakReminder } from "./breakReminder.js";
import { guiltMode } from "./guiltMode.js";

const VIEW_THRESHOLD_SECONDS = 1.5; // Minimum active watch time required
const POLL_INTERVAL_MS = 1000;

class ConsumptionTracker {
  constructor() {
    this.currentPlatform = null;
    this.currentId = null;
    this.playbackSeconds = 0;
    this.sessionCounted = new Set();
    this.pollTimer = null;
  }

  init() {
    const hostname = window.location.hostname;

    if (hostname.includes("youtube.com")) {
      this.currentPlatform = "youtube";
    } else if (hostname.includes("instagram.com")) {
      this.currentPlatform = "instagram";
    } else if (hostname.includes("linkedin.com")) {
      this.currentPlatform = "linkedin";
    } else {
      return;
    }

    // Initialize floating on-screen badge
    onScreenBadge.init(this.currentPlatform);

    // Initialize smart break reminder
    breakReminder.init(this.currentPlatform);

    // Initialize guilt mode pop-ups for Shorts & Reels
    guiltMode.init(this.currentPlatform);

    // Listen to SPA navigation events
    window.addEventListener("yt-navigate-finish", () => this.handleNavigationChange());
    window.addEventListener("popstate", () => this.handleNavigationChange());

    // Start polling loop
    this.startTracking();
  }

  handleNavigationChange() {
    this.currentId = null;
    this.playbackSeconds = 0;
    onScreenBadge.updateVisibility();
    breakReminder.syncOverlayState();
    guiltMode.onRouteChange();
  }

  startTracking() {
    if (this.pollTimer) clearInterval(this.pollTimer);

    this.pollTimer = setInterval(() => {
      this.checkPlayback();
    }, POLL_INTERVAL_MS);
  }

  checkPlayback() {
    if (!isExtensionContextValid()) {
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
      return;
    }

    if (document.hidden) return;

    if (this.currentPlatform === "youtube") {
      this.checkYouTubeShorts();
    } else if (this.currentPlatform === "instagram") {
      this.checkInstagramReels();
    } else if (this.currentPlatform === "linkedin") {
      this.checkLinkedInPosts();
    }
  }

  // --- YouTube Shorts Tracking ---
  checkYouTubeShorts() {
    const pathname = window.location.pathname;
    if (!pathname.startsWith("/shorts")) {
      if (this.currentId) {
        this.currentId = null;
        this.playbackSeconds = 0;
      }
      return;
    }

    const match = pathname.match(/\/shorts\/([a-zA-Z0-9_-]+)/);
    const videoId = match ? match[1] : null;

    if (!videoId) return;

    // Find the actively playing video element
    const videos = Array.from(document.querySelectorAll("video"));
    const activeVid = videos.find(
      (v) => !v.paused && !v.ended && v.readyState >= 2 && v.currentTime > 0
    );

    if (!activeVid) return;

    this.processPlayback("youtube", videoId);
  }

  // --- Instagram Reels Tracking ---
  checkInstagramReels() {
    const pathname = window.location.pathname;

    // Check if on a Reels route or post route
    const isReelsRoute =
      pathname.includes("/reel") ||
      pathname.includes("/reels") ||
      pathname.startsWith("/p/");
    if (!isReelsRoute) {
      if (this.currentId) {
        this.currentId = null;
        this.playbackSeconds = 0;
      }
      return;
    }

    // Find the currently playing visible video
    const video = this.findActivePlayingVideo();
    if (!video) {
      return;
    }

    const reelId =
      this.getInstagramReelIdentifier(video) ||
      `reel_${Math.round(video.duration || 0)}_${Math.round(video.getBoundingClientRect().top)}`;

    this.processPlayback("instagram", reelId);
  }

  // --- LinkedIn Posts Tracking ---
  checkLinkedInPosts() {
    const pathname = window.location.pathname;
    const isFeedOrPost =
      pathname === "/" ||
      pathname.startsWith("/feed") ||
      pathname.startsWith("/posts/");

    if (!isFeedOrPost) {
      if (this.currentId) {
        this.currentId = null;
        this.playbackSeconds = 0;
      }
      return;
    }

    let posts = Array.from(
      document.querySelectorAll(
        '[data-view-name="feed-full-update"], .feed-shared-update-v2, .occludable-update, [data-urn^="urn:li:activity:"], [data-id^="urn:li:activity:"]'
      )
    );
    if (posts.length === 0) {
      posts = Array.from(
        document.querySelectorAll(
          'main [role="listitem"], main [data-testid="mainFeed"] > div, main .scaffold-finite-scroll__content > div'
        )
      );
    }
    const windowHeight = window.innerHeight || document.documentElement.clientHeight;

    const visiblePost = posts.find((post) => {
      if (post.style.display === "none") return false;
      const rect = post.getBoundingClientRect();
      return (
        rect.height > 100 &&
        rect.top < windowHeight * 0.7 &&
        rect.bottom > windowHeight * 0.3
      );
    });

    if (!visiblePost) return;

    const postId = this.getLinkedInPostIdentifier(visiblePost);
    if (!postId) return;

    this.processPlayback("linkedin", postId);
  }

  getLinkedInPostIdentifier(post) {
    const urn = post.getAttribute("data-urn") || post.getAttribute("data-id");
    if (urn) return urn;

    const link = post.querySelector('a[href*="/feed/update/"], a[href*="/posts/"]');
    if (link) {
      const href = link.getAttribute("href") || "";
      return href.split("?")[0];
    }

    const text = (post.innerText || "").trim().slice(0, 60).replace(/\s+/g, "_");
    return text ? `post_${text}` : null;
  }

  findActivePlayingVideo() {
    const videos = Array.from(document.querySelectorAll("video"));
    const windowHeight = window.innerHeight || document.documentElement.clientHeight;

    for (const vid of videos) {
      if (!vid.paused && !vid.ended && vid.readyState >= 2 && vid.currentTime > 0) {
        const rect = vid.getBoundingClientRect();
        const vCenter = rect.top + rect.height / 2;

        // Ensure the video is actively visible within the vertical viewport
        if (vCenter >= 0 && vCenter <= windowHeight && rect.height > 150) {
          return vid;
        }
      }
    }
    return null;
  }

  getInstagramReelIdentifier(video) {
    const pathname = window.location.pathname;

    // 1. Check current URL for explicit reel code
    const urlMatch = pathname.match(/\/(?:reel|reels)\/([a-zA-Z0-9_-]+)/);
    if (
      urlMatch &&
      urlMatch[1] &&
      !["videos", "reels", "explore", "audio", "series"].includes(urlMatch[1])
    ) {
      return urlMatch[1];
    }

    // 2. Search ancestor nodes for any post or reel link
    let curr = video;
    for (let i = 0; i < 15 && curr && curr !== document.body; i++) {
      curr = curr.parentElement;
      if (!curr) break;

      const links = curr.querySelectorAll('a[href*="/reel/"], a[href*="/reels/"], a[href*="/p/"]');
      for (const link of links) {
        const href = link.getAttribute("href") || "";
        const m = href.match(/\/(?:reel|reels|p)\/([a-zA-Z0-9_-]+)/);
        if (
          m &&
          m[1] &&
          !["videos", "reels", "explore", "audio", "series"].includes(m[1])
        ) {
          return m[1];
        }
      }
    }

    // 3. Unique signature fallback from video source
    const src = video.currentSrc || video.src;
    if (src) {
      const blobMatch = src.match(/instagram\.com\/([a-zA-Z0-9_-]+)/);
      if (blobMatch) {
        return "blob_" + blobMatch[1];
      }
      const cleanPath = src.split("?")[0].slice(-36).replace(/[^a-zA-Z0-9_-]/g, "");
      if (cleanPath) {
        return "src_" + cleanPath;
      }
    }

    return null;
  }

  processPlayback(platform, id) {
    const sessionKey = `${platform}:${id}`;

    // Reset watch timer if video changed
    if (this.currentId !== id) {
      this.currentId = id;
      this.playbackSeconds = 0;
      if (platform === "instagram" || platform === "youtube") {
        guiltMode.onNewVideo(id);
      }
    }

    // Track active short-form viewing time toward break reminder threshold
    breakReminder.recordActiveTime(POLL_INTERVAL_MS / 1000);

    // Prevent counting again if already recorded in this session
    if (this.sessionCounted.has(sessionKey)) {
      return;
    }

    this.playbackSeconds += POLL_INTERVAL_MS / 1000;

    // Check if watch threshold has been reached (at least 2.5s)
    if (this.playbackSeconds >= VIEW_THRESHOLD_SECONDS) {
      this.sessionCounted.add(sessionKey);
      recordWatchedVideo(platform, id)
        .then((recorded) => {
          if (recorded) {
            onScreenBadge.increment();
            breakReminder.onVideoCounted();
          }
        })
        .catch(() => {});
    }
  }
}

export const tracker = new ConsumptionTracker();
