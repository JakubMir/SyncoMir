import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@/i18n'
import App from './App.tsx'
import {ThemeProvider} from "@/components/theme-provider.tsx";
import {applyDisplayScale, readStoredDisplayScale} from "@/components/theme-context.ts";
import {GoogleOAuthProvider} from "@react-oauth/google";

// Apply stored display scale synchronously before first React paint
applyDisplayScale(readStoredDisplayScale());

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_ID'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
      <ThemeProvider storageKey="syncomir-theme">
          <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              <App />
          </GoogleOAuthProvider>
      </ThemeProvider>
  </StrictMode>,
)

// Register PWA service worker in production builds only (avoids interfering with Vite HMR)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Ignore registration failures in unsupported/private contexts
        })
    })
}
