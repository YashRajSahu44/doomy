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
    "https://youtube.com/*",
    "https://instagram.com/*"
  ],

  action: {
    default_popup: "index.html"
  },

  content_scripts: [
    {
      matches: [
        "*://*.youtube.com/*",
        "*://*.instagram.com/*",
        "https://youtube.com/*",
        "https://instagram.com/*"
      ],

      js: ["src/content.iife.js"],
      css: ["src/content.css"]
    }
  ]
};