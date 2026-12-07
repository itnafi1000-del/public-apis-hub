<div align="center">

# Public APIs Hub

**A modern, fast, and searchable developer directory for discovering 2,615+ Public APIs and 89+ MCP Servers — complete with instant filtering, code snippets, and AI-ready integration prompts.**

[![Live Website](https://img.shields.io/badge/Live%20Website-Visit%20Now-6366f1?style=for-the-badge)](https://itnafi1000-del.github.io/public-apis-hub/)
[![APIs](https://img.shields.io/badge/Public%20APIs-2%2C615%2B-10b981?style=for-the-badge)](https://itnafi1000-del.github.io/public-apis-hub/)
[![Categories](https://img.shields.io/badge/Categories-51-3b82f6?style=for-the-badge)](https://itnafi1000-del.github.io/public-apis-hub/)
[![MCP Servers](https://img.shields.io/badge/MCP%20Servers-89%2B-8b5cf6?style=for-the-badge)](https://itnafi1000-del.github.io/public-apis-hub/)

**[Explore Live Directory →](https://itnafi1000-del.github.io/public-apis-hub/)**

</div>

---

## Project Purpose & Vision

Finding the right API for a new web app, hackathon project, or AI workflow often means digging through long markdown lists, opening dozens of tabs just to check authentication or CORS support, and manually writing starter requests.

**Public APIs Hub** solves this by turning raw API lists into a clean, instant, developer-first workspace. The goal of this project is simple:

- **Save Developer Time:** Find production-ready, keyless, or CORS-friendly APIs in seconds instead of minutes.
- **Bridge APIs & AI Coding Agents:** Every API includes a tailored **AI Agent Prompt** so developers can paste it straight into any AI coding assistant and have it understand the API's protocol, auth, and CORS rules automatically.
- **Keep Everything Accessible:** 100% free, static, and open for everyone—no sign-ups or backend servers required.

---

## What You Will Find on the Website

| Feature | What It Gives You |
| :--- | :--- |
| **2,615+ Public APIs** | Curated APIs organized across **51 developer categories** (Animals, Finance, Weather, AI, Games, Health, Security, Open Data, and more). |
| **89+ MCP Servers** | Dedicated **MCP Servers** tab featuring Model Context Protocol servers with `stdio` / `HTTP` transport badges, auth details, and direct install links. |
| **Instant Search (`/` Shortcut)** | Press `/` from anywhere to search across API names, descriptions, and categories in real time. |
| **Smart Compatibility Filters** | Filter with one click by **Auth Type** (`All`, `No Auth`, `apiKey`, `OAuth`, etc.), **CORS: Yes Only**, and **HTTPS Only** to find browser-ready APIs immediately. |
| **One-Click `fetch()` & `curl` Snippets** | Copy ready-to-run JavaScript `fetch()` or terminal `curl` commands right from any API card. |
| **AI Agent Integration Prompt** | Copy a tailored **AI Prompt** for any API containing its docs URL, auth requirements, CORS behavior, and React integration guidelines. |
| **Saved Bookmarks & Export** | Shortlist your favorite APIs (saved in your browser) and export your collection anytime as **JSON** or **Markdown**. |
| **Dark & Light Themes** | Sleek developer-friendly Dark Mode by default with an instant Light Mode toggle. |

---

## How the AI Prompt Works

Every API card includes an **AI Prompt** button alongside `fetch()` and `curl`. When copied and pasted into an AI coding agent, the prompt automatically informs the agent about:

1. **Exact API Metadata:** Name, category, description, and official documentation URL.
2. **Authentication Rules:** Whether the API is keyless (`No Auth`), requires an `apiKey` (via `.env` / proxy), `OAuth`, or custom headers.
3. **Browser CORS Guidance:** Tells the agent whether direct browser `fetch()` calls work (`CORS: Yes`) or if requests should be routed through a backend/proxy (`CORS: No` / `Unknown`).
4. **React Best Practices:** Instructs the agent to create a clean reusable hook/service with loading, error, and empty-state handling.

---

## Tech Stack

- **Frontend:** React 19, Vite, Lucide Icons, Custom CSS (Dark/Light themes)
- **Data Pipeline:** Automated Node.js parser generating static JSON datasets
- **Hosting:** GitHub Pages (100% static & free)

---

## Run Locally

```bash
git clone https://github.com/itnafi1000-del/public-apis-hub.git
cd public-apis-hub
npm install
npm run dev
```

---

<div align="center">

Built by **[@itnafi1000-del](https://github.com/itnafi1000-del)** — If you find this directory useful, consider giving it a ⭐ on GitHub!

</div>
