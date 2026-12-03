# CONTRAST Media — Climate Week 2026

A static editorial landing page for **CONTRAST Media // Special Issue: Climate Week**, highlighting measurable global climate progress across utility-scale solar PV cost reductions, electric mobility adoption, and stratospheric ozone recovery.

## Project Structure

- `index.html` — Semantic page markup with inline stat SVGs and `<picture>` AVIF/JPEG/PNG assets
- `styles/` — Design tokens (`tokens.css`), local `@font-face` rules (`fonts.css`), and responsive layout/motion styles (`global.css`)
- `js/` — Structured report/desk copy (`data.js`) and interactive modal, drawer, focus-trap, and scroll behavior (`main.js`)
- `assets/` — Responsive AVIF/JPEG/PNG photography and SVG brand assets
- `fonts/` — Self-hosted `Clash Display` and `IBM Plex Mono` `.woff2` font files

## Local Preview

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.
