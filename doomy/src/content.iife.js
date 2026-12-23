import { tracker } from "./tracker.js";

// Initialize daily consumption tracking
tracker.init();

let settings = {
  youtube: true,
  instagram: true,
  linkedin: true
};


//
chrome.storage.local.get(settings, (result) => {

  settings = result;

  startBlocking();

});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.youtube !== undefined) settings.youtube = changes.youtube.newValue;
  if (changes.instagram !== undefined) settings.instagram = changes.instagram.newValue;
  if (changes.linkedin !== undefined) settings.linkedin = changes.linkedin.newValue;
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
    const blockOverlay = document.querySelector("#focusfeed-block");
    if (blockOverlay) blockOverlay.remove();
    return;
  }

  // Hide Shorts links
  links.forEach((link) => {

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


  // Block direct Shorts page
  if (window.location.pathname.startsWith("/shorts/")) {

    showBlockedScreen("YouTube Shorts");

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
    const blockOverlay = document.querySelector("#focusfeed-block");
    if (blockOverlay) blockOverlay.remove();
    return;
  }

  links.forEach((link) => {

      const article = link.closest("article");

      if (article) {
        article.style.display = "none";
      } else {
        link.style.display = "none";
      }

    });


  // Direct Reel
  if (window.location.pathname.startsWith("/reels/")) {

    showBlockedScreen("Instagram Reels");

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
    const blockOverlay = document.querySelector("#focusfeed-block");
    if (blockOverlay) blockOverlay.remove();
    return;
  }

  // Hide feed posts and main feed containers across both legacy and modern LinkedIn DOMs
  posts.forEach((post) => {
    post.style.display = "none";
  });

  // Direct post URL
  const pathname = window.location.pathname;
  if (pathname.startsWith("/posts/") || pathname.startsWith("/feed/update/")) {
    showBlockedScreen("LinkedIn Posts");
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



// Detect dynamically loaded content


const observer = new MutationObserver(() => {

  startBlocking();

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



//


chrome.storage.onChanged.addListener((changes) => {

  if (changes.youtube) {
    settings.youtube = changes.youtube.newValue;
  }

  if (changes.instagram) {
    settings.instagram = changes.instagram.newValue;
  }

  startBlocking();

});