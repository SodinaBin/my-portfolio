# CLAUDE.md

Sodina's personal portfolio: React 19, Vite, Tailwind v4 (`@tailwindcss/vite`), plain JSX, no router, no state library. Commands and the file map are in README.md.

## Background

- This is a rebuild. The owner's original, more elaborate version was lost to an SSD failure before it was ever pushed. When building a new section, ask what the old version had before designing from scratch.
- Theme: a moonlit night-sky landscape. Dark navy (`--color-space-black` #0a0e17), white text, and a pale moonlight blue, `rgb(204 227 237)`, for glows and outlines. Spaced uppercase small caps (letter-spacing ~0.2em) for UI labels. New UI should match this.
- Design mockups for the hero are in `design/reference/`.
- Done: hero, night sky, navbar (desktop + phone menu), About Me (`About.jsx` + `Earth.jsx`), Mission Control (`MissionControl.jsx`, `TechTree.jsx`, `MissionPatch.jsx`; content in `src/data/missions.js` and `src/data/techTree.js`), Beyond, the solar system (`Beyond.jsx`; content in `src/data/beyond.js`), Contact (`Contact.jsx`, a "deep space network" comms station with an observatory scene above the form, `Observatory.jsx`: a radio dish array, a laser guide star, passing satellites, and a UFO easter egg that drops by now and then or after three clicks on the big dish, and decodes "we come in peace" when clicked; links and EmailJS setup in `src/data/contact.js`, LinkedIn URL still to come from the owner).
- Agreed page plan (December 2026): Hero → About Me → (liftoff) → Mission Control → Solar System → Contact.
  - **About Me**: a scroll-driven zoom from the Milky Way to a "pale blue dot", then Earth turning to Cambodia ("calling Cambodia home"), then a short bio and quick facts. The owner asked to leave out awards/achievements and the profile photo here.
  - **Mission Control**: work and projects merged, each one a "mission" (Objectives = responsibilities, Outcomes = achievements), tagged Work / Internship / School, with skills as a game-style tech tree linked to the missions. Laid out like a character-select screen: a roster of mission slots on the left (a sideways portrait strip below 1024px) and the selected mission projected as a hologram above a projector pad ("Mission Control: the hologram" in index.css). The hologram shows Outcomes only (the owner dropped Objectives; they stay in missions.js for reference). Missions with `screens` get an "Open visual feed" button that swaps the file for a phone showing the app screenshots. Don't show screenshots with other people's names or photos. The Experience and Projects sections are replaced by this.
  - **Solar System** (built as `#beyond`, "Beyond" in the navbar): planet select for extracurriculars: Dygitalk, Climate Gen, academic excellence (no photo, no medal list: the owner asked to keep it to one line), Cambodia Tourism Board volunteering, STEM Eco Hike. Everything smaller (other volunteering, events, competitions) is the asteroid belt, not listed. Each briefing has a photo (click to enlarge), except academics. Inspired by strategy-game planet-select maps: the whole system first (orbits moving), then clicking a planet freezes the orbits and flies a "camera" (one transform on the system, `.solar-camera`) to it, with a reticle and a briefing panel; Esc / "System" flies back. In the system view the planets are cartoon-like CSS drawings (the owner's choice); on arrival a WebGL sphere (`Globe.jsx`, one instance reused, texture swapped) fades in over the zoomed CSS planet. Its maps are Solar System Scope (CC BY 4.0): keep the credit line under the planet picker. Don't use the Earth or Moon maps here: they belong to About and the hero. Lumen (Mercury, tinted, with procedural city lights) and Verdant (Venus's surface recoloured into sea and land) are dressed up in the shader.
- Content source: the owner's CV (`src/assets/images/resource/BinSodina_CV.pdf`, untracked: never commit it). Khemra Nexus work: mention only generally; the owner will update details. On the site, show only email / GitHub / LinkedIn: never the home address, phone number or the reference's contact details.
- The navbar's profile spot uses the moon logo.
- The contact form sends through EmailJS, with ids from `VITE_EMAILJS_*` in `.env.local` (never committed). Without them it falls back to opening the visitor's mail app.

## Workflow

- Commit and push only when asked. The owner prefers to review changes in the browser first.
- The owner usually has `npm run dev` running on http://localhost:5173. Don't start a second dev server. Use the running one.
- Before reporting work done: `npm run lint` and `npm run build`. For visual changes, check in a real browser. Headless Chrome via puppeteer-core works (installed Chrome is at `C:/Program Files/Google/Chrome/Application/chrome.exe`). Keep test scripts in the scratchpad, not the repo.
- Check at the owner's window (about 1890×961, a wide aspect), plus a phone (390×844) and an upright tablet (768×1024).
- Windows machine. No Python. Use node for scripted file edits.

## How the hero works (src/components/Hero.jsx)

- `section#home` is one screen tall, plus `INTRO_ROOM` of scroll for the intro, plus `HOLD_ROOM`, during which the finished hero stays pinned before it leaves. A `sticky` 100vh scene sits inside. Scroll progress `p` (0 to 1) is eased per frame. Every frame writes styles straight to refs in a rAF loop, never through React state. Keep it that way, and don't read layout or computed styles per frame. Cache them and refresh on resize (see `readNameRise`).
- **Plays once per visit.** When `p` reaches 1 and things settle, `lock()` removes the intro room (keeping the hold) and adjusts scrollY by the same amount, so nothing visibly jumps. After that the hero stays finished. Anything else that follows the scroll position must ignore that jump: the hero fires a `hero-lock` event with the removed pixels, and StarField adds them back. A refresh or back/forward keeps the hero finished and puts the page back where it was (sessionStorage, manual scroll restoration). A new visit, or a refresh at the very top, plays the intro again. Reduced motion starts in the locked state.
- **Landscape sizing** lives in CSS vars on `.hero-scene` in `src/index.css`: `--mtn-w`, `--mtn-top`, `--lake-w`, `--shore`, `--name-top`, `--name-rise`.
  - A `max-aspect-ratio: 4/5` block overrides them for portrait screens.
  - Each layer zooms around a point on itself (its `origin-[]` class), so the mountain/lake arrangement holds on any screen shape.
  - The owner tuned this arrangement against the mockups over many rounds. Change it only on request, and check wide, desktop and phone after.
- **The comet** has its own one-way progress. It never plays backwards: scrolling up mid-flight makes it finish its pass, and it replays only once the page is back at the top. Its path was chosen so it doesn't cross the falling moon or the empty "O".
- **The navbar** is driven by the hero through `--nav-opacity` and `data-nav-hidden` on `<html>`.
- **Leaving the hero:** `.hero-fade` is a static wrapper with a bottom mask, so the landscape dissolves into the stars instead of ending in a line. Inside it, the drift layer lags the page (`--exit-drift`) as the hero scrolls away, and the name and cue fade. This runs as a CSS scroll-driven animation ("Hero exit" in index.css). A JavaScript version from scroll events lagged the page by a frame and looked bouncy, so it only runs where the CSS one isn't supported (Firefox). Keep the two in step. The mask has to stay on the static wrapper: on the moving layer, the fade would slide below the clip edge and the hard line would come back.

## Sky (src/components/StarField.jsx)

- Two views that crossfade on whether the hero is on screen. **Ground** (over the hero): twinkle, shooting stars, satellites, planes. **Deep space** (everything after): no twinkle, galaxies (kept near the side edges, clear of content), nebulae, a pulsar, supernovae. Keep Earth-only things out of the deep-space view; the owner asked for that split.

## Sections

- About Me pacing: more scroll room, eased progress, and a cap on how fast the story can play (`SCROLL_ROOM`, `EASE`, `MAX_SPEED` in About.jsx), and a `HOLD_ROOM` that keeps the finished bio pinned for a screen so it can be read. While the speck grows into the Earth, a "warp jump" canvas draws star streaks from the Earth's position (`WARP` in About.jsx), tied to scroll progress so it reverses on the way back. Mouse-wheel scrolling is capped (`src/hooks/useWheelLimit.js`: the page glides at most ~1.2 screens/s, just under About's top story speed, so a hard flick can't leave it half-played). The owner asked for this in About, Launch, Mission Control and Beyond; each registers itself with the hook, and one shared governor handles them all. Touch, keys and the scrollbar stay native, and any of them cancels the glide.
- Between About and Mission Control, `Launch.jsx` is a short pinned liftoff: countdown, a rocket climbing off the Earth's horizon ("Launch site · Cambodia"), the ISS drifting past, then "Next stop: Mission Control". Scroll-driven and reversible, styles written to refs per frame.
- Elements with `data-reveal` rise and fade in once (`src/hooks/useReveal.js`, called in App). `--reveal-i` staggers siblings.
- Don't put `data-reveal` on an element that has its own `transition` (like a hover effect): the reveal's transition overrides it. Wrap it instead (see the Projects cards).
- Sections don't use `overflow-hidden`. It clipped their blurred glows into visible boxes. `body` has `overflow-x: clip` instead, and that must stay `clip`, not `hidden`, or the hero's sticky scene breaks.

## Gotchas we already hit

- **WebGL moon (`Moon.jsx`):** don't call `loseContext()` in effect cleanup. StrictMode runs effects twice on the same canvas, and the second run would get the dead context back, leaving only the photo fallback. The moon texture is NASA LRO, public domain.
- **`.site-nav` has a `transform`**, which traps `position: fixed` children inside the bar. Full-screen overlays (like the phone menu) must render outside `<nav>`.
- **Vite HMR can pick up a half-edited file.** When a file is changed in several separate steps, the page may crash on a stale module (for example "X is not defined" while the code looks fine). `touch` the file to reload it.
- **`npm run dev` / `build` fails with "Cannot find native binding":** run `npm install --no-save @rolldown/binding-win32-x64-msvc`.
- **Fractional heights vs. whole-pixel scrolling:** the hero's height is set in vh, which can be a fractional pixel height. Code that waits for scroll progress to hit exactly 1 must allow about 1px (see `readTarget`), or stopping exactly at the end never completes.
- **Reduced motion:** every animation needs a `prefers-reduced-motion` path, showing a sensible finished, still state.
