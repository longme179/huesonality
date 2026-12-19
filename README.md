# **Hue**sonality

> **An evidence-based Psychological Personal Color web app built with Sketchy Minimalism, a 3.4s WebGL water-refraction reveal, and strict Zero-Data / Zero-Network Privacy.**

**[Live Demo](https://huesonality.longme.workers.dev/)** · **[Sample Jade Profile](https://huesonality.longme.workers.dev/#c1.4656766752.cka4.3619)** · **[Sample Lavender Profile](https://huesonality.longme.workers.dev/#c1.6273526461.7s0E.7bd1)**

![Huesonality Result Showcase — Jade Monochrome Sumi-e Reveal](docs/demo-result-jade.webp)

---

## What is Huesonality?

Unlike fashion-oriented seasonal skin-tone color tests, **Huesonality** is a quiet self-reflection space grounded in empirical color psychology. Across **18 monochrome interactions (~2–3 minutes)**, it synthesizes your **Personal Psychological Color** — a primary **Core Color** plus a **Focus** and **Rest** context palette — from your Big Five temperament, perceptual emotion axes, and colorless ecological associations.

Every calculation runs **100% locally in your browser** with zero backend, zero accounts, zero cookies, and a production `Content-Security-Policy` enforcing `connect-src 'none'`.

---

## Visual Walkthrough

| Blank Sketchbook Landing | Zero-Bias Stage C (16 Monochrome EVT Doodles) |
| :---: | :---: |
| ![Minimalist blank-paper landing page with animated hand-drawn doodle](docs/demo-landing.webp) | ![Stage C grid of 16 hand-drawn black-and-white ecological doodles](docs/demo-stage-c.webp) |
| *Starts strictly in paper white (`#FDFDFB`) and charcoal ink (`#1B1B1F`) to avoid visual priming.* | *Select 4 comforting motifs drawn strictly in black ink to capture implicit ecological valence.* |

| 3.4s Water-Refraction Reveal & Monochromatic Sumi-e Art | Hand-Drawn Big Five Radar & PAD Coordinates |
| :---: | :---: |
| ![Result poster framed by a single-hue monochromatic Sumi-e painting](docs/demo-result-jade.webp) | ![Hand-sketched Big Five pentagon radar chart and PAD meters in lavender](docs/demo-result-violet-radar.webp) |
| *Clicking reveal triggers a 3.4s WebGL water wave bending a randomly rolled Sumi-e landscape tinted at 0° hue drift.* | *Every profile maps into a bespoke 6-stop OKLCH monochromatic tonal scale and accessible WCAG AA ink (`>= 4.5:1`).* |

---

## Key Features

- **Sketchy Minimalism & Zero Color Bias:** Built with `Rough.js`, `RoughNotation`, and locally bundled Vietnamese-capable handwritten fonts (`Shantell Sans` + `Playpen Sans`). All 3 assessment stages stay strictly monochrome so color swatches never bias your answers.
- **3.4s WebGL Water-Surface Refraction Reveal:** A custom zero-dependency GLSL fragment shader warps the painting and paper dot-grid along damped radial water waves with monochromatic caustics, then freezes cleanly at `0%` idle GPU usage (with an automatic SVG `<feComponentTransfer>` fallback and full `prefers-reduced-motion` support).
- **5-Painting Monochromatic Sumi-e Gallery:** Five locally bundled 16:9 pure-grayscale Sumi-e landscapes (*Pine & Lake*, *Bamboo & Waterfall*, *Plum & Bridge*, *Sea Cliff & Waves*, *Crescent Moon & Meadow*) roll randomly per session and recolor strictly through a 6-stop single-Hue OKLCH LUT (`0°` hue deviation).
- **Client-Side Canvas PNG Export:** Renders a crisp `1080×1350` illustrated summary card directly via offscreen `<canvas>` + `rough.canvas()` without touching a server.
- **Stateless `#hash` Sharing:** Encodes answers into a compact ~24-character URL fragment (`#c1.<tipi>.<ou>.<evt>`). Hash fragments are never transmitted in HTTP requests (RFC 3986).
- **Verifiable Zero-Data Privacy:** Zero external CDNs, zero analytics, zero `fetch`/`localStorage`/`cookie` calls, browser-enforced `connect-src 'none'` CSP, and automated static privacy tests.

---

## Scientific Foundation

Huesonality rejects pseudoscientific frameworks (such as the Lüscher Color Test) and maps every color attribute (`L`, `C`, `H` in perceptually uniform **OKLCH**) from five peer-reviewed lines of research:

| Stage / Layer | Study | Role in the Pure TS Engine |
| :--- | :--- | :--- |
| **Stage A (10 sliders)** | **Gosling, Rentfrow, & Swann (2003)** — *TIPI*, *Journal of Research in Personality* | Compact 10-item Big Five assessment (`1–7` scale, reverse-scored items `2, 4, 6, 8, 10`). |
| **Big Five → PAD → (L, C)** | **Mehrabian (1996)** & **Valdez & Mehrabian (1994)**, *JEP: General* | Maps Big Five traits (preserving the Emotional Stability sign) to Pleasure–Arousal–Dominance and solves the exact Moore–Penrose least-squares pseudoinverse $M^+ = (M^T M)^{-1} M^T$ for Brightness & Saturation. |
| **Stage B (4 bipolar axes)** | **Ou, Luo, Woodcock, & Wright (2004)**, *Color Research & Application* | Four cross-cultural color-emotion axes (*Warm–Cool*, *Active–Passive*, *Light–Heavy*, *Soft–Hard*) mapped orthogonally to Colour Heat, Activity, and Weight. |
| **Universal Hue Clusters** | **Jonauskaite et al. (2020)**, *Psychological Science* (*N = 4,598*, 30 nations) | Intensity-weighted circular emotion–hue vectors ($r = 0.88$ cross-cultural similarity). |
| **Stage C & Context Palette** | **Palmer & Schloss (2010)** (*PNAS*, EVT) · **Wilms & Oberfeld (2018)** · **Elliot & Maier (2012)** | 16 colorless ecological doodles refine Hue via circular vector averaging (`atan2`); H×S×B display calibration avoids harsh/muddy colors; Color-in-Context splits **Core**, **Focus**, and **Rest** swatches. |

---

## Architecture

```text
src/
├── engine/                 # 100% pure TypeScript (0 DOM, 0 network, 0 color libs)
│   ├── oklch.ts            # Björn Ottosson OKLab/OKLCH ↔ sRGB math, gamut clamp, WCAG AA ink
│   ├── psychometrics.ts    # TIPI scoring, PAD mapping, Valdez–Mehrabian pseudoinverse, circular Hue
│   ├── colorSynthesizer.ts # Wilms–Oberfeld calibration, Color-in-Context, 6-stop single-Hue ramp
│   ├── evtCatalog.ts       # 16 ecological hue anchors in non-rainbow display order
│   └── shareCodec.ts       # Compact #c1.<tipi>.<ou>.<evt> URL hash encoder/decoder
├── components/
│   ├── sketch/             # Internal Sketchy UI Kit (Rough.js + RoughNotation wrappers)
│   ├── doodles/            # 16 hand-drawn monochrome SVG ecological icons
│   ├── scenes/             # WaterArtBackdrop (WebGL refraction shader + SVG LUT fallback)
│   ├── effects/            # Synchronized monochromatic caustic surface ripple
│   └── stages/             # Landing, Stage A/B/C, ResultPosterView
├── assets/                 # 5 locally bundled 16:9 grayscale Sumi-e WebP paintings
└── utils/exportPosterPng.ts# Offscreen 1080×1350 Canvas + Rough.js PNG card generator
```

---

## Getting Started

**Requirements:** Node.js `>= 20` and `npm`.

```bash
# Install dependencies
npm install

# Start local development server (Vite HMR)
npm run dev

# Type-check and build production bundle (injects strict connect-src 'none' CSP)
npm run build

# Preview production bundle locally
npm run preview

# Run all unit, 216-profile fuzz, and static privacy audit tests
npm test
```

### Deployment (Cloudflare Workers / Static Hosting)

Build output lives in `dist/` and includes `public/_headers` (copied automatically to `dist/_headers`) with security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and `immutable` caching for hashed `/assets/*`. Because the app uses relative asset paths (`base: './'`) and zero server endpoints, `dist/` deploys cleanly to Cloudflare Workers Static Assets, Cloudflare Pages, Netlify, Vercel, or GitHub Pages.

---

## Disclaimer

Huesonality is a self-reflection tool grounded in empirical color-psychology models. It is **not** a clinical psychological assessment or diagnostic instrument.
