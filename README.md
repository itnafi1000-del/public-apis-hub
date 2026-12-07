# Public APIs Hub

A fast, static, client-side developer directory for browsing **2,615+ Public APIs across 51 categories** and **89 MCP Servers**, built with **Vite + React** and deployed on **GitHub Pages**.

- **Live Demo:** https://itnafi1000-del.github.io/public-apis-hub/
- **Repository:** https://github.com/itnafi1000-del/public-apis-hub
- **Maintainer:** [@itnafi1000-del](https://github.com/itnafi1000-del)

---

## Table of Contents

1. [Features](#features)
2. [Architecture & Project Structure](#architecture--project-structure)
3. [How It Works (A to Z)](#how-it-works-a-to-z)
   - [1. Build-Time Data Parser (`scripts/parse-apis.mjs`)](#1-build-time-data-parser-scriptsparse-apismjs)
   - [2. Application State & Filtering (`src/App.jsx`)](#2-application-state--filtering-srcappjsx)
   - [3. UI Components (`src/components/`)](#3-ui-components-srccomponents)
   - [4. GitHub Follow / Redirect Script Gate](#4-github-follow--redirect-script-gate)
   - [5. Theme & Styling (`src/index.css`, `index.html`)](#5-theme--styling-srcindexcss-indexhtml)
4. [Local Setup & Development](#local-setup--development)
5. [How to Integrate & Customize](#how-to-integrate--customize)
6. [Deployment](#deployment)

---

## Features

- **2,615 Public APIs across 51 Categories** + **89 MCP Servers** parsed into static JSON at build time (zero backend required).
- **Instant Search & Keyboard Shortcut:** Press `/` anywhere to focus the search bar; filters by name, description, category, or transport in real time.
- **Faceted Filtering:** Filter by **Auth type** (`All`, `No Auth`, `apiKey`, `OAuth`, `X-Mashape-Key`, `User-Agent`), **CORS: Yes Only**, and **HTTPS Only**.
- **One-Click Code Snippets & AI Agent Prompts:** Toggle between `fetch()`, `curl`, and a tailored **AI Prompt** (with exact Auth, CORS, and React integration instructions) on any API card and copy them directly to the clipboard.
- **GitHub Follow / Redirect Gate:** First-time script access opens a modal directing users to [@itnafi1000-del](https://github.com/itnafi1000-del) and immediately unlocks & copies the requested snippet (persisted in `localStorage`).
- **Bookmarks & Export:** Save favorite APIs to `localStorage` and export your shortlist as **JSON** or **Markdown**.
- **Dark & Light Mode:** Developer-first dark theme by default with a persistent light mode toggle.

---

## Architecture & Project Structure

```text
public-apis-hub/
├── index.html                        # Entry HTML (Inter & JetBrains Mono fonts, default dark theme)
├── netlify.toml                      # Optional Netlify build & SPA redirect configuration
├── package.json                      # Scripts: parse, predev, dev, prebuild, build, test
├── vite.config.js                    # Vite config with `base: './'` for subpath & root hosting
├── scripts/
│   ├── parse-apis.mjs                # Markdown-to-JSON parser for public-apis README.md
│   └── parse-apis.test.mjs           # Unit tests using Node's built-in `node:test`
└── src/
    ├── main.jsx                      # React root mount
    ├── index.css                     # Design tokens, dark/light themes, layout, cards, modal & toast styles
    ├── App.jsx                       # Core state, filtering, pagination, bookmarks, export & gate handler
    ├── data/
    │   ├── apis.json                 # Generated array of 2,615 API objects
    │   └── mcp-servers.json          # Generated array of 89 MCP server objects
    └── components/
        ├── Sidebar.jsx               # 51 categories with live counts, Bookmarks, and MCP Servers switcher
        ├── FilterBar.jsx             # Search input (`/` shortcut), Auth pills, CORS & HTTPS toggles
        ├── ApiCard.jsx               # API metadata badges, Docs link, Get Script / Copy Snippet, Bookmark
        ├── McpCard.jsx               # MCP Server card with transport, auth, and install links
        ├── GithubGateModal.jsx       # Follow/redirect modal to unlock code snippets
        └── GitHubIcon.jsx            # Inline GitHub SVG icon
```

---

## How It Works (A to Z)

### 1. Build-Time Data Parser (`scripts/parse-apis.mjs`)

Instead of hardcoding data or calling an external API at runtime, `scripts/parse-apis.mjs` reads the `public-apis` `README.md` file before `dev` and `build` (`predev` / `prebuild` hooks in `package.json`) and generates two static JSON files:

- **`src/data/apis.json`**
  ```json
  {
    "id": "cat-facts",
    "name": "Cat Facts",
    "url": "https://alexwohlbruck.github.io/cat-facts/",
    "description": "Daily cat facts",
    "auth": "No",
    "https": true,
    "cors": "No",
    "category": "Animals"
  }
  ```
- **`src/data/mcp-servers.json`**
  ```json
  {
    "id": "example-mcp",
    "name": "Example MCP",
    "url": "https://github.com/...",
    "description": "Server description",
    "auth": "No",
    "transport": ["stdio", "HTTP"],
    "installLinks": [{ "label": "npm", "url": "https://..." }]
  }
  ```

- If the source `README.md` path (`PUBLIC_APIS_README` env var or `DEFAULT_README_PATH`) is not present—such as in CI or Netlify/GitHub Actions—the script safely keeps the existing `src/data/*.json` files intact so builds never fail.
- `scripts/parse-apis.test.mjs` validates all 51 categories, unique IDs, field formats, and edge cases using `node:test`.

### 2. Application State & Filtering (`src/App.jsx`)

`src/App.jsx` imports `apis.json` and `mcp-servers.json` directly into the client bundle and manages:
- **View Switching (`activeView`):** `'all'`, `'bookmarks'`, `'mcp'`, or any of the 51 category names.
- **Faceted Filtering:** Combines search query, auth filter, `corsOnly`, and `httpsOnly` in a memoized pipeline.
- **Pagination (`PAGE_SIZE = 60`):** Renders 60 cards initially with a "Load More" control for smooth performance across 2,615 items.
- **Persistence (`localStorage`):**
  - `public-apis-bookmarks`: Array of bookmarked API IDs.
  - `public-apis-theme`: `'dark'` or `'light'`.
  - `public_apis_hub_gh_unlocked`: `'true'` once the user unlocks scripts.
- **Export:** Downloads bookmarked APIs as `.json` or `.md` using client-side `Blob` URLs.

### 3. UI Components (`src/components/`)

- **`Sidebar.jsx`:** Displays navigation for `All APIs`, `Saved / Bookmarks`, `MCP Servers`, and all 51 categories with live item counts, plus a responsive mobile drawer.
- **`FilterBar.jsx`:** Provides the `/` keyboard-shortcut search input, dynamic Auth filter pills, and `CORS: Yes Only` / `HTTPS Only` toggles.
- **`ApiCard.jsx`:** Displays API name, category badge, `Auth` / `HTTPS` / `CORS` status badges, `Visit Docs` link, `Bookmark` toggle, and the `Get Script` / `Copy Snippet` panel (`fetch()` and `curl`).
- **`McpCard.jsx`:** Displays MCP server name, description, `Transport` badges (`stdio`, `HTTP`, etc.), `Auth` badge, and direct install links (Glama, Cursor, npm, MCP Registry, etc.).

### 4. GitHub Follow / Redirect Script Gate

Implemented in `src/components/GithubGateModal.jsx` and wired through `src/App.jsx` + `src/components/ApiCard.jsx`:
1. When `scriptUnlocked` is `false` and a user clicks **Get Script** or **Copy Snippet**, `GithubGateModal` opens instead of immediately copying.
2. **Primary Action (`Follow on GitHub & Unlock Script`):** Opens `https://github.com/itnafi1000-del` in a new tab (`window.open(..., '_blank', 'noopener,noreferrer')`), sets `public_apis_hub_gh_unlocked = 'true'` in `localStorage`, closes the modal, reveals the snippet, and copies it to the clipboard.
3. **Secondary Action (`Continue & Unlock`):** Unlocks and copies the snippet directly so users are never permanently blocked.
4. Once unlocked, subsequent script views and copies work immediately without re-prompting.

### 5. Theme & Styling (`src/index.css`, `index.html`)

- `index.html` loads `Inter` and `JetBrains Mono` from Google Fonts and defaults `data-theme="dark"`.
- `src/index.css` defines CSS custom properties (`--bg-primary`, `--bg-card`, `--border-subtle`, `--accent`, etc.) for both `[data-theme="dark"]` and `[data-theme="light"]`, with a subtle radial top glow, sticky glass header, and responsive CSS grid.

---

## Local Setup & Development

### Prerequisites
- Node.js 18+ (tested with Node's built-in `node:test` runner)
- npm

### Commands

```bash
# 1. Clone the repository
git clone https://github.com/itnafi1000-del/public-apis-hub.git
cd public-apis-hub

# 2. Install dependencies
npm install

# 3. Run parser unit tests
npm test

# 4. Start local development server (runs `npm run parse` automatically first)
npm run dev

# 5. Build for production into dist/
npm run build
```

---

## How to Integrate & Customize

1. **Use a Custom `public-apis` Markdown Source:**
   Point `PUBLIC_APIS_README` to your local `README.md` before running the parser:
   ```bash
   PUBLIC_APIS_README=/path/to/public-apis/README.md npm run parse
   ```
2. **Change the GitHub Follow Gate Profile:**
   Update `GITHUB_PROFILE_URL` (and the `@handle` label) in:
   - `src/App.jsx`
   - `src/components/GithubGateModal.jsx`
3. **Embed or Consume the Parsed JSON Directly:**
   Other tools or scripts can import `src/data/apis.json` and `src/data/mcp-servers.json` directly as static JSON datasets.

---

## Deployment

### GitHub Pages (Current Live Host)
`vite.config.js` is configured with `base: './'`, so the `dist/` folder works cleanly on `https://<username>.github.io/<repo>/`.

To publish an updated build to the `gh-pages` branch:
```bash
npm run build
# Push contents of dist/ to the `gh-pages` branch
```

### Netlify (Alternative)
`netlify.toml` is already included (`command = "npm run build"`, `publish = "dist"`, plus SPA fallback `/* -> /index.html 200`):
```bash
npm run build
npx netlify deploy --prod --dir=dist
```
