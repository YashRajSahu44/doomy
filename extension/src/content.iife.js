import { tracker } from "./tracker.js";
import { applyThemeToEl, DEFAULT_THEME, isExtensionContextValid } from "./storage.js";

// Initialize daily consumption tracking
tracker.init();

let settings = {
  youtube: true,
  instagram: true,
  linkedin: true
};

let currentTheme = DEFAULT_THEME;

//
chrome.storage.local.get({ ...settings, theme: DEFAULT_THEME }, (result) => {
  settings = {
    youtube: result.youtube,
    instagram: result.instagram,
    linkedin: result.linkedin
  };
  currentTheme = result.theme === "dark" ? "dark" : "light";
  applyThemeToEl(document.querySelector("#focusfeed-block"), currentTheme);

  startBlocking();

});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.youtube !== undefined) settings.youtube = changes.youtube.newValue;
  if (changes.instagram !== undefined) settings.instagram = changes.instagram.newValue;
  if (changes.linkedin !== undefined) settings.linkedin = changes.linkedin.newValue;
  if (changes.theme !== undefined) {
    currentTheme = changes.theme.newValue === "dark" ? "dark" : "light";
    applyThemeToEl(document.querySelector("#focusfeed-block"), currentTheme);
  }
  startBlocking();
});


// YouTube


function blockYouTube() {
  const links = document.querySelectorAll('a[href*="/shorts/"]');

  if (!settings.youtube) {
    links.forEach((link) => {
      const container =
        link.closest("ytd-rich-item-renderer") ||
        link.closest("ytd-grid-video-renderer") ||
        link.closest("ytd-reel-item-renderer");
      if (container && container.style.display === "none") {
        container.style.display = "";
      } else if (link.style.display === "none") {
        link.style.display = "";
      }
    });
    removeBlockedScreen();
    return;
  }

  // Hide Shorts links
  links.forEach((link) => {

    const container =
      link.closest("ytd-rich-item-renderer") ||
      link.closest("ytd-grid-video-renderer") ||
      link.closest("ytd-reel-item-renderer");

    const target = container || link;
    if (target.style.display !== "none") {
      target.style.display = "none";
    }

  });


  // Block direct Shorts page
  if (window.location.pathname.startsWith("/shorts/")) {
    showBlockedScreen("YouTube Shorts");
    silenceMedia();
  } else {
    removeBlockedScreen();
  }

}



// Instagram


function blockInstagram() {
  const links = document.querySelectorAll('a[href*="/reels/"]');

  if (!settings.instagram) {
    links.forEach((link) => {
      const article = link.closest("article");
      if (article && article.style.display === "none") {
        article.style.display = "";
      } else if (link.style.display === "none") {
        link.style.display = "";
      }
    });
    removeBlockedScreen();
    return;
  }

  links.forEach((link) => {

    const target = link.closest("article") || link;
    if (target.style.display !== "none") {
      target.style.display = "none";
    }

  });


  // Direct Reel
    if (
      window.location.pathname.startsWith("/reels/") ||
      window.location.pathname.startsWith("/reel/")
    ) {
      showBlockedScreen("Instagram Reels");
      silenceMedia();
    } else {
      removeBlockedScreen();
    }

  }



  // LinkedIn


  function blockLinkedIn() {
    const posts = document.querySelectorAll(
      '[data-view-name="feed-full-update"], .feed-shared-update-v2, .occludable-update, [data-urn^="urn:li:activity:"], [data-id^="urn:li:activity:"], main .scaffold-finite-scroll__content, main [data-testid="mainFeed"], main [role="list"]'
    );

    if (!settings.linkedin) {
      posts.forEach((post) => {
        if (post.style.display === "none") {
          post.style.display = "";
        }
      });
      removeBlockedScreen();
      return;
    }

    // Hide feed posts and main feed containers across both legacy and modern LinkedIn DOMs
    posts.forEach((post) => {
      if (post.style.display !== "none") {
        post.style.display = "none";
      }
    });

    // Direct post URL
    const pathname = window.location.pathname;
    if (pathname.startsWith("/posts/") || pathname.startsWith("/feed/update/")) {
      showBlockedScreen("LinkedIn Posts");
      silenceMedia();
    } else {
      removeBlockedScreen();
    }

  }



  // Media silencing while blocked


  function silenceMedia() {
    document.querySelectorAll("video, audio").forEach((media) => {
      try {
        if (media.dataset.doomyPrevMuted === undefined) {
          media.dataset.doomyPrevMuted = String(media.muted);
        }
        media.muted = true;
        if (!media.paused) {
          media.pause();
        }
        if (!media.dataset.doomyGuard) {
          media.dataset.doomyGuard = "1";
          media.addEventListener("play", () => {
            if (document.querySelector("#focusfeed-block")) {
              media.muted = true;
              media.pause();
            }
          });
        }
      } catch {
        // Ignore cross-origin or restricted playback errors
      }
    });
  }

  function restoreMedia() {
    document.querySelectorAll("video, audio").forEach((media) => {
      try {
        if (media.dataset.doomyPrevMuted !== undefined) {
          media.muted = media.dataset.doomyPrevMuted === "true";
          delete media.dataset.doomyPrevMuted;
        }
      } catch {
        // Ignore cross-origin or restricted playback errors
      }
    });
  }

  function removeBlockedScreen() {
    const blockOverlay = document.getElementById("focusfeed-block");
    if (blockOverlay) {
      blockOverlay.remove();
      restoreMedia();
    }
  }


  // Block screen


  function showBlockedScreen(type) {

    if (document.querySelector("#focusfeed-block")) {
      return;
    }

    const overlay = document.createElement("div");

    overlay.id = "focusfeed-block";

    overlay.innerHTML = `
    <div>
      <h1>FocusFeed</h1>

      <p>${type} are blocked.</p>

      <small>
        Get back to what you were doing.
      </small>
    </div>
  `;

    document.body.appendChild(overlay);
    applyThemeToEl(overlay, currentTheme);
    silenceMedia();

  }


  // Start


  function startBlocking() {

    if (
      window.location.hostname.includes("youtube.com")
    ) {
      blockYouTube();
    }

    if (
      window.location.hostname.includes("instagram.com")
    ) {
      blockInstagram();
    }

    if (
      window.location.hostname.includes("linkedin.com")
    ) {
      blockLinkedIn();
    }

  }



  // Detect dynamically loaded content (single clean throttle to avoid lag on heavy SPAs)

  let blockDebounceTimer = null;

  function scheduleBlocking() {
    if (!isExtensionContextValid()) {
      observer.disconnect();
      if (blockDebounceTimer) {
        clearTimeout(blockDebounceTimer);
        blockDebounceTimer = null;
      }
      return;
    }

    if (document.hidden) return;

    if (blockDebounceTimer) return;
    blockDebounceTimer = setTimeout(() => {
      blockDebounceTimer = null;
      startBlocking();
    }, 300);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isExtensionContextValid()) {
      startBlocking();
    }
  });

  const observer = new MutationObserver(() => {
    scheduleBlocking();
  });


  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (document.body) {
        observer.observe(document.body, {
          childList: true,
          subtree: true
        });
      }
    });
  }