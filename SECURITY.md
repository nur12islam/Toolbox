# Security policy

## Reporting a vulnerability

Please report security issues privately to the repository owner through GitHub's private vulnerability reporting feature. Do not open a public issue containing exploit details, credentials, or personal data. Include the affected version or commit, impact, and steps to reproduce.

## Local processing & privacy

All 13 tools in ToolBox Online — including Background Eraser — process user files locally inside the browser tab. No user images, PDFs, or text are uploaded to any server or third-party API, and the repository requires no server-side API keys.

On first use of Background Eraser, the browser fetches open-source ONNX model weights (`Xenova/modnet` or `BritishWerewolf/U-2-Netp`, both Apache-2.0) from Hugging Face Hub and caches them locally via the Cache API. The Content Security Policy in `public/_headers` restricts external connections to those model/runtime hosts and allows `'wasm-unsafe-eval'` for ONNX Runtime WebAssembly execution.

Never commit `.dev.vars*` or `.env*` files.
