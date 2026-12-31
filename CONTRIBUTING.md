# Contributing to Doomy

Thank you for your interest in contributing to **Doomy**. Whether you are fixing a DOM selector after a YouTube or Instagram layout change, improving the popup UI, or sharpening documentation, contributions are welcome.

By participating in this project, you agree to abide by the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Repository Structure

Doomy is split into two packages at the root of the repository:

```text
doomy/
├── extension/           # Chrome Extension (Manifest V3, React 19, Vite 6, @crxjs/vite-plugin)
│   ├── manifest.config.js
│   ├── public/          # Extension icons and static assets
│   └── src/             # Popup UI, content script, tracker, Guilt Mode, Smart Break, storage
└── frontend/            # Landing website (React, Vite)
    ├── public/          # Static assets and downloadable extension zip
    └── src/             # Landing page React entry and styles
```

## Development Requirements

- **Node.js** (LTS recommended) and **npm**
- **Git**
- A Chromium-based browser (Google Chrome, Edge, Brave, Opera, or Vivaldi)

## Local Setup

### 1. Fork and Clone

```bash
git clone https://github.com/YashRajSahu44/doomy.git
cd doomy
```

### 2. Run the Chrome Extension Locally

```bash
cd extension
npm install
npm run build
```

Load the extension in your browser:

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the `extension/dist` folder.

Available scripts in `extension/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server for extension development |
| `npm run build` | Build the production extension bundle into `extension/dist` |
| `npm run lint` | Run ESLint across JS/JSX files |
| `npm run preview` | Preview the built output |

After making changes and rebuilding, click the reload icon (↻) on Doomy in `chrome://extensions` and refresh the affected tab (YouTube, Instagram, or LinkedIn).

### 3. Run the Frontend Website (Optional)

```bash
cd frontend
npm install
npm run dev
```

Available scripts in `frontend/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server for the landing page |
| `npm run build` | Build the production website bundle |
| `npm run preview` | Preview the built landing page |

## Branch Naming Conventions

Create a focused branch from the default branch before making changes:

| Prefix | Use Case | Example |
| --- | --- | --- |
| `feat/` | New features or enhancements | `feat/dark-mode-toggle` |
| `fix/` | Bug fixes and selector updates | `fix/youtube-shorts-selector` |
| `docs/` | Documentation updates | `docs/update-privacy-policy` |
| `refactor/` | Code cleanup without behavior change | `refactor/storage-helpers` |
| `chore/` | Build, lint, or dependency updates | `chore/bump-eslint` |

## Commit Message Guidelines

Keep commit messages short, clear, and imperative. Conventional Commits style matches this repository's history:

```text
<type>: <short summary>
```

Examples:

```text
feat: add custom break snooze duration
fix: detect updated LinkedIn feed post container
docs: clarify local storage pruning in PRIVACY.md
```

## Pull Request Guidelines

1. Keep each pull request focused on one change or fix.
2. Run `npm run lint` and `npm run build` inside `extension/` (and `npm run build` inside `frontend/` if you changed the website).
3. Test your changes manually in Chrome on every affected platform (`youtube.com`, `instagram.com`, or `linkedin.com`).
4. Do not commit generated artifacts like `node_modules/` or unrelated build files.
5. Update documentation (`README.md`, `PRIVACY.md`, `CHANGELOG.md`) if your change affects permissions, storage keys, or user-facing features.
6. In the PR description, explain **what** changed, **why**, and include before/after screenshots for UI changes.

## Bug Reports and Feature Suggestions

- **Bug reports:** [Open an issue](https://github.com/YashRajSahu44/doomy/issues) with the browser name/version, affected platform (YouTube, Instagram, or LinkedIn), steps to reproduce, and any console errors from `chrome://extensions` or DevTools.
- **Feature suggestions:** Open an issue describing the problem you want to solve and how the proposed feature fits Doomy's goal of reducing short-form distractions.
- **Security issues:** Do **not** open a public issue. Follow [SECURITY.md](./SECURITY.md).
