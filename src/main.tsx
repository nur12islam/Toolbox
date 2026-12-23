import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import ErrorBoundary from './ErrorBoundary'
import { GlassProvider } from './glass/GlassProvider'
import './index.css'
import { initRangeFill } from './core/range-fill'

initRangeFill()

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <GlassProvider>
        <App />
      </GlassProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('ToolBox offline support could not be enabled:', error)
    })
  })
}
