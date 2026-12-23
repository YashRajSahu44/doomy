import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import "./styles.css";

const DOWNLOAD_URL = "/doomy.zip";
const GITHUB_URL = "https://github.com/YashRajSahu44/doomy";

const HERO_WORDS = [
  { text: "freely.", color: "#ffffff", cursor: "Doomy", cursorColor: "#2563eb" },
  { text: "calmly.", color: "#d9ef78", cursor: "Focus", cursorColor: "#16a34a" },
  { text: "deeply.", color: "#fde047", cursor: "Calm", cursorColor: "#ea580c" },
  { text: "clearly.", color: "#ffffff", cursor: "You", cursorColor: "#7c3aed" },
];

function App() {
  const [youtubeOn, setYoutubeOn] = useState(true);
  const [instagramOn, setInstagramOn] = useState(true);
  const [linkedinOn, setLinkedinOn] = useState(true);
  const [ripples, setRipples] = useState([]);
  const [wordIndex, setWordIndex] = useState(0);
  const [isSelecting, setIsSelecting] = useState(false);
  const [dashTab, setDashTab] = useState("Overview");
  const [dailyTotal, setDailyTotal] = useState(24);
  const [scrollY, setScrollY] = useState(0);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsSelecting(true);
      setTimeout(() => {
        setWordIndex((prev) => (prev + 1) % HERO_WORDS.length);
      }, 320);
      setTimeout(() => {
        setIsSelecting(false);
      }, 950);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const activeWord = HERO_WORDS[wordIndex];

  const playClickSound = (isInteractive) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isInteractive ? "triangle" : "sine";
      const startFreq = isInteractive ? 620 : 440;
      const endFreq = isInteractive ? 260 : 180;

      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.065);

      gain.gain.setValueAtTime(isInteractive ? 0.12 : 0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  };

  const handlePageClick = (e) => {
    const isInteractive = Boolean(e.target.closest("a, button"));
    playClickSound(isInteractive);

    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-6), { id, x: e.clientX, y: e.clientY, isInteractive }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 550);
  };

  return (
    <main className="page-shell" id="top" onClick={handlePageClick}>
      {ripples.map((r) => (
        <span
          key={r.id}
          className={`click-ripple${r.isInteractive ? " interactive" : ""}`}
          style={{ left: r.x, top: r.y }}
          aria-hidden="true"
        />
      ))}

      <section className="project-header">
        <span>@doomy</span>
        <span>TimeToLockIn</span>
      </section>

      <section className="hero-frame">
        <header className="nav-bar">
          <a className="brand" href="#top" aria-label="Doomy home">
            <img src="/assets/doomy-logo.jpeg" alt="" />
            <strong>doomy</strong>
          </a>
          <nav className="nav-pill" aria-label="Main navigation">
            <a className="selected" href="#top">Home</a>
            <a href="#features">Features</a>
            <a href="#download">Install</a>

          </nav>
          <a className="free-button" href={DOWNLOAD_URL}>
            <span aria-hidden="true">↓</span> Free download
          </a>
        </header>

        <div className="cloud cloud-left" />
        <div className="cloud cloud-right" />
        <span
          className="paper-plane plane-left"
          style={{
            transform: `translate(${scrollY * 0.45}px, ${-scrollY * 0.32}px) rotate(${-20 + scrollY * 0.04}deg)`,
          }}
          aria-hidden="true"
        >
          ➤
        </span>
        <span
          className="paper-plane plane-right"
          style={{
            transform: `translate(${scrollY * 0.35}px, ${-scrollY * 0.28}px) rotate(${-7 - scrollY * 0.03}deg)`,
          }}
          aria-hidden="true"
        >
          ➤
        </span>

        <div className="hero-content">
          <div className="count-orbit" aria-hidden="true">
            <span>24</span>
            <small>watched today</small>
          </div>
          <p className="hero-kicker">Focus made simple</p>
          <h1>
            Block it.<br />
            Live{" "}
            <span className={`hero-word-wrap${isSelecting ? " selecting" : ""}`}>
              <em style={{ color: activeWord.color }}>{activeWord.text}</em>
              <span className="selection-box" aria-hidden="true">
                <i className="handle tl" />
                <i className="handle tr" />
                <i className="handle bl" />
                <i className="handle br" />
              </span>
              <span
                className="collab-cursor"
                style={{ "--cursor-color": activeWord.cursorColor }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
                  <path d="M1 1l5 13 2-5 5-2z" />
                </svg>
                <span>{activeWord.cursor}</span>
              </span>
            </span>
          </h1>
          <p className="hero-subtitle">
            A calmer way to browse YouTube, Instagram, and LinkedIn.
          </p>
          <a className="lime-button" href={DOWNLOAD_URL}>
            Download for Chrome <span aria-hidden="true">→</span>
          </a>
        </div>

        <div className="feature-strip" id="features">
          <div className="strip-copy">
            <strong>Intelligent blocking</strong>
            <span>meets effortless control</span>
          </div>
          <div className="dashboard-preview" id="count">
            <div className="dash-top">
              <div><span className="mini-brand">D</span><strong>Your focus</strong></div>
              <span>{dashTab}</span>
            </div>
            <div className="dash-body">
              <aside>
                {["Overview", "Platforms", "Daily count"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={dashTab === tab ? "active" : ""}
                    onClick={() => setDashTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </aside>
              <section className="dash-main">
                {dashTab === "Overview" && (
                  <>
                    <div className="dash-heading">
                      <div><small>Today</small><strong>{dailyTotal} watched</strong></div>
                      <span className="trend">↓ 18%</span>
                    </div>
                    <div className="chart">
                      {[35, 48, 32, 58, 44, 72, 63].map((height, index) => (
                        <span key={index} style={{ height: `${height}%` }} />
                      ))}
                    </div>
                  </>
                )}
                {dashTab === "Platforms" && (
                  <div className="dash-platforms">
                    <div className="dash-plat-row">
                      <span>YouTube Shorts</span>
                      <button
                        type="button"
                        className={`dash-pill${youtubeOn ? " on" : ""}`}
                        onClick={() => setYoutubeOn(!youtubeOn)}
                      >
                        {youtubeOn ? "Blocked" : "Allowed"}
                      </button>
                    </div>
                    <div className="dash-plat-row">
                      <span>Instagram Reels</span>
                      <button
                        type="button"
                        className={`dash-pill${instagramOn ? " on" : ""}`}
                        onClick={() => setInstagramOn(!instagramOn)}
                      >
                        {instagramOn ? "Blocked" : "Allowed"}
                      </button>
                    </div>
                    <div className="dash-plat-row">
                      <span>LinkedIn Posts</span>
                      <button
                        type="button"
                        className={`dash-pill${linkedinOn ? " on" : ""}`}
                        onClick={() => setLinkedinOn(!linkedinOn)}
                      >
                        {linkedinOn ? "Blocked" : "Allowed"}
                      </button>
                    </div>
                  </div>
                )}
                {dashTab === "Daily count" && (
                  <div className="dash-daily">
                    <div className="dash-heading">
                      <div><small>Shorts, Reels &amp; LinkedIn</small><strong>{dailyTotal} today</strong></div>
                      <div className="dash-actions">
                        <button type="button" onClick={() => setDailyTotal((c) => c + 1)}>+1</button>
                        <button type="button" onClick={() => setDailyTotal(0)}>Reset</button>
                      </div>
                    </div>
                    <p className="dash-note">Stored locally in your browser.</p>
                  </div>
                )}
              </section>
            </div>
          </div>
          <div className="strip-award">
            <span className="award-mark">D</span>
            <strong>2026</strong>
            <small>Focus winner</small>
          </div>
        </div>
      </section>

      <section className="install-strip" id="install">
        <div>
          <strong>A calmer web starts here</strong>
          <span>Install Doomy in one minute</span>
        </div>
        <a className="round-button" href={DOWNLOAD_URL} aria-label="Download Doomy">↓</a>
      </section>

      <section className="features-section" id="feature-details">
        <div className="features-header">
          <span className="features-kicker">FEATURES / 02</span>
          <h2>Small tool.<br />Real control<span className="accent-dot">.</span></h2>
          <p className="features-lead">
            Quietly remove short-form feeds and keep track of your daily focus without clutter.
          </p>
        </div>

        <div className="feature-grid">
          <article>
            <div className="feature-top">
              <span>01</span>
              <div className="card-symbol">▶</div>
            </div>
            <div className="feature-body">
              <h3>Block Shorts</h3>
              <p>Keep YouTube useful without the endless Shorts feed pulling your attention away.</p>
            </div>
          </article>

          <article>
            <div className="feature-top">
              <span>02</span>
              <div className="card-symbol reel-symbol">◎</div>
            </div>
            <div className="feature-body">
              <h3>Block Reels</h3>
              <p>Stay connected on Instagram while leaving repetitive short videos behind.</p>
            </div>
          </article>

          <article>
            <div className="feature-top">
              <span>03</span>
              <div className="card-symbol count-symbol">24</div>
            </div>
            <div className="feature-body">
              <h3>Count the day</h3>
              <p>See your daily Shorts, Reels, and LinkedIn post view count in one clean, private place.</p>
            </div>
          </article>

          <article>
            <div className="feature-top">
              <span>04</span>
              <div className="card-symbol linkedin-symbol">in</div>
            </div>
            <div className="feature-body">
              <h3>Block LinkedIn</h3>
              <p>Hide distracting LinkedIn feed posts and track how many posts you view each day.</p>
            </div>
          </article>
        </div>

        <div className="features-bottom">
          <span>Ready to take back your focus?</span>
          <a href={DOWNLOAD_URL}>Download for Chrome <span aria-hidden="true">→</span></a>
        </div>
      </section>

      <section className="download-section retro-desktop" id="download">
        <div className="features-header">
          <span className="features-kicker">INSTALLATION / 03</span>
          <h2>Get Doomy.<br />Get your time back<span className="accent-dot">.</span></h2>
          <p className="features-lead">
            Install the Chrome extension in under a minute and browse without distractions.
          </p>
        </div>

        <div className="retro-stage">
          <div className="retro-window retro-video-window">
            <div className="retro-titlebar">
              <div className="retro-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="retro-title">How to install Doomy</span>
              <span className="retro-video-badge">0:32</span>
            </div>
            <div className="retro-video-wrap">
              <video
                className="retro-video"
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                poster="/assets/install-tutorial-poster.webp"
                aria-label="Video tutorial showing how to download, extract, and load Doomy in Chrome"
              >
                <source src="/assets/install-tutorial.webm" type="video/webm" />
                Your browser does not support embedded video.{" "}
                <a href={DOWNLOAD_URL}>Download Doomy.zip</a> to get started.
              </video>
            </div>
          </div>

          <div className="retro-window">
            <div className="retro-titlebar">
              <div className="retro-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="retro-title">Doomy Installer Disk</span>
              <span className="retro-titlebar-spacer" aria-hidden="true" />
            </div>

            <div className="retro-toolbar">
              <div className="retro-nav-btns" aria-hidden="true">
                <span>‹</span>
                <span>›</span>
              </div>
              <div className="retro-view-btns" aria-hidden="true">
                <span>☰</span>
                <span className="active">⊞</span>
              </div>
              <div className="retro-search">
                <span>chrome://extensions</span>
              </div>
            </div>

            <div className="retro-folders">
              <a className="retro-folder" href={DOWNLOAD_URL}>
                <div className="folder-tab coral" />
                <div className="folder-body coral">
                  <span className="folder-step">01</span>
                  <span className="folder-glyph">↓</span>
                </div>
                <h3>Download the ZIP file</h3>
                <p>Get the latest Doomy extension package.</p>
              </a>

              <div className="retro-folder">
                <div className="folder-tab mint" />
                <div className="folder-body mint">
                  <span className="folder-step">02</span>
                  <span className="folder-glyph">⊞</span>
                </div>
                <h3>Extract it</h3>
                <p>Unzip the downloaded folder anywhere on your computer.</p>
              </div>

              <div className="retro-folder">
                <div className="folder-tab sky" />
                <div className="folder-body sky">
                  <span className="folder-step">03</span>
                  <span className="folder-glyph">⌘</span>
                </div>
                <h3>Open <code>chrome://extensions</code></h3>
                <p>Paste the URL into your Chrome address bar.</p>
              </div>

              <div className="retro-folder">
                <div className="folder-tab lemon" />
                <div className="folder-body lemon">
                  <span className="folder-step">04</span>
                  <span className="folder-glyph">⚙</span>
                </div>
                <h3>Enable Developer mode</h3>
                <p>Toggle Developer mode on in the top-right corner.</p>
              </div>

              <div className="retro-folder">
                <div className="folder-tab lilac" />
                <div className="folder-body lilac">
                  <span className="folder-step">05</span>
                  <span className="folder-glyph">↗</span>
                </div>
                <h3>Click Load unpacked</h3>
                <p>Choose the Load unpacked button in Chrome.</p>
              </div>

              <div className="retro-folder">
                <div className="folder-tab peach" />
                <div className="folder-body peach">
                  <span className="folder-step">06</span>
                  <span className="folder-glyph">✓</span>
                </div>
                <h3>Select the extracted folder</h3>
                <p>Pick the folder containing <code>manifest.json</code>.</p>
              </div>
            </div>
          </div>

          <div className="retro-dialog" role="region" aria-label="System notice">
            <div className="retro-dialog-bar">
              <span className="retro-dialog-dot" aria-hidden="true" />
              <span>System notice</span>
            </div>
            <div className="retro-dialog-body">
              <div className="retro-dialog-alert">
                <span className="retro-warn-icon" aria-hidden="true">!</span>
                <p>
                  Your feed is distracted by Shorts, Reels &amp; LinkedIn posts. Install Doomy to take back your focus.
                </p>
              </div>
              <div className="retro-dialog-actions">
                <a className="retro-btn" href="#feature-details">How it works</a>
                <a className="retro-btn primary" href={DOWNLOAD_URL}>Download Doomy.zip</a>
              </div>
            </div>
          </div>
        </div>

        <div className="features-bottom">
          <span>Chrome extension · Free · No account required</span>
          <a href={DOWNLOAD_URL}>Download Doomy.zip <span aria-hidden="true">↓</span></a>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-card">
          <div className="footer-top">
            <div className="footer-about">
              <p>Block short-form distractions and make more room for the content you choose.</p>
              <p>
                If you love Doomy, consider giving its{" "}
                <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub repo a star ★</a>.
              </p>
            </div>
            <div className="footer-links">
              <div>
                <strong>Social Media</strong>
                <a href="https://www.linkedin.com/in/yashraj-sahu-588825375/" target="_blank" rel="noreferrer">LinkedIn</a>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
                <a href="https://x.com/livingbxtter" target="_blank" rel="noreferrer">X</a>
                <a href="https://www.instagram.com/livingbxtter/" target="_blank" rel="noreferrer">Instagram</a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <div className="footer-contact">
              <strong>Contact</strong>
              <span>@doomyextension</span>
              <a href="mailto:yashsahu10th@gmail.com">yashsahu10th@gmail.com</a>
              <span>Chrome Extension · Free</span>
            </div>
            <div className="footer-wordmark" aria-label="Doomy">Doomy</div>
          </div>
        </div>
      </footer>
      <Analytics />
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
