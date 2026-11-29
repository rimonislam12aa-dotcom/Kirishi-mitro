import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AppErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import './index.css';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredInstallPrompt?: BeforeInstallPromptEvent | null;
    __pwaSwRegistered?: boolean;
    __krishiMounted?: boolean;
  }
}

const PRELOAD_RETRY_KEY = 'krishi_preload_retry';

// Recover once if a deployment rotates hashed JS/CSS chunks during a reload
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  try {
    if (window.sessionStorage.getItem(PRELOAD_RETRY_KEY) !== '1') {
      window.sessionStorage.setItem(PRELOAD_RETRY_KEY, '1');
      if (typeof window.caches !== 'undefined') {
        window.caches
          .keys()
          .then((keys) => Promise.all(keys.map((key) => window.caches.delete(key))))
          .finally(() => window.location.reload());
        return;
      }
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

// Capture beforeinstallprompt immediately before React mounts so early events are never lost
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.__deferredInstallPrompt = event as BeforeInstallPromptEvent;
  window.dispatchEvent(new CustomEvent('krishi-pwa-prompt-ready'));
});

window.addEventListener('appinstalled', () => {
  window.__deferredInstallPrompt = null;
  window.dispatchEvent(new CustomEvent('krishi-pwa-installed'));
});

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && window.location.protocol !== 'file:') {
  try {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        updateSW(true).catch(() => {
          // Safe fallback if controller already updated
        });
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          window.__pwaSwRegistered = true;
          window.dispatchEvent(new CustomEvent('krishi-pwa-sw-ready'));
        }
      },
      onRegisterError() {
        // Keep app functional even if browser disables SW registration
      },
    });
  } catch {
    // Ignore restricted WebView serviceWorker errors
  }
}

window.__krishiMounted = true;
window.setTimeout(() => {
  try {
    window.sessionStorage.removeItem(PRELOAD_RETRY_KEY);
  } catch {
    // Ignore storage access restriction
  }
}, 4000);

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <AuthProvider>
      <App />
    </AuthProvider>
  </AppErrorBoundary>
);
