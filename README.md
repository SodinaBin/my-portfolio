# Portfolio (React + Vite + Tailwind v4)

My personal portfolio site.

## Run it locally

```bash
npm install
npm run dev
```

Other scripts:

- `npm run build` builds the production site into `dist/`
- `npm run preview` serves the built site locally
- `npm run lint` runs oxlint

> **Windows:** if `npm run dev` or `npm run build` fails with "Cannot find native binding",
> run `npm install --no-save @rolldown/binding-win32-x64-msvc` (a known npm optional-dependency bug).

## Where things live

- `src/components/Hero.jsx` scroll-driven hero: camera zoom on the mountain/lake layers, name rising
  from behind the mountains, moon dropping in as the O, comet crossing NE to SW. Plays once per visit: after
  it finishes, the hero stays in its finished state. A refresh keeps your place; a new visit (or a
  refresh at the top) plays it again. Tuning
  constants are at the top of the file.
- `src/components/Moon.jsx` the self-rotating moon in the name (WebGL2 sphere; shows the flat photo if WebGL2 is unavailable)
- `src/components/About.jsx` About Me: a pinned scroll story from the Milky Way to a pale blue dot to Earth turning to Cambodia, then the bio
- `src/components/Earth.jsx` the WebGL2 Earth used there (falls back to a painted globe)
- `src/components/Navbar.jsx` hidden at the top, fades in as the hero animation finishes; full-screen menu on phones
- `src/components/Observatory.jsx` the telescope site above the contact form.
- `src/hooks/useWheelLimit.js` the mouse-wheel speed limit for the scroll-heavy sections.
- `src/components/Launch.jsx` the liftoff between About Me and Mission Control (scroll-driven rocket launch).
- `src/components/MissionControl.jsx` work and projects as missions, plus the skills tech tree (`TechTree.jsx`).
  **To add or edit a mission or skill, edit `src/data/missions.js` and `src/data/techTree.js`.**
  App screenshots for a mission's "visual feed" go in its `screens` list (627×1280 phone screenshots).
- `src/components/Beyond.jsx` extracurriculars as a small solar system: pick a planet to fly to it and see the activity.
  The visited planet is a WebGL sphere (`Globe.jsx`); maps and their settings are `GLOBE` in Beyond.jsx.
  The `planet_*.jpg` maps are from Solar System Scope (CC BY 4.0, credited on the page).
  **To fill in a planet, edit `src/data/beyond.js`** (planet looks are CSS, under "Beyond: planet looks" in `index.css`).
- `src/components/Contact.jsx` a comms station: direct links plus a form that emails the owner via EmailJS.
  **Links and EmailJS setup are in `src/data/contact.js`** (ids go in `.env.local`).
- `src/components/StarField.jsx` the sky, in two views: over the hero, the view from the ground
  (twinkling stars, Milky Way, small shooting stars, the occasional satellite or plane); past it, deep
  space (steady stars, distant galaxies, nebulae, a pulsar, the occasional supernova). Tuning constants
  at the top
- `src/components/` other sections (Contact) + ParallaxGlow
- `src/hooks/useParallax.js` scroll hook
- `src/assets/images/resource/` hero layers (Mountain_Fg, Lake_Fg, Moon, comet) and `moon_map.jpg`, the moon texture
  (NASA LRO, public domain, from NASA SVS), and `earth_map.jpg` (NASA Blue Marble, public domain,
  via Wikimedia Commons)
- `design/reference/` design mockups (not shipped with the site)
- Theme colors/fonts: `@theme` block in `src/index.css`; hero landscape sizes: `.hero-scene` in the same file

## Accessibility

All motion (twinkling stars, hero scroll animation, comet, moon rotation, parallax, smooth scrolling) is turned off
when the visitor's system has "reduce motion" enabled; the hero shows its finished state.
