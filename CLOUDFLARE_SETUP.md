# Cloudflare Pages setup

ToolBox Online is now a **100% static site**. All 13 tools — including **Background Eraser** — run entirely inside the visitor's browser with WebGPU/WASM.

No Pages Functions, `REMOVEBG_API_KEY`, Turnstile keys, or `RATE_LIMIT_KV` bindings are required anymore.

## Deploy on Cloudflare Pages

1. Connect this GitHub repository to a Cloudflare Pages project.
2. Set the build command to `npm ci && npm run build` and the output directory to `dist`.
3. Optionally, if deploying manually via Wrangler: `npx wrangler pages deploy dist --project-name toolbox`.
4. Ensure `public/_headers` is served so the strict Content Security Policy allows WebAssembly compilation (`'wasm-unsafe-eval'`) and one-time ONNX model downloads from Hugging Face / jsDelivr.

Because there is no backend runtime dependency, the built `dist/` folder also works on GitHub Pages or any static CDN.

## Privacy note

Visitor images never leave the browser. On the first run of Background Eraser, the browser downloads open-source Apache-2.0 model weights once (`~25 MB` for Portrait / `~4.7 MB` for Objects) into Cache Storage so future runs work offline.
