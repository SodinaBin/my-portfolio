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
  it finishes, the hero stays in its finished state (a reload plays it again). Tuning
  constants are at the top of the file.
- `src/components/Navbar.jsx` hidden at the top, fades in as the hero animation finishes
- `src/components/StarField.jsx` night sky: twinkling stars, Milky Way band, small shooting
  stars, and the occasional satellite or plane (tuning constants at the top)
- `src/components/` other sections + ParallaxGlow
- `src/hooks/useParallax.js` scroll hook
- `src/assets/images/resource/` hero layers (Mountain_Fg, Lake_Fg, Moon, comet)
- `design/reference/` design mockups (not shipped with the site)
- Theme colors/fonts: `@theme` block in `src/index.css`

## Accessibility

All motion (twinkling stars, hero scroll animation, comet, parallax, smooth scrolling) is turned off
when the visitor's system has "reduce motion" enabled; the hero shows its finished state.
