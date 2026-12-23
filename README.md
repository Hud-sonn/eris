# SUG Southern Delta University — Website

The official web home of the Students' Union Government (SUG), Southern Delta University. The site presents the Secretary-General's flagship projects — Digital Secretariat, Student Voice, Institutional Memory, Association & Electoral Registry, and Administrative Excellence — through an immersive, scroll-driven 3D story and a set of practical information pages.

Built with Astro, React Three Fiber and Tailwind CSS. The site is fully static and can be hosted anywhere that serves files.

## What it entails

### Home page
- **Scroll-driven 3D story** (`ScrollStory` + `StoryScene`): a campus union-house model rendered in WebGL, with a custom sky shader, fog, dust/sparkles, emissive materials and bloom/vignette post-processing. The camera moves through chapters as you scroll.
- **Editorial hero and chapters** laid out with alternating glass cards, serif display type and italic accents over the 3D scene.
- **Explore grid, Latest notices and Open Secretariat Day** call-to-action.
- **Graceful fallbacks**: if WebGL is unavailable the page uses a pre-rendered poster image; `prefers-reduced-motion` disables Lenis, reveals and scene animation; touch devices get a lighter render (no post-processing, lower DPR/dust count).

### Pages
| Route | Purpose |
| --- | --- |
| `/` | Story home page |
| `/executives` | SUG executives and their portfolios |
| `/associations` | Faculty, departmental, tribal and campus association registry |
| `/notices` | Official notices (filterable by category) |
| `/documents` | Document archive |
| `/student-voice` | Submit a complaint, petition or welfare concern |
| `/contact` | Secretariat contact details |
| `404` | Not-found page |

### Shared behaviour
- Lenis smooth scrolling synced to GSAP ScrollTrigger, plus IntersectionObserver reveal animations (all disabled for reduced motion).
- Responsive navigation with a mobile menu; inner pages use a light sticky header, the home page uses a dark glass overlay header.
- Small development-notice component on pages with placeholder content.

## Tech stack

- **Framework:** [Astro](https://astro.build) 7 (static output)
- **UI islands:** React 19 + `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`, Three.js
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Motion:** GSAP + ScrollTrigger, Lenis
- **Fonts:** Fraunces (display) and Manrope (body), self-hosted via `@fontsource-variable`
- **Lang:** TypeScript (strict config via `tsconfig.json`)
- **Runtime requirement:** Node.js `>=22.23.4` (see `engines` in `package.json`)

## Project structure

```text
/
├── public/
│   ├── models/union-house.glb     # 3D union-house model used by the story scene
│   └── images/poster.jpg          # WebGL fallback poster
├── src/
│   ├── components/                # Layout pieces, ScrollStory island, StoryScene
│   ├── data/                      # executives, associations, notices, documents
│   ├── layouts/Layout.astro       # Header, nav, footer, global scripts
│   ├── pages/                     # Route files
│   ├── scripts/motion.ts          # Lenis + ScrollTrigger + reveal setup
│   ├── styles/global.css          # Fonts, Tailwind theme, shared classes
│   └── config.ts                  # Site-wide settings (email, form URL, etc.)
└── astro.config.mjs
```

## Getting started

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # production build to ./dist/
npm run preview    # preview the production build
```

To stop/start the dev server in the background (see `AGENTS.md`):

```sh
npx astro dev --background
npx astro dev status
npx astro dev stop
```

## What is needed before going live

The site currently runs on **placeholder content**. To launch with real information:

1. **Official content** in `src/data/`:
   - `executives.ts` — names, positions, portfolios, photos (if any)
   - `notices.ts` — official notices with dates, categories and summaries
   - `documents.ts` — document titles, links/files and categories
   - `associations.ts` — registered associations, executives, tenure dates and election records
2. **Site settings** in `src/config.ts`:
   - `email` — replace `secretariat@sdusug.example` with the real Secretariat address
   - `studentVoiceFormUrl` — URL of the complaint/petition form (the Student Voice page needs this; Google Forms, Tally, etc.)
   - `openSecretariatDay` — actual schedule/date text
3. **Remove the development notice** once content is final (the `DevNote` component usage on placeholder pages).
4. **Branding (optional):** the SDU wordmark is currently a styled text badge; supply an official logo/crest and brand colours if available.
5. **Hosting:** pick a target — Netlify, Vercel, GitHub Pages or any static host. Build command `npm run build`, publish directory `dist`. Node 22+ is required at build time. If hosting under a sub-path, set Astro's `base` and update the absolute asset URLs (poster, GLB, favicon).

### 3D assets
- `public/models/union-house.glb` is the source model for the scene. Replacing it requires matching mesh names used in `StoryScene.tsx` (`UH_Glass`, `UH_Lamp`, `UH_Dome`, `UH_Gold`, etc.) or updating the material overrides.
- After significant scene changes, regenerate `public/images/poster.jpg` so the fallback matches.

## Deployment

The output in `dist/` is static HTML, CSS, JS and assets, so no server runtime is required. Configure your host with:
- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22.23.4 or newer
