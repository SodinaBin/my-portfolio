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

- `src/components/` sections + StarField, ShootingStar, ParallaxGlow, ParallaxImage
- `src/hooks/useParallax.js` scroll hook
- `src/assets/graphics/` decorative art (moon, mountains) - swap in your own
- `src/assets/images/` project screenshots and profile photo
- Theme colors/fonts: `@theme` block in `src/index.css`

## Accessibility

All motion (twinkling stars, shooting star, parallax, smooth scrolling) is turned off
when the visitor's system has "reduce motion" enabled.
