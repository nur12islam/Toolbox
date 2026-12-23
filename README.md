# ToolBox Online

Small, practical browser tools for students and creators. **All 13 tools run locally on your device** — no sign-ups, no image uploads, no external API keys.

![ToolBox social preview](public/social-preview.svg)

Live site:
- [toolbox.darki.online](https://toolbox.darki.online/)

## The 13 tools (5 workspaces)

- **Documents & PDF**
  - Merge PDFs — combine PDF files in any custom order.
  - Compress PDF — rasterize PDF pages into a smaller copy.
  - Photos to PDF — package JPG, PNG, or WebP images into an A4 PDF.
- **Forms & Identity**
  - Signature Pad — draw and export a transparent PNG signature.
  - Exam Photo Resizer — crop and fit photos/signatures to exact dimensions and KB limits.
- **Imaging & Cutouts**
  - Background Eraser — on-device AI cutouts via `@huggingface/transformers` (`Xenova/modnet` for portraits, `BritishWerewolf/U-2-Netp` for objects, both Apache-2.0). Model weights download once from Hugging Face and cache in your browser.
  - Image Resizer — resize, convert JPEG/PNG/WebP, and compress locally.
- **Color & Brand**
  - Gradient Mixer — blend linear/radial CSS gradients and copy in one tap.
  - App Icon & Favicon — design icons from initials or emojis with live tab preview.
  - Color Inspector — inspect HEX, RGB, HSL, WCAG contrast ratios, and harmonies.
- **Text & Conversion**
  - QR Code Studio — generate downloadable PNG and vector SVG QR codes.
  - Unit Converter — convert length, weight, temperature, area, volume, speed, and data.
  - Word Counter — count words, characters, sentences, paragraphs, and read time.

## Quick start

Requirements: Node.js 22 or newer.

```sh
npm ci
npm run dev
```

## Project structure

- `src/App.tsx` — Liquid Glass app shell, floating sidebar, Glass Lab, hash routes, and `⌘K` search.
- `src/glass/` — procedural wallpapers, GlassProvider context, and reusable controls.
- `src/styles/` — Liquid Glass design tokens and tool workspace styles.
- `src/tools/registry.ts` — tool metadata and lazy-loaded tool components.
- `src/tools/` — one component file per tool plus `bg-remove.worker.ts` for local ML inference.
- `src/core/` — shared browser helpers, pure logic, and Vitest unit tests.
- `src/data/presets.json` — photo and signature presets.
- `public/` — static assets, CSP headers, manifest, service worker, robots, and sitemap.

## Scripts

- `npm run dev` — start Vite locally.
- `npm run lint` — run ESLint.
- `npm run format` — format the repository with Prettier.
- `npm run typecheck` — run strict TypeScript checking.
- `npm test` — run Vitest unit tests.
- `npm run build` — typecheck and build the static production bundle.
- `npm audit --omit=dev` — review production dependency advisories.

## Deploy

ToolBox Online is a **100% static app** — no serverless functions, API secrets, or KV bindings are required. Deploy `dist/` to Cloudflare Pages (`npm ci && npm run build`), GitHub Pages, or any static host. See [CLOUDFLARE_SETUP.md](CLOUDFLARE_SETUP.md).
