# Arnav Murdande · Portfolio

**[View the live portfolio](https://arnav-murdande-portfolio-website.vercel.app/)**

I’m Arnav, a data engineer and applied AI builder. Explore my projects, work experience and credentials through seven interactive themes. Scroll into the laptop or phone on the opening screen, or jump straight to a theme below.

## Explore the themes

| Theme | Try it |
| --- | --- |
| [Minimal](https://arnav-murdande-portfolio-website.vercel.app/#lily) | Flip the skill photos, turn the journal pages and open a project inside the monitor. |
| [Grand Voyage](https://arnav-murdande-portfolio-website.vercel.app/#voyage) | Tap the compass to spin, drag the needle or choose a numbered bearing. The selected skill appears when the needle lands. |
| [Formula 1](https://arnav-murdande-portfolio-website.vercel.app/#race) | Race five opponents and collect skills. Start in landscape on your phone for full-screen driving. |
| [Van Gogh](https://arnav-murdande-portfolio-website.vercel.app/#impasto) | Pick a pigment, paint over a canvas and enlarge your finished drawing. |
| [Mumbai](https://arnav-murdande-portfolio-website.vercel.app/#mumbai) | Follow the city’s taxis and trains, then explore the travel passes. |
| [Arcade](https://arnav-murdande-portfolio-website.vercel.app/#arcade) | Look for Vault Run under Side Quests. Expand the console to play on a phone. |
| [Jujutsu](https://arnav-murdande-portfolio-website.vercel.app/#sorcery) | Explore the portfolio through sigils and seals. |

Use the four-square button to switch themes. On the race track, steer with the left and right arrows, brake with ↓ and boost with ↑. On touchscreens, slide between the steering buttons with your left thumb and use the pedals with your right.

Drawings and best race times stay in your browser. Music uses YouTube embeds and a public ListenBrainz profile.

## Run locally

Use Node.js 22.12 or later. From the repository root, run

```sh
npm ci
npm run dev
```

Open [localhost on port 5177](http://localhost:5177/) or the address Vite prints if that port is busy.

## Build and test

```sh
npx playwright install chromium
npm run build
npm run check
```

Playwright starts a preview server on port 4177. For a manual check, run `npm run preview` after the build.

## Deployment

Vercel builds the production site from `main` with `npm run build` and serves `dist` at the domain root. The live address is [arnav-murdande-portfolio-website.vercel.app](https://arnav-murdande-portfolio-website.vercel.app/).

## License

The [MIT license](LICENSE) covers the original code. Third-party fonts, artwork and trademarks remain subject to their respective rights.
