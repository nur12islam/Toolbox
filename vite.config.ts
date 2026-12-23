import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Transformers.js v4 automatically loads ONNX Runtime WASM files from jsDelivr
 * (immutable versioned CDN URLs). Dropping the unused emitted .wasm asset keeps
 * dist/ well under Cloudflare Pages' 25 MiB per-file limit.
 */
function dropUnusedOrtWasm(): Plugin {
  return {
    name: 'drop-unused-ort-wasm',
    generateBundle(_, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (/ort-wasm.*\.wasm$/i.test(fileName)) {
          delete bundle[fileName]
        }
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), dropUnusedOrtWasm()],
  base: './',
  worker: {
    format: 'es',
    plugins: () => [dropUnusedOrtWasm()],
  },
  optimizeDeps: {
    exclude: ['@huggingface/transformers'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/pdfjs-dist/')) return 'pdfjs'
          if (id.includes('/node_modules/pdf-lib/') || id.includes('/node_modules/@pdf-lib/'))
            return 'pdf-lib'
          if (id.includes('/node_modules/jspdf/')) return 'jspdf'
        },
      },
    },
  },
})
