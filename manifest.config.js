export default {
  manifest_version: 3,

  name: "doomy",
  version: "1.0.0",

  description: "Block distracting Reels and Shorts.",

  permissions: [
    "storage"
  ],

  host_permissions: [
    "*://*.youtube.com/*",
    "*://*.instagram.com/*",
    "*://*.linkedin.com/*",
    "https://youtube.com/*",
    "https://instagram.com/*",
    "https://linkedin.com/*"
  ],

  icons: {
    16: "logo.png",
    32: "logo.png",
    48: "logo.png",
    128: "logo.png"
  },

  action: {
    default_popup: "index.html",
    default_icon: {
      16: "logo.png",
      32: "logo.png",
      48: "logo.png",
      128: "logo.png"
    }
  },

  content_scripts: [
    {
      matches: [
        "*://*.youtube.com/*",
        "*://*.instagram.com/*",
        "*://*.linkedin.com/*",
        "https://youtube.com/*",
        "https://instagram.com/*",
        "https://linkedin.com/*"
      ],

      js: ["src/content.iife.js"],
      css: ["src/content.css"]
    }
  ]
};