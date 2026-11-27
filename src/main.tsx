import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import CueApp from './cue/CueApp.tsx'
import { createLogger, installGlobalErrorHandlers } from './lib/logger'

// Funnel uncaught errors + promise rejections into the diagnostic logger.
installGlobalErrorHandlers();

// Which app this build is (set per build mode in vite.config.ts).
const isCueApp = import.meta.env.VITE_APP_VARIANT === 'carnarvon';
const Root = isCueApp ? CueApp : App;
const rootElement = document.getElementById('root')!;
if (isCueApp) rootElement.classList.add('cue-root');

createRoot(rootElement).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)

// =============================================================================
// Service Worker registration (PWA offline support)
// =============================================================================

const pwaLog = createLogger('PWA');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js', {
        scope: import.meta.env.BASE_URL,
      })
      .then(reg => {
        pwaLog.info('Service worker registered', { scope: reg.scope });
        // Check for updates periodically (every 60 min)
        setInterval(() => reg.update(), 60 * 60 * 1000);
      })
      .catch(err => pwaLog.warn('Service worker registration failed', err));
  });
}
