<div align="center">

# Arnav Murdande · Portfolio

**Interactive 3D & Multi-Theme Portfolio — Data Engineering, Applied AI & Full-Stack Systems**

[![Live Portfolio](https://img.shields.io/badge/Live-Vercel-111827?style=flat-square&logo=vercel&logoColor=white)](https://arnav-murdande-portfolio-website.vercel.app/)
[![React](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7.2-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Playwright](https://img.shields.io/badge/Tests-Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

[**Live Demo**](https://arnav-murdande-portfolio-website.vercel.app/) · [**GitHub**](https://github.com/ArnavMurdande) · [**LinkedIn**](https://www.linkedin.com/in/arnav-murdande/)

</div>

---

I’m **Arnav Murdande**, a Data Engineer and applied AI builder. This portfolio presents my skills, experience, projects, education, awards, certifications, and interests across **seven distinct art-directed themes** — starting with a 13-language greeting and a live WebGL2 laptop/phone zoom entrance, and ending in an infinite curved postcard gallery for switching worlds.

## Table of Contents

- [Interactive Themes](#interactive-themes)
- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Run Locally](#run-locally)
- [Build, Test & Package](#build-test--package)
- [Optional Configuration](#optional-configuration)
- [Deployment](#deployment)
- [License](#license)

---

## Interactive Themes

Click the **four-square button** in the navbar or scroll past **Interests** to drag, swipe, or arrow-key through the curved theme gallery, or open any world directly via its hash link:

| Theme | Direct Link | Interactive Highlight |
| --- | --- | --- |
| **Minimal** | [`/#lily`](https://arnav-murdande-portfolio-website.vercel.app/#lily) | Procedural chrome lily reacting to music playback, flippable skill photographs, turnable journal spreads, scrollable desktop monitor reader, rotating medals, and framed degree lightbox. |
| **Grand Voyage** | [`/#voyage`](https://arnav-murdande-portfolio-website.vercel.app/#voyage) | Spin or drag the interactive compass needle (or pick a numbered bearing) to navigate skills and explore voyage-inspired sections. |
| **Formula-1** | [`/#race`](https://arnav-murdande-portfolio-website.vercel.app/#race) | Race five opponents to collect skills, step through the career circuit, and test start reaction times in **Off track**. Supports keyboard (`←`/`→`, `↓` brake, `↑` boost) and touch pedals. |
| **Van Gogh** | [`/#impasto`](https://arnav-murdande-portfolio-website.vercel.app/#impasto) | Pick pigments, pause for animated brushstrokes, paint directly over the canvas, and enlarge your piece. Drawings save locally in your browser. |
| **Mumbai** | [`/#mumbai`](https://arnav-murdande-portfolio-website.vercel.app/#mumbai) | Illustrated city transport, landmarks, Indian travel passes, and a timed cycling postman cameo. |
| **Arcade** | [`/#arcade`](https://arnav-murdande-portfolio-website.vercel.app/#arcade) | Play **Vault Run** on the **AM Pocket** console under Side Quests — desktop supports mouse aim (with Pointer Lock & `Esc` pause), `WASD`, and `Space`; mobile expands with D-pad + `A` controls. |
| **Jujutsu** | [`/#sorcery`](https://arnav-murdande-portfolio-website.vercel.app/#sorcery) | Choose the Jujutsu card for the short intro, or use this link to start at the shrine. Hold text or artwork to slash it. Scroll past Divine Flame to reveal Shibuya, then reselect the card to replay. The soundtrack starts at 2:01. Music continues after the intro unless you mute or skip it. Tap the lower-left button to pause or resume. |

---

## Core Features

- **13-Language Welcome & 3D Entrance:** Runs once per tab (skippable via click, wheel, touch, or keyboard) using local Inter, Caveat, and Noto Sans Indic webfonts, then zooms into a WebGL2 MacBook (desktop) or phone (portrait) mesh with full CSS fallback when WebGL2 is unavailable.
- **Responsive Glass Dock:** Boxed `AM` brand mark, blank center channel, animated GitHub/LinkedIn icons, desktop rolling **Resume** pill (switches to a compact document icon on mobile `≤ 600px`), theme switcher, and section jump menu.
- **Built-in Music Player & Live Status:**
  - Searchable snapshot of **676 tracks** from YouTube Music, streamed via official embedded YouTube players (`≥ 200×200px` visible while active per [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies)).
  - Independent enlarged and compact window sizes with smooth corner-arc resizing (double-click to reset), automatic left/right lower-corner switching, zero scrollbars, and a **Hide & pause** edge tab that pauses/unmounts the embed and resumes at the saved timestamp (`&start=`).
  - **Live** tab polls the public [ListenBrainz `playing-now` API](https://listenbrainz.readthedocs.io/en/latest/users/api/core.html) every 20 seconds (defaults to [`RedHexon`](https://listenbrainz.org/user/RedHexon/)), matching YouTube video IDs or playlist metadata and showing an offline state when idle.
- **Motion & Keyboard Accessibility:** Respects `prefers-reduced-motion` across greetings, zoom holds, hover animations, gallery transitions, and canvas effects. Supports `Escape`, arrow keys, `Enter`, and `Page Up`/`Page Down` inside interactive panels and the project monitor.
- **Client-Side Persistence:** Van Gogh artwork and best F1 race times remain locally in the browser; no backend or database is required.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **UI & Build** | React `19.2`, Vite `7.2` (code-split lazy themes: `Studio`, `Play`, `Worlds`) |
| **3D & Graphics** | Three.js `0.187` (device meshes & procedural chrome lily), HTML5 Canvas 2D |
| **Icons & Fonts** | `lucide-react`, `react-icons`, `@fontsource-variable/inter`, `@fontsource/caveat`, `@fontsource/noto-sans-{devanagari,bengali,gujarati,kannada,tamil}` |
| **Testing & Packaging** | Playwright `1.66`, `fflate` (ZIP bundling for static upload) |
| **Integrations** | YouTube IFrame Player API, ListenBrainz public `playing-now` endpoint |

---

## Project Structure

```text
.
├── index.html              # Entry document & viewport configuration
├── package.json            # Scripts & dependencies
├── vite.config.js          # Vite dev (5177) and preview (4177) configuration
├── playwright.config.js    # End-to-end Chromium test runner config
├── public/                 # Static art, 3D meshes (.bin), fonts & downloadable résumé PDF
├── src/
│   ├── main.jsx            # App shell, hash routing & lazy-loaded theme switching
│   ├── Entrance.jsx        # 3D device zoom entrance & theme covers
│   ├── Chrome.jsx          # 13-language welcome screen & responsive floating dock
│   ├── Gallery.jsx         # Infinite curved postcard theme selector
│   ├── Bloom.jsx           # Procedural chrome lily responding to playback state
│   ├── Studio.jsx          # Minimal theme (photos, journal, monitor, medals, diploma)
│   ├── Play.jsx            # Formula 1 & Arcade interactive themes
│   ├── Pocket.jsx          # Playable AM Pocket (Vault Run) handheld console
│   ├── Worlds.jsx          # Grand Voyage, Jujutsu, Van Gogh & Mumbai themes
│   ├── Music.jsx           # YouTube playlist player, edge tab & ListenBrainz Live feed
│   ├── Interests.jsx       # Books & invitations section
│   └── data/               # Structured portfolio content & 676-track metadata snapshot
├── tests/                  # Playwright specs (portfolio, refinements, themes, interactive)
├── tools/
│   └── package.mjs         # Validates limits & builds Cloudflare Pages ZIP bundle
└── LICENSE                 # MIT License
```

---

## Run Locally

Requires **Node.js 22.12+**.

```sh
git clone https://github.com/ArnavMurdande/ArnavMurdande-Portfolio-Website.git
cd ArnavMurdande-Portfolio-Website
npm ci
npm run dev
```

Open [`http://localhost:5177/`](http://localhost:5177/) (or the alternate port Vite prints if `5177` is busy).

To preview a production build on a **phone over the same trusted Wi-Fi** (port `5178`):

```sh
npm run build
npm run phone
```

> **Note on DevTools mobile emulation:** Chromium 159 (Edge/Chrome) has a known DevTools Device Toolbar bug that scales cross-origin YouTube iframes by `1 / DPR` (fixed in Chromium 161+). Set Device Toolbar DPR to `1` when previewing embeds on desktop, or test directly on a physical phone.

---

## Build, Test & Package

```sh
# Production build -> dist/
npm run build

# Serve dist/ locally
npm run preview

# End-to-end Playwright suite (starts & stops preview server on port 4177)
npx playwright install chromium --only-shell
npm run check

# Create Cloudflare Pages-ready Arnav-Portfolio.zip (excludes .mp3, .env, src/)
npm run package
```

`tools/package.mjs` enforces Cloudflare Pages limits (25 MiB per file, `index.html` at root, no `.env`/`.mp3`/`src/` files) and outputs `Arnav-Portfolio.zip`.

---

## Optional Configuration

Create a `.env.local` file in the repository root if you want to point the **Live** tab at a different public ListenBrainz profile:

```env
VITE_LISTENBRAINZ_USER=your_public_username
```

Restart Vite or rebuild after changing it. Do **not** place private tokens or API keys in frontend environment variables — only the scrobbler on your phone needs a ListenBrainz token.

---

## Deployment

- **Vercel (Primary):** Automatically builds the `main` branch on [GitHub](https://github.com/ArnavMurdande/ArnavMurdande-Portfolio-Website) using `npm run build` and serves `dist` at [`arnav-murdande-portfolio-website.vercel.app`](https://arnav-murdande-portfolio-website.vercel.app/).
- **Cloudflare Pages (Optional Direct Upload):** Run `npm run package` and upload the generated `Arnav-Portfolio.zip` under **Workers & Pages → Create application → Pages → Direct Upload**. Review `public/Arnav Murdande Resume.pdf` before publishing since contact details inside the PDF are publicly downloadable.

---

## License

Original source code is licensed under the **[MIT License](LICENSE)** © 2026 Arnav Murdande.  
Third-party fonts, artwork, trademarks, and embedded YouTube content remain subject to their respective rights and terms.
